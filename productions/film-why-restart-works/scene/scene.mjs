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
const camera = new THREE.PerspectiveCamera(39, width / height, 0.04, 180);

const lights = addStyxLighting(scene);
lights.sun.castShadow = true;
lights.sun.shadow.mapSize.set(1024, 1024);
lights.sun.shadow.normalBias = 0.02;

const accentLight = new THREE.PointLight('#38bdf8', 0, 20);
accentLight.position.set(0, 2.3, 0.6);
scene.add(accentLight);

const sky = createSkyDome(scene, { radius: 95, cloudCount: 14, birdCount: 6 });

function mkBox(w, h, d, color, roughness = 0.72, metalness = 0.08) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addDetailedBuilding(parent, x, z, w, h, d, wallColor, awningColor, windowColor = '#bae6fd') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const body = mkBox(w, h, d, wallColor, 0.82);
  body.position.y = h / 2;
  g.add(body);
  const cornice = mkBox(w + 0.18, 0.18, d + 0.18, '#64748b', 0.7);
  cornice.position.y = h + 0.09;
  g.add(cornice);
  const storefront = mkBox(w * 0.84, 1.75, 0.08, '#334155', 0.55);
  storefront.position.set(0, 0.95, d / 2 + 0.02);
  g.add(storefront);
  const shopGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.74, 1.45),
    new THREE.MeshStandardMaterial({ color: windowColor, roughness: 0.2, metalness: 0.35 })
  );
  shopGlass.position.set(0, 0.95, d / 2 + 0.07);
  g.add(shopGlass);
  const awning = mkBox(w * 0.88, 0.14, 0.65, awningColor, 0.65);
  awning.position.set(0, 2.02, d / 2 + 0.3);
  awning.rotation.x = 0.24;
  g.add(awning);
  const cols = Math.max(2, Math.floor(w / 1.05));
  const rows = Math.max(1, Math.floor((h - 2.3) / 1.15));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = -((cols - 1) * 0.88) / 2 + c * 0.88;
      const wy = 2.85 + r * 1.18;
      if (wy < h - 0.4) {
        const frame = mkBox(0.58, 0.74, 0.07, '#334155', 0.5);
        frame.position.set(wx, wy, d / 2 + 0.025);
        g.add(frame);
        const glass = new THREE.Mesh(
          new THREE.PlaneGeometry(0.46, 0.62),
          new THREE.MeshStandardMaterial({ color: windowColor, roughness: 0.18, metalness: 0.42 })
        );
        glass.position.set(wx, wy, d / 2 + 0.065);
        g.add(glass);
      }
    }
  }
  parent.add(g);
}

// ============================================================================
// SET 1: SUNNY CAMPUS BOULEVARD (Scene 1 — "Hey guys! Welcome back sa Tech with Koko!")
// ============================================================================
const boulevardGroup = new THREE.Group();
scene.add(boulevardGroup);

const lawn = new THREE.Mesh(
  new THREE.PlaneGeometry(55, 55),
  new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.94 })
);
lawn.rotation.x = -Math.PI / 2;
lawn.receiveShadow = true;
boulevardGroup.add(lawn);

const walkway = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 4.6),
  new THREE.MeshStandardMaterial({ color: '#d8d2c5', roughness: 0.86 })
);
walkway.rotation.x = -Math.PI / 2;
walkway.position.set(0, 0.015, 0.2);
walkway.receiveShadow = true;
boulevardGroup.add(walkway);

addDetailedBuilding(boulevardGroup, -5.0, -9.0, 4.0, 6.2, 3.0, '#e7d7c1', '#dc2626', '#bae6fd');
addDetailedBuilding(boulevardGroup, -0.2, -9.4, 4.4, 7.0, 3.0, '#f1f5f9', '#0284c7', '#e0f2fe');
addDetailedBuilding(boulevardGroup, 4.8, -9.0, 4.0, 5.8, 3.0, '#fde68a', '#16a34a', '#bae6fd');

const bTrees = [
  createSwayingTree(boulevardGroup, -2.65, -2.8, { scale: 1.18, seed: 1 }),
  createSwayingTree(boulevardGroup, 2.75, -3.0, { scale: 1.24, seed: 4 })
];
createDecorativeFence(boulevardGroup, -3.4, -2.25, 4.2, 0);
createDecorativeFence(boulevardGroup, 3.4, -2.25, 4.2, 0);
createParkBench(boulevardGroup, -1.75, -1.55, 0.18);
createVintageBicycle(boulevardGroup, 1.95, -1.55, -0.35, '#2563eb');
const bPots = [
  createFlowerpot(boulevardGroup, -1.15, -2.1, { scale: 1.05, flowerHex: '#e11d48', seed: 2 }),
  createFlowerpot(boulevardGroup, 1.15, -2.1, { scale: 1.05, flowerHex: '#f59e0b', seed: 5 })
];

// ============================================================================
// SET 2 & 3: INSIDE THE LAPTOP RAM CHAMBER (Scene 2 Cluttered -> Scene 3 Fresh Reboot)
// ============================================================================
const ramGroup = new THREE.Group();
scene.add(ramGroup);

const pcbFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: '#0f2922', roughness: 0.4, metalness: 0.35 })
);
pcbFloor.rotation.x = -Math.PI / 2;
pcbFloor.receiveShadow = true;
ramGroup.add(pcbFloor);

// Golden circuit board traces on floor
for (const tx of [-1.4, -0.7, 0.7, 1.4]) {
  const trace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.06, 16),
    new THREE.MeshBasicMaterial({ color: '#eab308' })
  );
  trace.rotation.x = -Math.PI / 2;
  trace.position.set(tx, 0.012, -3.5);
  ramGroup.add(trace);
}

// 4 Towering RAM Modules in background
const ramBarMats = [];
for (let i = 0; i < 4; i++) {
  const rx = -1.65 + i * 1.1;
  const stick = mkBox(0.72, 3.1, 0.28, '#1e293b', 0.35, 0.65);
  stick.position.set(rx, 1.55, -2.4);
  ramGroup.add(stick);
  const ledMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const ledStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 2.65), ledMat);
  ledStrip.position.set(rx, 1.55, -2.25);
  ramGroup.add(ledStrip);
  ramBarMats.push(ledMat);
}

// Floating tangled "Stuck Process / Memory Leak" red-orange cubes (Scene 2)
const stuckCubes = [];
for (let i = 0; i < 14; i++) {
  const c = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.26, 0.26),
    new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? '#ef4444' : '#f97316',
      emissive: i % 2 === 0 ? '#991b1b' : '#9a3412',
      emissiveIntensity: 0.6,
      roughness: 0.3
    })
  );
  c.position.set(
    -1.6 + (i % 5) * 0.8,
    0.7 + Math.floor(i / 5) * 0.72,
    -1.2 - (i % 3) * 0.35
  );
  ramGroup.add(c);
  stuckCubes.push({ c, baseY: c.position.y, seed: i * 1.7 });
}

// Clean glowing emerald reboot rings (Scene 3)
const cleanRings = [];
for (let i = 0; i < 3; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 36), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.08, 0.25);
  ring.visible = false;
  ramGroup.add(ring);
  cleanRings.push({ ring, mat, i });
}

// ============================================================================
// SET 4: GOLDEN-HOUR CAFÉ PLAZA FINALE (Scene 4 — Subscribe CTA!)
// ============================================================================
const cafeGroup = new THREE.Group();
scene.add(cafeGroup);

const cobble = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 45),
  new THREE.MeshStandardMaterial({ color: '#c8beae', roughness: 0.88 })
);
cobble.rotation.x = -Math.PI / 2;
cobble.receiveShadow = true;
cafeGroup.add(cobble);

addDetailedBuilding(cafeGroup, -3.6, -5.8, 4.2, 5.6, 2.8, '#f3e5ab', '#b91c1c', '#fef08a');
addDetailedBuilding(cafeGroup, 1.6, -6.1, 4.5, 6.2, 2.8, '#e7d7c1', '#0f766e', '#fde68a');

const cafeTrees = [
  createSwayingTree(cafeGroup, -2.85, -2.5, { scale: 1.22, seed: 2 }),
  createSwayingTree(cafeGroup, 2.85, -2.6, { scale: 1.26, seed: 6 })
];
const cafePots = [
  createFlowerpot(cafeGroup, -1.65, -1.6, { scale: 1.1, flowerHex: '#e11d48', seed: 1 }),
  createFlowerpot(cafeGroup, 1.75, -1.6, { scale: 1.1, flowerHex: '#f97316', seed: 3 })
];
createVintageBicycle(cafeGroup, -2.35, -0.95, 0.42, '#0f766e');

const tablePed = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.22, 0.78, 14),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.6 })
);
tablePed.position.set(0.05, 0.39, -0.45);
cafeGroup.add(tablePed);
const tableTop = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.46, 0.05, 24),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 })
);
tableTop.position.set(0.05, 0.8, -0.45);
cafeGroup.add(tableTop);
for (const cx of [-0.12, 0.22]) {
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.1, 14),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 })
  );
  cup.position.set(cx, 0.875, -0.45);
  cafeGroup.add(cup);
}
const cafeSteam1 = createSteamWisps(cafeGroup, -0.12, 0.94, -0.45, 1);
const cafeSteam2 = createSteamWisps(cafeGroup, 0.22, 0.94, -0.45, 4);

// ============================================================================
// CAST & ACTORS
// ============================================================================
const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);

const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'wave', expr: 'happy', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [1.0, 0, 0], act: 'shrug', expr: 'worried', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function setActiveSet(name) {
  boulevardGroup.visible = name === 'boulevard';
  ramGroup.visible = name === 'ram';
  cafeGroup.visible = name === 'cafe';
  sky.root.visible = name === 'boulevard' || name === 'cafe';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'ram-dark') {
    scene.background = new THREE.Color('#090d16');
    scene.fog = new THREE.FogExp2('#090d16', 0.032);
    lights.sun.color.set('#e2e8f0');
    lights.sun.intensity = 1.65;
    lights.sky.color.set('#38bdf8');
    lights.sky.groundColor.set('#0f172a');
    lights.sky.intensity = 1.1;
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
  accentLight.intensity = 0;

  if (f < 230) {
    // =========================================================================
    // SCENE 1 (0:00–0:07.65): SUNNY CAMPUS BOULEVARD — "Welcome back sa Tech with Koko!"
    // =========================================================================
    setActiveSet('boulevard');
    setMood('daylight');
    sky.update(seconds);
    bTrees.forEach(t => t.update(seconds));
    bPots.forEach(p => p.update(seconds));

    const u = f / 230;
    koko.state.p = [-0.52, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.45 ? 'wave' : 'talk';
    koko.state.expr = 'happy'; koko.state.lf = f;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.64, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'shrug' : 'think';
    marco.state.expr = 'worried'; marco.state.lf = f;
    marco.state.gaze = [-0.52, 1.35, 0.35];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.35, 0.05, smoothstep(u)), 1.56, lerp(6.15, 5.7, u));
    camera.lookAt(0.05, 1.26, -0.2);

  } else if (f < 489) {
    // =========================================================================
    // SCENE 2 (0:07.65–0:16.30): CLUTTERED RAM CHAMBER — Stuck Apps & Memory Leaks!
    // =========================================================================
    setActiveSet('ram');
    setMood('ram-dark');
    accentLight.color.set('#ef4444');
    accentLight.intensity = 2.8;

    const lf = f - 230;
    const u = lf / 259;
    const flash = Math.sin(seconds * 12) > 0;
    ramBarMats.forEach(m => m.color.set(flash ? '#ef4444' : '#f97316'));
    stuckCubes.forEach(({ c, baseY, seed }) => {
      c.visible = true;
      c.rotation.x = seconds * 2.5 + seed;
      c.rotation.y = seconds * 3.1 + seed;
      c.position.y = baseY + Math.sin(seconds * 5 + seed) * 0.14;
    });
    cleanRings.forEach(({ ring }) => { ring.visible = false; });

    koko.state.p = [0.0, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'point' : 'shrug';
    koko.state.expr = 'worried'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    marco.state.p = [0, -50, 0];

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.28, 0.28, smoothstep(u)), lerp(1.52, 1.66, u), lerp(6.0, 5.45, u));
    camera.lookAt(0.0, 1.32, -0.8);

  } else if (f < 805) {
    // =========================================================================
    // SCENE 3 (0:16.30–0:26.85): CLEAN REBOOT CHAMBER — Fresh Start!
    // =========================================================================
    setActiveSet('ram');
    setMood('ram-dark');
    accentLight.color.set('#10b981');
    accentLight.intensity = 3.0;

    const lf = f - 489;
    const u = lf / 316;
    ramBarMats.forEach(m => m.color.set('#10b981'));
    stuckCubes.forEach(({ c }) => { c.visible = false; });
    cleanRings.forEach(({ ring, mat, i }) => {
      ring.visible = true;
      const ph = ((seconds * 1.35 + i * 0.33) % 1);
      ring.scale.setScalar(0.6 + ph * 2.4);
      mat.opacity = (1 - ph) * 0.85;
    });

    koko.state.p = [0.0, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.45 ? 'eureka' : 'proud';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    marco.state.p = [0, -50, 0];

    burstCfg = { frame: 498, origin: [0.0, 1.85, -0.5] };
    flowCfg = { frame: 502, end: 798, origin: [0.0, 1.3, -1.5] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.2, 0.2, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.85, lerp(1.55, 1.7, u), Math.cos(angle) * 5.85);
    camera.lookAt(0.0, 1.3, -0.6);

  } else {
    // =========================================================================
    // SCENE 4 (0:26.85–0:37.00): GOLDEN-HOUR CAFÉ PLAZA FINALE — Subscribe CTA!
    // =========================================================================
    setActiveSet('cafe');
    setMood('golden-dream');
    sky.update(seconds);
    cafeTrees.forEach(t => t.update(seconds));
    cafePots.forEach(p => p.update(seconds));
    cafeSteam1.update(seconds);
    cafeSteam2.update(seconds);

    const lf = f - 805;
    const u = lf / 305;

    koko.state.p = [-0.62, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.48 ? 'proud' : 'cheer';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.68, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.48 ? 'bounce' : 'wave';
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.35, 2.5];

    burstCfg = { frame: 1030, origin: [0.0, 1.85, 0.2] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.18, 0.0, smoothstep(u)), lerp(1.52, 1.66, u), lerp(5.75, 6.25, u));
    camera.lookAt(0.03, 1.26, -0.15);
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
    if (f >= 230 && f <= 488) mode = 'alert';
    else if (f >= 489 && f <= 804) mode = 'accent';
    else if (f >= 927) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
