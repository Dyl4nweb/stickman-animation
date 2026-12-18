import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import { createSteamWisps } from '/styx/environment.mjs';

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

const moodLight = new THREE.PointLight('#38bdf8', 2.2, 16);
moodLight.position.set(0, 2.2, 0.5);
scene.add(moodLight);

const eerieBackLight = new THREE.PointLight('#ef4444', 0, 14);
eerieBackLight.position.set(0, 1.8, -2.5);
scene.add(eerieBackLight);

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
// SET 1: KOKO'S DARK 3:00 AM HOME BEDROOM (Scene 1 & Scene 4 Cliffhanger)
// ============================================================================
const bedroomGroup = new THREE.Group();
scene.add(bedroomGroup);

const bedFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.MeshStandardMaterial({ color: '#3b281d', roughness: 0.85 })
);
bedFloor.rotation.x = -Math.PI / 2;
bedFloor.receiveShadow = true;
bedroomGroup.add(bedFloor);

const bedBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 6.5),
  new THREE.MeshStandardMaterial({ color: '#172033', roughness: 0.92 })
);
bedBackWall.position.set(0, 3.25, -2.4);
bedBackWall.receiveShadow = true;
bedroomGroup.add(bedBackWall);

// Baseboard trim
const baseboard = mkBox(16, 0.16, 0.08, '#0f172a', 0.7);
baseboard.position.set(0, 0.08, -2.36);
bedroomGroup.add(baseboard);

// Dark Rainy Bedroom Window (right side of back wall)
const winFrame = mkBox(1.85, 1.85, 0.14, '#1e293b', 0.65);
winFrame.position.set(1.15, 2.25, -2.34);
bedroomGroup.add(winFrame);
const winNightGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(1.62, 1.62),
  new THREE.MeshBasicMaterial({ color: '#060c1a' })
);
winNightGlass.position.set(1.15, 2.25, -2.26);
bedroomGroup.add(winNightGlass);
// Window crossbars
const winCrossH = mkBox(1.68, 0.06, 0.06, '#1e293b', 0.6);
winCrossH.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossH);
const winCrossV = mkBox(0.06, 1.68, 0.06, '#1e293b', 0.6);
winCrossV.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossV);

// Bookshelf on left wall
const shelf = mkBox(1.2, 2.2, 0.42, '#2d1e17', 0.8);
shelf.position.set(-1.65, 1.1, -2.1);
bedroomGroup.add(shelf);
for (let sy = 0.55; sy <= 1.85; sy += 0.45) {
  const bookRow = mkBox(0.96, 0.24, 0.28, sy > 1.2 ? '#334155' : '#475569', 0.7);
  bookRow.position.set(-1.65, sy, -1.96);
  bedroomGroup.add(bookRow);
}

// Study Desk
const deskTop = mkBox(2.35, 0.1, 0.95, '#5c3c28', 0.68);
deskTop.position.set(0, 0.82, -0.92);
bedroomGroup.add(deskTop);
for (const lx of [-1.05, 1.05]) {
  for (const lz of [-1.28, -0.56]) {
    const leg = mkBox(0.08, 0.82, 0.08, '#1e293b', 0.5, 0.3);
    leg.position.set(lx, 0.41, lz);
    bedroomGroup.add(leg);
  }
}

// Laptop with Glowing Code Screen + Creepy Green Webcam LED!
const lapBase = mkBox(0.68, 0.04, 0.46, '#64748b', 0.35, 0.55);
lapBase.position.set(-0.15, 0.89, -0.92);
bedroomGroup.add(lapBase);
const lapLid = mkBox(0.68, 0.44, 0.03, '#475569', 0.35, 0.55);
lapLid.position.set(-0.15, 1.12, -1.12);
lapLid.rotation.x = -0.15;
bedroomGroup.add(lapLid);
const lapScreenMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), lapScreenMat);
lapScreen.position.set(-0.15, 1.12, -1.1);
lapScreen.rotation.x = -0.15;
bedroomGroup.add(lapScreen);

// The Creepy Glowing Green Webcam LED!
const webcamLedMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
const webcamLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), webcamLedMat);
webcamLed.position.set(-0.15, 1.32, -1.07);
bedroomGroup.add(webcamLed);

// Wi-Fi Router on desk (right side)
const routerBody = mkBox(0.36, 0.09, 0.22, '#0f172a', 0.4, 0.4);
routerBody.position.set(0.78, 0.915, -1.05);
bedroomGroup.add(routerBody);
for (const ax of [0.66, 0.9]) {
  const ant = mkBox(0.025, 0.28, 0.025, '#0f172a', 0.4);
  ant.position.set(ax, 1.08, -1.12);
  bedroomGroup.add(ant);
}
const routerLedMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const routerLed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.02), routerLedMat);
routerLed.position.set(0.78, 0.915, -0.935);
bedroomGroup.add(routerLed);

// Late-night coffee mug + rising steam wisps
const mug = new THREE.Mesh(
  new THREE.CylinderGeometry(0.065, 0.055, 0.13, 14),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 })
);
mug.position.set(0.36, 0.935, -0.82);
bedroomGroup.add(mug);
const mugSteam = createSteamWisps(bedroomGroup, 0.36, 1.02, -0.82, 2);

// ============================================================================
// SET 2: CREEPY FLICKERING HOUSE HALLWAY (Scene 2)
// ============================================================================
const hallwayGroup = new THREE.Group();
scene.add(hallwayGroup);

const hallFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(5.2, 22),
  new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.85 })
);
hallFloor.rotation.x = -Math.PI / 2;
hallFloor.position.set(0, 0, -5);
hallFloor.receiveShadow = true;
hallwayGroup.add(hallFloor);

for (const side of [-1, 1]) {
  const hWall = mkBox(0.2, 4.2, 22, '#1e2430', 0.9);
  hWall.position.set(side * 2.1, 2.1, -5);
  hallwayGroup.add(hWall);
  // Eerie picture frames receding down the hallway
  for (let fz = -1.5; fz >= -8.5; fz -= 2.4) {
    const pic = mkBox(0.06, 0.85, 0.65, '#0f172a', 0.6);
    pic.position.set(side * 1.98, 2.05, fz);
    hallwayGroup.add(pic);
  }
}
const hallCeiling = mkBox(4.6, 0.2, 22, '#0f172a', 0.9);
hallCeiling.position.set(0, 4.1, -5);
hallwayGroup.add(hallCeiling);

// Cracked-open wooden doorway framing the dark corridor
const doorFrameL = mkBox(0.18, 3.2, 0.22, '#3b2416', 0.75);
doorFrameL.position.set(-1.15, 1.6, -2.8);
hallwayGroup.add(doorFrameL);
const doorFrameR = mkBox(0.18, 3.2, 0.22, '#3b2416', 0.75);
doorFrameR.position.set(1.15, 1.6, -2.8);
hallwayGroup.add(doorFrameR);
const doorSlab = mkBox(1.1, 3.1, 0.1, '#4a2e1d', 0.75);
doorSlab.position.set(-0.62, 1.55, -2.55);
doorSlab.rotation.y = 0.55;
hallwayGroup.add(doorSlab);

// Overhead hanging bare bulb (flickers in Scene 2!)
const cord = mkBox(0.03, 0.7, 0.03, '#09090b', 0.9);
cord.position.set(0, 3.7, -3.6);
hallwayGroup.add(cord);
const hallBulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
const hallBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), hallBulbMat);
hallBulb.position.set(0, 3.3, -3.6);
hallwayGroup.add(hallBulb);

// ============================================================================
// SET 3: CRIMSON CYBER-HORROR TERMINAL — RAT REVEAL (Scene 3)
// ============================================================================
const cyberHorrorGroup = new THREE.Group();
scene.add(cyberHorrorGroup);

const chFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: '#14080c', roughness: 0.3, metalness: 0.5 })
);
chFloor.rotation.x = -Math.PI / 2;
chFloor.receiveShadow = true;
cyberHorrorGroup.add(chFloor);

// Glowing crimson circuit floor lines
for (const rx of [-1.5, -0.75, 0.75, 1.5]) {
  const trace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.06, 16),
    new THREE.MeshBasicMaterial({ color: '#dc2626' })
  );
  trace.rotation.x = -Math.PI / 2;
  trace.position.set(rx, 0.012, -3.5);
  cyberHorrorGroup.add(trace);
}

// Giant Crimson "RAT / WEBCAM EYE" Monolith in background
const monolith = mkBox(2.2, 3.3, 0.45, '#18090f', 0.35, 0.65);
monolith.position.set(0, 1.65, -2.6);
cyberHorrorGroup.add(monolith);

// Giant Watching Red Camera Lens Eye!
const eyeOuter = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.62, 36),
  new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide })
);
eyeOuter.position.set(0, 2.05, -2.35);
cyberHorrorGroup.add(eyeOuter);
const eyeCoreMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
const eyeCore = new THREE.Mesh(new THREE.CircleGeometry(0.28, 28), eyeCoreMat);
eyeCore.position.set(0, 2.05, -2.34);
cyberHorrorGroup.add(eyeCore);

// Pulsing crimson radar warning rings
const ratRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.39, 32), mat);
  ring.position.set(0, 2.05, -2.28);
  cyberHorrorGroup.add(ring);
  ratRings.push({ ring, mat, i });
}

// Floating glitching red malware cubes
const malwareCubes = [];
for (let i = 0; i < 10; i++) {
  const mc = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ef4444' : '#f97316' })
  );
  mc.position.set(-1.6 + (i % 5) * 0.8, 0.85 + Math.floor(i / 5) * 1.15, -1.4 - (i % 3) * 0.3);
  cyberHorrorGroup.add(mc);
  malwareCubes.push({ mc, baseY: mc.position.y, seed: i * 1.9 });
}

// ============================================================================
// CAST & ACTORS
// ============================================================================
const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const shadowId = defineStyxCharacter(cast.shadow.id, cast.shadow);

const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'wave', expr: 'happy', lf: 0 });
const shadow = createStyxActor(scene, { who: shadowId, p: [0, -50, 0], act: 'idle', expr: 'neutral', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function setActiveSet(name) {
  bedroomGroup.visible = name === 'bedroom';
  hallwayGroup.visible = name === 'hallway';
  cyberHorrorGroup.visible = name === 'cyber';
}

function setDarkLighting(bgHex, sunCol, sunInt, hemiCol, hemiInt) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, 0.045);
  lights.sun.color.set(sunCol);
  lights.sun.intensity = sunInt;
  lights.sun.position.set(2, 8, 6);
  lights.sky.color.set(hemiCol);
  lights.sky.groundColor.set('#05070e');
  lights.sky.intensity = hemiInt;
  if (lights.ambient) lights.ambient.intensity = 0.42;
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
  eerieBackLight.intensity = 0;

  if (f < 376) {
    // =========================================================================
    // SCENE 1 (0:00–0:12.53): 3:00 AM HOME BEDROOM — Lights Flicker!
    // =========================================================================
    setActiveSet('bedroom');
    const flicker = f > 265 && (Math.sin(seconds * 29) > 0.55);
    setDarkLighting('#070b14', flicker ? '#475569' : '#94a3b8', flicker ? 0.55 : 1.35, '#1e3a5f', 0.9);
    moodLight.color.set('#38bdf8');
    moodLight.intensity = flicker ? 0.8 : 2.2;
    lapScreenMat.color.set(flicker ? '#ef4444' : '#38bdf8');
    webcamLed.visible = f >= 315;
    routerLedMat.color.set('#38bdf8');
    mugSteam.update(seconds);

    const u = f / 376;
    koko.state.p = [0.0, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.4 ? 'wave' : (u < 0.72 ? 'talk' : 'think');
    koko.state.expr = u < 0.45 ? 'happy' : 'worried';
    koko.state.lf = f;
    koko.state.gaze = u < 0.7 ? [0.0, 1.35, 2.5] : [1.1, 2.2, -2.0];
    shadow.state.p = [0, -50, 0];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.28, 0.16, smoothstep(u)), lerp(1.58, 1.48, u), lerp(5.95, 5.2, smoothstep(u)));
    camera.lookAt(0.0, 1.28, -0.35);

  } else if (f < 699) {
    // =========================================================================
    // SCENE 2 (0:12.53–0:23.30): CREEPY FLICKERING HALLWAY — Shadow Silhouette!
    // =========================================================================
    setActiveSet('hallway');
    const lf = f - 376;
    const u = lf / 323;
    const bulbOn = Math.sin(seconds * 21) > -0.35;
    setDarkLighting('#04060b', bulbOn ? '#fef08a' : '#1e293b', bulbOn ? 1.45 : 0.35, '#334155', 0.65);
    hallBulbMat.color.set(bulbOn ? '#fef08a' : '#334155');
    moodLight.color.set(bulbOn ? '#fde68a' : '#1e293b');
    moodLight.intensity = bulbOn ? 2.1 : 0.4;
    eerieBackLight.color.set('#ef4444');
    eerieBackLight.intensity = u > 0.35 && u < 0.65 ? 2.4 : 0.0;

    koko.state.p = [0.45, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = -1;
    koko.state.act = u < 0.5 ? 'shrug' : 'eureka';
    koko.state.expr = u < 0.5 ? 'worried' : 'surprised';
    koko.state.lf = lf;
    koko.state.gaze = [-0.2, 1.4, -3.5];

    // Shadow silhouette peeks in the dark hallway, then vanishes on light flash!
    if (u > 0.18 && u < 0.62) {
      shadow.state.p = [-0.28, 0, -4.1];
      shadow.state.view = 'front'; shadow.state.dir = 1;
      shadow.state.act = 'idle'; shadow.state.expr = 'neutral';
      shadow.state.lf = lf;
      shadow.state.gaze = [0.45, 1.35, 0.45];
    } else {
      shadow.state.p = [0, -50, 0];
    }

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.35, -0.18, smoothstep(u)), 1.54, lerp(5.9, 5.15, u));
    camera.lookAt(0.05, 1.32, -1.6);

  } else if (f < 1040) {
    // =========================================================================
    // SCENE 3 (0:23.30–0:34.65): CRIMSON CYBER-HORROR TERMINAL — RAT REVEAL!
    // =========================================================================
    setActiveSet('cyber');
    const lf = f - 699;
    const u = lf / 341;
    setDarkLighting('#0c0407', '#fca5a5', 1.55, '#7f1d1d', 0.95);
    moodLight.color.set('#ef4444');
    moodLight.intensity = 3.1;

    const pulse = Math.sin(seconds * 12) > 0;
    eyeCoreMat.color.set(pulse ? '#ef4444' : '#fca5a5');
    ratRings.forEach(({ ring, mat, i }) => {
      const ph = ((seconds * 1.3 + i * 0.25) % 1);
      ring.scale.setScalar(0.6 + ph * 2.8);
      mat.opacity = (1 - ph) * 0.85;
    });
    malwareCubes.forEach(({ mc, baseY, seed }) => {
      mc.rotation.x = seconds * 2.4 + seed;
      mc.rotation.y = seconds * 3.0 + seed;
      mc.position.y = baseY + Math.sin(seconds * 5 + seed) * 0.14;
    });

    koko.state.p = [0.0, 0, 0.42];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.48 ? 'eureka' : 'point';
    koko.state.expr = 'worried'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    shadow.state.p = [0, -50, 0];

    burstCfg = { frame: 710, origin: [0.0, 2.05, -2.0] };
    flowCfg = { frame: 715, end: 1030, origin: [0.0, 1.9, -2.1] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.22, 0.22, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.85, lerp(1.55, 1.72, u), Math.cos(angle) * 5.85);
    camera.lookAt(0.0, 1.38, -0.8);

  } else {
    // =========================================================================
    // SCENE 4 (0:34.65–0:44.00): DARK BEDROOM CLIFFHANGER — Wi-Fi OFF, Webcam STILL ON?!
    // =========================================================================
    setActiveSet('bedroom');
    const lf = f - 1040;
    const u = lf / 280;
    const shock = f >= 1093;

    setDarkLighting('#04070f', shock ? '#22c55e' : '#64748b', shock ? 1.1 : 0.9, '#1e293b', 0.75);
    moodLight.color.set(shock ? '#22c55e' : '#334155');
    moodLight.intensity = shock ? 2.5 : 1.1;
    routerLedMat.color.set('#0f172a'); // Wi-Fi router UNPLUGGED!
    lapScreenMat.color.set(shock ? '#22c55e' : '#0f172a');
    webcamLed.visible = shock; // STILL BLINKING GREEN!!
    mugSteam.update(seconds);

    koko.state.p = [-0.25, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = shock ? 'eureka' : 'shrug';
    koko.state.expr = shock ? 'surprised' : 'worried';
    koko.state.lf = lf;
    koko.state.gaze = shock ? [1.15, 1.65, -2.2] : [0.78, 0.92, -1.05];

    // Chilling cliffhanger: shadow figure stands right outside the dark window!
    if (shock) {
      shadow.state.p = [1.15, 0.65, -2.55];
      shadow.state.view = 'front'; shadow.state.dir = -1;
      shadow.state.act = 'idle'; shadow.state.expr = 'neutral';
      shadow.state.lf = lf;
      shadow.state.gaze = [-0.25, 1.35, 0.35];
    } else {
      shadow.state.p = [0, -50, 0];
    }

    burstCfg = { frame: 1095, origin: [-0.15, 1.35, -1.05] };

    // Suspenseful dolly-zoom on the cliffhanger!
    camera.fov = lerp(40, 34, smoothstep(u));
    camera.updateProjectionMatrix();
    const shake = shock && f < 1145 ? Math.sin(seconds * 30) * 0.04 : 0;
    camera.position.set(shake, lerp(1.56, 1.44, u), lerp(5.9, 4.95, smoothstep(u)));
    camera.lookAt(0.15, 1.32, -0.5);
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
    if (f >= 549 && f <= 698) mode = 'accent';
    else if (f >= 699 && f <= 1039) mode = 'alert';
    else if (f >= 1040 && f <= 1200) mode = 'accent';
    else if (f >= 1201) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
