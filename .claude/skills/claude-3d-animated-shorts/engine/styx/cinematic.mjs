import * as THREE from 'three';
import { GLTFLoader } from '../node_modules/three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const propCache = new Map();

export const KENNEY_OFFICE = [
  'desk', 'deskCorner', 'chairDesk', 'laptop', 'computerScreen',
  'computerKeyboard', 'computerMouse', 'bookcaseOpen', 'lampRoundFloor',
  'pottedPlant', 'speaker', 'trashcan'
];

export const KENNEY_HOME = [
  'loungeSofa', 'loungeChair', 'tableCoffee', 'televisionModern',
  'cabinetTelevision', 'rugRectangle', 'lampRoundTable', 'plantSmall1',
  'kitchenCoffeeMachine', 'sideTable', 'wallWindowSlide'
];

export const KAYKIT_LIVING = [
  'armchair_pillows', 'couch_pillows', 'table_medium_long', 'chair_A_wood',
  'lamp_standing', 'pictureframe_large_A', 'rug_rectangle_A',
  'shelf_B_large_decorated', 'cactus_medium_A'
];

/** Resolve a Kenney (.glb) or KayKit (.gltf) prop URL relative to the engine root. */
export function resolvePropUrl(kit, name) {
  if (kit === 'kenney') return `/assets/props/kenney/${name}.glb`;
  if (kit === 'kaykit') return `/assets/props/kaykit/${name}.gltf`;
  throw new Error(`Unknown prop kit "${kit}". Expected "kenney" or "kaykit".`);
}

/**
 * Load, cache, ground, and place a real CC0 3D GLB/GLTF prop from Kenney or KayKit.
 * - Automatically grounds the bounding-box bottom at `opts.y ?? 0`.
 * - Automatically flattens rugs (`name` containing "rug") to realistic carpet height (<= 0.015m)
 *   so stickman shoes NEVER sink into thick floor props.
 */
export async function putProp(parent, kit, name, x, z, ry = 0, opts = {}) {
  const url = resolvePropUrl(kit, name);
  if (!propCache.has(url)) {
    const gltf = await loader.loadAsync(url);
    propCache.set(url, gltf.scene);
  }
  const instance = propCache.get(url).clone(true);
  const scale = opts.scale ?? 1;
  instance.scale.setScalar(scale);
  instance.rotation.y = ry;

  // Measure natural height so rugs can be flattened cleanly to realistic carpet thickness
  instance.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(instance);
  const height = box.max.y - box.min.y;
  const isRug = /rug/i.test(name);
  const maxHeight = opts.maxHeight ?? (isRug ? 0.014 : null);
  if (maxHeight && height > maxHeight && height > 0) {
    instance.scale.y *= maxHeight / height;
    instance.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(instance);
  }

  instance.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = opts.castShadow ?? !isRug;
    obj.receiveShadow = opts.receiveShadow ?? true;
    if (opts.tint && obj.material && obj.material.color) {
      obj.material = obj.material.clone();
      obj.material.color.set(opts.tint);
    }
  });

  const targetY = opts.y ?? 0;
  const offsetY = Number.isFinite(box.min.y) ? targetY - box.min.y : targetY;
  instance.position.set(x, offsetY, z);
  parent.add(instance);
  return instance;
}

function makeCanvasTex(size, drawFn, repeatX = 4, repeatY = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Realistic, muted architectural PBR texture library (no toy-neon colors!)
 * so flat-shaded Styx stickman characters pop cinematically like RicksClips.
 */
export function createPbrTextures() {
  const woodFloor = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#7c5d42';
    ctx.fillRect(0, 0, s, s);
    const planks = 8;
    const ph = s / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 7) % 3 - 1) * 7;
      ctx.fillStyle = `rgb(${122 + shade}, ${91 + shade}, ${65 + Math.round(shade * 0.7)})`;
      ctx.fillRect(0, i * ph, s, ph - 2);
      ctx.fillStyle = 'rgba(42, 26, 14, 0.16)';
      for (let g = 0; g < 16; g++) {
        ctx.fillRect(0, i * ph + ((g * 9) % (ph - 4)), s, 1.5);
      }
      ctx.fillStyle = 'rgba(38, 22, 12, 0.55)';
      ctx.fillRect(0, (i + 1) * ph - 2, s, 2);
      const seamX = ((i * 173) % (s - 60)) + 30;
      ctx.fillRect(seamX, i * ph, 2, ph);
    }
  }, 5, 5);

  const concrete = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#bab6ae';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = 172 + ((i * 37) % 28);
      ctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.22)`;
      ctx.fillRect((i * 73) % s, (i * 139) % s, 4, 4);
    }
    ctx.strokeStyle = 'rgba(72,70,66,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    ctx.beginPath();
    ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
    ctx.stroke();
  }, 6, 6);

  const asphalt = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#2c313a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      const v = 34 + ((i * 29) % 34);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.32)`;
      ctx.fillRect((i * 97) % s, (i * 193) % s, 3, 3);
    }
  }, 8, 4);

  const plaster = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#e7e2d8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const v = 220 + ((i * 19) % 18);
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 9},0.2)`;
      ctx.fillRect((i * 89) % s, (i * 151) % s, 12, 9);
    }
  }, 3, 2);

  // Subtle muted architectural brick (no neon-orange cartoon brick)
  const brick = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#c5bfb5';
    ctx.fillRect(0, 0, s, s);
    const rows = 10;
    const cols = 4;
    const rh = s / rows;
    const cw = s / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const shade = ((r * 5 + c * 3) % 3 - 1) * 9;
        ctx.fillStyle = `rgb(${148 + shade}, ${96 + Math.round(shade * 0.6)}, ${80 + Math.round(shade * 0.5)})`;
        ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
  }, 3.5, 2.5);

  const wovenRug = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#c9c2b6';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(90, 82, 72, 0.14)';
    for (let y = 0; y < s; y += 8) ctx.fillRect(0, y, s, 2);
    for (let x = 0; x < s; x += 8) ctx.fillRect(x, 0, 2, s);
    ctx.strokeStyle = '#8b8174';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, s - 40, s - 40);
  }, 1, 1);

  const serverTile = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      const p = (i * s) / 4;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
    }
  }, 6, 6);

  return { woodFloor, concrete, asphalt, plaster, brick, wovenRug, serverTile };
}

/** Flat, realistic woven area rug mesh (0.008m above floor) — never buries stickman feet! */
export function createFlatRug(parent, x, z, w = 3.2, d = 2.2, tex = null) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({
      map: tex || createPbrTextures().wovenRug,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.008, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Subtle translucent volumetric window sunbeams for natural indoor atmosphere. */
export function createSunShafts(parent, { x = -1.2, y = 2.6, z = -1.8, color = '#fff3d1', opacity = 0.055, count = 3 } = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  for (let i = 0; i < count; i++) {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.95 + i * 0.25, 4.8, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: opacity * (1 - i * 0.2),
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.set(i * 0.42, -1.45, i * 0.35);
    beam.rotation.z = -0.42;
    beam.rotation.x = 0.32;
    group.add(beam);
  }
  parent.add(group);
  return group;
}

function clamp01(t) { return Math.max(0, Math.min(1, t)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { const x = clamp01(t); return 1 - Math.pow(1 - x, 3); }
function easeInOutCubic(t) { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

/** Compute exact optical camera distance to keep subject height constant while changing FOV (true Vertigo effect). */
export function vertigoDistance(baseDist, fovFromDeg, fovToDeg) {
  const rad0 = (fovFromDeg * Math.PI) / 180;
  const rad1 = (fovToDeg * Math.PI) / 180;
  return baseDist * (Math.tan(rad0 / 2) / Math.tan(rad1 / 2));
}

/**
 * Cinema-grade RicksClips camera director:
 * - Zero gimmicky lens distortion or awkward edge clipping.
 * - True optical Vertigo dollyZoom, smooth ease-out push-ins, clean whip-pans, and subtle micro-breathing.
 */
export function createCameraDirector(camera, post) {
  function setDOF({ enabled = true, focus = 5.4, aperture = 0.0085 } = {}) {
    if (!post?.bokeh) return;
    post.bokeh.enabled = enabled;
    post.bokeh.uniforms.focus.value = focus;
    post.bokeh.uniforms.aperture.value = aperture;
  }

  function applyLook(pos, target, { fov = 39, roll = 0, handheldT = 0, handheldAmt = 0 } = {}) {
    const hx = handheldAmt ? Math.sin(handheldT * 1.65) * handheldAmt : 0;
    const hy = handheldAmt ? Math.cos(handheldT * 2.15) * handheldAmt * 0.6 : 0;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.position.set(pos[0] + hx, pos[1] + hy, pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    if (roll !== 0) camera.rotateZ(roll);
  }

  function heroPushIn(fromPos, toPos, target, u, opts = {}) {
    const s = easeOutCubic(u);
    const pos = [lerp(fromPos[0], toPos[0], s), lerp(fromPos[1], toPos[1], s), lerp(fromPos[2], toPos[2], s)];
    applyLook(pos, target, {
      fov: opts.fov ?? 39,
      roll: opts.roll ?? 0,
      handheldT: opts.handheldT ?? 0,
      handheldAmt: opts.handheldAmt ?? 0.01,
    });
  }

  // Smooth, motivated comedic punch-in (subtle FOV tighten without clipping subject head/shoulders)
  function snapZoom(pos, target, u, { fovFrom = 39, fovTo = 33, punchStart = 0.2, punchDur = 0.22, roll = 0, handheldT = 0 } = {}) {
    const t = clamp01((u - punchStart) / Math.max(0.01, punchDur));
    const s = easeOutCubic(t);
    applyLook(pos, target, { fov: lerp(fovFrom, fovTo, s), roll: lerp(0, roll, s), handheldT, handheldAmt: 0.008 });
  }

  // True optical Vertigo Dolly-Zoom: locks subject scale in frame while 3D background expands/contracts smoothly!
  function dollyZoom(basePos, target, u, { fovFrom = 42, fovTo = 31, dutchTilt = 0.022, handheldT = 0 } = {}) {
    const s = easeInOutCubic(u);
    const fov = lerp(fovFrom, fovTo, s);
    const dx = basePos[0] - target[0];
    const dy = basePos[1] - target[1];
    const dz = basePos[2] - target[2];
    const baseDist = Math.hypot(dx, dy, dz) || 5.0;
    const newDist = vertigoDistance(baseDist, fovFrom, fov);
    const k = newDist / baseDist;
    const pos = [target[0] + dx * k, target[1] + dy * k, target[2] + dz * k];
    applyLook(pos, target, { fov, roll: lerp(0, dutchTilt, s), handheldT, handheldAmt: 0.009 });
  }

  function whipPan(pos, targetA, targetB, u, { whipStart = 0.35, whipDur = 0.22, roll = 0.035, fov = 39, handheldT = 0 } = {}) {
    const t = clamp01((u - whipStart) / Math.max(0.01, whipDur));
    const s = easeInOutCubic(t);
    const tgt = [lerp(targetA[0], targetB[0], s), lerp(targetA[1], targetB[1], s), lerp(targetA[2], targetB[2], s)];
    const whipRoll = Math.sin(s * Math.PI) * roll;
    applyLook(pos, tgt, { fov, roll: whipRoll, handheldT, handheldAmt: 0.008 });
  }

  function orbit(center, radius, yFrom, yTo, angleFrom, angleTo, u, opts = {}) {
    const s = easeInOutCubic(u);
    const ang = lerp(angleFrom, angleTo, s);
    const pos = [center[0] + Math.sin(ang) * radius, lerp(yFrom, yTo, s), center[2] + Math.cos(ang) * radius];
    applyLook(pos, center, { fov: opts.fov ?? 39, roll: opts.roll ?? 0, handheldT: opts.handheldT ?? 0, handheldAmt: opts.handheldAmt ?? 0.008 });
  }

  return { setDOF, applyLook, heroPushIn, snapZoom, dollyZoom, whipPan, orbit };
}

/**
 * Resolve world-space offset and Euler rotation for a held device (phone, laptop, book)
 * so its screen (`+Z` local) faces the CHARACTER using it (`facing: 'user'`, default) rather than
 * facing backwards toward the audience. Use `facing: 'camera'` ONLY when the character turns a
 * device around to explicitly show the screen to the viewer.
 */
export function resolveHeldPropPose(view = 'front', dir = 1, {
  facing = 'user',
  offset = [0, 0.02, 0.16],
  rot = [0, 0, 0],
} = {}) {
  const s = dir < 0 ? -1 : 1;
  const [ox, oy, oz] = offset;
  const [rx, ry, rz] = rot;

  if (facing === 'camera') {
    return { offset: [ox, oy, oz], rot: [rx, ry, rz] };
  }

  if (view === 'side') {
    // Character faces +X (s=1) or -X (s=-1); screen (+Z local) must face back toward character (-s*X)
    return {
      offset: [s * oz, oy, ox],
      rot: [rx, -s * (Math.PI / 2) + ry, rz],
    };
  }
  if (view === 'back') {
    // Character faces -Z; screen (+Z local) faces +Z back toward character
    return {
      offset: [ox, oy, -oz],
      rot: [rx, ry, rz],
    };
  }
  // Default 'front': character faces +Z (camera), so screen (+Z local) faces -Z toward character's eyes!
  return {
    offset: [ox, oy, oz],
    rot: [rx, Math.PI + ry, rz],
  };
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function makeBeveledPlate(w, h, depth, radius, bevel = 0.0022) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, radius), {
    depth: Math.max(0.001, depth - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function makePhoneScreenTexture(accentColor = '#38bdf8', charging = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  // Subtle status bar & Dynamic Island
  ctx.fillStyle = '#020617';
  ctx.fillRect(42, 10, 44, 12);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('9:41', 12, 20);
  // Subtle app card & battery indicator
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(14, 48, 100, 110);
  ctx.globalAlpha = 1;
  if (charging) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 118, 56, 28);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(38, 122, 42, 20);
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(40, 240, 48, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLaptopKeyboardTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 256, 128);
  const rows = 5, cols = 14;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (r === 4 && col >= 4 && col <= 9) continue; // spacebar slot
      ctx.fillStyle = '#272c35';
      ctx.fillRect(8 + col * 17.2, 10 + r * 22, 14.5, 18);
    }
  }
  ctx.fillStyle = '#272c35';
  ctx.fillRect(8 + 4 * 17.2, 10 + 4 * 22, 6 * 17.2 - 2.7, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLaptopScreenTexture(codeColor = '#38bdf8') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, 256, 160);
  // Left sidebar
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 42, 160);
  // Top window tab bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 16);
  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(10 + i * 9, 8, 2.5, 0, Math.PI * 2); ctx.fill();
  });
  // Crisp code lines
  const palette = ['#34d399', codeColor, '#cbd5e1', '#fbbf24', '#a78bfa'];
  for (let i = 0; i < 9; i++) {
    const indent = (i % 3) * 14;
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(54 + indent, 28 + i * 13, 60 + ((i * 37) % 95), 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create a realistic, beveled flagship smartphone prop:
 * - Screen faces `+Z` (toward the user when `equipProp(..., { facing: 'user' })`)
 * - Frosted titanium glass back with raised triple-camera island, sapphire lenses, LED flash & side rails faces `-Z`.
 */
export function createHeldPhone({ bodyColor = '#3f444c', backColor = '#2b3038', screenColor = '#38bdf8', charging = false } = {}) {
  const g = new THREE.Group();

  // Beveled metallic titanium frame
  const frameMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.85 });
  const frame = new THREE.Mesh(makeBeveledPlate(0.092, 0.184, 0.011, 0.015, 0.0022), frameMat);
  frame.castShadow = true;
  g.add(frame);

  // Side hardware buttons (power right, volume left)
  const btnMat = new THREE.MeshStandardMaterial({ color: '#646b75', roughness: 0.22, metalness: 0.9 });
  const powerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.022, 0.004), btnMat);
  powerBtn.position.set(0.047, 0.022, 0);
  g.add(powerBtn);
  for (let i = 0; i < 2; i++) {
    const volBtn = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.016, 0.004), btnMat);
    volBtn.position.set(-0.047, 0.036 - i * 0.022, 0);
    g.add(volBtn);
  }

  // Matte frosted glass backplate (-Z side — visible to camera when character uses phone!)
  const backMat = new THREE.MeshStandardMaterial({
    color: backColor,
    roughness: 0.48,
    metalness: 0.28,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });
  const backPlate = new THREE.Mesh(makeBeveledPlate(0.084, 0.176, 0.002, 0.012, 0.0006), backMat);
  backPlate.position.z = -0.0056;
  g.add(backPlate);

  // Subtle metallic center emblem on back
  const emblem = new THREE.Mesh(
    new THREE.RingGeometry(0.007, 0.010, 20),
    new THREE.MeshStandardMaterial({ color: '#5b6370', roughness: 0.2, metalness: 0.88, side: THREE.DoubleSide })
  );
  emblem.position.set(0, 0.006, -0.0072);
  g.add(emblem);

  // Raised translucent-titanium camera island in upper-left of backplate
  const island = new THREE.Mesh(
    makeBeveledPlate(0.038, 0.040, 0.0045, 0.007, 0.001),
    new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.22, metalness: 0.72 })
  );
  island.position.set(-0.018, 0.058, -0.0078);
  g.add(island);

  // Triple flagship camera lenses (metallic rings + glossy dark sapphire glass)
  const ringMat = new THREE.MeshStandardMaterial({ color: '#828b99', roughness: 0.18, metalness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0c1526', roughness: 0.06, metalness: 0.95 });
  const lensCoords = [[-0.026, 0.067], [-0.026, 0.049], [-0.009, 0.058]];
  for (const [lx, ly] of lensCoords) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.0036, 18), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(lx, ly, -0.0105);
    g.add(ring);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.004, 16), glassMat);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(lx, ly, -0.0108);
    g.add(glass);
  }

  // Warm LED flash & LiDAR sensor dot
  const flash = new THREE.Mesh(
    new THREE.CircleGeometry(0.0032, 12),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide })
  );
  flash.rotation.y = Math.PI;
  flash.position.set(-0.009, 0.070, -0.0103);
  g.add(flash);

  const lidar = new THREE.Mesh(
    new THREE.CircleGeometry(0.0028, 12),
    new THREE.MeshBasicMaterial({ color: '#09090b', side: THREE.DoubleSide })
  );
  lidar.rotation.y = Math.PI;
  lidar.position.set(-0.009, 0.046, -0.0103);
  g.add(lidar);

  // Front glass screen (+Z side — facing the character's eyes!)
  const screenTex = makePhoneScreenTexture(screenColor, charging);
  const screenMat = new THREE.MeshBasicMaterial({ color: '#ffffff', map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.172), screenMat);
  screen.position.z = 0.0062;
  g.add(screen);

  g.userData.screenMat = screenMat;
  g.userData.backMat = backMat;
  return g;
}

/**
 * Create a realistic, beveled anodized-aluminum ultrabook laptop:
 * - Screen & keyboard face `+Z` (toward the user when `equipProp(..., { facing: 'user' })`)
 * - Brushed aluminum lid back with subtle center emblem faces `-Z`.
 */
export function createHeldLaptop({ bodyColor = '#94a3b8', screenColor = '#0f172a', codeColor = '#38bdf8', webcamLed = true } = {}) {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.80 });

  // Beveled unibody aluminum base (flat & horizontal)
  const base = new THREE.Mesh(makeBeveledPlate(0.34, 0.23, 0.012, 0.014, 0.002), metalMat);
  base.rotation.x = Math.PI / 2;
  base.castShadow = true;
  g.add(base);

  // Realistic textured chiclet keyboard deck + Force Touch trackpad
  const kbTex = makeLaptopKeyboardTexture();
  const kb = new THREE.Mesh(
    new THREE.PlaneGeometry(0.285, 0.115),
    new THREE.MeshStandardMaterial({ map: kbTex, color: '#ffffff', roughness: 0.72, metalness: 0.1 })
  );
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.0068, -0.022);
  g.add(kb);

  const trackpad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.095, 0.056),
    new THREE.MeshStandardMaterial({ color: '#7b8798', roughness: 0.32, metalness: 0.65 })
  );
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, 0.0068, 0.068);
  g.add(trackpad);

  // Dark metallic hinge barrel along back edge (-z)
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.6 })
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.006, -0.112);
  g.add(hinge);

  // Hinged beveled display lid opening slightly back (-0.22 rad)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.006, -0.112);
  lidGroup.rotation.x = -0.22;
  g.add(lidGroup);

  const lid = new THREE.Mesh(makeBeveledPlate(0.34, 0.225, 0.007, 0.014, 0.0014), metalMat);
  lid.position.set(0, 0.1125, 0);
  lid.castShadow = true;
  lidGroup.add(lid);

  // Subtle etched metallic emblem on back of lid (-Z side)
  const lidEmblem = new THREE.Mesh(
    new THREE.RingGeometry(0.013, 0.018, 24),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.18, metalness: 0.92, side: THREE.DoubleSide })
  );
  lidEmblem.position.set(0, 0.115, -0.0044);
  lidGroup.add(lidEmblem);

  // Inner glass bezel & high-res IDE screen (+Z side — facing the character!)
  const bezel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.326, 0.212),
    new THREE.MeshBasicMaterial({ color: '#09090b' })
  );
  bezel.position.set(0, 0.1125, 0.0042);
  lidGroup.add(bezel);

  const screenTex = makeLaptopScreenTexture(codeColor);
  const screenMat = new THREE.MeshBasicMaterial({ color: screenTex ? '#ffffff' : screenColor, map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.308, 0.190), screenMat);
  screen.position.set(0, 0.111, 0.0048);
  lidGroup.add(screen);

  if (webcamLed) {
    const led = new THREE.Mesh(
      new THREE.CircleGeometry(0.0028, 10),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    led.position.set(0, 0.212, 0.005);
    lidGroup.add(led);
  }

  g.userData.screenMat = screenMat;
  return g;
}

/**
 * Attach a 3D prop to a Styx character's animated bone anchor (`rightHand`, `leftHand`, `head`).
 * Defaults to `keepUpright: true` and `facing: 'user'` so screens ALWAYS face the character using them
 * (never backwards toward the audience!), while tracking the hand's world position naturally.
 */
export function equipProp(actor, anchorName, prop, {
  offset = [0, 0.02, 0.16],
  rot = [0, 0, 0],
  facing = 'user',
  keepUpright = true,
} = {}) {
  const wrapper = new THREE.Group();
  if (keepUpright) {
    wrapper.userData.keepUpright = true;
    wrapper.userData.facing = facing;
    wrapper.userData.worldOffset = [...offset];
    wrapper.userData.worldRot = [...rot];
    prop.position.set(0, 0, 0);
    prop.rotation.set(0, 0, 0);
  } else {
    prop.position.set(offset[0], offset[1], offset[2]);
    prop.rotation.set(rot[0], rot[1], rot[2]);
  }
  wrapper.add(prop);
  const detach = actor.attachProp(anchorName, wrapper);
  return { wrapper, prop, detach };
}

/**
 * Physically grounded walk/run path controller:
 * - Moves `actor.state.p` smoothly from `fromPos` to `toPos` across `u ∈ [0, 1]`.
 * - Locks `actor.state.stridePhase` directly to real distance traveled so feet NEVER ice-skate!
 * - Faces walking direction in `'side'` view while moving, then turns to `'front'` on arrival.
 */
export function walkAlong(actor, fromPos, toPos, u, {
  run = false,
  arriveAct = 'idle',
  arriveExpr = 'happy',
  walkExpr = 'happy',
  strideMeters = 0.85,
  floorY = 0,
} = {}) {
  const t = clamp01(u);
  const s = easeInOutCubic(t);
  const dx = toPos[0] - fromPos[0];
  const dz = toPos[2] - fromPos[2];
  const totalDist = Math.hypot(dx, dz);
  const x = lerp(fromPos[0], toPos[0], s);
  const z = lerp(fromPos[2], toPos[2], s);
  actor.state.p = [x, floorY, z];

  const isMoving = t > 0.01 && t < 0.96 && totalDist > 0.05;
  if (isMoving) {
    const traveled = totalDist * s;
    actor.state.view = 'side';
    actor.state.dir = dx >= 0 ? 1 : -1;
    actor.state.act = run ? 'realRun' : 'realWalk';
    actor.state.expr = walkExpr;
    actor.state.stridePhase = (traveled / Math.max(0.2, strideMeters)) * Math.PI * 2;
  } else {
    actor.state.view = 'front';
    actor.state.dir = 1;
    actor.state.act = arriveAct;
    actor.state.expr = arriveExpr;
    actor.state.stridePhase = undefined;
  }
}

/**
 * Pure deterministic animation state for the YouTube-style Subscribe Button + Cursor Click CTA.
 * `progress` ∈ [0, 1] across the final 2–2.5 seconds ("Hit the subscribe button!").
 */
export function subscribeCtaState(progress) {
  const p = clamp01(progress);
  // Pop-in spring (0.00 -> 0.18)
  const popU = clamp01(p / 0.18);
  const popScale = popU < 1
    ? 1 + 1.70158 * Math.pow(popU - 1, 3) + 0.70158 * Math.pow(popU - 1, 2)
    : 1;

  // Cursor glides in (0.14 -> 0.44), clicks (0.44 -> 0.54), rests (0.54 -> 1.0)
  const cursorMove = easeInOutCubic(clamp01((p - 0.14) / 0.30));
  const cursorAlpha = clamp01((p - 0.10) / 0.08);
  const pressing = p >= 0.44 && p < 0.55;
  const subscribed = p >= 0.52;

  const pressU = pressing ? Math.sin(((p - 0.44) / 0.11) * Math.PI) : 0;
  const btnScale = popScale * (1 - 0.09 * pressU);
  const cursorScale = 1 - 0.18 * pressU;

  // Ripple & sparkles right after click (0.48 -> 0.85)
  const rippleU = clamp01((p - 0.48) / 0.36);

  // Bell wiggle after subscribe (0.52 -> 0.96)
  const bellU = clamp01((p - 0.52) / 0.44);
  const bellAngle = subscribed ? Math.sin(bellU * Math.PI * 5) * Math.exp(-bellU * 2.6) * 0.38 : 0;

  return {
    popScale,
    btnScale,
    cursorMove,
    cursorAlpha,
    cursorScale,
    pressing,
    subscribed,
    rippleU,
    bellAngle,
  };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Draw a crisp, broadcast-grade YouTube-style SUBSCRIBE button + gliding mouse cursor clicking it,
 * transforming into SUBSCRIBED with a ringing notification bell & click ripple.
 */
export function drawSubscribeButtonCTA(ctx, width, height, progress, { yRatio = 0.82 } = {}) {
  if (progress <= 0 || progress > 1.05) return;
  const st = subscribeCtaState(progress);

  const cx = width * 0.5;
  const cy = height * yRatio;
  const btnW = Math.round(width * 0.56);
  const btnH = Math.round(width * 0.135);
  const radius = Math.round(btnH * 0.5);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(Math.max(0.01, st.btnScale), Math.max(0.01, st.btnScale));

  // Soft elevation shadow under pill button
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = Math.round(width * 0.032);
  ctx.shadowOffsetY = Math.round(width * 0.012);

  // Pill background: YouTube crimson before click -> sleek dark charcoal after click
  drawRoundedRectPath(ctx, -btnW / 2, -btnH / 2, btnW, btnH, radius);
  if (!st.subscribed) {
    const grad = ctx.createLinearGradient(0, -btnH / 2, 0, btnH / 2);
    grad.addColorStop(0, '#ff1a1a');
    grad.addColorStop(1, '#cc0000');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -btnH / 2, 0, btnH / 2);
    grad.addColorStop(0, '#2e3138');
    grad.addColorStop(1, '#1b1d22');
    ctx.fillStyle = grad;
  }
  ctx.fill();

  // Crisp subtle rim border
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2, Math.round(width * 0.0045));
  ctx.strokeStyle = st.subscribed ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.38)';
  ctx.stroke();

  // Left icon: Play triangle badge before click, Checkmark circle after click
  const iconX = -btnW * 0.34;
  const iconR = btnH * 0.25;
  if (!st.subscribed) {
    // Classic rounded play button emblem
    drawRoundedRectPath(ctx, iconX - iconR * 1.15, -iconR * 0.82, iconR * 2.3, iconR * 1.64, iconR * 0.45);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(iconX - iconR * 0.32, -iconR * 0.42);
    ctx.lineTo(iconX + iconR * 0.52, 0);
    ctx.lineTo(iconX - iconR * 0.32, iconR * 0.42);
    ctx.closePath();
    ctx.fillStyle = '#e60000';
    ctx.fill();
  } else {
    // Crisp green-accent checkmark
    ctx.beginPath();
    ctx.arc(iconX, 0, iconR * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(iconX - iconR * 0.42, 0);
    ctx.lineTo(iconX - iconR * 0.1, iconR * 0.36);
    ctx.lineTo(iconX + iconR * 0.46, -iconR * 0.34);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, Math.round(width * 0.0065));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Bold label text: SUBSCRIBE -> SUBSCRIBED
  const fontSize = Math.round(btnH * 0.40);
  ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(st.subscribed ? 'SUBSCRIBED' : 'SUBSCRIBE', btnW * 0.02, 1);

  // Right notification bell icon (rings gold once subscribed!)
  const bellX = btnW * 0.365;
  const bellS = btnH * 0.27;
  ctx.save();
  ctx.translate(bellX, 0);
  ctx.rotate(st.bellAngle);
  ctx.fillStyle = st.subscribed ? '#fde047' : 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(0, -bellS * 0.25, bellS * 0.52, Math.PI, 0);
  ctx.lineTo(bellS * 0.68, bellS * 0.55);
  ctx.lineTo(-bellS * 0.68, bellS * 0.55);
  ctx.closePath();
  ctx.fill();
  // Bell clapper
  ctx.beginPath();
  ctx.arc(0, bellS * 0.68, bellS * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Ringing wave arcs when subscribed
  if (st.subscribed && Math.abs(st.bellAngle) > 0.02) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(2, Math.round(width * 0.004));
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * bellS * 0.72, -bellS * 0.1, bellS * 0.42, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.restore();

  // Click ripple + sparkle burst centered at cursor click point
  const targetX = cx + btnW * 0.16;
  const targetY = cy + btnH * 0.10;
  if (st.rippleU > 0 && st.rippleU < 1) {
    const r = width * (0.015 + st.rippleU * 0.095);
    const alpha = (1 - st.rippleU) * 0.85;
    ctx.save();
    ctx.beginPath();
    ctx.arc(targetX, targetY, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(254, 240, 138, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(2.5, width * 0.006 * (1 - st.rippleU * 0.5));
    ctx.stroke();

    // Crisp celebratory click sparks radiating outward
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const dist = width * (0.025 + st.rippleU * 0.085);
      const sx = targetX + Math.cos(a) * dist;
      const sy = targetY + Math.sin(a) * dist;
      ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${alpha.toFixed(3)})` : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2.5, width * 0.007 * (1 - st.rippleU * 0.5)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp classic mouse pointer cursor gliding in and clicking the Subscribe button
  if (st.cursorAlpha > 0.01) {
    const startX = cx + width * 0.34;
    const startY = cy + height * 0.11;
    const curX = lerp(startX, targetX, st.cursorMove);
    const curY = lerp(startY, targetY, st.cursorMove);
    const cs = width * 0.072 * st.cursorScale;

    ctx.save();
    ctx.globalAlpha = st.cursorAlpha;
    ctx.translate(curX, curY);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = Math.round(width * 0.018);
    ctx.shadowOffsetY = Math.round(width * 0.008);

    // Classic sharp pointer arrow path (tip at 0,0)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, cs * 1.15);
    ctx.lineTo(cs * 0.30, cs * 0.86);
    ctx.lineTo(cs * 0.54, cs * 1.32);
    ctx.lineTo(cs * 0.73, cs * 1.22);
    ctx.lineTo(cs * 0.49, cs * 0.77);
    ctx.lineTo(cs * 0.88, cs * 0.74);
    ctx.closePath();

    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(2.5, Math.round(width * 0.006));
    ctx.strokeStyle = '#0f172a';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

