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
  createFlowerpot
} from '/styx/environment.mjs';
import {
  putProp,
  createPbrTextures,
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

const labLampLight = new THREE.PointLight('#d8eaff', 0, 14);
labLampLight.position.set(-0.9, 2.2, -1.2);
scene.add(labLampLight);

const pbr = createPbrTextures();
const sky = createSkyDome(scene);

// Helper: neighborhood Sari-Sari Store / Kanto Sign texture
function createKantoSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("KANTO CORNER STORE", 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: Realistic 55" AI Assistant Studio Display for Scene 2 Tech Studio
function createAiMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 640, 384);

  ctx.fillStyle = '#151e30';
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 17px "Segoe UI", sans-serif';
  ctx.fillText('AI ASSISTANT TELEMETRY  ·  WHY EVERYONE USES AI', 22, 28);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.arc(606, 22, 7, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.fillRect(24, 62, 268, 296);
  ctx.strokeStyle = '#26334a';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 62, 268, 296);

  ctx.fillStyle = '#2563eb';
  ctx.fillRect(86, 84, 188, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillText('Explain coding & essay', 98, 111);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(40, 144, 210, 118);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillText('AI · 0.4 sec response', 52, 168);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(52, 182, 178, 8);
  ctx.fillRect(52, 200, 152, 8);
  ctx.fillRect(52, 218, 168, 8);
  ctx.fillRect(52, 236, 120, 8);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(40, 304, 234, 36);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 304, 234, 36);
  ctx.fillStyle = '#64748b';
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText('Ask anything 24/7...', 54, 326);

  const drawCard = (y, label, val, valColor, pct) => {
    ctx.fillStyle = '#151e30';
    ctx.fillRect(314, y, 302, 84);
    ctx.strokeStyle = '#27354d';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(314, y, 302, 84);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(label, 330, y + 26);
    ctx.fillStyle = valColor;
    ctx.font = 'bold 25px "Segoe UI", sans-serif';
    ctx.fillText(val, 330, y + 58);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(330, y + 68, 268, 8);
    ctx.fillStyle = valColor;
    ctx.fillRect(330, y + 68, Math.round(268 * pct), 8);
  };

  drawCard(64, 'RESPONSE SPEED', 'INSTANT  ·  0.4s', '#38bdf8', 0.96);
  drawCard(166, 'AVAILABILITY', '24/7  ALWAYS ON', '#34d399', 1.0);
  drawCard(268, 'PRODUCTIVITY BOOST', 'PERSONAL GENIUS', '#fbbf24', 0.92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SET 1 & 3: REALISTIC OUTDOOR BARANGAY KANTO (Sunny Morning & Golden Sunset!)
// ============================================================================
const kantoGroup = new THREE.Group();
scene.add(kantoGroup);

// Concrete sidewalk where Koko & Ate Joy stand (y = 0, zero sunken feet!)
const sidewalk = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 6.2),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, roughness: 0.82 })
);
sidewalk.rotation.x = -Math.PI / 2;
sidewalk.position.set(0, 0, -1.6);
sidewalk.receiveShadow = true;
kantoGroup.add(sidewalk);

// Curb edge + asphalt street in foreground
const curb = new THREE.Mesh(
  new THREE.BoxGeometry(24, 0.08, 0.16),
  new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 })
);
curb.position.set(0, -0.04, 1.52);
kantoGroup.add(curb);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(28, 12),
  new THREE.MeshStandardMaterial({ map: pbr.asphalt, roughness: 0.9 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, -0.08, 7.4);
road.receiveShadow = true;
kantoGroup.add(road);

// Subtle dashed road center lines
for (let i = -3; i <= 3; i++) {
  const dash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.12),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 })
  );
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(i * 2.1, -0.075, 2.9);
  kantoGroup.add(dash);
}

// Authentic Kanto Sari-Sari Store / Corner Facade in background (z = -3.4)
const storeWall = new THREE.Mesh(
  new THREE.BoxGeometry(3.8, 3.3, 1.8),
  new THREE.MeshStandardMaterial({ map: pbr.plaster, color: '#e8dfd1', roughness: 0.88 })
);
storeWall.position.set(-0.65, 1.65, -4.1);
storeWall.castShadow = true;
storeWall.receiveShadow = true;
kantoGroup.add(storeWall);

// Store counter window + warm interior depth
const windowRecess = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 1.05, 0.14),
  new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 0.85 })
);
windowRecess.position.set(-0.65, 1.48, -3.18);
kantoGroup.add(windowRecess);

const counterLedge = new THREE.Mesh(
  new THREE.BoxGeometry(1.92, 0.10, 0.36),
  new THREE.MeshStandardMaterial({ color: '#8a6544', roughness: 0.68 })
);
counterLedge.position.set(-0.65, 0.94, -3.08);
counterLedge.castShadow = true;
kantoGroup.add(counterLedge);

// Striped kanto awning
for (let i = 0; i < 6; i++) {
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.05, 0.95),
    new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#b91c1c' : '#f8fafc', roughness: 0.72 })
  );
  stripe.position.set(-1.70 + i * 0.42, 2.26, -2.85);
  stripe.rotation.x = 0.24;
  stripe.castShadow = true;
  kantoGroup.add(stripe);
}

// Kanto store signboard
const signBoard = new THREE.Mesh(
  new THREE.BoxGeometry(2.35, 0.56, 0.08),
  new THREE.MeshStandardMaterial({ map: createKantoSignTexture(), roughness: 0.55 })
);
signBoard.position.set(-0.65, 2.74, -3.15);
kantoGroup.add(signBoard);

// Street lamppost on the right corner
const lampPole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.075, 4.2, 12),
  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.7 })
);
lampPole.position.set(2.25, 2.1, -2.5);
lampPole.castShadow = true;
kantoGroup.add(lampPole);

const lampHead = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.10, 0.22),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 })
);
lampHead.position.set(2.05, 4.15, -2.5);
kantoGroup.add(lampHead);

// Natural outdoor neighborhood props (trees, fence, park bench, vintage bike, flowerpots!)
const tree1 = createSwayingTree(kantoGroup, 2.65, -3.8, { scale: 1.15 });
const tree2 = createSwayingTree(kantoGroup, -3.35, -4.1, { scale: 1.05 });
createDecorativeFence(kantoGroup, 2.8, -3.2, 3.2, 0);
createParkBench(kantoGroup, 1.55, -1.95, -0.25);
createVintageBicycle(kantoGroup, -2.05, -1.75, 0.45, '#2563eb');
createFlowerpot(kantoGroup, 0.78, -2.85, { scale: 1.05 });

// ============================================================================
// SET 2: REALISTIC MODERN AI TECH STUDIO (Scene 2 — 7.50–17.50s)
// ============================================================================
const labGroup = new THREE.Group();
scene.add(labGroup);

const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, roughness: 0.56, metalness: 0.08 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.receiveShadow = true;
labGroup.add(labFloor);

const labBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, color: '#64748b', roughness: 0.88 })
);
labBackWall.position.set(0, 3.5, -3.1);
labBackWall.receiveShadow = true;
labGroup.add(labBackWall);

const slatBacking = new THREE.Mesh(
  new THREE.BoxGeometry(2.6, 4.4, 0.04),
  new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.9 })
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

const monHousing = new THREE.Mesh(
  new THREE.BoxGeometry(1.92, 1.14, 0.06),
  new THREE.MeshStandardMaterial({ color: '#11161f', roughness: 0.32, metalness: 0.72 })
);
monHousing.position.set(0, 2.08, -2.95);
monHousing.castShadow = true;
labGroup.add(monHousing);

const monScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(1.82, 1.04),
  new THREE.MeshBasicMaterial({ map: createAiMonitorTexture() })
);
monScreen.position.set(0, 2.08, -2.915);
labGroup.add(monScreen);

const ledStrip = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 0.018, 0.02),
  new THREE.MeshBasicMaterial({ color: '#38bdf8' })
);
ledStrip.position.set(0, 1.49, -2.97);
labGroup.add(ledStrip);

await Promise.all([
  putProp(labGroup, 'kenney', 'desk', 0.0, -1.85, 0, { scale: 1.45 }),
  putProp(labGroup, 'kenney', 'chairDesk', 1.15, -1.45, -0.45, { scale: 1.25 }),
  putProp(labGroup, 'kenney', 'lampRoundTable', -0.95, -1.85, 0.3, { scale: 1.25, y: 0.88 }),
  putProp(labGroup, 'kenney', 'speaker', 0.92, -1.92, -0.25, { scale: 1.2, y: 0.88 }),
  putProp(labGroup, 'kenney', 'bookcaseOpen', -1.85, -2.45, 0.15, { scale: 1.35 }),
  putProp(labGroup, 'kenney', 'pottedPlant', 1.85, -2.15, 0, { scale: 1.35 })
]);

// ============================================================================
// CAST, POST & CINEMA CAMERA DIRECTOR (Koko + Ate Joy at the Kanto!)
// ============================================================================
const [cast, plan, lipsync] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json()),
  fetch('./lipsync.json').then(r => r.ok ? r.json() : null).catch(() => null)
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const jordanId = defineStyxCharacter(cast.jordan.id, cast.jordan);

const koko = createStyxActor(scene, { who: kokoId, p: [-1.6, 0, 0.35], act: 'realWalk', expr: 'happy', lf: 0 });
const jordan = createStyxActor(scene, { who: jordanId, p: [0.58, 0, 0.35], act: 'holdPhone', expr: 'happy', lf: 0 });

// Realistic beveled titanium smartphone facing JORDAN (facing: 'user')
const jordanPhone = equipProp(jordan, 'rightHand', createHeldPhone({
  bodyColor: '#4b525e',
  backColor: '#2d333d',
  screenColor: '#38bdf8',
  charging: false
}), {
  facing: 'user',
  offset: [0.02, 0.03, 0.16],
  rot: [0.18, 0.10, 0]
});

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);
const cam = createCameraDirector(camera, post);

function setActiveSet(name) {
  const isOutdoor = name === 'kanto';
  kantoGroup.visible = isOutdoor;
  sky.root.visible = isOutdoor;
  labGroup.visible = name === 'lab';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'ai-studio') {
    scene.background = new THREE.Color('#202a38');
    scene.fog = new THREE.FogExp2('#202a38', 0.022);
    lights.sun.color.set('#e8f2ff');
    lights.sun.intensity = 1.65;
    lights.sky.color.set('#b8d4f0');
    lights.sky.groundColor.set('#283240');
    lights.sky.intensity = 1.15;
  } else {
    applyEnvironmentLighting(scene, lights, preset, sky);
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
  else if (mode === 'cyan') fill = '#38bdf8';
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

  tree1.update(seconds);
  tree2.update(seconds);
  sky.update(seconds, f < 225 || f >= 610);

  // Expressive mouth animation: audio lipsync.json if present, else procedural talk on active speaker!
  const jordanSpeaking = f >= 610 && f <= 715;
  if (lipsync?.visemes) {
    const audioVis = lipsync.visemes[f] || 'M';
    koko.state.talk = false;
    jordan.state.talk = false;
    koko.state.vis = jordanSpeaking ? 'M' : audioVis;
    jordan.state.vis = jordanSpeaking ? audioVis : 'M';
  } else {
    koko.state.vis = undefined;
    jordan.state.vis = undefined;
    koko.state.talk = !jordanSpeaking && f < 890;
    jordan.state.talk = jordanSpeaking;
  }

  if (f < 225) {
    // =========================================================================
    // SCENE 1 (0.00–7.50s): SUNNY BARANGAY KANTO — Koko Walks In + Jordan on Phone!
    // =========================================================================
    setActiveSet('kanto');
    setMood('daylight');
    const u = f / 225;

    cam.setDOF({ enabled: true, focus: 5.7, aperture: 0.0085 });
    cam.heroPushIn([-0.22, 1.48, 6.25], [0.06, 1.54, 5.65], [0.05, 1.18, 0.25], u, { fov: 39, handheldT: seconds });

    walkAlong(koko, [-1.65, 0, 0.35], [-0.52, 0, 0.35], Math.min(1, f / 54), {
      arriveAct: f < 90 ? 'wave' : 'point',
      arriveExpr: 'happy',
      walkExpr: 'happy',
      strideMeters: 0.85
    });
    koko.state.lf = f;
    koko.state.gaze = f < 90 ? [0, 1.3, 2.5] : [0.58, 1.3, 0.35];

    jordan.state.p = [0.58, 0, 0.35]; jordan.state.view = 'front'; jordan.state.dir = -1;
    jordan.state.act = 'holdPhone';
    jordan.state.expr = f < 140 ? 'happy' : 'surprised'; jordan.state.lf = f;
    jordan.state.gaze = [0.58, 0.85, 0.52];
    jordanPhone.wrapper.visible = true;

  } else if (f < 610) {
    // =========================================================================
    // SCENE 2 (7.50–20.33s): MODERN AI TECH STUDIO — Optical Vertigo Dolly-Zoom!
    // =========================================================================
    setActiveSet('lab');
    setMood('ai-studio');
    labLampLight.intensity = 2.2;

    const lf = f - 225;
    const u = lf / 385;

    cam.setDOF({ enabled: true, focus: 5.5, aperture: 0.0085 });
    cam.dollyZoom([0.0, 1.5, 5.25], [0.0, 1.24, 0.35], u, { fovFrom: 41, fovTo: 33, dutchTilt: 0.015, handheldT: seconds });

    koko.state.p = [0.0, 0, 0.35]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 430 ? 'present' : 'eureka';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.3, 2.5];
    jordan.state.p = [0, -50, 0];
    jordanPhone.wrapper.visible = false;

  } else {
    // =========================================================================
    // SCENE 3 (20.33–30.00s): GOLDEN-HOUR BARANGAY KANTO FINALE + SUBSCRIBE CTA!
    // =========================================================================
    setActiveSet('kanto');
    setMood('golden-dream');
    const lf = f - 610;

    cam.setDOF({ enabled: true, focus: 5.7, aperture: 0.008 });
    if (f < 716) {
      cam.orbit([0.04, 1.18, 0.25], 6.0, 1.48, 1.56, -0.12, 0.08, lf / 106, { fov: 39, handheldT: seconds });
    } else {
      cam.snapZoom([0.06, 1.54, 5.95], [0.04, 1.18, 0.35], (f - 716) / 184, { fovFrom: 39, fovTo: 35, punchStart: 0.62, punchDur: 0.24, roll: 0, handheldT: seconds });
    }

    koko.state.p = [-0.52, 0, 0.35]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 716 ? 'talk' : (f < 834 ? 'present' : 'cheer');
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = f < 716 ? [0.58, 1.25, 0.35] : [0.0, 1.3, 2.5];

    jordan.state.p = [0.58, 0, 0.35]; jordan.state.view = 'front'; jordan.state.dir = -1;
    jordan.state.act = f < 716 ? 'holdPhone' : (f < 834 ? 'talk' : 'cheer');
    jordan.state.expr = f < 716 ? 'surprised' : 'happy'; jordan.state.lf = lf;
    jordan.state.gaze = f < 716 ? [0.58, 0.85, 0.52] : [0.0, 1.3, 2.5];
    jordanPhone.wrapper.visible = f < 716;

    burstCfg = { frame: 836, origin: [0.0, 1.85, 0.25] };
  }

  effects.update(f, {
    ...(burstCfg ? { burst: burstCfg } : {})
  });
  post.render(seconds);

  compCtx.drawImage(renderer.domElement, 0, 0, width, height);
  const cap = (plan.tracks?.captions || []).find(c => f >= c.start && f <= c.end);
  if (cap) {
    let mode = 'normal';
    if (f >= 225 && f <= 609) mode = 'cyan';
    else if (f >= 610 && f <= 833) mode = 'accent';
    else if (f >= 834) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  if (f >= 825) {
    drawSubscribeButtonCTA(compCtx, width, height, (f - 825) / 75, { yRatio: 0.82 });
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
