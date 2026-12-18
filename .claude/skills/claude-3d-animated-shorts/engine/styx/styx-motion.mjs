const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const direction = (a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return Math.hypot(dx, dy) < 1e-7 ? 0 : Math.atan2(dx, -dy);
};

export function poseAngles(start, joint, end, sign) {
  const upper = direction(start, joint);
  return [upper * sign || 0, wrap(direction(joint, end) - upper) * sign || 0];
}

export function viewFor(yaw, cameraYaw) {
  const angle = wrap(yaw - cameraYaw);
  if (Math.abs(angle) < Math.PI / 3) return { view: 'front', dir: 1 };
  if (Math.abs(angle) > Math.PI * 2 / 3) return { view: 'back', dir: 1 };
  return { view: 'side', dir: Math.sign(angle) || 1 };
}

const expressions = {
  calm: 'neutral', neutral: 'neutral', angry: 'angry', mad: 'angry', wide: 'surprised',
  shocked: 'surprised', shock: 'surprised', scared: 'worried', startled: 'surprised',
  nervous: 'worried', worried: 'worried', pale: 'worried', sad: 'sad', unhappy: 'sad',
  smile: 'happy', happy: 'happy', grin: 'happy', proud: 'proud', smug: 'smug',
  smirk: 'smirk', tired: 'tired', asleep: 'closed', closed: 'closed', wink: 'wink', stress: 'worried', confusion: 'worried',
};

export function styxExpression(mood) {
  return expressions[mood] ?? 'neutral';
}

const handShapes = { relaxed: 'fist', grip: 'fist', fist: 'fist', open: 'open', point: 'point', thumb: 'thumb' };

export const VALID_VISEMES = new Set(['M', 'A', 'E', 'O']);

/**
 * Apply an explicit audio-driven mouth viseme ('M' closed, 'A' wide, 'E' mid-wide, 'O' round)
 * on top of any character act, with subtle head/brow speech emphasis when the mouth is open.
 */
export function applyStyxViseme(pose, vis, frame = 0) {
  const v = VALID_VISEMES.has(vis) ? vis : 'M';
  pose.vis = v;
  if (v !== 'M') {
    const amp = v === 'A' ? 1.0 : 0.65;
    pose.hd = (pose.hd ?? 0) + 0.022 * amp * Math.sin(frame * 0.42);
    pose.hy = (pose.hy ?? 0) + 0.0045 * amp * Math.abs(Math.sin(frame * 0.55));
    pose.brow = (pose.brow ?? 0) + 0.009 * amp;
  }
}

export function applyStyxHands(pose, hands) {
  for (const [side, field] of [['left', 'hL'], ['right', 'hR']]) {
    const shape = hands?.[side];
    if (shape === undefined) continue;
    if (!Object.hasOwn(handShapes, shape)) throw new RangeError('Unknown Styx hand gesture: ' + shape);
    pose[field] = handShapes[shape];
  }
}

export const ENHANCED_ACTS = new Set(['realWalk', 'realRun', 'coding', 'type', 'holdPhone', 'holdLaptop']);

/**
 * Enhanced procedural body & limb kinematics for realistic walking, sprinting,
 * laptop coding/typing, and holding a 3D smartphone or laptop in hand.
 * Runs deterministically on the current frame (`person.lf` or global `frame`).
 */
export function applyEnhancedAct(pose, person, frame, viewInfo = {}) {
  const act = person?.act;
  if (!ENHANCED_ACTS.has(act)) return false;

  const t = (person.lf ?? frame) / 30;
  const view = viewInfo.view ?? person.view ?? 'front';

  if (act === 'realWalk' || act === 'realRun') {
    const isRun = act === 'realRun';
    const freq = isRun ? 2.85 : 1.75; // cycles per second
    const ph = (person.stridePhase !== undefined) ? person.stridePhase : (t * Math.PI * 2 * freq);
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const absS = Math.abs(s);

    // Double-frequency hip lift + realistic squash/stretch
    pose.y = (isRun ? 0.085 : 0.042) * absS;
    pose.tsy = 1.0 + (isRun ? 0.035 : 0.018) * Math.cos(2 * ph);

    if (view === 'side') {
      pose.lean = isRun ? 0.22 : 0.085;
      pose.tilt = 0;
      pose.hd = (isRun ? -0.06 : -0.02) + 0.03 * Math.sin(2 * ph);

      // Leg stride with real knee bend during swing phase
      const swingL = Math.max(0, -c);
      const swingR = Math.max(0, c);
      const stride = isRun ? 0.68 : 0.44;
      const knee = isRun ? -0.92 : -0.52;
      pose.lL = [stride * s, knee * swingL, 0, 0];
      pose.lR = [-stride * s, knee * swingR, 0, 0];

      // Counter-swinging arms with bent elbows
      const armAmp = isRun ? 0.85 : 0.48;
      const elbow = isRun ? 1.15 : 0.42;
      pose.aL = [-armAmp * s, elbow + 0.2 * Math.max(0, -s), 0];
      pose.aR = [armAmp * s, elbow + 0.2 * Math.max(0, s), 0];
    } else {
      // Front/back walk: subtle hip sway, alternating knee lift, natural arm swing
      pose.tilt = (isRun ? 0.075 : 0.045) * s;
      pose.lean = 0;
      pose.hd = 0.035 * Math.sin(2 * ph);
      pose.lL = [0.06 + (isRun ? 0.22 : 0.14) * Math.max(0, s), 0, 0, 0];
      pose.lR = [0.06 + (isRun ? 0.22 : 0.14) * Math.max(0, -s), 0, 0, 0];
      pose.aL = [(isRun ? 0.48 : 0.28) * -s, isRun ? 0.65 : 0.28, 0];
      pose.aR = [(isRun ? 0.48 : 0.28) * s, isRun ? 0.65 : 0.28, 0];
    }
    pose.hL = isRun ? 'fist' : 'open';
    pose.hR = isRun ? 'fist' : 'open';
    return true;
  }

  if (act === 'coding' || act === 'type') {
    // Focused laptop coding: both hands brought naturally in front of torso, rapid alternating typing strokes
    const tapL = Math.sin(t * 26);
    const tapR = Math.sin(t * 26 + 2.2);
    const breathe = Math.sin(t * 2.4);
    pose.lean = view === 'side' ? 0.14 : 0.03;
    pose.tilt = 0.02 * Math.sin(t * 1.9);
    pose.hd = -0.14 + 0.03 * Math.sin(t * 3.8);
    pose.look = 0.24 * Math.sin(t * 2.7);
    pose.lookY = -0.022;
    pose.y = 0.008 * breathe;
    if (view === 'side') {
      pose.aL = [0.55 + 0.06 * tapL, 1.02 + 0.12 * tapL, 0];
      pose.aR = [0.55 + 0.06 * tapR, 1.02 + 0.12 * tapR, 0];
    } else {
      // Front view: slight outward elbow, negative forearm bends hands INWARD onto keyboard in front of chest!
      pose.aL = [0.46, -1.36 + 0.10 * tapL, 0];
      pose.aR = [0.46, -1.36 + 0.10 * tapR, 0];
    }
    pose.hL = 'open';
    pose.hR = 'open';
    return true;
  }

  if (act === 'holdPhone') {
    // Holding & tapping/gaming on a real 3D smartphone naturally in front of chest
    const tap = Math.sin(t * 15);
    const sway = Math.sin(t * 2.1);
    pose.tilt = 0.025 * sway;
    pose.hd = -0.12 + 0.02 * Math.sin(t * 3.2);
    pose.look = 0.10 * sway;
    pose.lookY = -0.024;
    pose.y = 0.008 * Math.abs(Math.sin(t * 3.2));
    if (view === 'side') {
      pose.aR = [0.64 + 0.03 * sway, 1.12, 0];
      pose.aL = [0.56 + 0.06 * tap, 0.96 + 0.10 * tap, 0];
    } else {
      // Front view: both forearms tucked naturally INWARD in front of chest!
      pose.aR = [0.38, -1.48 + 0.04 * sway, 0];
      pose.aL = [0.34, -1.36 + 0.12 * tap, 0];
    }
    pose.hR = 'fist';
    pose.hL = 'point';
    return true;
  }

  if (act === 'holdLaptop') {
    // Holding an upright open 3D laptop directly in front of chest while typing
    const tap = Math.sin(t * 16);
    const sway = Math.sin(t * 1.8);
    pose.tilt = -0.015 + 0.018 * sway;
    pose.hd = -0.08 + 0.02 * sway;
    pose.lookY = -0.018;
    if (view === 'side') {
      pose.aL = [0.54, 1.04, 0];
      pose.aR = [0.58 + 0.05 * tap, 1.06 + 0.10 * tap, 0];
    } else {
      // Front view: elbows slightly out, forearms tucked INWARD supporting/typing on laptop in front of torso!
      pose.aL = [0.46, -1.40, 0];
      pose.aR = [0.46, -1.38 + 0.10 * tap, 0];
    }
    pose.hL = 'open';
    pose.hR = 'open';
    return true;
  }

  return false;
}

/** Place the actor root on a support plane and clear the supplied X/Z bounds. */
export function placeStyxRoot([x, y, z], { floorY = y, radius = 0, obstacles = [] } = {}) {
  const bounds = obstacles.map(({ minX, maxX, minZ, maxZ }) => [
    minX - radius, maxX + radius, minZ - radius, maxZ + radius,
  ]);
  const clear = (px, pz) => bounds.every(([left, right, back, front]) =>
    px <= left || px >= right || pz <= back || pz >= front);
  if (clear(x, z)) return [x, floorY, z];
  const xs = [x, ...bounds.flatMap(([left, right]) => [left, right])];
  const zs = [z, ...bounds.flatMap(([, , back, front]) => [back, front])];
  let best;
  let bestDistance = Infinity;
  for (const px of xs) {
    for (const pz of zs) {
      const distance = (px - x) ** 2 + (pz - z) ** 2;
      if (distance >= bestDistance || !clear(px, pz)) continue;
      best = [px, floorY, pz];
      bestDistance = distance;
    }
  }
  return best;
}
