import * as THREE from 'three';
import { createStyxActor, defineStyxCharacter } from '/styx/characters.mjs';
import { makeStyxEffects } from '/styx/effects.mjs';
import { makeEpisodePost } from '/post.js';
import { addStyxLighting } from '/styx/lighting.mjs';
import { createSwayingTree, createSteamWisps } from '/styx/environment.mjs';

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

const moodLight = new THREE.PointLight('#22c55e', 2.2, 16);
moodLight.position.set(0, 2.2, 0.5);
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
// SET 1: KOKO'S DARK 3:05 AM BEDROOM (Scene 1 Recap + Scene 4 Speaker Cliffhanger)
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

// Rain-dark window
const winFrame = mkBox(1.85, 1.85, 0.14, '#1e293b', 0.65);
winFrame.position.set(1.15, 2.25, -2.34);
bedroomGroup.add(winFrame);
const winNightGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(1.62, 1.62),
  new THREE.MeshBasicMaterial({ color: '#060c1a' })
);
winNightGlass.position.set(1.15, 2.25, -2.26);
bedroomGroup.add(winNightGlass);
const winCrossH = mkBox(1.68, 0.06, 0.06, '#1e293b', 0.6);
winCrossH.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossH);
const winCrossV = mkBox(0.06, 1.68, 0.06, '#1e293b', 0.6);
winCrossV.position.set(1.15, 2.25, -2.24);
bedroomGroup.add(winCrossV);

// Study desk + laptop + unplugged router + steaming mug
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

const lapBase = mkBox(0.68, 0.04, 0.46, '#64748b', 0.35, 0.55);
lapBase.position.set(-0.15, 0.89, -0.92);
bedroomGroup.add(lapBase);
const lapLid = mkBox(0.68, 0.44, 0.03, '#475569', 0.35, 0.55);
lapLid.position.set(-0.15, 1.12, -1.12);
lapLid.rotation.x = -0.15;
bedroomGroup.add(lapLid);
const lapScreenMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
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

// Unplugged dark Wi-Fi router
const routerBody = mkBox(0.36, 0.09, 0.22, '#0f172a', 0.4, 0.4);
routerBody.position.set(0.78, 0.915, -1.05);
bedroomGroup.add(routerBody);

const mug = new THREE.Mesh(
  new THREE.CylinderGeometry(0.065, 0.055, 0.13, 14),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 })
);
mug.position.set(0.36, 0.935, -0.82);
bedroomGroup.add(mug);
const mugSteam = createSteamWisps(bedroomGroup, 0.36, 1.02, -0.82, 2);

// Speaker Soundwave Rings (burst out in Scene 4 when Koko hears his own voice!)
const speakerRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 32), mat);
  ring.position.set(-0.15, 1.12, -0.95);
  ring.visible = false;
  bedroomGroup.add(ring);
  speakerRings.push({ ring, mat, i });
}

// ============================================================================
// SET 2: HIDDEN SSD STORAGE VAULT (Scene 2 — Offline Recording Malware!)
// ============================================================================
const ssdVaultGroup = new THREE.Group();
scene.add(ssdVaultGroup);

const ssdFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: '#110d14', roughness: 0.32, metalness: 0.5 })
);
ssdFloor.rotation.x = -Math.PI / 2;
ssdFloor.receiveShadow = true;
ssdVaultGroup.add(ssdFloor);

// Towering SSD Storage Drive Monoliths with amber/red write LEDs
const ssdLedMats = [];
for (let i = 0; i < 4; i++) {
  const sx = -1.65 + i * 1.1;
  const drive = mkBox(0.78, 3.2, 0.55, '#18181b', 0.35, 0.65);
  drive.position.set(sx, 1.6, -2.35);
  ssdVaultGroup.add(drive);
  const ledMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  const led = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.16), ledMat);
  led.position.set(sx, 2.55, -2.06);
  ssdVaultGroup.add(led);
  ssdLedMats.push(ledMat);
}

// Streaming green encrypted video blocks pouring down into the hidden SSD folder!
const dataBlocks = [];
for (let i = 0; i < 12; i++) {
  const db = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#22c55e' : '#f59e0b' })
  );
  const bx = -1.4 + (i % 4) * 0.92;
  db.position.set(bx, 2.8, -1.35);
  ssdVaultGroup.add(db);
  dataBlocks.push({ db, bx, phase: i * 0.28 });
}

// ============================================================================
// SET 3: FOGGY MIDNIGHT STREET & ROGUE "EVIL TWIN" WI-FI VAN (Scene 3)
// ============================================================================
const streetGroup = new THREE.Group();
scene.add(streetGroup);

const nightRoad = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 9),
  new THREE.MeshStandardMaterial({ color: '#181e29', roughness: 0.9 })
);
nightRoad.rotation.x = -Math.PI / 2;
nightRoad.position.set(0, 0, -0.5);
nightRoad.receiveShadow = true;
streetGroup.add(nightRoad);

const nightWalk = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 4),
  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 })
);
nightWalk.rotation.x = -Math.PI / 2;
nightWalk.position.set(0, 0.04, 1.6);
streetGroup.add(nightWalk);

const nightTrees = [
  createSwayingTree(streetGroup, -3.1, -3.5, { scale: 1.25, seed: 1, foliageHex: '#14261c', accentHex: '#1b3828' }),
  createSwayingTree(streetGroup, 3.2, -3.8, { scale: 1.3, seed: 4, foliageHex: '#14261c', accentHex: '#1b3828' })
];

// Flickering midnight streetlamp
const pole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.07, 3.8, 12),
  new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.6 })
);
pole.position.set(-2.1, 1.9, -2.1);
streetGroup.add(pole);
const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), lampBulbMat);
lampBulb.position.set(-2.1, 3.85, -2.1);
streetGroup.add(lampBulb);

// Creepy Black Surveillance "Evil Twin Wi-Fi" Van parked across the street!
const vanGroup = new THREE.Group();
vanGroup.position.set(0.35, 0, -2.65);
streetGroup.add(vanGroup);
const vanBody = mkBox(2.9, 1.35, 1.25, '#09090b', 0.35, 0.55);
vanBody.position.y = 0.92;
vanGroup.add(vanBody);
const vanWindshield = mkBox(0.55, 0.52, 1.12, '#1e293b', 0.2, 0.6);
vanWindshield.position.set(-1.18, 1.12, 0);
vanGroup.add(vanWindshield);
for (const wx of [-0.9, 0.9]) {
  for (const wz of [-0.62, 0.62]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 })
    );
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.28, wz);
    vanGroup.add(wheel);
  }
}
// Rooftop Rogue Wi-Fi Antenna + Pulsing Red Evil Twin Rings!
const vanAnt = mkBox(0.05, 0.75, 0.05, '#94a3b8', 0.3, 0.7);
vanAnt.position.set(0.2, 1.95, 0);
vanGroup.add(vanAnt);
const evilTwinRings = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32), mat);
  ring.position.set(0.2, 2.3, 0);
  vanGroup.add(ring);
  evilTwinRings.push({ ring, mat, i });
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

const koko = createStyxActor(scene, { who: kokoId, p: [0, 0, 0], act: 'eureka', expr: 'surprised', lf: 0 });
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
  ssdVaultGroup.visible = name === 'ssd';
  streetGroup.visible = name === 'street';
}

function setDarkLighting(bgHex, sunCol, sunInt, hemiCol, hemiInt) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, 0.042);
  lights.sun.color.set(sunCol);
  lights.sun.intensity = sunInt;
  lights.sun.position.set(2, 8, 6);
  lights.sky.color.set(hemiCol);
  lights.sky.groundColor.set('#05070e');
  lights.sky.intensity = hemiInt;
  if (lights.ambient) lights.ambient.intensity = 0.44;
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

  if (f < 373) {
    // =========================================================================
    // SCENE 1 (0:00–0:12.42): DARK 3:05 AM BEDROOM — Ep. 1 Continuation!
    // =========================================================================
    setActiveSet('bedroom');
    setDarkLighting('#050811', '#22c55e', 1.15, '#1e293b', 0.85);
    moodLight.color.set('#22c55e');
    moodLight.intensity = 2.4;
    lapScreenMat.color.set('#22c55e');
    speakerRings.forEach(({ ring }) => { ring.visible = false; });
    mugSteam.update(seconds);

    const u = f / 373;
    koko.state.p = [-0.2, 0, 0.35];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'eureka' : 'shrug';
    koko.state.expr = 'surprised'; koko.state.lf = f;
    koko.state.gaze = [0.0, 1.35, 2.5];

    // Shadow slowly slips away from outside the dark window
    if (u < 0.55) {
      shadow.state.p = [lerp(1.15, 2.2, u / 0.55), 0.65, -2.55];
      shadow.state.view = 'front'; shadow.state.dir = -1;
      shadow.state.act = 'idle'; shadow.state.expr = 'neutral';
      shadow.state.lf = f;
    } else {
      shadow.state.p = [0, -50, 0];
    }

    camera.fov = 39;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.25, 0.15, smoothstep(u)), 1.54, lerp(5.85, 5.2, smoothstep(u)));
    camera.lookAt(0.05, 1.28, -0.4);

  } else if (f < 750) {
    // =========================================================================
    // SCENE 2 (0:12.42–0:24.98): HIDDEN SSD STORAGE VAULT — Offline Buffering!
    // =========================================================================
    setActiveSet('ssd');
    const lf = f - 373;
    const u = lf / 377;
    setDarkLighting('#0b0710', '#f59e0b', 1.5, '#3b1d4a', 0.9);
    moodLight.color.set('#f59e0b');
    moodLight.intensity = 2.6;

    ssdLedMats.forEach((m, idx) => {
      const blink = Math.sin(seconds * 11 + idx * 1.7) > 0;
      m.color.set(blink ? '#f59e0b' : '#ef4444');
    });
    dataBlocks.forEach(({ db, bx, phase }) => {
      const ph = ((seconds * 0.85 + phase) % 1);
      db.position.set(bx, lerp(3.1, 0.4, ph), -1.35);
      db.rotation.y = seconds * 3 + phase;
    });

    koko.state.p = [0.0, 0, 0.42];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'point' : 'talk';
    koko.state.expr = 'worried'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    shadow.state.p = [0, -50, 0];

    flowCfg = { frame: 382, end: 742, origin: [0.0, 2.5, -1.4] };

    camera.fov = 39;
    camera.updateProjectionMatrix();
    const angle = lerp(-0.2, 0.2, smoothstep(u));
    camera.position.set(Math.sin(angle) * 5.8, lerp(1.56, 1.7, u), Math.cos(angle) * 5.8);
    camera.lookAt(0.0, 1.34, -0.7);

  } else if (f < 1060) {
    // =========================================================================
    // SCENE 3 (0:24.98–0:35.32): MIDNIGHT STREET — Rogue "Evil Twin" Wi-Fi Van!
    // =========================================================================
    setActiveSet('street');
    const lf = f - 750;
    const u = lf / 310;
    const lampOn = Math.sin(seconds * 17) > -0.4;
    setDarkLighting('#050812', lampOn ? '#fde68a' : '#334155', lampOn ? 1.3 : 0.45, '#1e293b', 0.8);
    lampBulbMat.color.set(lampOn ? '#fde68a' : '#334155');
    moodLight.color.set('#ef4444');
    moodLight.intensity = 2.8;
    nightTrees.forEach(t => t.update(seconds));

    evilTwinRings.forEach(({ ring, mat, i }) => {
      const ph = ((seconds * 1.45 + i * 0.25) % 1);
      ring.scale.setScalar(0.5 + ph * 3.4);
      mat.opacity = (1 - ph) * 0.85;
    });

    koko.state.p = [-0.55, 0, 0.85];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = u < 0.5 ? 'shrug' : 'point';
    koko.state.expr = 'surprised'; koko.state.lf = lf;
    koko.state.gaze = [0.35, 1.6, -2.5];
    shadow.state.p = [0, -50, 0];

    burstCfg = { frame: 915, origin: [0.55, 2.3, -2.65] };

    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.4, 0.35, smoothstep(u)), 1.62, 6.0);
    camera.lookAt(0.0, 1.32, -1.2);

  } else {
    // =========================================================================
    // SCENE 4 (0:35.32–0:51.00): BEDROOM CLIFFHANGER — Speakers Play His Own Voice!!
    // =========================================================================
    setActiveSet('bedroom');
    const lf = f - 1060;
    const u = lf / 470;
    const voiceShock = f >= 1246;

    setDarkLighting('#06040e', voiceShock ? '#c084fc' : '#ef4444', 1.35, '#3b0764', 0.85);
    moodLight.color.set(voiceShock ? '#c084fc' : '#ef4444');
    moodLight.intensity = voiceShock ? 3.2 : 2.2;
    lapScreenMat.color.set(voiceShock ? '#c084fc' : '#ef4444');
    mugSteam.update(seconds);

    speakerRings.forEach(({ ring, mat, i }) => {
      ring.visible = voiceShock;
      if (voiceShock) {
        const ph = ((seconds * 1.8 + i * 0.25) % 1);
        ring.scale.setScalar(0.5 + ph * 3.2);
        mat.opacity = (1 - ph) * 0.9;
      }
    });

    koko.state.p = [0.0, 0, 0.38];
    koko.state.view = 'front'; koko.state.dir = 1;
    koko.state.act = voiceShock ? 'eureka' : 'think';
    koko.state.expr = 'surprised'; koko.state.lf = lf;
    koko.state.gaze = [0.0, 1.35, 2.5];
    shadow.state.p = [0, -50, 0];

    burstCfg = { frame: 1248, origin: [-0.15, 1.15, -0.95] };

    camera.fov = lerp(40, 34, smoothstep(u));
    camera.updateProjectionMatrix();
    const shake = voiceShock && f < 1300 ? Math.sin(seconds * 32) * 0.045 : 0;
    camera.position.set(shake, lerp(1.56, 1.44, u), lerp(5.85, 4.9, smoothstep(u)));
    camera.lookAt(0.0, 1.3, -0.45);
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
    if (f >= 373 && f <= 749) mode = 'gold';
    else if (f >= 750 && f <= 1059) mode = 'alert';
    else if (f >= 1060 && f <= 1350) mode = 'alert';
    else if (f >= 1351) mode = 'gold';
    drawCaption(compCtx, cap.text, mode);
  }
  return compCanvas.toDataURL('image/jpeg', 0.94);
};

window.ready = true;
