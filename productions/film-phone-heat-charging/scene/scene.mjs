import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import { applyEnvironmentLighting } from '/styx/environment.mjs';
import {
  putProp,
  createPbrTextures,
  createFlatRug,
  createSunShafts,
  createCameraDirector,
  createHeldPhone,
  equipProp,
  walkAlong,
  drawSubscribeButtonCTA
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

const labLampLight = new THREE.PointLight('#ffcf99', 0, 14);
labLampLight.position.set(-0.9, 2.2, -1.2);
scene.add(labLampLight);

const pbr = createPbrTextures();

// Helper: tasteful minimalist wall artwork texture (replaces empty white placeholder frame)
function createWallArtTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 220);
  sky.addColorStop(0, '#c8d6e5');
  sky.addColorStop(0.65, '#e8dfd1');
  sky.addColorStop(1, '#e6c5a3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 320);

  // Soft sun disc
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath(); ctx.arc(365, 96, 32, 0, Math.PI * 2); ctx.fill();

  // Layered muted mountain ridges
  ctx.fillStyle = '#8b9bab';
  ctx.beginPath();
  ctx.moveTo(0, 235); ctx.lineTo(135, 145); ctx.lineTo(270, 200); ctx.lineTo(410, 152); ctx.lineTo(512, 210);
  ctx.lineTo(512, 320); ctx.lineTo(0, 320); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#5c6b78';
  ctx.beginPath();
  ctx.moveTo(0, 265); ctx.lineTo(190, 185); ctx.lineTo(340, 238); ctx.lineTo(512, 192);
  ctx.lineTo(512, 320); ctx.lineTo(0, 320); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#3d4954';
  ctx.fillRect(0, 278, 512, 42);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: realistic FLIR-style smartphone thermal diagnostic display texture for Scene 2 lab monitor
function createThermalMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1118';
  ctx.fillRect(0, 0, 640, 384);

  // Top diagnostic header bar
  ctx.fillStyle = '#161e2b';
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 17px "Segoe UI", sans-serif';
  ctx.fillText('THERMAL DIAGNOSTICS  ·  LI-ION BATTERY STRESS TEST', 22, 28);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(606, 22, 7, 0, Math.PI * 2); ctx.fill();

  // Left panel: realistic thermal camera scan of smartphone silhouette
  ctx.fillStyle = '#111622';
  ctx.fillRect(24, 62, 268, 296);
  ctx.strokeStyle = '#2a3548';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 62, 268, 296);

  // Phone outline inside thermal camera viewport
  const px = 98, py = 84, pw = 120, ph = 248;
  const heatGrad = ctx.createRadialGradient(px + pw * 0.5, py + ph * 0.48, 12, px + pw * 0.5, py + ph * 0.5, 118);
  heatGrad.addColorStop(0, '#fff7ad');
  heatGrad.addColorStop(0.28, '#f97316');
  heatGrad.addColorStop(0.58, '#dc2626');
  heatGrad.addColorStop(0.82, '#6d28d9');
  heatGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = heatGrad;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);

  // Crosshair on hotspot
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px + pw / 2 - 14, py + ph * 0.45); ctx.lineTo(px + pw / 2 + 14, py + ph * 0.45);
  ctx.moveTo(px + pw / 2, py + ph * 0.45 - 14); ctx.lineTo(px + pw / 2, py + ph * 0.45 + 14);
  ctx.stroke();

  // Right panel: realistic engineering telemetry metrics
  const drawCard = (y, label, val, valColor, pct) => {
    ctx.fillStyle = '#151c27';
    ctx.fillRect(314, y, 302, 84);
    ctx.strokeStyle = '#273244';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(314, y, 302, 84);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(label, 330, y + 26);
    ctx.fillStyle = valColor;
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.fillText(val, 330, y + 58);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(330, y + 68, 268, 8);
    ctx.fillStyle = valColor;
    ctx.fillRect(330, y + 68, Math.round(268 * pct), 8);
  };

  drawCard(64, 'BATTERY CELL TEMP (FAST CHARGE)', '48.4 °C  HIGH', '#f97316', 0.88);
  drawCard(166, 'CPU / GPU THERMAL LOAD', '96%  THROTTLING', '#ef4444', 0.96);
  drawCard(268, 'EST. BATTERY HEALTH WEAR', 'ACCELERATED', '#fbbf24', 0.78);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SET 1: REALISTIC ARCHITECTURAL LIVING ROOM (Scene 1 — Zero Sunken Feet!)
// ============================================================================
const livingGroup = new THREE.Group();
scene.add(livingGroup);

const lrFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.woodFloor, roughness: 0.65, metalness: 0.04 })
);
lrFloor.rotation.x = -Math.PI / 2;
lrFloor.receiveShadow = true;
livingGroup.add(lrFloor);

const lrBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.plaster, roughness: 0.9 })
);
lrBackWall.position.set(0, 3.5, -3.1);
lrBackWall.receiveShadow = true;
livingGroup.add(lrBackWall);

// Baseboard trim along wall-floor joint for authentic architecture
const lrBaseboard = new THREE.Mesh(
  new THREE.BoxGeometry(18, 0.14, 0.04),
  new THREE.MeshStandardMaterial({ color: '#d6d0c4', roughness: 0.75 })
);
lrBaseboard.position.set(0, 0.07, -3.08);
livingGroup.add(lrBaseboard);

// Tasteful framed wall painting (replaces blank white placeholder box)
const artFrame = new THREE.Mesh(
  new THREE.BoxGeometry(1.72, 1.12, 0.05),
  new THREE.MeshStandardMaterial({ color: '#4a3a2d', roughness: 0.65 })
);
artFrame.position.set(0, 2.25, -3.06);
livingGroup.add(artFrame);
const artCanvas = new THREE.Mesh(
  new THREE.PlaneGeometry(1.56, 0.96),
  new THREE.MeshStandardMaterial({ map: createWallArtTexture(), roughness: 0.85 })
);
artCanvas.position.set(0, 2.25, -3.03);
livingGroup.add(artCanvas);

// Flat woven rug (0.008m thick) — stickman shoes rest 100% cleanly on top!
createFlatRug(livingGroup, 0.0, -0.55, 3.4, 2.3, pbr.wovenRug);

await Promise.all([
  putProp(livingGroup, 'kaykit', 'couch_pillows', 0.0, -2.05, 0, { scale: 1.25, tint: '#475569' }),
  putProp(livingGroup, 'kenney', 'tableCoffee', 0.0, -1.15, 0, { scale: 1.15 }),
  putProp(livingGroup, 'kenney', 'lampRoundFloor', -1.85, -2.15, 0, { scale: 1.35 }),
  putProp(livingGroup, 'kenney', 'pottedPlant', 1.85, -2.05, 0, { scale: 1.35 }),
  putProp(livingGroup, 'kaykit', 'shelf_B_small_decorated', -2.1, -2.7, 0.2, { scale: 1.2 })
]);
createSunShafts(livingGroup, { x: -1.1, y: 3.1, z: -1.8, color: '#fff1cc', opacity: 0.05, count: 3 });

// ============================================================================
// SET 2: REALISTIC TECH HARDWARE & THERMAL DIAGNOSTICS LAB (Scene 2!)
// ============================================================================
const labGroup = new THREE.Group();
scene.add(labGroup);

// Polished concrete workshop floor
const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, roughness: 0.58, metalness: 0.08 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.receiveShadow = true;
labGroup.add(labFloor);

// Architectural slate-gray concrete studio back wall (NO pitch-black void!)
const labBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, color: '#64748b', roughness: 0.88 })
);
labBackWall.position.set(0, 3.5, -3.1);
labBackWall.receiveShadow = true;
labGroup.add(labBackWall);

// Warm architectural oak acoustic wood slat feature wall behind the bench
const slatBacking = new THREE.Mesh(
  new THREE.BoxGeometry(2.6, 4.4, 0.04),
  new THREE.MeshStandardMaterial({ color: '#1e242c', roughness: 0.9 })
);
slatBacking.position.set(0, 2.2, -3.06);
labGroup.add(slatBacking);

const slatMat = new THREE.MeshStandardMaterial({ color: '#8a6544', roughness: 0.62 });
for (let i = -8; i <= 8; i++) {
  const slat = new THREE.Mesh(new THREE.BoxGeometry(0.085, 4.4, 0.06), slatMat);
  slat.position.set(i * 0.145, 2.2, -3.03);
  slat.castShadow = true;
  labGroup.add(slat);
}

// Realistic wall-mounted 55" Thermal Diagnostics Studio Monitor
const monHousing = new THREE.Mesh(
  new THREE.BoxGeometry(1.92, 1.14, 0.06),
  new THREE.MeshStandardMaterial({ color: '#11161f', roughness: 0.32, metalness: 0.72 })
);
monHousing.position.set(0, 2.08, -2.95);
monHousing.castShadow = true;
labGroup.add(monHousing);

const monScreenMat = new THREE.MeshBasicMaterial({ map: createThermalMonitorTexture() });
const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 1.04), monScreenMat);
monScreen.position.set(0, 2.08, -2.915);
labGroup.add(monScreen);

// Real 3D workbench furniture & lab props
await Promise.all([
  putProp(labGroup, 'kenney', 'desk', 0.0, -1.85, 0, { scale: 1.45 }),
  putProp(labGroup, 'kenney', 'chairDesk', 1.15, -1.45, -0.45, { scale: 1.25 }),
  putProp(labGroup, 'kenney', 'lampRoundTable', -0.95, -1.85, 0.3, { scale: 1.25, y: 0.88 }),
  putProp(labGroup, 'kenney', 'speaker', 0.92, -1.92, -0.25, { scale: 1.2, y: 0.88 }),
  putProp(labGroup, 'kenney', 'bookcaseOpen', -1.85, -2.45, 0.15, { scale: 1.35 }),
  putProp(labGroup, 'kenney', 'pottedPlant', 1.85, -2.15, 0, { scale: 1.35 })
]);

// Anti-static dark ESD silicone repair mat + open phone Li-Ion battery teardown on the workbench
const esdMat = new THREE.Mesh(
  new THREE.BoxGeometry(0.82, 0.012, 0.44),
  new THREE.MeshStandardMaterial({ color: '#2b4257', roughness: 0.82 })
);
esdMat.position.set(0.0, 0.89, -1.80);
labGroup.add(esdMat);

const benchPhoneChassis = new THREE.Mesh(
  new THREE.BoxGeometry(0.16, 0.018, 0.28),
  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.3, metalness: 0.82 })
);
benchPhoneChassis.position.set(-0.14, 0.905, -1.80);
labGroup.add(benchPhoneChassis);

const benchBatteryMat = new THREE.MeshStandardMaterial({
  color: '#1e242c',
  roughness: 0.45,
  metalness: 0.35,
  emissive: new THREE.Color('#c2410c'),
  emissiveIntensity: 0.18
});
const benchBattery = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.20), benchBatteryMat);
benchBattery.position.set(0.14, 0.908, -1.80);
labGroup.add(benchBattery);

// Subtle warm LED strip under the monitor for realistic studio depth
const ledStrip = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 0.018, 0.02),
  new THREE.MeshBasicMaterial({ color: '#fb923c' })
);
ledStrip.position.set(0, 1.49, -2.97);
labGroup.add(ledStrip);

// ============================================================================
// SET 3: REALISTIC SUNLIT HOME STUDIO FINALE (Scene 3 — Phone Story Only!)
// ============================================================================
const studioGroup = new THREE.Group();
scene.add(studioGroup);

const stFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.woodFloor, roughness: 0.62, metalness: 0.04 })
);
stFloor.rotation.x = -Math.PI / 2;
stFloor.receiveShadow = true;
studioGroup.add(stFloor);

const stBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.brick, roughness: 0.88 })
);
stBackWall.position.set(0, 3.5, -3.1);
stBackWall.receiveShadow = true;
studioGroup.add(stBackWall);

createFlatRug(studioGroup, 0.0, -0.5, 3.4, 2.3, pbr.wovenRug);

await Promise.all([
  putProp(studioGroup, 'kenney', 'desk', -1.05, -1.85, 0, { scale: 1.35 }),
  putProp(studioGroup, 'kenney', 'chairDesk', -1.05, -1.25, 0.35, { scale: 1.3 }),
  putProp(studioGroup, 'kenney', 'lampRoundTable', -1.25, -1.85, 0.2, { scale: 1.2, y: 0.86 }),
  putProp(studioGroup, 'kenney', 'books', -0.78, -1.85, 0.1, { scale: 1.2, y: 0.86 }),
  putProp(studioGroup, 'kenney', 'bookcaseOpen', 1.45, -2.4, -0.15, { scale: 1.35 }),
  putProp(studioGroup, 'kenney', 'pottedPlant', 1.95, -1.55, 0, { scale: 1.35 }),
  putProp(studioGroup, 'kaykit', 'lamp_standing', -2.05, -2.1, 0, { scale: 1.3 })
]);
createSunShafts(studioGroup, { x: 1.1, y: 3.1, z: -1.8, color: '#fde8b8', opacity: 0.055, count: 3 });

// ============================================================================
// CAST, POST & CINEMA CAMERA DIRECTOR (Story-Relevant Phone Prop ONLY!)
// ============================================================================
const [cast, plan, lipsync] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json()),
  fetch('./lipsync.json').then(r => r.ok ? r.json() : null).catch(() => null)
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);

const koko = createStyxActor(scene, { who: kokoId, p: [-1.5, 0, 0.35], act: 'realWalk', expr: 'happy', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [0.58, 0, 0.35], act: 'holdPhone', expr: 'happy', lf: 0 });

// Realistic beveled titanium smartphone facing MARCO (facing: 'user' — screen faces Marco's eyes,
// so the camera naturally sees the realistic frosted titanium back & triple-camera island!)
const marcoPhone = equipProp(marco, 'rightHand', createHeldPhone({
  bodyColor: '#4b525e',
  backColor: '#2d333d',
  screenColor: '#f97316',
  charging: true
}), {
  facing: 'user',
  offset: [0.02, 0.03, 0.16],
  rot: [0.18, 0.10, 0]
});

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);
const cam = createCameraDirector(camera, post);

function setActiveSet(name) {
  livingGroup.visible = name === 'living';
  labGroup.visible = name === 'lab';
  studioGroup.visible = name === 'studio';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'tech-lab') {
    scene.background = new THREE.Color('#232c38');
    scene.fog = new THREE.FogExp2('#232c38', 0.022);
    lights.sun.color.set('#ffe4c4');
    lights.sun.intensity = 1.65;
    lights.sky.color.set('#b8cbe0');
    lights.sky.groundColor.set('#2c3440');
    lights.sky.intensity = 1.15;
  } else {
    applyEnvironmentLighting(scene, lights, preset);
  }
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
  else if (mode === 'alert') fill = '#ff5c5c';
  else if (mode === 'accent') fill = '#3effc8';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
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
  labLampLight.intensity = 0;

  // Audio-driven per-frame lip-sync: ONLY the active speaker's mouth animates in sync with the voiceover!
  const audioVis = lipsync?.visemes?.[f] || 'M';
  const marcoSpeaking = f >= 610 && f <= 740;
  koko.state.talk = false;
  marco.state.talk = false;
  koko.state.vis = marcoSpeaking ? 'M' : audioVis;
  marco.state.vis = marcoSpeaking ? audioVis : 'M';

  if (f < 225) {
    // =========================================================================
    // SCENE 1 (0.00–7.50s): REALISTIC LIVING ROOM — Koko Walks In + Marco Uses Phone!
    // =========================================================================
    setActiveSet('living');
    setMood('grand-interior');
    const u = f / 225;

    cam.setDOF({ enabled: true, focus: 5.7, aperture: 0.0085 });
    cam.heroPushIn([-0.22, 1.48, 6.25], [0.06, 1.54, 5.65], [0.05, 1.18, 0.25], u, { fov: 39, handheldT: seconds });

    walkAlong(koko, [-1.65, 0, 0.35], [-0.52, 0, 0.35], Math.min(1, f / 56), {
      arriveAct: f < 91 ? 'wave' : 'point',
      arriveExpr: 'happy',
      walkExpr: 'happy',
      strideMeters: 0.85
    });
    koko.state.lf = f;
    koko.state.gaze = f < 91 ? [0, 1.3, 2.5] : [0.58, 1.3, 0.35];

    marco.state.p = [0.58, 0, 0.35]; marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = 'holdPhone';
    marco.state.expr = f < 135 ? 'happy' : 'worried'; marco.state.lf = f;
    marco.state.gaze = [0.58, 0.85, 0.52];
    marcoPhone.wrapper.visible = true;
    // Subtle realistic thermal warmth on phone back when overheating (no neon cartoon flash!)
    if (marcoPhone.prop.userData.backMat) {
      const heat = f >= 115 ? 0.14 + 0.06 * Math.sin(seconds * 6) : 0;
      marcoPhone.prop.userData.backMat.emissive.set('#9a3412');
      marcoPhone.prop.userData.backMat.emissiveIntensity = heat;
    }

  } else if (f < 610) {
    // =========================================================================
    // SCENE 2 (7.50–20.33s): REALISTIC TECH & THERMAL LAB — Optical Vertigo Dolly-Zoom!
    // =========================================================================
    setActiveSet('lab');
    setMood('tech-lab');
    labLampLight.intensity = 2.4;

    const lf = f - 225;
    const u = lf / 385;
    benchBatteryMat.emissiveIntensity = 0.18 + 0.12 * Math.sin(seconds * 5);

    cam.setDOF({ enabled: true, focus: 5.5, aperture: 0.0085 });
    cam.dollyZoom([0.0, 1.5, 5.25], [0.0, 1.24, 0.35], u, { fovFrom: 41, fovTo: 33, dutchTilt: 0.015, handheldT: seconds });

    koko.state.p = [0.0, 0, 0.35]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 423 ? 'point' : 'talk';
    koko.state.expr = f < 423 ? 'worried' : 'neutral'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.3, 2.5];
    marco.state.p = [0, -50, 0];
    marcoPhone.wrapper.visible = false;

  } else {
    // =========================================================================
    // SCENE 3 (20.33–30.00s): SUNLIT HOME STUDIO FINALE — Phone Story Only + CTA!
    // =========================================================================
    setActiveSet('studio');
    setMood('golden-dream');
    const lf = f - 610;
    const u = lf / 290;

    cam.setDOF({ enabled: true, focus: 5.7, aperture: 0.008 });
    if (f < 741) {
      cam.orbit([0.04, 1.18, 0.25], 6.0, 1.48, 1.56, -0.12, 0.08, lf / 131, { fov: 39, handheldT: seconds });
    } else {
      cam.snapZoom([0.06, 1.54, 5.95], [0.04, 1.18, 0.35], (f - 741) / 159, { fovFrom: 39, fovTo: 35, punchStart: 0.58, punchDur: 0.25, roll: 0, handheldT: seconds });
    }

    // Koko listens to Marco (610-740), gives battery tip (741-838), cheers on Subscribe CTA (839-900)
    koko.state.p = [-0.52, 0, 0.35]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 741 ? 'talk' : (f < 839 ? 'present' : 'cheer');
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = f < 741 ? [0.58, 1.25, 0.35] : [0.0, 1.3, 2.5];

    // Marco reacts checking his realistic phone (610-740), nods during tip (741-838), cheers on CTA (839-900)
    marco.state.p = [0.58, 0, 0.35]; marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = f < 741 ? 'holdPhone' : (f < 839 ? 'talk' : 'cheer');
    marco.state.expr = f < 741 ? 'surprised' : 'happy'; marco.state.lf = lf;
    marco.state.gaze = f < 741 ? [0.58, 0.85, 0.52] : [0.0, 1.3, 2.5];
    marcoPhone.wrapper.visible = f < 741;
    if (marcoPhone.prop.userData.backMat) {
      marcoPhone.prop.userData.backMat.emissiveIntensity = 0;
    }

    burstCfg = { frame: 840, origin: [0.0, 1.85, 0.25] };
  }

  effects.update(f, {
    ...(burstCfg ? { burst: burstCfg } : {})
  });
  post.render(seconds);

  compCtx.drawImage(renderer.domElement, 0, 0, width, height);
  const cap = (plan.tracks?.captions || []).find(c => f >= c.start && f <= c.end);
  if (cap) {
    let mode = 'normal';
    if (f >= 225 && f <= 609) mode = 'alert';
    else if (f >= 610 && f <= 838) mode = 'accent';
    else if (f >= 839) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  if (f >= 825) {
    drawSubscribeButtonCTA(compCtx, width, height, (f - 825) / 75, { yRatio: 0.82 });
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
