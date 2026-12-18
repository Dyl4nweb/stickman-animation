import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import {
  applyEnvironmentLighting,
  createSkyDome,
  createSwayingTree,
  createParkBench,
  createDecorativeFence,
  createVintageBicycle,
  createFlowerpot,
  createSteamWisps
} from '/styx/environment.mjs';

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

const roomAccent = new THREE.PointLight('#38bdf8', 0, 16);
roomAccent.position.set(0, 2.1, 0.8);
scene.add(roomAccent);

const sky = createSkyDome(scene, { radius: 95, cloudCount: 10, birdCount: 5 });

function mkBox(w, h, d, color, roughness = 0.72, metalness = 0.08) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ============================================================================
// SET A: DORM ROOM (Scene 1 Midnight + Scene 3 Harsh Morning Panic)
// ============================================================================
const dormGroup = new THREE.Group();
scene.add(dormGroup);

const dormFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 0.85 })
);
dormFloor.rotation.x = -Math.PI / 2;
dormFloor.receiveShadow = true;
dormGroup.add(dormFloor);

const dormWallMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 });
const dormBackWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), dormWallMat);
dormBackWall.position.set(0, 3, -2.3);
dormBackWall.receiveShadow = true;
dormGroup.add(dormBackWall);

const dormWindowFrame = mkBox(2.2, 1.7, 0.14, '#334155', 0.6);
dormWindowFrame.position.set(-1.35, 2.35, -2.24);
dormGroup.add(dormWindowFrame);

const dormWindowGlassMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
const dormWindowGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.46), dormWindowGlassMat);
dormWindowGlass.position.set(-1.35, 2.35, -2.16);
dormGroup.add(dormWindowGlass);

// Study Desk
const dormDeskTop = mkBox(2.35, 0.1, 0.95, '#8b5e3c', 0.65);
dormDeskTop.position.set(0, 0.82, -0.85);
dormGroup.add(dormDeskTop);
for (const lx of [-1.05, 1.05]) {
  for (const lz of [-1.22, -0.48]) {
    const leg = mkBox(0.08, 0.82, 0.08, '#475569', 0.5, 0.3);
    leg.position.set(lx, 0.41, lz);
    dormGroup.add(leg);
  }
}

// Laptop on Dorm Desk
const dormLaptopBase = mkBox(0.62, 0.04, 0.42, '#cbd5e1', 0.35, 0.5);
dormLaptopBase.position.set(-0.22, 0.89, -0.85);
dormGroup.add(dormLaptopBase);
const dormLaptopLid = mkBox(0.62, 0.4, 0.03, '#94a3b8', 0.35, 0.5);
dormLaptopLid.position.set(-0.22, 1.09, -1.04);
dormLaptopLid.rotation.x = -0.18;
dormGroup.add(dormLaptopLid);
const dormScreenMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const dormScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), dormScreenMat);
dormScreen.position.set(-0.22, 1.09, -1.02);
dormScreen.rotation.x = -0.18;
dormGroup.add(dormScreen);

// Coffee Mug + Steam Wisps
const mugMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.075, 0.065, 0.14, 16),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 })
);
mugMesh.position.set(0.45, 0.94, -0.78);
mugMesh.castShadow = true;
dormGroup.add(mugMesh);
const coffeeSteam = createSteamWisps(dormGroup, { x: 0.45, y: 1.02, z: -0.78, count: 6 });

// Digital Alarm Clock on Desk
const clockBody = mkBox(0.36, 0.18, 0.14, '#1e293b', 0.4, 0.3);
clockBody.position.set(0.82, 0.96, -0.95);
dormGroup.add(clockBody);
const clockFaceMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), clockFaceMat);
clockFace.position.set(0.82, 0.96, -0.875);
dormGroup.add(clockFace);

// Panic Alert Blocks (visible in Scene 3)
const panicBlocks = [];
for (let i = 0; i < 4; i++) {
  const b = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11),
    new THREE.MeshBasicMaterial({ color: '#ef4444' })
  );
  b.position.set(-0.9 + i * 0.6, 2.25 + (i % 2) * 0.22, -0.4);
  b.visible = false;
  dormGroup.add(b);
  panicBlocks.push(b);
}

// ============================================================================
// SET B: GOLDEN-HOUR CAMPUS COURTYARD (Scene 2 Dream)
// ============================================================================
const courtyardGroup = new THREE.Group();
scene.add(courtyardGroup);

const lawn = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 45),
  new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.95 })
);
lawn.rotation.x = -Math.PI / 2;
lawn.receiveShadow = true;
courtyardGroup.add(lawn);

const stonePath = new THREE.Mesh(
  new THREE.PlaneGeometry(3.4, 24),
  new THREE.MeshStandardMaterial({ color: '#d6cfc2', roughness: 0.88 })
);
stonePath.rotation.x = -Math.PI / 2;
stonePath.position.set(0, 0.015, 0);
stonePath.receiveShadow = true;
courtyardGroup.add(stonePath);

const dreamTrees = [
  createSwayingTree(courtyardGroup, { x: -3.2, z: -2.8, scale: 1.25 }),
  createSwayingTree(courtyardGroup, { x: 3.3, z: -3.2, scale: 1.35 }),
  createSwayingTree(courtyardGroup, { x: -4.4, z: -7.5, scale: 1.5 }),
  createSwayingTree(courtyardGroup, { x: 4.5, z: -7.0, scale: 1.45 })
];
createParkBench(courtyardGroup, { x: -2.25, z: -0.6, ry: 0.45 });
createVintageBicycle(courtyardGroup, { x: 2.35, z: -0.9, ry: -0.55 });
createFlowerpot(courtyardGroup, { x: -1.55, z: 1.15 });
createFlowerpot(courtyardGroup, { x: 1.55, z: 1.15 });

// Campus Archway in background
const archPillarL = mkBox(0.55, 3.6, 0.55, '#e2d6c3', 0.8);
archPillarL.position.set(-1.95, 1.8, -5.2);
courtyardGroup.add(archPillarL);
const archPillarR = mkBox(0.55, 3.6, 0.55, '#e2d6c3', 0.8);
archPillarR.position.set(1.95, 1.8, -5.2);
courtyardGroup.add(archPillarR);
const archTop = mkBox(4.7, 0.65, 0.65, '#c89d54', 0.7);
archTop.position.set(0, 3.8, -5.2);
courtyardGroup.add(archTop);

// ============================================================================
// SET C: SUNNY CAMPUS / BARANGAY STREET (Scene 4 Sprint)
// ============================================================================
const streetGroup = new THREE.Group();
scene.add(streetGroup);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 7.5),
  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, 0.6);
road.receiveShadow = true;
streetGroup.add(road);

const sidewalk = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 4.5),
  new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.88 })
);
sidewalk.rotation.x = -Math.PI / 2;
sidewalk.position.set(0, 0.03, -2.5);
sidewalk.receiveShadow = true;
streetGroup.add(sidewalk);

for (let i = -4; i <= 4; i++) {
  const dash = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.16),
    new THREE.MeshBasicMaterial({ color: '#facc15' })
  );
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(i * 3.0, 0.02, 0.6);
  streetGroup.add(dash);
}

const streetTrees = [
  createSwayingTree(streetGroup, { x: -4.2, z: -3.8, scale: 1.2 }),
  createSwayingTree(streetGroup, { x: 0.4, z: -4.2, scale: 1.3 }),
  createSwayingTree(streetGroup, { x: 4.5, z: -3.6, scale: 1.25 })
];
createDecorativeFence(streetGroup, { x: -2.2, z: -2.4, length: 4.2 });
createDecorativeFence(streetGroup, { x: 2.6, z: -2.4, length: 4.2 });
createVintageBicycle(streetGroup, { x: -2.6, z: -1.65, ry: 0.25 });

// ============================================================================
// SET D: BRIGHT COMPUTER LAB (Scene 5 Victory Finale)
// ============================================================================
const labGroup = new THREE.Group();
scene.add(labGroup);

const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.receiveShadow = true;
labGroup.add(labFloor);

const labBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 6.5),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 })
);
labBackWall.position.set(0, 3.25, -2.5);
labBackWall.receiveShadow = true;
labGroup.add(labBackWall);

// Whiteboard on Lab Wall
const whiteboard = mkBox(3.4, 1.45, 0.08, '#ffffff', 0.25);
whiteboard.position.set(0, 2.35, -2.44);
labGroup.add(whiteboard);
const wbBorder = mkBox(3.52, 1.56, 0.05, '#334155', 0.5);
wbBorder.position.set(0, 2.35, -2.46);
labGroup.add(wbBorder);

// Lab Workstation Desk
const labDesk = mkBox(2.8, 0.1, 0.9, '#cbd5e1', 0.45);
labDesk.position.set(0, 0.84, -0.9);
labGroup.add(labDesk);
const labMonitor = mkBox(0.85, 0.52, 0.06, '#0f172a', 0.4);
labMonitor.position.set(0, 1.25, -1.05);
labGroup.add(labMonitor);
const labScreenMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
const labScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.44), labScreenMat);
labScreen.position.set(0, 1.25, -1.015);
labGroup.add(labScreen);

// Success Rings (visible after submission in Scene 5)
const successRings = [];
for (let i = 0; i < 3; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: '#10b981',
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 32), mat);
  ring.position.set(0, 1.35, -0.95);
  ring.visible = false;
  labGroup.add(ring);
  successRings.push({ ring, mat, i });
}

// ============================================================================
// CAST & ACTORS
// ============================================================================
const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);
const profId = defineStyxCharacter(cast.prof.id, cast.prof);

const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'idle', expr: 'neutral', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [1.0, 0, 0], act: 'idle', expr: 'happy', lf: 0 });
const prof = createStyxActor(scene, { who: profId, p: [-1.0, 0, 0], act: 'idle', expr: 'neutral', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function setActiveSet(name) {
  dormGroup.visible = name === 'dorm';
  courtyardGroup.visible = name === 'courtyard';
  streetGroup.visible = name === 'street';
  labGroup.visible = name === 'lab';
  sky.root.visible = name === 'courtyard' || name === 'street';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  applyEnvironmentLighting(scene, lights, preset, sky);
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
  else if (mode === 'alert') fill = '#ff6b6b';
  else if (mode === 'accent') fill = '#3effc8';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = Math.round(fontSize * 0.28);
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
  let flowCfg = null;

  roomAccent.intensity = 0;
  panicBlocks.forEach(b => { b.visible = false; });
  successRings.forEach(({ ring }) => { ring.visible = false; });

  if (f < 285) {
    // =========================================================================
    // SCENE 1 (0:00–0:09.50): MIDNIGHT DORM — 5-Minute Power Nap Temptation
    // =========================================================================
    setActiveSet('dorm');
    setMood('station-hall');
    dormWallMat.color.set('#1e293b');
    dormWindowGlassMat.color.set('#0b1120');
    dormScreenMat.color.set('#38bdf8');
    clockFaceMat.color.set('#38bdf8');
    roomAccent.color.set('#38bdf8');
    roomAccent.intensity = 2.4;
    coffeeSteam.update(seconds);

    const lf = f;
    const u = lf / 285;

    koko.state.p = [0.0, 0, 0.25];
    marco.state.p = [0, -50, 0];
    prof.state.p = [0, -50, 0];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.45 ? 'think' : 'slump';
    koko.state.expr = 'tired';
    koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.1, 2.0];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.35, 0.15, smoothstep(u)), lerp(1.62, 1.48, u), lerp(5.9, 5.15, smoothstep(u)));
    camera.lookAt(0.0, 1.22, -0.2);

  } else if (f < 552) {
    // =========================================================================
    // SCENE 2 (0:09.50–0:18.40): GOLDEN-HOUR CAMPUS COURTYARD DREAM
    // =========================================================================
    setActiveSet('courtyard');
    setMood('golden-dream');
    sky.update(seconds);
    dreamTrees.forEach(t => t.update(seconds));

    const lf = f - 285;
    const u = lf / 267;

    koko.state.p = [-0.55, 0, 0.25];
    prof.state.p = [0, -50, 0];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'proud' : 'bounce';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.4];

    marco.state.p = [0.68, 0, 0.15];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.45 ? 'wave' : 'cheer';
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = [-0.55, 1.35, 0.25];

    burstCfg = { frame: 330, origin: [0.0, 1.75, 0.2] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.22, 0.22, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.8, lerp(1.58, 1.72, u), Math.cos(angle) * 5.8);
    camera.lookAt(0.05, 1.25, 0.0);

  } else if (f < 848) {
    // =========================================================================
    // SCENE 3 (0:18.40–0:28.25): HARSH MORNING DORM — 7:55 AM ALARM PANIC!
    // =========================================================================
    setActiveSet('dorm');
    setMood('grand-interior');
    dormWallMat.color.set('#fef3c7');
    dormWindowGlassMat.color.set('#bae6fd');
    dormScreenMat.color.set('#ef4444');
    const pulse = Math.sin(seconds * 16) > 0;
    clockFaceMat.color.set(pulse ? '#ef4444' : '#fca5a5');
    roomAccent.color.set('#ef4444');
    roomAccent.intensity = pulse ? 3.2 : 1.4;

    panicBlocks.forEach((b, idx) => {
      b.visible = true;
      b.rotation.y = seconds * 4 + idx;
      b.position.y = 2.18 + Math.sin(seconds * 8 + idx) * 0.12;
    });

    const lf = f - 552;
    const u = lf / 296;

    koko.state.p = [0.0, 0, 0.25];
    marco.state.p = [0, -50, 0];
    prof.state.p = [0, -50, 0];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.45 ? 'eureka' : 'shrug';
    koko.state.expr = 'surprised'; koko.state.lf = lf;
    koko.state.gaze = [0.82, 0.96, -0.95];

    burstCfg = { frame: 565, origin: [0.82, 1.15, -0.85] };

    camera.fov = lerp(42, 36, smoothstep(u));
    camera.updateProjectionMatrix();
    const shake = Math.sin(seconds * 28) * (u < 0.35 ? 0.05 : 0.015);
    camera.position.set(shake, lerp(1.55, 1.42, u), lerp(5.75, 4.9, smoothstep(u)));
    camera.lookAt(0.05, 1.25, -0.2);

  } else if (f < 1136) {
    // =========================================================================
    // SCENE 4 (0:28.25–0:37.85): SUNNY CAMPUS STREET SPRINT!
    // =========================================================================
    setActiveSet('street');
    setMood('daylight');
    sky.update(seconds);
    streetTrees.forEach(t => t.update(seconds));

    const lf = f - 848;
    const u = lf / 288;

    const kokoX = lerp(-2.1, 2.0, u);
    koko.state.p = [kokoX, 0, 0.45];
    prof.state.p = [0, -50, 0];
    koko.state.view = 'side'; koko.state.dir = 1;
    koko.state.act = 'walk';
    koko.state.expr = 'worried'; koko.state.lf = Math.round(lf * 1.8);
    koko.state.gaze = [kokoX + 2.0, 1.3, 0.45];

    marco.state.p = [0.35, 0, -1.05];
    marco.state.view = 'front'; marco.state.dir = 1;
    marco.state.act = u < 0.5 ? 'wave' : 'point';
    marco.state.expr = 'surprised'; marco.state.lf = lf;
    marco.state.gaze = [kokoX, 1.3, 0.45];

    flowCfg = { frame: 852, end: 1132, origin: [kokoX - 0.5, 1.1, 0.45] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-1.2, 1.2, u), 1.58, 6.2);
    camera.lookAt(lerp(-0.8, 1.0, u), 1.22, -0.1);

  } else {
    // =========================================================================
    // SCENE 5 (0:37.85–0:45.00): BRIGHT COMPUTER LAB — SUBMITTED AT 7:59:58 AM!
    // =========================================================================
    setActiveSet('lab');
    setMood('grand-interior');

    const lf = f - 1136;
    const u = lf / 214;
    const isSubmitted = f >= 1254;

    labScreenMat.color.set(isSubmitted ? '#10b981' : '#f59e0b');
    roomAccent.color.set(isSubmitted ? '#10b981' : '#f59e0b');
    roomAccent.intensity = isSubmitted ? 2.8 : 1.6;

    successRings.forEach(({ ring, mat, i }) => {
      ring.visible = isSubmitted;
      if (isSubmitted) {
        const ph = ((seconds * 1.35 + i * 0.33) % 1);
        ring.scale.setScalar(0.6 + ph * 1.3);
        mat.opacity = (1 - ph) * 0.85;
      }
    });

    koko.state.p = [0.0, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = !isSubmitted ? 'present' : (u < 0.72 ? 'proud' : 'cheer');
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    prof.state.p = [-0.95, 0, 0.15];
    prof.state.view = 'front'; prof.state.dir = 1;
    prof.state.act = isSubmitted ? 'proud' : 'cross';
    prof.state.expr = isSubmitted ? 'proud' : 'neutral'; prof.state.lf = lf;
    prof.state.gaze = [0.0, 1.35, 0.35];

    marco.state.p = [0.95, 0, 0.15];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = isSubmitted ? 'cheer' : 'wave';
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.35, 0.35];

    burstCfg = { frame: 1256, origin: [0.0, 1.7, 0.0] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.25, 0.0, smoothstep(u)), lerp(1.52, 1.68, u), lerp(5.75, 6.4, u));
    camera.lookAt(0.0, 1.28, 0.0);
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
    if (f >= 285 && f <= 551) mode = 'gold';
    else if (f >= 552 && f <= 847) mode = 'alert';
    else if (f >= 1136 && f <= 1289) mode = 'accent';
    else if (f >= 1290) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
