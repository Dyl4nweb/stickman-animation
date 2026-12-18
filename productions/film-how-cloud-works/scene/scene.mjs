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

  // Cornice & roof ledge
  const cornice = mkBox(w + 0.18, 0.18, d + 0.18, '#64748b', 0.7);
  cornice.position.y = h + 0.09;
  g.add(cornice);

  // Ground floor storefront trim & awning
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

  // Upper floor windows with sills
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
        const sill = mkBox(0.66, 0.07, 0.14, '#cbd5e1', 0.7);
        sill.position.set(wx, wy - 0.39, d / 2 + 0.05);
        g.add(sill);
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

function addStreetLamp(parent, x, z, bulbHex = '#fef08a') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const base = mkBox(0.22, 0.35, 0.22, '#1e293b', 0.5, 0.6);
  base.position.y = 0.175;
  g.add(base);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.07, 3.4, 12),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 })
  );
  pole.position.y = 1.85;
  pole.castShadow = true;
  g.add(pole);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    new THREE.MeshBasicMaterial({ color: bulbHex })
  );
  lantern.position.set(0, 3.62, 0);
  g.add(lantern);
  parent.add(g);
}

// ============================================================================
// SET 1: REALISTIC SUNNY PARK BOULEVARD (Scene 1 — "Nasa ulap ba ang Cloud?")
// ============================================================================
const parkGroup = new THREE.Group();
scene.add(parkGroup);

const parkLawn = new THREE.Mesh(
  new THREE.PlaneGeometry(55, 55),
  new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.94 })
);
parkLawn.rotation.x = -Math.PI / 2;
parkLawn.receiveShadow = true;
parkGroup.add(parkLawn);

const promenade = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 4.6),
  new THREE.MeshStandardMaterial({ color: '#d8d2c5', roughness: 0.86 })
);
promenade.rotation.x = -Math.PI / 2;
promenade.position.set(0, 0.015, 0.2);
promenade.receiveShadow = true;
parkGroup.add(promenade);

const curbBack = mkBox(18, 0.12, 0.2, '#a8a29e', 0.85);
curbBack.position.set(0, 0.06, -2.1);
parkGroup.add(curbBack);

// Background city skyline & boulevard storefronts
addDetailedBuilding(parkGroup, -5.2, -9.2, 4.0, 6.2, 3.0, '#e7d7c1', '#dc2626', '#bae6fd');
addDetailedBuilding(parkGroup, -0.4, -9.6, 4.4, 7.0, 3.0, '#f1f5f9', '#0284c7', '#e0f2fe');
addDetailedBuilding(parkGroup, 4.6, -9.1, 4.0, 5.8, 3.0, '#fde68a', '#16a34a', '#bae6fd');

// Properly positioned Styx living environment props!
const parkTrees = [
  createSwayingTree(parkGroup, -2.65, -2.8, { scale: 1.18, seed: 1 }),
  createSwayingTree(parkGroup, 2.75, -3.1, { scale: 1.25, seed: 3 }),
  createSwayingTree(parkGroup, -4.8, -5.4, { scale: 1.4, seed: 5 }),
  createSwayingTree(parkGroup, 4.9, -5.2, { scale: 1.35, seed: 7 })
];
createDecorativeFence(parkGroup, -3.4, -2.25, 4.2, 0);
createDecorativeFence(parkGroup, 3.4, -2.25, 4.2, 0);
createParkBench(parkGroup, -1.75, -1.55, 0.18);
createVintageBicycle(parkGroup, 1.95, -1.55, -0.35, '#dc2626');
const parkPots = [
  createFlowerpot(parkGroup, -1.15, -2.1, { scale: 1.05, flowerHex: '#e11d48', seed: 2 }),
  createFlowerpot(parkGroup, 1.15, -2.1, { scale: 1.05, flowerHex: '#f59e0b', seed: 4 })
];
addStreetLamp(parkGroup, -2.35, -1.9);
addStreetLamp(parkGroup, 2.35, -1.9);

// ============================================================================
// SET 2: REALISTIC HYPERSCALE DATA CENTER HALL (Scene 2 — "The Real Cloud!")
// ============================================================================
const dataCenterGroup = new THREE.Group();
scene.add(dataCenterGroup);

const dcFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 30),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.32, metalness: 0.35 })
);
dcFloor.rotation.x = -Math.PI / 2;
dcFloor.receiveShadow = true;
dataCenterGroup.add(dcFloor);

// Raised floor grid lines (cyan aisle strips)
for (const ax of [-1.25, 1.25]) {
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 22),
    new THREE.MeshBasicMaterial({ color: '#0ea5e9' })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(ax, 0.012, -5.0);
  dataCenterGroup.add(strip);
}

const dcBackWall = mkBox(22, 9, 0.4, '#0f172a', 0.7);
dcBackWall.position.set(0, 4.5, -14.5);
dataCenterGroup.add(dcBackWall);

const dcCeiling = mkBox(22, 0.3, 28, '#0f172a', 0.8);
dcCeiling.position.set(0, 5.4, -5);
dataCenterGroup.add(dcCeiling);

// Overhead yellow fiber trays & ceiling LED light bars
for (let z = -1.5; z >= -12.5; z -= 2.75) {
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.06, 0.32),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
  );
  lightBar.position.set(0, 4.95, z);
  dataCenterGroup.add(lightBar);

  const trayL = mkBox(0.35, 0.08, 2.6, '#eab308', 0.4, 0.5);
  trayL.position.set(-1.35, 4.35, z);
  dataCenterGroup.add(trayL);
  const trayR = mkBox(0.35, 0.08, 2.6, '#eab308', 0.4, 0.5);
  trayR.position.set(1.35, 4.35, z);
  dataCenterGroup.add(trayR);
}

// Perspective rows of towering Server Racks (Left & Right aisles)
const serverLeds = [];
for (let row = 0; row < 5; row++) {
  const rz = -1.4 - row * 2.35;
  for (const side of [-1, 1]) {
    const rx = side * 2.05;
    const cabinet = mkBox(1.15, 3.4, 1.65, '#111827', 0.38, 0.65);
    cabinet.position.set(rx, 1.7, rz);
    dataCenterGroup.add(cabinet);

    // Smoked glass front panel facing the aisle
    const faceX = rx - side * 0.585;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 3.1),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.2, metalness: 0.75 })
    );
    panel.position.set(faceX, 1.7, rz);
    panel.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    dataCenterGroup.add(panel);

    // 8 blade server LED bars per rack
    for (let b = 0; b < 8; b++) {
      const mat = new THREE.MeshBasicMaterial({ color: b % 3 === 0 ? '#10b981' : '#38bdf8' });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 1.12), mat);
      led.position.set(faceX - side * 0.015, 0.55 + b * 0.34, rz);
      dataCenterGroup.add(led);
      serverLeds.push({ mat, seed: row * 11 + b * 3 + (side > 0 ? 5 : 0), isGreen: b % 3 === 0 });
    }
  }
}

// ============================================================================
// SET 3: COASTAL TELECOM & UNDERSEA FIBER HIGHWAY (Scene 3)
// ============================================================================
const coastalGroup = new THREE.Group();
scene.add(coastalGroup);

// Foreground concrete coastal boardwalk
const boardwalk = new THREE.Mesh(
  new THREE.PlaneGeometry(26, 5.2),
  new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.82 })
);
boardwalk.rotation.x = -Math.PI / 2;
boardwalk.position.set(0, 0.02, 0.6);
boardwalk.receiveShadow = true;
coastalGroup.add(boardwalk);

const seawall = mkBox(26, 0.45, 0.32, '#94a3b8', 0.8);
seawall.position.set(0, 0.22, -1.95);
coastalGroup.add(seawall);
createDecorativeFence(coastalGroup, -3.5, -1.95, 5.5, 0);
createDecorativeFence(coastalGroup, 3.5, -1.95, 5.5, 0);

// Shimmering Ocean Bay behind seawall
const oceanMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(75, 45),
  new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.25, metalness: 0.55 })
);
oceanMesh.rotation.x = -Math.PI / 2;
oceanMesh.position.set(0, -0.25, -24);
coastalGroup.add(oceanMesh);

// Distant City Skyline across the bay
for (let i = -5; i <= 5; i++) {
  const bh = 2.6 + ((Math.abs(i * 7 + 3) % 5) * 0.95);
  const bldg = mkBox(1.85, bh, 1.8, i % 2 === 0 ? '#475569' : '#64748b', 0.7);
  bldg.position.set(i * 2.25, bh / 2 - 0.25, -16.5 - (Math.abs(i) % 2) * 1.8);
  coastalGroup.add(bldg);
}

// Telecom Cell Tower on Left Headland
const towerGroup = new THREE.Group();
towerGroup.position.set(-2.15, 0, -2.85);
coastalGroup.add(towerGroup);
const towerMast = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.42, 4.6, 8),
  new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4, metalness: 0.7 })
);
towerMast.position.y = 2.3;
towerMast.castShadow = true;
towerGroup.add(towerMast);
for (const ty of [3.2, 3.95]) {
  const sector = mkBox(0.78, 0.28, 0.22, '#f8fafc', 0.35, 0.4);
  sector.position.y = ty;
  towerGroup.add(sector);
}
const towerBeacon = new THREE.Mesh(
  new THREE.SphereGeometry(0.11, 12, 12),
  new THREE.MeshBasicMaterial({ color: '#ef4444' })
);
towerBeacon.position.y = 4.7;
towerGroup.add(towerBeacon);

// Undersea / Coastal Fiber-Optic Conduit Tubes + Streaming Light Packets!
const fiberPackets = [];
const tubeColors = ['#38bdf8', '#fde047', '#34d399'];
for (let tIdx = 0; tIdx < 3; tIdx++) {
  const ty = 1.25 + tIdx * 0.28;
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 8.5, 16),
    new THREE.MeshStandardMaterial({ color: '#0f172a', transparent: true, opacity: 0.55, roughness: 0.15 })
  );
  tube.rotation.z = Math.PI / 2;
  tube.position.set(0.4, ty, -2.65);
  coastalGroup.add(tube);

  for (let p = 0; p < 5; p++) {
    const pkt = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 12, 12),
      new THREE.MeshBasicMaterial({ color: tubeColors[tIdx] })
    );
    pkt.scale.set(2.2, 0.85, 0.85);
    pkt.position.set(0, ty, -2.65);
    coastalGroup.add(pkt);
    fiberPackets.push({ pkt, ty, speed: 5.5 + tIdx * 1.1, offset: p * 1.7 });
  }
}

// ============================================================================
// SET 4: REDUNDANT BACKUP VAULT LAB (Scene 4 — 3 Synced Cloud Servers!)
// ============================================================================
const vaultGroup = new THREE.Group();
scene.add(vaultGroup);

const vaultFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.15 })
);
vaultFloor.rotation.x = -Math.PI / 2;
vaultFloor.receiveShadow = true;
vaultGroup.add(vaultFloor);

const vaultWall = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 7.5),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.78 })
);
vaultWall.position.set(0, 3.75, -3.1);
vaultWall.receiveShadow = true;
vaultGroup.add(vaultWall);

// Architectural glass window frames on back wall
for (const wx of [-2.4, 0, 2.4]) {
  const wFrame = mkBox(1.8, 2.4, 0.08, '#334155', 0.5);
  wFrame.position.set(wx, 2.55, -3.04);
  vaultGroup.add(wFrame);
  const wPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 2.22),
    new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.2, metalness: 0.3 })
  );
  wPane.position.set(wx, 2.55, -2.99);
  vaultGroup.add(wPane);
}

// 3 Cloud Backup Server Monoliths (Server A, Server B, Server C)
const backupNodes = [-1.45, 0.0, 1.45].map((nx, idx) => {
  const g = new THREE.Group();
  g.position.set(nx, 0, -1.35);
  const pedestal = mkBox(0.82, 0.18, 0.72, '#475569', 0.45, 0.4);
  pedestal.position.y = 0.09;
  g.add(pedestal);
  const tower = mkBox(0.68, 1.85, 0.56, '#0f172a', 0.35, 0.65);
  tower.position.y = 1.1;
  g.add(tower);
  const screenMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.85), screenMat);
  screen.position.set(0, 1.28, 0.285);
  g.add(screen);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.2;
  g.add(ring);
  vaultGroup.add(g);
  return { g, screenMat, ring, ringMat, idx };
});

// Sync laser beams connecting Server A <-> B <-> C
const syncBeamMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
const syncBeam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 12), syncBeamMat);
syncBeam1.rotation.z = Math.PI / 2;
syncBeam1.position.set(-0.725, 1.35, -1.35);
vaultGroup.add(syncBeam1);
const syncBeam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 12), syncBeamMat);
syncBeam2.rotation.z = Math.PI / 2;
syncBeam2.position.set(0.725, 1.35, -1.35);
vaultGroup.add(syncBeam2);

// ============================================================================
// SET 5: GOLDEN-HOUR CAFÉ PLAZA FINALE (Scene 5)
// ============================================================================
const cafeGroup = new THREE.Group();
scene.add(cafeGroup);

const cobblePlaza = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 45),
  new THREE.MeshStandardMaterial({ color: '#c8beae', roughness: 0.88 })
);
cobblePlaza.rotation.x = -Math.PI / 2;
cobblePlaza.receiveShadow = true;
cafeGroup.add(cobblePlaza);

// Warm Golden Café Storefronts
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
addStreetLamp(cafeGroup, -2.15, -1.75, '#fde047');
addStreetLamp(cafeGroup, 2.25, -1.75, '#fde047');
createVintageBicycle(cafeGroup, -2.35, -0.95, 0.42, '#0f766e');

// Bistro Café Table + Steaming Coffee Cups between Koko & Marco
const tablePedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.22, 0.78, 14),
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.6 })
);
tablePedestal.position.set(0.05, 0.39, -0.45);
tablePedestal.castShadow = true;
cafeGroup.add(tablePedestal);
const tableTop = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.46, 0.05, 24),
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 })
);
tableTop.position.set(0.05, 0.8, -0.45);
tableTop.castShadow = true;
tableTop.receiveShadow = true;
cafeGroup.add(tableTop);

for (const cx of [-0.12, 0.22]) {
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.1, 14),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 })
  );
  cup.position.set(cx, 0.875, -0.45);
  cup.castShadow = true;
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
  parkGroup.visible = name === 'park';
  dataCenterGroup.visible = name === 'datacenter';
  coastalGroup.visible = name === 'coastal';
  vaultGroup.visible = name === 'vault';
  cafeGroup.visible = name === 'cafe';
  sky.root.visible = name === 'park' || name === 'coastal' || name === 'cafe';
}

let currentMood = '';
function setMood(preset) {
  if (currentMood === preset) return;
  currentMood = preset;
  if (preset === 'datacenter') {
    scene.background = new THREE.Color('#07101f');
    scene.fog = new THREE.FogExp2('#07101f', 0.035);
    lights.sun.color.set('#bae6fd');
    lights.sun.intensity = 1.75;
    lights.sun.position.set(2, 10, 8);
    lights.sky.color.set('#38bdf8');
    lights.sky.groundColor.set('#0f172a');
    lights.sky.intensity = 1.15;
    if (lights.ambient) lights.ambient.intensity = 0.62;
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

  if (f < 242) {
    // =========================================================================
    // SCENE 1 (0:00–0:08.07): SUNNY PARK BOULEVARD — "Mababasa ba photos sa ulap?!"
    // =========================================================================
    setActiveSet('park');
    setMood('daylight');
    sky.update(seconds);
    parkTrees.forEach(t => t.update(seconds));
    parkPots.forEach(p => p.update(seconds));

    const u = f / 242;
    const walkU = smoothstep(Math.min(1, u / 0.45));
    const kx = lerp(-1.85, -0.58, walkU);

    koko.state.p = [kx, 0, 0.35];
    if (u < 0.45) {
      koko.state.act = 'walk'; koko.state.view = 'side'; koko.state.dir = 1;
      koko.state.expr = 'happy'; koko.state.lf = f;
    } else {
      koko.state.act = 'talk'; koko.state.view = 'front'; koko.state.dir = 1;
      koko.state.expr = 'happy'; koko.state.lf = f - 108;
    }
    koko.state.gaze = [0.64, 1.35, 0.35];

    marco.state.p = [0.64, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'point' : 'shrug';
    marco.state.expr = 'worried'; marco.state.lf = f;
    marco.state.gaze = u < 0.5 ? [0.2, 3.8, -2.0] : [kx, 1.35, 0.35];

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.42, 0.04, smoothstep(u)), 1.56, lerp(6.25, 5.75, u));
    camera.lookAt(0.04, 1.26, -0.25);

  } else if (f < 541) {
    // =========================================================================
    // SCENE 2 (0:08.07–0:18.03): GIANT DATA CENTER HALL — Thousands of 24/7 Servers!
    // =========================================================================
    setActiveSet('datacenter');
    setMood('datacenter');
    accentLight.color.set('#38bdf8');
    accentLight.intensity = 2.8;

    const lf = f - 242;
    const u = lf / 299;

    // Blinking server blade LEDs
    for (const item of serverLeds) {
      const blink = Math.sin(seconds * 9 + item.seed) > -0.25;
      item.mat.color.set(blink ? (item.isGreen ? '#10b981' : '#38bdf8') : '#1e3a8a');
    }

    koko.state.p = [-0.54, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.55 ? 'present' : 'talk';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];

    marco.state.p = [0.62, 0, 0.35];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = u < 0.5 ? 'think' : 'bounce';
    marco.state.expr = 'surprised'; marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.8, -3.5];

    burstCfg = { frame: 255, origin: [0.0, 1.9, -1.5] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.22, 0.22, smoothstep(u)), lerp(1.52, 1.66, u), lerp(6.15, 5.55, smoothstep(u)));
    camera.lookAt(0.0, 1.35, -1.8);

  } else if (f < 769) {
    // =========================================================================
    // SCENE 3 (0:18.03–0:25.63): COASTAL FIBER-OPTIC HIGHWAY — Light-Speed Cables!
    // =========================================================================
    setActiveSet('coastal');
    setMood('daylight');
    sky.update(seconds);

    const lf = f - 541;
    const u = lf / 228;

    // Animate glowing fiber packets streaming left -> right
    for (const fp of fiberPackets) {
      const px = (((seconds * fp.speed + fp.offset) % 8.2) - 4.1);
      fp.pkt.position.x = px;
    }

    koko.state.p = [-0.35, 0, 0.45];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'point' : 'present';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.5, 1.5, -2.5];
    marco.state.p = [0, -50, 0];

    flowCfg = { frame: 548, end: 762, origin: [-1.2, 1.5, -2.5] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.45, 0.35, smoothstep(u)), 1.58, 5.95);
    camera.lookAt(lerp(-0.2, 0.2, u), 1.32, -1.2);

  } else if (f < 1031) {
    // =========================================================================
    // SCENE 4 (0:25.63–0:34.37): REDUNDANT BACKUP VAULT — 3 Synced Cloud Servers!
    // =========================================================================
    setActiveSet('vault');
    setMood('station-hall');

    const lf = f - 769;
    const u = lf / 262;
    const failoverTest = f >= 879;

    accentLight.color.set('#10b981');
    accentLight.intensity = 2.2;

    backupNodes.forEach(({ screenMat, ring, ringMat, idx }) => {
      if (failoverTest && idx === 0) {
        // Server A simulates hardware glitch while B & C keep data 100% safe!
        const flash = Math.sin(seconds * 14) > 0;
        screenMat.color.set(flash ? '#f59e0b' : '#ef4444');
        ringMat.color.set('#ef4444');
        ring.scale.setScalar(0.95);
      } else {
        screenMat.color.set('#10b981');
        ringMat.color.set('#10b981');
        const pulse = 1.0 + Math.sin(seconds * 6 + idx) * 0.14;
        ring.scale.setScalar(pulse);
      }
    });

    koko.state.p = [-0.56, 0, 0.42];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = failoverTest ? 'proud' : 'eureka';
    koko.state.expr = 'proud'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.4];

    marco.state.p = [0.62, 0, 0.42];
    marco.state.view = 'front'; marco.state.dir = -1;
    marco.state.act = failoverTest ? 'cheer' : 'think';
    marco.state.expr = failoverTest ? 'happy' : 'surprised';
    marco.state.lf = lf;
    marco.state.gaze = [0.0, 1.35, -1.35];

    burstCfg = { frame: 882, origin: [0.72, 1.5, -1.2] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.18, 0.18, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.95, lerp(1.56, 1.7, u), Math.cos(angle) * 5.95);
    camera.lookAt(0.0, 1.28, -0.35);

  } else {
    // =========================================================================
    // SCENE 5 (0:34.37–0:42.00): GOLDEN-HOUR CAFÉ PLAZA FINALE — Subscribe CTA!
    // =========================================================================
    setActiveSet('cafe');
    setMood('golden-dream');
    sky.update(seconds);
    cafeTrees.forEach(t => t.update(seconds));
    cafePots.forEach(p => p.update(seconds));
    cafeSteam1.update(seconds);
    cafeSteam2.update(seconds);

    const lf = f - 1031;
    const u = lf / 229;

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

    burstCfg = { frame: 1188, origin: [0.0, 1.85, 0.2] };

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
    if (f >= 242 && f <= 540) mode = 'accent';
    else if (f >= 541 && f <= 768) mode = 'gold';
    else if (f >= 769 && f <= 1030) mode = 'accent';
    else if (f >= 1131) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
