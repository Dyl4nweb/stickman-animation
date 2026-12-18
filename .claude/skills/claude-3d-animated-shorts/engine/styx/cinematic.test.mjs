import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePropUrl, vertigoDistance, createCameraDirector, walkAlong, resolveHeldPropPose, subscribeCtaState } from './cinematic.mjs';
import { applyEnhancedAct } from './styx-motion.mjs';

test('resolvePropUrl builds valid Kenney and KayKit URLs', () => {
  assert.equal(resolvePropUrl('kenney', 'desk'), '/assets/props/kenney/desk.glb');
  assert.equal(resolvePropUrl('kaykit', 'couch_pillows'), '/assets/props/kaykit/couch_pillows.gltf');
  assert.throws(() => resolvePropUrl('unknown', 'desk'), /Unknown prop kit/);
});

test('vertigoDistance preserves optical subject height across FOV changes', () => {
  const d0 = 5.0;
  const d1 = vertigoDistance(d0, 42, 30);
  const h0 = d0 * Math.tan((42 * Math.PI) / 360);
  const h1 = d1 * Math.tan((30 * Math.PI) / 360);
  assert.ok(Math.abs(h0 - h1) < 1e-6, 'apparent subject height stays optically locked');
  assert.ok(d1 > d0, 'narrowing FOV pulls camera smoothly back');
});

test('createCameraDirector dollyZoom narrows FOV and pulls back smoothly with controlled tilt', () => {
  let lastLook = null;
  let lastRoll = 0;
  const mockCamera = {
    fov: 39,
    position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    updateProjectionMatrix() {},
    lookAt(x, y, z) { lastLook = [x, y, z]; },
    rotateZ(r) { lastRoll += r; },
  };
  const mockPost = {
    bokeh: { enabled: false, uniforms: { focus: { value: 5 }, aperture: { value: 0.01 } } },
  };

  const dir = createCameraDirector(mockCamera, mockPost);
  dir.setDOF({ enabled: true, focus: 5.2, aperture: 0.0085 });
  assert.equal(mockPost.bokeh.enabled, true);

  dir.dollyZoom([0, 1.5, 5.0], [0, 1.2, 0], 0);
  const startZ = mockCamera.position.z;
  const startFov = mockCamera.fov;

  dir.dollyZoom([0, 1.5, 5.0], [0, 1.2, 0], 1);
  assert.ok(mockCamera.position.z > startZ, 'camera pulls back optically during dollyZoom');
  assert.ok(mockCamera.fov < startFov, 'FOV narrows during dollyZoom');
  assert.deepEqual(lastLook, [0, 1.2, 0]);
  assert.ok(lastRoll > 0 && lastRoll <= 0.05, 'subtle controlled Dutch tilt');
});

test('createCameraDirector snapZoom stays subtle and deterministic', () => {
  const mockCamera = {
    fov: 39,
    position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    updateProjectionMatrix() {},
    lookAt() {},
    rotateZ() {},
  };
  const dir = createCameraDirector(mockCamera, null);

  dir.snapZoom([0, 1.5, 5.5], [0, 1.2, 0], 0.0);
  assert.equal(mockCamera.fov, 39);
  dir.snapZoom([0, 1.5, 5.5], [0, 1.2, 0], 1.0);
  assert.equal(mockCamera.fov, 33);
});

test('walkAlong synchronizes stridePhase to real ground distance and turns front on arrival', () => {
  const actor = { state: { p: [0, 0, 0] } };
  walkAlong(actor, [-2.0, 0, 0], [0.0, 0, 0], 0.5, { arriveAct: 'coding', strideMeters: 1.0 });
  assert.equal(actor.state.view, 'side');
  assert.equal(actor.state.dir, 1);
  assert.equal(actor.state.act, 'realWalk');
  assert.ok(Math.abs(actor.state.stridePhase - Math.PI * 2) < 1e-6, '1m traveled = 1 full stride cycle');

  walkAlong(actor, [-2.0, 0, 0], [0.0, 0, 0], 1.0, { arriveAct: 'coding' });
  assert.equal(actor.state.view, 'front');
  assert.equal(actor.state.act, 'coding');
});

test('applyEnhancedAct drives coding, holdPhone, holdLaptop, realWalk, and realRun kinematics', () => {
  for (const act of ['realWalk', 'realRun', 'coding', 'holdPhone', 'holdLaptop']) {
    const pose = {};
    const ok = applyEnhancedAct(pose, { act, lf: 15, view: 'side' }, 15, { view: 'side' });
    assert.equal(ok, true, `${act} handled`);
    assert.ok(Array.isArray(pose.aL) && Array.isArray(pose.aR), `${act} animates both arms`);
  }
  // In front view, holdLaptop / holdPhone / coding bend forearms INWARD (< 0) in front of the torso
  for (const act of ['coding', 'holdPhone', 'holdLaptop']) {
    const frontPose = {};
    applyEnhancedAct(frontPose, { act, lf: 10, view: 'front' }, 10, { view: 'front' });
    assert.ok(frontPose.aL[1] < 0 && frontPose.aR[1] < 0, `${act} tucks forearms inward in front view`);
  }
});

test('resolveHeldPropPose aims screens toward the character (facing: user) across front, side, and back views', () => {
  const front = resolveHeldPropPose('front', 1, { offset: [0, 0.02, 0.16], rot: [0, 0, 0] });
  assert.ok(Math.abs(front.rot[1] - Math.PI) < 1e-6, 'front view aims screen (-Z) toward character, not camera');

  const sideR = resolveHeldPropPose('side', 1, { offset: [0, 0.02, 0.18], rot: [0, 0, 0] });
  assert.ok(Math.abs(sideR.rot[1] + Math.PI / 2) < 1e-6, 'side right view aims screen (-X) toward character');
  assert.ok(sideR.offset[0] > 0, 'side right places prop forward along +X');

  const sideL = resolveHeldPropPose('side', -1, { offset: [0, 0.02, 0.18], rot: [0, 0, 0] });
  assert.ok(Math.abs(sideL.rot[1] - Math.PI / 2) < 1e-6, 'side left view aims screen (+X) toward character');
  assert.ok(sideL.offset[0] < 0, 'side left places prop forward along -X');

  const camShow = resolveHeldPropPose('front', 1, { facing: 'camera', offset: [0, 0.02, 0.16], rot: [0, 0.2, 0] });
  assert.ok(Math.abs(camShow.rot[1] - 0.2) < 1e-6, 'opt-in facing: camera preserves camera-facing angle');
});

test('subscribeCtaState progresses smoothly through pop-in, cursor glide, click press, and subscribed bell', () => {
  const s0 = subscribeCtaState(0.05);
  assert.equal(s0.subscribed, false);
  assert.equal(s0.pressing, false);

  const sClick = subscribeCtaState(0.49);
  assert.equal(sClick.pressing, true);
  assert.ok(sClick.btnScale < 1, 'button compresses on click');
  assert.ok(sClick.cursorScale < 1, 'cursor presses down on click');

  const sDone = subscribeCtaState(0.65);
  assert.equal(sDone.subscribed, true);
  assert.ok(Math.abs(sDone.bellAngle) > 0, 'notification bell rings after subscribe click');
});

