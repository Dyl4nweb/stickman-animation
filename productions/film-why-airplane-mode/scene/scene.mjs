import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import {
  applyEnvironmentLighting,
  createSkyDome,
  createFlowerpot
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

const sky = createSkyDome(scene, { radius: 95, cloudCount: 14, birdCount: 5 });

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
// SET 1: REALISTIC AIRPORT DEPARTURE GATE (Scene 1 Daylight + Scene 4 Sunset)
// ============================================================================
const airportGroup = new THREE.Group();
scene.add(airportGroup);

// Polished terminal terrazzo floor
const termFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(28, 12),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.15 })
);
termFloor.rotation.x = -Math.PI / 2;
termFloor.position.set(0, 0, 0.5);
termFloor.receiveShadow = true;
airportGroup.add(termFloor);

// Exterior Tarmac & Runway beyond glass curtain wall
const tarmac = new THREE.Mesh(
  new THREE.PlaneGeometry(70, 45),
  new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 })
);
tarmac.rotation.x = -Math.PI / 2;
tarmac.position.set(0, -0.05, -24);
tarmac.receiveShadow = true;
airportGroup.add(tarmac);

// Floor-to-ceiling glass terminal window mullions
const sillBeam = mkBox(26, 0.32, 0.25, '#334155', 0.45, 0.55);
sillBeam.position.set(0, 0.16, -2.55);
airportGroup.add(sillBeam);
const headerBeam = mkBox(26, 0.36, 0.32, '#1e293b', 0.45, 0.55);
headerBeam.position.set(0, 4.65, -2.55);
airportGroup.add(headerBeam);
for (let mx = -6; mx <= 6; mx += 2.0) {
  const mullion = mkBox(0.12, 4.5, 0.18, '#334155', 0.4, 0.65);
  mullion.position.set(mx, 2.4, -2.55);
  airportGroup.add(mullion);
}
const glassWall = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 4.3),
  new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.5 })
);
glassWall.position.set(0, 2.4, -2.55);
airportGroup.add(glassWall);

// Realistic 3D Commercial Airliner parked outside on the tarmac!
const jetGroup = new THREE.Group();
jetGroup.position.set(0.4, 1.45, -10.5);
jetGroup.rotation.y = 0.24;
airportGroup.add(jetGroup);

const fuselage = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 0.95, 9.5, 24),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.35 })
);
fuselage.rotation.z = Math.PI / 2;
jetGroup.add(fuselage);

const noseCone = new THREE.Mesh(
  new THREE.SphereGeometry(0.95, 20, 20),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.35 })
);
noseCone.scale.set(1.5, 1, 1);
noseCone.position.set(-4.75, 0, 0);
jetGroup.add(noseCone);

const tailFin = mkBox(1.85, 2.5, 0.18, '#0284c7', 0.35, 0.3);
tailFin.position.set(4.1, 1.65, 0);
tailFin.rotation.z = -0.32;
jetGroup.add(tailFin);

const wingL = mkBox(2.2, 0.14, 7.5, '#e2e8f0', 0.35, 0.45);
wingL.position.set(-0.4, -0.25, 0);
jetGroup.add(wingL);

for (const ez of [-2.0, 2.0]) {
  const engine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.38, 1.4, 16),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.5 })
  );
  engine.rotation.z = Math.PI / 2;
  engine.position.set(-0.9, -0.58, ez);
  jetGroup.add(engine);
}

// Blue Gate A12 Boarding Counter & Rolling Suitcases
const gateDesk = mkBox(1.65, 1.05, 0.65, '#1e3a8a', 0.45, 0.25);
gateDesk.position.set(-1.65, 0.525, -1.55);
airportGroup.add(gateDesk);
const gateSign = mkBox(1.4, 0.42, 0.08, '#0284c7', 0.35);
gateSign.position.set(-1.65, 2.75, -1.75);
airportGroup.add(gateSign);

// Rolling Suitcases
const suitcase1 = mkBox(0.36, 0.54, 0.22, '#dc2626', 0.4, 0.2);
suitcase1.position.set(1.38, 0.27, -0.35);
airportGroup.add(suitcase1);
const handle1 = mkBox(0.18, 0.32, 0.03, '#334155', 0.4, 0.6);
handle1.position.set(1.38, 0.68, -0.42);
airportGroup.add(handle1);

const suitcase2 = mkBox(0.34, 0.48, 0.2, '#0284c7', 0.4, 0.2);
suitcase2.position.set(-1.35, 0.24, -0.25);
airportGroup.add(suitcase2);

const gatePots = [
  createFlowerpot(airportGroup, 1.85, -1.85, { scale: 1.05, flowerHex: '#f59e0b', seed: 1 }),
  createFlowerpot(airportGroup, -2.65, -1.85, { scale: 1.05, flowerHex: '#10b981', seed: 3 })
];

// ============================================================================
// SET 2: REALISTIC AIRPLANE CABIN INTERIOR (Scene 2 — In-Flight!)
// ============================================================================
const cabinGroup = new THREE.Group();
scene.add(cabinGroup);

const cabinFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(5.2, 22),
  new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.85 })
);
cabinFloor.rotation.x = -Math.PI / 2;
cabinFloor.position.set(0, 0, -4);
cabinFloor.receiveShadow = true;
cabinGroup.add(cabinFloor);

// Glowing aisle strips
for (const ax of [-0.62, 0.62]) {
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.05, 18),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(ax, 0.012, -4);
  cabinGroup.add(strip);
}

// Cabin side walls, overhead bins, oval windows & blue passenger seats
for (const side of [-1, 1]) {
  const wall = mkBox(0.18, 3.6, 20, '#f1f5f9', 0.55);
  wall.position.set(side * 2.25, 1.8, -4);
  cabinGroup.add(wall);

  const bin = mkBox(0.75, 0.62, 18, '#e2e8f0', 0.45);
  bin.position.set(side * 1.72, 2.85, -4);
  cabinGroup.add(bin);

  // Glowing oval cabin windows
  for (let wz = 0.5; wz >= -11.5; wz -= 1.8) {
    const win = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 18),
      new THREE.MeshBasicMaterial({ color: '#7dd3fc' })
    );
    win.scale.set(0.78, 1.22, 1);
    win.position.set(side * 2.15, 1.65, wz);
    win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    cabinGroup.add(win);
  }

  // Rows of blue airline seats
  for (let sz = -1.2; sz >= -10.2; sz -= 1.8) {
    const seatBack = mkBox(0.95, 1.18, 0.18, '#1d4ed8', 0.7);
    seatBack.position.set(side * 1.35, 0.85, sz);
    cabinGroup.add(seatBack);
    const headrest = mkBox(0.85, 0.24, 0.2, '#f8fafc', 0.8);
    headrest.position.set(side * 1.35, 1.32, sz + 0.03);
    cabinGroup.add(headrest);
    const cushion = mkBox(0.95, 0.18, 0.55, '#1e40af', 0.75);
    cushion.position.set(side * 1.35, 0.42, sz + 0.25);
    cabinGroup.add(cushion);
  }
}

const cabinCeiling = mkBox(4.8, 0.2, 20, '#f8fafc', 0.6);
cabinCeiling.position.set(0, 3.45, -4);
cabinGroup.add(cabinCeiling);

// Animated Red/Amber Radio Signal Waves pulsing from Marco's phone in cabin!
const phoneWaves = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 32), mat);
  ring.position.set(0.55, 1.25, 0.35);
  cabinGroup.add(ring);
  phoneWaves.push({ ring, mat, i });
}

// ============================================================================
// SET 3: REALISTIC AIRPLANE COCKPIT (Scene 3 — Pilot Radio Static & Avionics)
// ============================================================================
const cockpitGroup = new THREE.Group();
scene.add(cockpitGroup);

const ckFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 10),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 })
);
ckFloor.rotation.x = -Math.PI / 2;
cockpitGroup.add(ckFloor);

// Cockpit Glareshield & Instrument Panel
const dashBase = mkBox(3.8, 1.1, 1.15, '#0f172a', 0.45, 0.45);
dashBase.position.set(0, 0.55, -1.65);
cockpitGroup.add(dashBase);
const glareShield = mkBox(4.0, 0.16, 1.32, '#1e293b', 0.5, 0.35);
glareShield.position.set(0, 1.14, -1.65);
cockpitGroup.add(glareShield);

// 4 Glowing Avionics / Radar Screens
const avionicsMats = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#10b981' });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), mat);
  scr.position.set(-1.12 + i * 0.75, 0.82, -1.06);
  cockpitGroup.add(scr);
  avionicsMats.push(mat);
}

// Windshield Pillars framing the sky & clouds outside!
for (const px of [-1.75, 0.0, 1.75]) {
  const pillar = mkBox(0.16, 2.8, 0.22, '#0f172a', 0.45, 0.5);
  pillar.position.set(px, 2.45, -1.85);
  pillar.rotation.x = 0.22;
  cockpitGroup.add(pillar);
}
const overheadPanel = mkBox(4.0, 0.45, 1.6, '#1e293b', 0.5, 0.4);
overheadPanel.position.set(0, 3.65, -1.25);
cockpitGroup.add(overheadPanel);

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
  airportGroup.visible = name === 'airport';
  cabinGroup.visible = name === 'cabin';
  cockpitGroup.visible = name === 'cockpit';
  sky.root.visible = name === 'airport' || name === 'cockpit';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'cabin-light') {
    scene.background = new THREE.Color('#0f172a');
    scene.fog = new THREE.FogExp2('#0f172a', 0.015);
    lights.sun.color.set('#fff7ed');
    lights.sun.intensity = 2.0;
    lights.sky.color.set('#e0f2fe');
    lights.sky.groundColor.set('#334155');
    lights.sky.intensity = 1.3;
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

  if (f < 322) {
    // =========================================================================
    // SCENE 1 (0:00–0:10.75): AIRPORT DEPARTURE GATE — Welcome back sa Tech with Koko!
    // =========================================================================
    setActiveSet('airport');
    setMood('daylight');
    sky.update(seconds);
    gatePots.forEach(p => p.update(seconds));

    const u = f / 322;
    koko.state.p = [-0.54, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.48 ? 'wave' : 'talk';
    koko.state.expr = 'happy'; koko.state.lf = f;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.62, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'think' : 'shrug';
    marco.state.expr = 'worried'; marco.state.lf = f;
    marco.state.gaze = [-0.54, 1.35, 0.35];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.35, 0.05, smoothstep(u)), 1.56, lerp(6.15, 5.7, u));
    camera.lookAt(0.04, 1.28, -0.35);

  } else if (f < 672) {
    // =========================================================================
    // SCENE 2 (0:10.75–0:22.40): AIRPLANE CABIN IN-FLIGHT — Max-Power Signal Search!
    // =========================================================================
    setActiveSet('cabin');
    setMood('cabin-light');
    accentLight.color.set('#f97316');
    accentLight.intensity = 2.4;

    const lf = f - 322;
    const u = lf / 350;

    phoneWaves.forEach(({ ring, mat, i }) => {
      const ph = ((seconds * 1.6 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 3.2);
      mat.opacity = (1 - ph) * 0.85;
    });

    koko.state.p = [-0.48, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'point' : 'talk';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.55, 1.35, 0.45];

    marco.state.p = [0.55, 0, 0.45];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'shrug' : 'think';
    marco.state.expr = 'surprised'; marco.state.lf = lf;
    marco.state.gaze = [-0.48, 1.35, 0.45];

    flowCfg = { frame: 330, end: 662, origin: [0.55, 1.25, 0.35] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.2, 0.2, smoothstep(u)), 1.56, lerp(6.0, 5.4, u));
    camera.lookAt(0.04, 1.3, -0.6);

  } else if (f < 965) {
    // =========================================================================
    // SCENE 3 (0:22.40–0:32.18): AIRPLANE COCKPIT — Pilot Headset Static & Battery Drain!
    // =========================================================================
    setActiveSet('cockpit');
    setMood('daylight');
    sky.update(seconds);

    const lf = f - 672;
    const u = lf / 293;
    const staticBuzz = Math.sin(seconds * 18) > 0;
    accentLight.color.set(staticBuzz ? '#ef4444' : '#38bdf8');
    accentLight.intensity = 2.6;
    avionicsMats.forEach((m, idx) => {
      m.color.set(staticBuzz && idx % 2 === 0 ? '#ef4444' : '#10b981');
    });

    koko.state.p = [0.0, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.48 ? 'eureka' : 'present';
    koko.state.expr = u < 0.48 ? 'surprised' : 'proud';
    koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    marco.state.p = [0, -50, 0];

    burstCfg = { frame: 685, origin: [0.0, 1.1, -1.0] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.18, 0.18, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.75, lerp(1.56, 1.68, u), Math.cos(angle) * 5.75);
    camera.lookAt(0.0, 1.32, -0.6);

  } else {
    // =========================================================================
    // SCENE 4 (0:32.18–0:42.00): GOLDEN-HOUR AIRPORT TERMINAL FINALE — Subscribe CTA!
    // =========================================================================
    setActiveSet('airport');
    setMood('golden-dream');
    sky.update(seconds);
    gatePots.forEach(p => p.update(seconds));

    const lf = f - 965;
    const u = lf / 295;

    koko.state.p = [-0.54, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.48 ? 'proud' : 'cheer';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.62, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.48 ? 'bounce' : 'wave';
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.35, 2.5];

    burstCfg = { frame: 1175, origin: [0.0, 1.85, 0.2] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.18, 0.0, smoothstep(u)), lerp(1.52, 1.68, u), lerp(5.75, 6.25, u));
    camera.lookAt(0.04, 1.28, -0.35);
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
    if (f >= 322 && f <= 671) mode = 'gold';
    else if (f >= 672 && f <= 964) mode = 'alert';
    else if (f >= 1086) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
