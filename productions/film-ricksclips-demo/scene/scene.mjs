import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import { applyEnvironmentLighting } from '/styx/environment.mjs';
import {
  putProp,
  createPbrTextures,
  createSunShafts,
  createCameraDirector
} from '/styx/cinematic.mjs';

const query = new URLSearchParams(location.search);
const width = Number(query.get('w')) || 540;
const height = Number(query.get('h')) || 960;

const renderer = new THREE.WebGLRenderer({
  preserveDrawingBuffer: true,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(width, height);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const compCanvas = document.createElement('canvas');
compCanvas.width = width;
compCanvas.height = height;
const compCtx = compCanvas.getContext('2d');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(39, width / height, 0.04, 150);
const lights = addStyxLighting(scene);
lights.sun.castShadow = true;
lights.sun.shadow.mapSize.set(1024, 1024);
lights.sun.shadow.normalBias = 0.02;

applyEnvironmentLighting(scene, lights, 'grand-interior');

// Procedural PBR Textures for realistic hardwood floor & plaster walls
const pbr = createPbrTextures();

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.woodFloor, roughness: 0.62, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.plaster, roughness: 0.88 })
);
backWall.position.set(0, 3.5, -2.85);
backWall.receiveShadow = true;
scene.add(backWall);

// Real CC0 Kenney & KayKit 3D GLB/GLTF Props!
await Promise.all([
  putProp(scene, 'kaykit', 'rug_rectangle_A', 0.0, -0.35, 0, { scale: 1.55 }),
  putProp(scene, 'kenney', 'desk', -0.95, -1.65, 0, { scale: 1.45 }),
  putProp(scene, 'kenney', 'chairDesk', -0.95, -1.05, 0.4, { scale: 1.4 }),
  putProp(scene, 'kenney', 'laptop', -0.95, -1.65, 0.25, { scale: 1.4, y: 0.92 }),
  putProp(scene, 'kenney', 'bookcaseOpen', 1.55, -2.35, -0.2, { scale: 1.45 }),
  putProp(scene, 'kenney', 'lampRoundFloor', -2.05, -2.15, 0, { scale: 1.45 }),
  putProp(scene, 'kenney', 'pottedPlant', 2.05, -1.45, 0, { scale: 1.45 }),
  putProp(scene, 'kaykit', 'pictureframe_large_A', 0.15, -2.78, 0, { scale: 1.25, y: 1.85 })
]);

// Volumetric window sun shafts
createSunShafts(scene, { x: -1.1, y: 3.1, z: -1.8, color: '#ffe8b3', opacity: 0.09, count: 3 });

const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);

const koko = createStyxActor(scene, { who: kokoId, p: [-0.55, 0, 0.35], act: 'wave', expr: 'happy', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [0.68, 0, 0.35], act: 'shrug', expr: 'surprised', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);
const cam = createCameraDirector(camera, post);

function drawCaption(ctx, text, mode = 'normal') {
  if (!text) return;
  const padX = Math.round(width * 0.06);
  const maxW = width - padX * 2;
  const fontSize = Math.round(width * 0.05);
  ctx.save();
  ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineH = Math.round(fontSize * 1.24);
  const startY = Math.round(height * 0.20);

  let fill = '#ffffff';
  if (mode === 'gold') fill = '#fde047';
  else if (mode === 'accent') fill = '#3effc8';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = Math.round(fontSize * 0.3);
  ctx.shadowOffsetY = Math.round(fontSize * 0.08);
  ctx.lineWidth = Math.max(7, Math.round(fontSize * 0.22));
  ctx.strokeStyle = 'rgba(6, 12, 24, 0.96)';

  for (let i = 0; i < lines.length; i++) {
    const y = startY + i * lineH;
    ctx.strokeText(lines[i], width / 2, y);
    ctx.fillStyle = fill;
    ctx.fillText(lines[i], width / 2, y);
  }
  ctx.restore();
}

window.DUR = plan.duration;
window.frame = (seconds) => {
  const fps = plan.fps || 30;
  const f = Math.round(seconds * fps);
  let burstCfg = null;

  if (f < 150) {
    // SCENE 1 (0–5s): Low-angle Hero Push-In with shallow Bokeh DOF + handheld breathing
    const u = f / 150;
    cam.setDOF({ enabled: true, focus: 5.2, aperture: 0.011 });
    cam.heroPushIn([-0.35, 1.48, 5.95], [0.05, 1.56, 5.15], [0.05, 1.25, 0.2], u, { fov: 38, handheldT: seconds });

    koko.state.p = [-0.52, 0, 0.35]; koko.state.act = 'wave'; koko.state.expr = 'happy'; koko.state.lf = f;
    marco.state.p = [0.64, 0, 0.35]; marco.state.act = 'idle'; marco.state.expr = 'happy'; marco.state.lf = f;
  } else if (f < 300) {
    // SCENE 2 (5–10s): Snappy Whip-Pan to Marco + Comedic Snap-Zoom!
    const lf = f - 150;
    const u = lf / 150;
    cam.setDOF({ enabled: true, focus: 4.9, aperture: 0.013 });
    if (u < 0.55) {
      cam.whipPan([0.05, 1.55, 5.15], [-0.45, 1.28, 0.35], [0.64, 1.28, 0.35], u / 0.55, { whipStart: 0.1, whipDur: 0.35, handheldT: seconds });
    } else {
      cam.snapZoom([0.35, 1.52, 4.95], [0.64, 1.28, 0.35], (u - 0.55) / 0.45, { fovFrom: 38, fovTo: 27, punchStart: 0.1, punchDur: 0.3, handheldT: seconds });
    }
    koko.state.p = [-0.52, 0, 0.35]; koko.state.act = 'present'; koko.state.expr = 'proud'; koko.state.lf = lf;
    marco.state.p = [0.64, 0, 0.35]; marco.state.act = 'shrug'; marco.state.expr = 'surprised'; marco.state.lf = lf;
  } else {
    // SCENE 3 (10–15s): Dramatic RicksClips Vertigo Dolly-Zoom + Dutch Tilt!
    const lf = f - 300;
    const u = lf / 150;
    cam.setDOF({ enabled: true, focus: 5.4, aperture: 0.012 });
    cam.dollyZoom([-0.35, 1.52, 4.35], [-0.52, 1.28, 0.35], u, { pullback: 2.35, fovFrom: 45, fovTo: 24, dutchTilt: 0.045, handheldT: seconds });

    koko.state.p = [-0.52, 0, 0.35]; koko.state.act = u < 0.5 ? 'eureka' : 'cheer'; koko.state.expr = 'happy'; koko.state.lf = lf;
    marco.state.p = [0.64, 0, 0.35]; marco.state.act = 'cheer'; marco.state.expr = 'happy'; marco.state.lf = lf;
    burstCfg = { frame: 315, origin: [-0.52, 1.85, 0.35] };
  }

  effects.update(f, burstCfg ? { burst: burstCfg } : {});
  post.render(seconds);

  compCtx.drawImage(renderer.domElement, 0, 0, width, height);
  const cap = (plan.tracks?.captions || []).find(c => f >= c.start && f <= c.end);
  if (cap) {
    const mode = f >= 300 ? 'gold' : (f >= 150 ? 'accent' : 'normal');
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
