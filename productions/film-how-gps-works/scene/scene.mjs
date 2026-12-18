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

const accentLight = new THREE.PointLight('#38bdf8', 0, 18);
accentLight.position.set(0, 2.2, 0.8);
scene.add(accentLight);

const sky = createSkyDome(scene, { radius: 95, cloudCount: 12, birdCount: 6 });

function mkBox(w, h, d, color, roughness = 0.72, metalness = 0.08) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBuilding(parent, x, z, w, h, d, wallColor, awningColor, windowColor = '#bae6fd') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const body = mkBox(w, h, d, wallColor, 0.82);
  body.position.y = h / 2;
  g.add(body);
  const roof = mkBox(w + 0.16, 0.16, d + 0.16, '#475569', 0.75);
  roof.position.y = h + 0.08;
  g.add(roof);
  // Awning
  const awning = mkBox(w * 0.82, 0.14, 0.55, awningColor, 0.65);
  awning.position.set(0, 2.05, d / 2 + 0.25);
  awning.rotation.x = 0.22;
  g.add(awning);
  // Windows grid
  const cols = Math.max(2, Math.floor(w / 1.1));
  const rows = Math.max(1, Math.floor((h - 2.2) / 1.15));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = -((cols - 1) * 0.85) / 2 + c * 0.85;
      const wy = 2.75 + r * 1.15;
      if (wy < h - 0.35) {
        const frame = mkBox(0.56, 0.68, 0.06, '#334155', 0.5);
        frame.position.set(wx, wy, d / 2 + 0.02);
        g.add(frame);
        const glass = new THREE.Mesh(
          new THREE.PlaneGeometry(0.46, 0.58),
          new THREE.MeshStandardMaterial({ color: windowColor, roughness: 0.2, metalness: 0.4 })
        );
        glass.position.set(wx, wy, d / 2 + 0.055);
        g.add(glass);
      }
    }
  }
  parent.add(g);
}

function addStreetLamp(parent, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 3.6, 12),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.6 })
  );
  pole.position.y = 1.8;
  pole.castShadow = true;
  g.add(pole);
  const arm = mkBox(0.55, 0.06, 0.06, '#1e293b', 0.5, 0.6);
  arm.position.set(0.24, 3.55, 0);
  g.add(arm);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  bulb.position.set(0.48, 3.45, 0);
  g.add(bulb);
  parent.add(g);
}

// ============================================================================
// SET A: REALISTIC CITY / BARANGAY STREET (Scene 1 Morning + Scene 5 Sunset)
// ============================================================================
const streetGroup = new THREE.Group();
scene.add(streetGroup);

const asphalt = new THREE.Mesh(
  new THREE.PlaneGeometry(55, 8.5),
  new THREE.MeshStandardMaterial({ color: '#2b3441', roughness: 0.92 })
);
asphalt.rotation.x = -Math.PI / 2;
asphalt.position.set(0, 0.0, 1.4);
asphalt.receiveShadow = true;
streetGroup.add(asphalt);

const curb = mkBox(55, 0.14, 0.24, '#94a3b8', 0.85);
curb.position.set(0, 0.07, -1.65);
streetGroup.add(curb);

const sidewalk = new THREE.Mesh(
  new THREE.PlaneGeometry(55, 6.5),
  new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.88 })
);
sidewalk.rotation.x = -Math.PI / 2;
sidewalk.position.set(0, 0.12, -4.9);
sidewalk.receiveShadow = true;
streetGroup.add(sidewalk);

// Zebra crosswalk stripes
for (let i = -3; i <= 3; i++) {
  const stripe = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 1.8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 })
  );
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(i * 0.78, 0.015, 0.55);
  streetGroup.add(stripe);
}

// Realistic multi-story storefronts in background
addBuilding(streetGroup, -4.8, -6.2, 3.6, 5.2, 2.8, '#e7d7c1', '#dc2626', '#bae6fd');
addBuilding(streetGroup, -0.6, -6.4, 3.9, 6.0, 2.8, '#f1f5f9', '#0284c7', '#e0f2fe');
addBuilding(streetGroup, 4.1, -6.1, 3.8, 5.5, 2.8, '#fde68a', '#16a34a', '#bae6fd');
addBuilding(streetGroup, 8.8, -6.5, 4.0, 6.4, 2.8, '#cbd5e1', '#7c3aed', '#e0f2fe');

// Foreground & midground street furniture
const streetTrees = [
  createSwayingTree(streetGroup, { x: -3.1, z: -2.6, scale: 1.25 }),
  createSwayingTree(streetGroup, { x: 2.9, z: -2.8, scale: 1.3 }),
  createSwayingTree(streetGroup, { x: 6.2, z: -3.2, scale: 1.35 })
];
addStreetLamp(streetGroup, -2.0, -1.9);
addStreetLamp(streetGroup, 2.2, -1.9);
createParkBench(streetGroup, { x: -1.65, z: -2.35, ry: 0.08 });
createVintageBicycle(streetGroup, { x: 1.85, z: -2.15, ry: -0.35 });
createDecorativeFence(streetGroup, { x: -4.2, z: -3.9, length: 3.5 });
createFlowerpot(streetGroup, { x: -2.3, z: -1.95 });
createFlowerpot(streetGroup, { x: 2.5, z: -1.95 });

// ============================================================================
// SET B: REALISTIC OUTER SPACE & EARTH ORBIT (Scene 2)
// ============================================================================
const spaceGroup = new THREE.Group();
scene.add(spaceGroup);

// Starfield
const starGeo = new THREE.BufferGeometry();
const starPos = [];
for (let i = 0; i < 450; i++) {
  const sx = (Math.random() - 0.5) * 60;
  const sy = (Math.random() - 0.5) * 45 + 6;
  const sz = -8 - Math.random() * 35;
  starPos.push(sx, sy, sz);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#f8fafc', size: 0.14 }));
spaceGroup.add(stars);

// Observation Deck Platform for Koko
const deck = new THREE.Mesh(
  new THREE.CylinderGeometry(1.75, 1.95, 0.18, 32),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 })
);
deck.position.set(0, -0.09, 0.2);
deck.receiveShadow = true;
spaceGroup.add(deck);
const deckRing = new THREE.Mesh(
  new THREE.RingGeometry(1.62, 1.74, 32),
  new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide })
);
deckRing.rotation.x = -Math.PI / 2;
deckRing.position.set(0, 0.01, 0.2);
spaceGroup.add(deckRing);

// 3D Earth with Continents + Atmosphere Halo
const earthGroup = new THREE.Group();
earthGroup.position.set(0, 2.35, -3.6);
spaceGroup.add(earthGroup);

const earthOcean = new THREE.Mesh(
  new THREE.SphereGeometry(1.45, 36, 36),
  new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55, metalness: 0.15 })
);
earthGroup.add(earthOcean);

// Stylized 3D continent patches on Earth
const landMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.8 });
const landCoords = [
  [0.5, 0.4, 1.25, 0.45],
  [-0.6, 0.55, 1.15, 0.38],
  [0.2, -0.55, 1.28, 0.36],
  [-0.9, -0.3, 0.95, 0.42],
  [0.95, 0.1, 0.95, 0.34]
];
for (const [lx, ly, lz, r] of landCoords) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 16), landMat);
  const v = new THREE.Vector3(lx, ly, lz).normalize().multiplyScalar(1.22);
  p.position.copy(v);
  earthGroup.add(p);
}

const atmoHalo = new THREE.Mesh(
  new THREE.SphereGeometry(1.56, 32, 32),
  new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.18, side: THREE.BackSide })
);
earthGroup.add(atmoHalo);

// 4 Orbiting GPS Satellites
const satellites = [];
for (let i = 0; i < 4; i++) {
  const sat = new THREE.Group();
  const body = mkBox(0.24, 0.22, 0.24, '#f59e0b', 0.3, 0.8);
  sat.add(body);
  const panelL = mkBox(0.58, 0.18, 0.03, '#2563eb', 0.25, 0.6);
  panelL.position.x = -0.46;
  sat.add(panelL);
  const panelR = mkBox(0.58, 0.18, 0.03, '#2563eb', 0.25, 0.6);
  panelR.position.x = 0.46;
  sat.add(panelR);
  const dish = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.7 })
  );
  dish.position.y = -0.18;
  sat.add(dish);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.25, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  beam.position.y = -0.85;
  sat.add(beam);
  earthGroup.add(sat);
  satellites.push({ sat, phase: i * (Math.PI / 2), tilt: (i % 2 === 0 ? 0.55 : -0.55) });
}

// ============================================================================
// SET C: REALISTIC MODERN TECH LAB (Scene 3 — Atomic Clock & Signal Timing)
// ============================================================================
const labGroup = new THREE.Group();
scene.add(labGroup);

const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45, metalness: 0.1 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.receiveShadow = true;
labGroup.add(labFloor);

const labWall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 7),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.75 })
);
labWall.position.set(0, 3.5, -2.6);
labWall.receiveShadow = true;
labGroup.add(labWall);

// Server Racks with glowing LEDs
for (const rx of [-2.05, 2.05]) {
  const rack = mkBox(0.95, 2.8, 0.75, '#1e293b', 0.45, 0.5);
  rack.position.set(rx, 1.4, -2.1);
  labGroup.add(rack);
  for (let j = 0; j < 5; j++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.05, 0.04),
      new THREE.MeshBasicMaterial({ color: j % 2 === 0 ? '#38bdf8' : '#10b981' })
    );
    led.position.set(rx, 0.65 + j * 0.42, -1.72);
    labGroup.add(led);
  }
}

// Atomic Clock Workbench
const bench = mkBox(2.5, 0.1, 0.9, '#64748b', 0.4, 0.3);
bench.position.set(0, 0.85, -0.95);
labGroup.add(bench);
const atomicConsole = mkBox(1.25, 0.75, 0.18, '#0f172a', 0.35, 0.5);
atomicConsole.position.set(0, 1.32, -1.05);
labGroup.add(atomicConsole);
const atomicScreenMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const atomicScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.62), atomicScreenMat);
atomicScreen.position.set(0, 1.32, -0.955);
labGroup.add(atomicScreen);

// Animated Radio Signal Pulses in Lab
const signalRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.28, 32), mat);
  ring.position.set(0, 1.45, -0.88);
  labGroup.add(ring);
  signalRings.push({ ring, mat, i });
}

// ============================================================================
// SET D: REALISTIC CAMPUS PLAZA (Scene 4 — 3D Trilateration Lock!)
// ============================================================================
const plazaGroup = new THREE.Group();
scene.add(plazaGroup);

const plazaGround = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 45),
  new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.95 })
);
plazaGround.rotation.x = -Math.PI / 2;
plazaGround.receiveShadow = true;
plazaGroup.add(plazaGround);

const stonePlaza = new THREE.Mesh(
  new THREE.CylinderGeometry(3.8, 3.9, 0.06, 36),
  new THREE.MeshStandardMaterial({ color: '#d6cfc2', roughness: 0.82 })
);
stonePlaza.position.set(0, 0.03, 0);
stonePlaza.receiveShadow = true;
plazaGroup.add(stonePlaza);

// Campus building backdrop
addBuilding(plazaGroup, 0, -7.2, 8.6, 5.4, 3.0, '#e2d6c3', '#1e40af', '#bae6fd');

const plazaTrees = [
  createSwayingTree(plazaGroup, { x: -3.6, z: -3.2, scale: 1.3 }),
  createSwayingTree(plazaGroup, { x: 3.6, z: -3.2, scale: 1.35 })
];
createParkBench(plazaGroup, { x: -2.4, z: -1.4, ry: 0.5 });
createFlowerpot(plazaGroup, { x: 2.35, z: -1.4 });

// 3 Giant Glowing Trilateration Circles intersecting at (0, 0.08, 0.25)
const triColors = ['#38bdf8', '#facc15', '#10b981'];
const triOffsets = [[-1.1, 0.25], [1.1, 0.25], [0.0, -0.85]];
const triRings = triColors.map((col, idx) => {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.02, 1.15, 48), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(triOffsets[idx][0], 0.08 + idx * 0.006, triOffsets[idx][1]);
  plazaGroup.add(ring);
  return { ring, mat };
});

// Glowing 3D GPS Pin hovering above intersection
const gpsPin = new THREE.Group();
gpsPin.position.set(0, 2.15, 0.25);
const pinHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 20, 20),
  new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.45, roughness: 0.25 })
);
gpsPin.add(pinHead);
const pinTip = new THREE.Mesh(
  new THREE.ConeGeometry(0.15, 0.34, 16),
  new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.45, roughness: 0.25 })
);
pinTip.rotation.x = Math.PI;
pinTip.position.y = -0.24;
gpsPin.add(pinTip);
plazaGroup.add(gpsPin);

// ============================================================================
// CAST & ACTORS
// ============================================================================
const [cast, plan] = await Promise.all([
  fetch('./cast.json').then(r => r.json()),
  fetch('./plan.json').then(r => r.json())
]);

const kokoId = defineStyxCharacter(cast.lead.id, cast.lead);
const marcoId = defineStyxCharacter(cast.marco.id, cast.marco);

const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'idle', expr: 'happy', lf: 0 });
const marco = createStyxActor(scene, { who: marcoId, p: [1.0, 0, 0], act: 'idle', expr: 'worried', lf: 0 });

const effects = makeStyxEffects(scene);
const post = makeEpisodePost(renderer, scene, camera);

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function setActiveSet(name) {
  streetGroup.visible = name === 'street';
  spaceGroup.visible = name === 'space';
  labGroup.visible = name === 'lab';
  plazaGroup.visible = name === 'plaza';
  sky.root.visible = name === 'street' || name === 'plaza';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'space') {
    scene.background = new THREE.Color('#040712');
    scene.fog = new THREE.FogExp2('#040712', 0.012);
    lights.sun.color.set('#e0f2fe');
    lights.sun.intensity = 1.6;
    lights.sky.color.set('#1e3a8a');
    lights.sky.intensity = 0.7;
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

  if (f < 280) {
    // =========================================================================
    // SCENE 1 (0:00–0:09.33): SUNNY CITY STREET — Marco is lost!
    // =========================================================================
    setActiveSet('street');
    setMood('daylight');
    sky.update(seconds);
    streetTrees.forEach(t => t.update(seconds));

    const u = f / 280;
    const walkU = smoothstep(Math.min(1, u / 0.45));
    const kx = lerp(-2.0, -0.58, walkU);
    koko.state.p = [kx, 0, 0.25];
    if (u < 0.45) {
      koko.state.act = 'walk'; koko.state.view = 'side'; koko.state.dir = 1;
      koko.state.expr = 'happy'; koko.state.lf = f;
    } else {
      koko.state.act = 'talk'; koko.state.view = 'front'; koko.state.dir = 1;
      koko.state.expr = 'proud'; koko.state.lf = f - 130;
    }
    koko.state.gaze = [0.68, 1.35, 0.25];

    marco.state.p = [0.68, 0, 0.25];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'shrug' : 'think';
    marco.state.expr = 'worried'; marco.state.lf = f;
    marco.state.gaze = [kx, 1.35, 0.25];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.5, 0.05, smoothstep(u)), 1.56, lerp(6.2, 5.75, u));
    camera.lookAt(0.05, 1.25, -0.2);

  } else if (f < 600) {
    // =========================================================================
    // SCENE 2 (0:09.33–0:20.00): OUTER SPACE — 24+ GPS Satellites Orbiting Earth
    // =========================================================================
    setActiveSet('space');
    setMood('space');
    accentLight.color.set('#38bdf8');
    accentLight.intensity = 2.6;

    const lf = f - 280;
    const u = lf / 320;

    earthGroup.rotation.y = seconds * 0.28;
    satellites.forEach(({ sat, phase, tilt }) => {
      const a = seconds * 0.9 + phase;
      const r = 2.15;
      sat.position.set(Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt));
      sat.lookAt(0, 0, 0);
    });

    koko.state.p = [0.0, 0, 0.25];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'present' : 'point';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 2.1, -2.0];
    marco.state.p = [0, -50, 0];

    burstCfg = { frame: 340, origin: [0.0, 2.35, -2.1] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.22, 0.22, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.9, lerp(1.55, 1.72, u), Math.cos(angle) * 5.9);
    camera.lookAt(0.0, 1.45, -0.8);

  } else if (f < 885) {
    // =========================================================================
    // SCENE 3 (0:20.00–0:29.50): MODERN TECH LAB — Atomic Clock & Signal Timing
    // =========================================================================
    setActiveSet('lab');
    setMood('grand-interior');
    accentLight.color.set('#38bdf8');
    accentLight.intensity = 2.4;

    const lf = f - 600;
    const u = lf / 285;

    const pulse = Math.sin(seconds * 10) > 0;
    atomicScreenMat.color.set(pulse ? '#38bdf8' : '#7dd3fc');
    signalRings.forEach(({ ring, mat, i }) => {
      const ph = ((seconds * 1.4 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 2.2);
      mat.opacity = (1 - ph) * 0.85;
    });

    koko.state.p = [0.0, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.45 ? 'eureka' : 'talk';
    koko.state.expr = u < 0.45 ? 'surprised' : 'proud';
    koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.4];
    marco.state.p = [0, -50, 0];

    flowCfg = { frame: 608, end: 878, origin: [0.0, 1.45, -0.8] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.32, -0.22, smoothstep(u)), lerp(1.58, 1.48, u), lerp(5.9, 5.25, smoothstep(u)));
    camera.lookAt(0.0, 1.28, -0.35);

  } else if (f < 1164) {
    // =========================================================================
    // SCENE 4 (0:29.50–0:38.80): CAMPUS PLAZA — 3D Trilateration Lock!
    // =========================================================================
    setActiveSet('plaza');
    setMood('daylight');
    sky.update(seconds);
    plazaTrees.forEach(t => t.update(seconds));

    const lf = f - 885;
    const u = lf / 279;
    const locked = f >= 1078;

    triRings.forEach(({ ring, mat }, idx) => {
      const pulseS = locked ? 1.0 + Math.sin(seconds * 6 + idx) * 0.04 : lerp(1.55, 1.0, smoothstep(u * 2));
      ring.scale.setScalar(pulseS);
      mat.opacity = locked ? 0.92 : 0.72;
    });
    gpsPin.visible = locked;
    gpsPin.position.y = 2.1 + Math.sin(seconds * 5) * 0.12;
    gpsPin.rotation.y = seconds * 2.5;

    koko.state.p = [-0.52, 0, 0.25];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = locked ? 'proud' : 'point';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.4];

    marco.state.p = [0.62, 0, 0.25];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = locked ? 'cheer' : 'think';
    marco.state.expr = locked ? 'happy' : 'surprised';
    marco.state.lf = lf;
    marco.state.gaze = [0.0, 2.0, 0.25];

    burstCfg = { frame: 1080, origin: [0.0, 1.85, 0.25] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.24, 0.24, smoothstep(u));
    camera.position.set(Math.sin(angle) * 6.0, lerp(1.75, 1.92, u), Math.cos(angle) * 6.0);
    camera.lookAt(0.05, 1.25, 0.0);

  } else {
    // =========================================================================
    // SCENE 5 (0:38.80–0:48.00): GOLDEN-HOUR CITY STREET FINALE!
    // =========================================================================
    setActiveSet('street');
    setMood('golden-dream');
    sky.update(seconds);
    streetTrees.forEach(t => t.update(seconds));

    const lf = f - 1164;
    const u = lf / 276;

    koko.state.p = [-0.48, 0, 0.25];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'proud' : 'cheer';
    koko.state.expr = 'happy'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.62, 0, 0.25];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'bounce' : 'wave';
    marco.state.expr = 'happy'; marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.35, 2.5];

    burstCfg = { frame: 1300, origin: [0.0, 1.8, 0.2] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.22, 0.0, smoothstep(u)), lerp(1.52, 1.68, u), lerp(5.75, 6.35, u));
    camera.lookAt(0.05, 1.28, 0.0);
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
    if (f >= 280 && f <= 599) mode = 'accent';
    else if (f >= 600 && f <= 884) mode = 'gold';
    else if (f >= 885 && f <= 1163) mode = 'accent';
    else if (f >= 1288) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
