import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import {
  applyEnvironmentLighting,
  createSkyDome,
  createSwayingTree,
  createVintageBicycle,
  createFlowerpot
} from '/styx/environment.mjs';
import {
  putProp,
  createPbrTextures,
  createFlatRug,
  createSunShafts,
  createCameraDirector,
  createHeldPhone,
  createHeldLaptop,
  equipProp,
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
const camera = new THREE.PerspectiveCamera(40, width / height, 0.04, 150);

const lights = addStyxLighting(scene);
lights.sun.castShadow = true;
lights.sun.shadow.mapSize.set(1024, 1024);
lights.sun.shadow.normalBias = 0.02;

const labLampLight = new THREE.PointLight('#d8eaff', 0, 14);
labLampLight.position.set(-0.9, 2.2, -1.2);
scene.add(labLampLight);

const pbr = createPbrTextures();
const sky = createSkyDome(scene);

// Helper: School Gate Archway Signboard texture
function createSchoolGateSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 38px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MAIN CAMPUS GATE', 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: Realistic 55" Airplane Mode Tech Display for Scene 2 Computer Lab
function createAirplaneModeMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 640, 384);

  ctx.fillStyle = '#151e30';
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 17px "Segoe UI", sans-serif';
  ctx.fillText('SYSTEM SETTINGS  ·  AIRPLANE MODE EXPLAINED', 22, 28);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(606, 22, 7, 0, Math.PI * 2); ctx.fill();

  // Left panel: Airplane Mode Toggle Card
  ctx.fillStyle = '#111827';
  ctx.fillRect(24, 62, 268, 296);
  ctx.strokeStyle = '#26334a';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 62, 268, 296);

  // Orange Airplane Mode badge
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(158, 152, 54, 0, Math.PI * 2); ctx.fill();
  // Clean airplane silhouette inside badge
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(150, 114, 16, 76);
  ctx.fillRect(118, 144, 80, 16);
  ctx.fillRect(138, 174, 40, 10);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AIRPLANE MODE: ON', 158, 246);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.fillText('All wireless radios disabled', 158, 276);
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('ANTI-GRAVITY: 0%', 158, 322);
  ctx.textAlign = 'left';

  // Right panel: Radio status cards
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

  drawCard(64, 'WI-FI & BLUETOOTH RADIOS', 'DISABLED  (OFF)', '#f59e0b', 0.12);
  drawCard(166, 'BATTERY POWER SAVED', 'HIGH EFFICIENCY', '#34d399', 0.90);
  drawCard(268, 'FLYING / ANTI-GRAVITY', 'NOT INCLUDED!', '#ef4444', 0.04);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SET 1 & 3: REALISTIC SCHOOL ESKINITA (Narrow Alley Leading to School Gate!)
// ============================================================================
const eskinitaGroup = new THREE.Group();
scene.add(eskinitaGroup);

// Concrete alleyway ground (y = 0, zero sunken feet!)
const alleyFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 22),
  new THREE.MeshStandardMaterial({ map: pbr.concrete, roughness: 0.84 })
);
alleyFloor.rotation.x = -Math.PI / 2;
alleyFloor.position.set(0, 0, -2.0);
alleyFloor.receiveShadow = true;
eskinitaGroup.add(alleyFloor);

// Left brick eskinita wall (x = -2.35)
const leftAlleyWall = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 3.2, 14),
  new THREE.MeshStandardMaterial({ map: pbr.brick, roughness: 0.88 })
);
leftAlleyWall.position.set(-2.35, 1.6, -2.5);
leftAlleyWall.castShadow = true;
leftAlleyWall.receiveShadow = true;
eskinitaGroup.add(leftAlleyWall);

// Right warm plaster eskinita wall (x = +2.35)
const rightAlleyWall = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 3.0, 14),
  new THREE.MeshStandardMaterial({ map: pbr.plaster, color: '#e6dfd3', roughness: 0.88 })
);
rightAlleyWall.position.set(2.35, 1.5, -2.5);
rightAlleyWall.castShadow = true;
rightAlleyWall.receiveShadow = true;
eskinitaGroup.add(rightAlleyWall);

// School Gate Archway at the end of the eskinita (z = -4.2)
const pillarMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 });
for (const px of [-1.55, 1.55]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.5, 0.45), pillarMat);
  pillar.position.set(px, 1.75, -4.2);
  pillar.castShadow = true;
  eskinitaGroup.add(pillar);
}

// Archway beam + BARANGAY HIGH SCHOOL signboard
const archBeam = new THREE.Mesh(
  new THREE.BoxGeometry(3.6, 0.72, 0.36),
  new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.65 })
);
archBeam.position.set(0, 3.35, -4.2);
eskinitaGroup.add(archBeam);

const schoolSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.15, 0.62),
  new THREE.MeshStandardMaterial({ map: createSchoolGateSignTexture(), roughness: 0.55 })
);
schoolSign.position.set(0, 3.35, -4.01);
eskinitaGroup.add(schoolSign);

// Open wrought-iron school gate bars flanking the entrance
const barMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.7 });
for (let i = 0; i < 4; i++) {
  const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 8), barMat);
  barL.position.set(-1.22 + i * 0.14, 1.15, -4.2);
  eskinitaGroup.add(barL);
  const barR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 8), barMat);
  barR.position.set(1.22 - i * 0.14, 1.15, -4.2);
  eskinitaGroup.add(barR);
}

// School yard trees peeking behind gate + alleyway bike & flowerpots
const tree1 = createSwayingTree(eskinitaGroup, -1.65, -6.2, { scale: 1.25 });
const tree2 = createSwayingTree(eskinitaGroup, 1.75, -6.5, { scale: 1.2 });
createVintageBicycle(eskinitaGroup, -1.75, -2.35, 1.42, '#dc2626');
createFlowerpot(eskinitaGroup, 1.85, -2.4, { scale: 1.0 });

// Marco's riding bicycle + backpack in the eskinita!
const marcoBike = createVintageBicycle(eskinitaGroup, 1.65, 0.28, Math.PI, '#2563eb');
const marcoBag = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.34, 0.14),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 })
);
marcoBag.castShadow = true;
marcoBag.layers.set(3);
eskinitaGroup.add(marcoBag);

// Dropped 3D smartphone prop in the eskinita (flies out when Marco brakes!)
const droppedPhone = createHeldPhone({ bodyColor: '#4b525e', backColor: '#2d333d', screenColor: '#38bdf8', charging: false });
droppedPhone.scale.setScalar(1.35);
droppedPhone.visible = false;
eskinitaGroup.add(droppedPhone);

// ============================================================================
// SET 2: KOKO'S COZY REALISTIC STUDENT BEDROOM (Scene 2 — 9.0–21.8s)
// ============================================================================
const labGroup = new THREE.Group();
scene.add(labGroup);

const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ map: pbr.woodFloor, roughness: 0.60, metalness: 0.04 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.receiveShadow = true;
labGroup.add(labFloor);

// Cozy two-tone modern bedroom wall (warm cream plaster upper + muted slate-gray wainscoting lower)
const labBackWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ map: pbr.plaster, color: '#ebe6dc', roughness: 0.9 })
);
labBackWall.position.set(0, 3.5, -3.1);
labBackWall.receiveShadow = true;
labGroup.add(labBackWall);

const wainscot = new THREE.Mesh(
  new THREE.BoxGeometry(18, 1.05, 0.03),
  new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.82 })
);
wainscot.position.set(0, 0.525, -3.085);
labGroup.add(wainscot);

const chairRail = new THREE.Mesh(
  new THREE.BoxGeometry(18, 0.055, 0.05),
  new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.72 })
);
chairRail.position.set(0, 1.06, -3.07);
labGroup.add(chairRail);

const bedBaseboard = new THREE.Mesh(
  new THREE.BoxGeometry(18, 0.12, 0.045),
  new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.72 })
);
bedBaseboard.position.set(0, 0.06, -3.07);
labGroup.add(bedBaseboard);

// Subtle sunlit bedroom window on the left wall area
const winFrame = new THREE.Mesh(
  new THREE.BoxGeometry(1.10, 1.32, 0.05),
  new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.7 })
);
winFrame.position.set(-1.35, 2.08, -3.06);
labGroup.add(winFrame);
const winGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(0.96, 1.18),
  new THREE.MeshBasicMaterial({ color: '#dbeafe' })
);
winGlass.position.set(-1.35, 2.08, -3.03);
labGroup.add(winGlass);
const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.22, 0.02), new THREE.MeshStandardMaterial({ color: '#f1ede4' }));
winMullionV.position.set(-1.35, 2.08, -3.02);
labGroup.add(winMullionV);
const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: '#f1ede4' }));
winMullionH.position.set(-1.35, 2.08, -3.02);
labGroup.add(winMullionH);

// Flat neutral bedroom rug (0.008m — zero sunken feet!)
createFlatRug(labGroup, 0.0, -0.45, 3.2, 2.2, pbr.wovenRug);

// Wall-mounted Airplane Mode Settings Display cleanly framed above Koko's study desk
const monHousing = new THREE.Mesh(
  new THREE.BoxGeometry(1.74, 1.04, 0.06),
  new THREE.MeshStandardMaterial({ color: '#181c24', roughness: 0.35, metalness: 0.65 })
);
monHousing.position.set(0.32, 2.12, -3.02);
monHousing.castShadow = true;
labGroup.add(monHousing);

const monScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(1.64, 0.94),
  new THREE.MeshBasicMaterial({ map: createAirplaneModeMonitorTexture() })
);
monScreen.position.set(0.32, 2.12, -2.985);
labGroup.add(monScreen);

const monGlowStrip = new THREE.Mesh(
  new THREE.BoxGeometry(1.62, 0.02, 0.02),
  new THREE.MeshBasicMaterial({ color: '#f59e0b' })
);
monGlowStrip.position.set(0.32, 1.58, -3.03);
labGroup.add(monGlowStrip);

// Place main bedroom furniture FIRST — matte-black desk & matte-black desk chair!
const [, deskObj] = await Promise.all([
  putProp(labGroup, 'kenney', 'bedSingle', -1.05, -2.15, 0, { scale: 1.35 }),
  putProp(labGroup, 'kenney', 'desk', 0.68, -2.15, 0, { scale: 1.35, tint: '#a47148' }),
  putProp(labGroup, 'kenney', 'chairDesk', 0.68, -1.48, 0.32, { scale: 1.25, tint: '#18181b' }),
  putProp(labGroup, 'kenney', 'bookcaseOpen', -2.05, -2.55, 0.12, { scale: 1.3 }),
  putProp(labGroup, 'kenney', 'pottedPlant', 1.72, -2.15, 0, { scale: 1.3 })
]);

// Measure EXACT desk bounding box (center X/Z + exact top Y) so laptop, lamp & books sit 100% centered & flush!
deskObj.updateMatrixWorld(true);
const deskBox = new THREE.Box3().setFromObject(deskObj);
const deskCenter = deskBox.getCenter(new THREE.Vector3());
const deskTopY = deskBox.max.y;

// Realistic beveled aluminum laptop resting squarely on the black desk!
const deskLaptop = createHeldLaptop({ bodyColor: '#cbd5e1', screenColor: '#0f172a', codeColor: '#38bdf8', webcamLed: true });
deskLaptop.scale.setScalar(1.08);
deskLaptop.position.set(deskCenter.x, deskTopY + 0.008, deskCenter.z);
deskLaptop.rotation.set(0, 0.06, 0);
labGroup.add(deskLaptop);

await Promise.all([
  putProp(labGroup, 'kenney', 'lampRoundTable', deskCenter.x + 0.40, deskCenter.z - 0.08, 0, { scale: 1.12, y: deskTopY }),
  putProp(labGroup, 'kenney', 'books', deskCenter.x - 0.36, deskCenter.z - 0.06, 0.15, { scale: 1.12, y: deskTopY })
]);

// Realistic 3D Basketball on Koko's bedroom floor beside the bed!
function createBasketballTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c85a17';
  ctx.fillRect(0, 0, 256, 128);
  // Subtle pebbled leather grain
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 420; i++) {
    ctx.fillRect((i * 37) % 256, (i * 53) % 128, 2, 2);
  }
  // Crisp black basketball rubber seams
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(256, 64); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(192, 0); ctx.lineTo(192, 128); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(128, 64, 48, 34, 0, 0, Math.PI * 2); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const basketball = new THREE.Mesh(
  new THREE.SphereGeometry(0.145, 24, 18),
  new THREE.MeshStandardMaterial({ map: createBasketballTexture(), roughness: 0.72, metalness: 0.04 })
);
basketball.position.set(-0.88, 0.145, -1.12);
basketball.rotation.set(0.4, 0.7, 0.25);
basketball.castShadow = true;
basketball.receiveShadow = true;
labGroup.add(basketball);

createSunShafts(labGroup, { x: -1.15, y: 2.8, z: -2.0, color: '#fff3d6', opacity: 0.055, count: 3 });

// ============================================================================
// CAST (4 Characters Cleanly Framed!)
// ============================================================================
const [cast, plan, lipsync] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json()),
  fetch('./lipsync.json').then(r => r.ok ? r.json() : null).catch(() => null)
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const orlanId = defineStyxCharacter(cast.orlan.id, cast.orlan);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);
const joyId = defineStyxCharacter(cast.joy.id, cast.joy);

const koko = createStyxActor(scene, { who: kokoId, p: [-1.45, 0, 0.35], act: 'realWalk', expr: 'happy', lf: 0 });
const mangOrlan = createStyxActor(scene, { who: orlanId, p: [-0.26, 0, 0.15], act: 'idle', expr: 'happy', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [0.34, 0, 0.25], act: 'idle', expr: 'happy', lf: 0 });
const ateJoy = createStyxActor(scene, { who: joyId, p: [0.92, 0, 0.35], act: 'idle', expr: 'happy', lf: 0 });

// Marco's held beveled smartphone (facing Marco: facing: 'user')
const marcoPhone = equipProp(marco, 'rightHand', createHeldPhone({
  bodyColor: '#4b525e',
  backColor: '#2d333d',
  screenColor: '#38bdf8',
  charging: false
}), {
  facing: 'user',
  offset: [0.02, 0.03, 0.16],
  rot: [0.18, 0.10, 0]
});
marcoPhone.wrapper.visible = false;

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);
const cam = createCameraDirector(camera, post);

function setActiveSet(name) {
  const isOutdoor = name === 'eskinita';
  eskinitaGroup.visible = isOutdoor;
  sky.root.visible = isOutdoor;
  labGroup.visible = name === 'lab';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'school-lab') {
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
  const fontSize = Math.round(width * 0.048);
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
  sky.update(seconds, f < 270 || f >= 655);

  // Active-speaker mouth animation (supports audio lipsync.json OR procedural talk!)
  const marcoSpeaking = f >= 184 && f <= 269;
  const orlanSpeaking = f >= 655 && f <= 759;
  const kokoSpeaking = !marcoSpeaking && !orlanSpeaking && f < 892;

  if (lipsync?.visemes) {
    const av = lipsync.visemes[f] || 'M';
    koko.state.talk = false; mangOrlan.state.talk = false; marco.state.talk = false; ateJoy.state.talk = false;
    koko.state.vis = kokoSpeaking ? av : 'M';
    mangOrlan.state.vis = orlanSpeaking ? av : 'M';
    marco.state.vis = marcoSpeaking ? av : 'M';
    ateJoy.state.vis = 'M';
  } else {
    koko.state.vis = undefined; mangOrlan.state.vis = undefined; marco.state.vis = undefined; ateJoy.state.vis = undefined;
    koko.state.talk = kokoSpeaking;
    mangOrlan.state.talk = orlanSpeaking;
    marco.state.talk = marcoSpeaking;
    ateJoy.state.talk = false;
  }

  if (f < 270) {
    // =========================================================================
    // SCENE 1 (0–9s): CAMPUS ESKINITA — Track Marco Biking FIRST, Then Reveal Group!
    // =========================================================================
    setActiveSet('eskinita');
    setMood('daylight');
    const u = f / 270;

    // Marco bikes clearly across the open center-right eskinita (0 -> 99), then brakes & phone flies out!
    marcoPhone.wrapper.visible = false;
    marcoBike.visible = true;

    if (f < 99) {
      // Dedicated smooth tracking shot following Marco biking toward campus gate!
      const rideU = Math.min(1, f / 92);
      const mx = 1.85 - rideU * 1.45; // clear, unmistakable 1.45m bike ride across frame!
      cam.setDOF({ enabled: true, focus: 5.2, aperture: 0.0075 });
      cam.applyLook(
        [mx + 0.18, 1.38, 5.25],
        [mx - 0.12, 1.05, 0.30],
        { fov: 39, handheldT: seconds, handheldAmt: 0.01 }
      );

      // Keep friends waiting slightly further left so Marco + Bike are the unmistakable hero!
      koko.state.p = [-1.45, 0, 0.25]; koko.state.view = 'front'; koko.state.dir = 1;
      koko.state.act = 'wave'; koko.state.expr = 'happy'; koko.state.lf = f;
      koko.state.gaze = [mx, 1.15, 0.35];

      mangOrlan.state.p = [-0.95, 0, 0.18]; mangOrlan.state.view = 'front'; mangOrlan.state.dir = 1;
      mangOrlan.state.act = 'idle'; mangOrlan.state.expr = 'happy'; mangOrlan.state.lf = f;
      mangOrlan.state.gaze = [mx, 1.15, 0.35];

      ateJoy.state.p = [-0.45, 0, 0.22]; ateJoy.state.view = 'front'; ateJoy.state.dir = 1;
      ateJoy.state.act = 'wave'; ateJoy.state.expr = 'happy'; ateJoy.state.lf = f;
      ateJoy.state.gaze = [mx, 1.15, 0.35];

      marco.state.p = [mx, 0.22, 0.38];
      marco.state.view = rideU < 0.92 ? 'side' : 'front';
      marco.state.dir = rideU < 0.92 ? -1 : 1;
      marco.state.act = rideU < 0.92 ? 'realWalk' : 'idle';
      marco.state.expr = 'happy'; marco.state.lf = f;
      marco.state.gaze = [-0.8, 1.15, 0.35];
      marcoBike.position.set(mx, 0, 0.30);
      marcoBike.rotation.y = Math.PI;
      marcoBag.visible = rideU < 0.92;
      marcoBag.position.set(mx + 0.18, 0.92, 0.24);
      droppedPhone.visible = false;
    } else {
      // Smooth pull-back to reveal all 4 friends reacting to the dropped phone!
      const revealU = Math.min(1, (f - 99) / 28);
      cam.setDOF({ enabled: true, focus: 6.4, aperture: 0.0075 });
      cam.heroPushIn([0.12, 1.48, 6.20], [0.02, 1.50, 6.55], [0.0, 1.15, 0.25], revealU, { fov: 40, handheldT: seconds });

      koko.state.p = [-0.95, 0, 0.25]; koko.state.view = 'front'; koko.state.dir = 1;
      koko.state.act = f < 184 ? 'eureka' : 'shrug';
      koko.state.expr = 'surprised'; koko.state.lf = f;
      koko.state.gaze = [0.45, 0.2, 0.86];

      mangOrlan.state.p = [-0.36, 0, 0.18]; mangOrlan.state.view = 'front'; mangOrlan.state.dir = 1;
      mangOrlan.state.act = 'point';
      mangOrlan.state.expr = 'surprised'; mangOrlan.state.lf = f;
      mangOrlan.state.gaze = [0.45, 0.25, 0.86];

      ateJoy.state.p = [0.24, 0, 0.22]; ateJoy.state.view = 'front'; ateJoy.state.dir = 1;
      ateJoy.state.act = f < 184 ? 'point' : 'talk';
      ateJoy.state.expr = 'surprised'; ateJoy.state.lf = f;
      ateJoy.state.gaze = [0.45, 0.25, 0.86];

      marco.state.p = [0.88, 0, 0.35]; marco.state.view = 'front'; marco.state.dir = 1;
      marco.state.act = f < 160 ? 'slump' : 'shrug';
      marco.state.expr = f < 184 ? 'surprised' : 'happy'; marco.state.lf = f;
      marco.state.gaze = f < 184 ? [0.45, 0.15, 0.86] : [-0.95, 1.25, 0.25];
      // Park bike cleanly against the right alley wall behind Marco (ZERO overlap with Ate Joy or Marco!)
      marcoBike.position.set(1.78, 0, -1.15);
      marcoBike.rotation.y = Math.PI / 2 - 0.12;
      marcoBag.visible = false;
      droppedPhone.visible = true;

      // Comedic "Airplane Mode" phone arc flying out onto the concrete floor!
      const dropU = Math.min(1, (f - 99) / 36);
      const arcY = 0.95 * (1 - dropU) + Math.sin(dropU * Math.PI) * 0.55;
      droppedPhone.position.set(0.84 - dropU * 0.39, Math.max(0.015, arcY), 0.40 + dropU * 0.46);
      droppedPhone.rotation.set(dropU < 1 ? dropU * 2.4 : Math.PI / 2, 0.3 + dropU * 1.6, dropU < 1 ? dropU * 1.1 : 0.2);
      if (f >= 133 && f <= 141) burstCfg = { frame: 135, origin: [0.45, 0.10, 0.86] };
    }

  } else if (f < 655) {
    // =========================================================================
    // SCENE 2 (9.00–21.83s): KOKO'S STUDENT BEDROOM — Optical Vertigo Dolly-Zoom!
    // =========================================================================
    setActiveSet('lab');
    setMood('grand-interior');
    labLampLight.intensity = 1.4;
    marcoPhone.wrapper.visible = false;
    droppedPhone.visible = false;

    const lf = f - 270;
    const u = lf / 385;

    cam.setDOF({ enabled: true, focus: 5.5, aperture: 0.0085 });
    cam.dollyZoom([0.0, 1.5, 5.25], [0.0, 1.24, 0.35], u, { fovFrom: 41, fovTo: 33, dutchTilt: 0.015, handheldT: seconds });

    koko.state.p = [0.0, 0, 0.35]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 483 ? 'present' : 'eureka';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.3, 2.5];

    mangOrlan.state.p = [0, -50, 0];
    marco.state.p = [0, -50, 0];
    ateJoy.state.p = [0, -50, 0];

  } else {
    // =========================================================================
    // SCENE 3 (21.83–30.00s): CAMPUS ESKINITA FINALE — All 4 Characters + Subscribe CTA!
    // =========================================================================
    setActiveSet('eskinita');
    setMood('golden-dream');
    droppedPhone.visible = false;
    marcoBike.visible = true;
    marcoBike.position.set(1.78, 0, -1.25);
    marcoBike.rotation.y = Math.PI / 2 - 0.12;
    marcoBag.visible = false;
    const lf = f - 655;

    cam.setDOF({ enabled: true, focus: 6.5, aperture: 0.0075 });
    if (f < 760) {
      cam.orbit([0.0, 1.16, 0.25], 6.55, 1.50, 1.55, -0.09, 0.07, lf / 105, { fov: 40, handheldT: seconds });
    } else {
      cam.snapZoom([0.02, 1.52, 6.45], [0.0, 1.16, 0.35], (f - 760) / 140, { fovFrom: 40, fovTo: 36, punchStart: 0.62, punchDur: 0.24, roll: 0, handheldT: seconds });
    }

    koko.state.p = [-0.95, 0, 0.28]; koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = f < 760 ? 'talk' : (f < 850 ? 'present' : 'cheer');
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = f < 760 ? [-0.34, 1.25, 0.22] : [0.0, 1.3, 2.5];

    mangOrlan.state.p = [-0.34, 0, 0.22]; mangOrlan.state.view = 'front'; mangOrlan.state.dir = 1;
    mangOrlan.state.act = f < 760 ? 'talk' : (f < 850 ? 'proud' : 'cheer');
    mangOrlan.state.expr = 'happy'; mangOrlan.state.lf = lf;
    mangOrlan.state.gaze = f < 760 ? [0.88, 1.25, 0.32] : [0.0, 1.3, 2.5];

    ateJoy.state.p = [0.26, 0, 0.24]; ateJoy.state.view = 'front'; ateJoy.state.dir = 1;
    ateJoy.state.act = f < 850 ? 'wave' : 'cheer';
    ateJoy.state.expr = 'happy'; ateJoy.state.lf = lf;
    ateJoy.state.gaze = [0.0, 1.3, 2.5];

    marco.state.p = [0.88, 0, 0.32]; marco.state.view = 'front'; marco.state.dir = 1;
    marco.state.act = f < 760 ? 'holdPhone' : (f < 850 ? 'talk' : 'cheer');
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = f < 760 ? [0.88, 0.85, 0.48] : [0.0, 1.3, 2.5];
    marcoPhone.wrapper.visible = f < 760;

    burstCfg = { frame: 852, origin: [0.0, 1.85, 0.25] };
  }

  effects.update(f, {
    ...(burstCfg ? { burst: burstCfg } : {})
  });
  post.render(seconds);

  compCtx.drawImage(renderer.domElement, 0, 0, width, height);
  const cap = (plan.tracks?.captions || []).find(c => f >= c.start && f <= c.end);
  if (cap) {
    let mode = 'normal';
    if (f >= 270 && f <= 654) mode = 'cyan';
    else if (f >= 655 && f <= 849) mode = 'accent';
    else if (f >= 850) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  if (f >= 828) {
    drawSubscribeButtonCTA(compCtx, width, height, (f - 828) / 72, { yRatio: 0.82 });
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
