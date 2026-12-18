import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import { applyEnvironmentLighting, createSteamWisps } from '/styx/environment.mjs';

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

const moodLight = new THREE.PointLight('#c084fc', 2.6, 16);
moodLight.position.set(0, 2.2, 0.6);
scene.add(moodLight);

function mkBox(w, h, d, color, roughness = 0.78, metalness = 0.08) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ============================================================================
// SET 1: KOKO'S BEDROOM (Scene 1 Dark Speaker Panic -> Scene 3 Bright Morning!)
// ============================================================================
const bedroomGroup = new THREE.Group();
scene.add(bedroomGroup);

const bedFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.MeshStandardMaterial({ color: '#4a3324', roughness: 0.85 })
);
bedFloor.rotation.x = -Math.PI / 2;
bedFloor.receiveShadow = true;
bedroomGroup.add(bedFloor);

const bedWallMat = new THREE.MeshStandardMaterial({ color: '#172033', roughness: 0.9 });
const bedBackWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.5), bedWallMat);
bedBackWall.position.set(0, 3.25, -2.4);
bedBackWall.receiveShadow = true;
bedroomGroup.add(bedBackWall);

// Window (night dark in Scene 1, bright morning sky blue in Scene 3!)
const winFrame = mkBox(1.85, 1.85, 0.14, '#334155', 0.65);
winFrame.position.set(1.15, 2.25, -2.34);
bedroomGroup.add(winFrame);
const winGlassMat = new THREE.MeshBasicMaterial({ color: '#060c1a' });
const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.62), winGlassMat);
winGlass.position.set(1.15, 2.25, -2.26);
bedroomGroup.add(winGlass);
const winCrossH = mkBox(1.68, 0.06, 0.06, '#334155', 0.6);
winCrossH.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossH);
const winCrossV = mkBox(0.06, 1.68, 0.06, '#334155', 0.6);
winCrossV.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossV);

// Desk + Laptop + Router + Coffee Mug
const deskTop = mkBox(2.35, 0.1, 0.95, '#6b4730', 0.68);
deskTop.position.set(0, 0.82, -0.92);
bedroomGroup.add(deskTop);
for (const lx of [-1.05, 1.05]) {
  for (const lz of [-1.28, -0.56]) {
    const leg = mkBox(0.08, 0.82, 0.08, '#1e293b', 0.5, 0.3);
    leg.position.set(lx, 0.41, lz);
    bedroomGroup.add(leg);
  }
}

const lapBase = mkBox(0.68, 0.04, 0.46, '#94a3b8', 0.35, 0.55);
lapBase.position.set(-0.15, 0.89, -0.92);
bedroomGroup.add(lapBase);
const lapLid = mkBox(0.68, 0.44, 0.03, '#64748b', 0.35, 0.55);
lapLid.position.set(-0.15, 1.12, -1.12);
lapLid.rotation.x = -0.15;
bedroomGroup.add(lapLid);
const lapScreenMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), lapScreenMat);
lapScreen.position.set(-0.15, 1.12, -1.1);
lapScreen.rotation.x = -0.15;
bedroomGroup.add(lapScreen);

const webcamLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.045, 14, 14),
  new THREE.MeshBasicMaterial({ color: '#22c55e' })
);
webcamLed.position.set(-0.15, 1.32, -1.07);
bedroomGroup.add(webcamLed);

const mug = new THREE.Mesh(
  new THREE.CylinderGeometry(0.065, 0.055, 0.13, 14),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 })
);
mug.position.set(0.42, 0.935, -0.82);
bedroomGroup.add(mug);
const mugSteam = createSteamWisps(bedroomGroup, 0.42, 1.02, -0.82, 3);

// Purple Speaker Rings (Scene 1) / Emerald Safe Rings (Scene 3)
const bedRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 32), mat);
  ring.position.set(-0.15, 1.15, -0.95);
  bedroomGroup.add(ring);
  bedRings.push({ ring, mat, i });
}

// ============================================================================
// SET 2: SAFE MODE / CLEAN OS PURGE CHAMBER (Scene 2)
// ============================================================================
const safeChamber = new THREE.Group();
scene.add(safeChamber);

const scFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: '#0c1622', roughness: 0.32, metalness: 0.5 })
);
scFloor.rotation.x = -Math.PI / 2;
scFloor.receiveShadow = true;
safeChamber.add(scFloor);

// Central Security Shield Monolith
const shieldMono = mkBox(2.0, 3.2, 0.42, '#0f172a', 0.35, 0.65);
shieldMono.position.set(0, 1.6, -2.45);
safeChamber.add(shieldMono);

const shieldCoreMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), shieldCoreMat);
shieldCore.position.set(0, 1.95, -2.05);
safeChamber.add(shieldCore);

const purgeRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.43, 36), mat);
  ring.position.set(0, 1.95, -2.0);
  safeChamber.add(ring);
  purgeRings.push({ ring, mat, i });
}

// Malware shards that vanish when purged at f >= 300!
const shards = [];
for (let i = 0; i < 8; i++) {
  const s = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.22),
    new THREE.MeshBasicMaterial({ color: '#ef4444' })
  );
  s.position.set(-1.4 + (i % 4) * 0.92, 0.95 + Math.floor(i / 4) * 1.05, -1.25);
  safeChamber.add(s);
  shards.push({ s, baseY: s.position.y, seed: i * 1.5 });
}

// ============================================================================
// CAST & ACTORS
// ============================================================================
const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'eureka', expr: 'surprised', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function setActiveSet(name) {
  bedroomGroup.visible = name === 'bedroom';
  safeChamber.visible = name === 'safe';
}

function setDarkLighting(bgHex, sunCol, sunInt, hemiCol, hemiInt) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, 0.04);
  lights.sun.color.set(sunCol);
  lights.sun.intensity = sunInt;
  lights.sun.position.set(2, 8, 6);
  lights.sky.color.set(hemiCol);
  lights.sky.groundColor.set('#05070e');
  lights.sky.intensity = hemiInt;
  if (lights.ambient) lights.ambient.intensity = 0.45;
}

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
  else if (mode === 'alert') fill = '#ff4d4d';
  else if (mode === 'accent') fill = '#3effc8';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = Math.round(fontSize * 0.32);
  ctx.shadowOffsetY = Math.round(fontSize * 0.08);
  ctx.lineWidth = Math.max(7, Math.round(fontSize * 0.22));
  ctx.strokeStyle = 'rgba(4, 6, 12, 0.98)';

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
  let flowCfg = null;

  if (f < 167) {
    // =========================================================================
    // SCENE 1 (0:00–0:05.55): DARK BEDROOM SPEAKER PANIC!
    // =========================================================================
    setActiveSet('bedroom');
    setDarkLighting('#06040e', '#c084fc', 1.35, '#3b0764', 0.85);
    bedWallMat.color.set('#172033');
    winGlassMat.color.set('#060c1a');
    lapScreenMat.color.set('#c084fc');
    webcamLed.visible = true;
    moodLight.color.set('#c084fc');
    moodLight.intensity = 3.0;
    mugSteam.update(seconds);

    bedRings.forEach(({ ring, mat, i }) => {
      ring.visible = true;
      mat.color.set('#c084fc');
      const ph = ((seconds * 1.8 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 3.1);
      mat.opacity = (1 - ph) * 0.88;
    });

    const u = f / 167;
    koko.state.p = [0.0, 0, 0.38];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'eureka' : 'shrug';
    koko.state.expr = 'surprised'; koko.state.lf = f;
    koko.state.gaze = [0.0, 1.35, 2.5];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const shake = f < 45 ? Math.sin(seconds * 30) * 0.04 : 0;
    camera.position.set(shake, 1.52, lerp(5.75, 5.15, smoothstep(u)));
    camera.lookAt(0.0, 1.28, -0.4);

  } else if (f < 520) {
    // =========================================================================
    // SCENE 2 (0:05.55–0:17.33): SAFE MODE & CLEAN OS PURGE CHAMBER!
    // =========================================================================
    setActiveSet('safe');
    const lf = f - 167;
    const u = lf / 353;
    const purged = f >= 460;

    setDarkLighting(purged ? '#04120e' : '#0f060a', purged ? '#10b981' : '#ef4444', 1.6, purged ? '#065f46' : '#7f1d1d', 1.0);
    moodLight.color.set(purged ? '#10b981' : '#ef4444');
    moodLight.intensity = 3.0;
    shieldCoreMat.color.set(purged ? '#10b981' : '#ef4444');
    shieldCore.rotation.y = seconds * 2.8;
    shieldCore.rotation.x = seconds * 1.4;

    shards.forEach(({ s, baseY, seed }) => {
      s.visible = !purged;
      s.rotation.y = seconds * 3 + seed;
      s.position.y = baseY + Math.sin(seconds * 5 + seed) * 0.12;
    });
    purgeRings.forEach(({ ring, mat, i }) => {
      mat.color.set(purged ? '#10b981' : '#ef4444');
      const ph = ((seconds * 1.4 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 2.8);
      mat.opacity = (1 - ph) * 0.85;
    });

    koko.state.p = [0.0, 0, 0.42];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = purged ? 'proud' : 'point';
    koko.state.expr = purged ? 'happy' : 'proud';
    koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    burstCfg = { frame: 462, origin: [0.0, 1.95, -1.9] };
    flowCfg = { frame: 464, end: 515, origin: [0.0, 1.8, -1.9] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.2, 0.2, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.8, lerp(1.54, 1.68, u), Math.cos(angle) * 5.8);
    camera.lookAt(0.0, 1.34, -0.7);

  } else {
    // =========================================================================
    // SCENE 3 (0:14–0:20): BRIGHT MORNING BEDROOM VICTORY — Subscribe CTA!
    // =========================================================================
    setActiveSet('bedroom');
    applyEnvironmentLighting(scene, lights, 'daylight');
    bedWallMat.color.set('#f1f5f9');
    winGlassMat.color.set('#7dd3fc');
    lapScreenMat.color.set('#10b981');
    webcamLed.visible = false; // FINALLY OFF!
    moodLight.color.set('#10b981');
    moodLight.intensity = 1.6;
    mugSteam.update(seconds);

    bedRings.forEach(({ ring, mat, i }) => {
      ring.visible = true;
      mat.color.set('#10b981');
      const ph = ((seconds * 1.2 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 2.1);
      mat.opacity = (1 - ph) * 0.65;
    });

    const lf = f - 520;
    const u = lf / 140;
    koko.state.p = [0.0, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'proud' : 'cheer';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    burstCfg = { frame: 608, origin: [0.0, 1.85, 0.2] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.18, 0.0, smoothstep(u)), lerp(1.5, 1.64, u), lerp(5.6, 6.1, u));
    camera.lookAt(0.0, 1.28, -0.35);
  }

  effects.update(f, {
    ...(burstCfg ? { burst: burstCfg } : {}),
    ...(flowCfg ? { flow: flowCfg } : {})
  });

  post.render(seconds);

  compCtx.drawImage(renderer.domElement, 0, 0, width, height);
  const cap = (plan.tracks?.captions || []).find(c => f >= c.start && f <= c.end);
  if (cap) {
    let mode = 'normal';
    if (f < 167) mode = 'alert';
    else if (f >= 167 && f < 340) mode = 'gold';
    else if (f >= 340 && f < 520) mode = 'accent';
    else if (f >= 520) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
