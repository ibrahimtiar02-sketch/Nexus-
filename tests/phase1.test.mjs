import assert from 'node:assert/strict';
import {
  CHARACTER_SCHEMA_VERSION,
  BODY_PART_IDS,
  DIMENSION_MIN,
  DIMENSION_MAX,
  clampDimension,
  createCharacter,
  getPartDimensions,
  hasCustomAdjustments,
  updateCharacterAdjustment,
  resetCharacterPartAdjustment,
  resetCharacterAdjustments
} from '../src/domain/character.js';
import {
  CAMERA_LIMITS,
  createCameraState,
  orbitCamera,
  panCamera,
  zoomCamera,
  setCameraPreset,
  resetCamera,
  stepCamera,
  getCameraPosition
} from '../src/engine/cameraController.js';
import { getStrings, isRTL } from '../src/i18n/translations.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Domain model tests
test('createCharacter returns valid schema with isolated adjustments', () => {
  const c1 = createCharacter('Hero');
  const c2 = createCharacter('Villain');
  assert.equal(c1.name, 'Hero');
  assert.equal(c1.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.notEqual(c1.id, c2.id);
  assert.deepEqual(c1.adjustments, {});
  assert.equal(hasCustomAdjustments(c1), false);
});

test('clampDimension enforces min/max bounds and rounds to 2 decimals', () => {
  assert.equal(clampDimension(0.1), DIMENSION_MIN);
  assert.equal(clampDimension(3.0), DIMENSION_MAX);
  assert.equal(clampDimension(1.126), 1.13);
  assert.equal(clampDimension(NaN), 1);
});

test('updateCharacterAdjustment is immutable and per-character', () => {
  const c1 = createCharacter('A', { id: 'a' });
  const updated = updateCharacterAdjustment(c1, 'head', 'width', 0.15);
  assert.equal(getPartDimensions(c1, 'head').width, 1);
  assert.equal(getPartDimensions(updated, 'head').width, 1.15);
  assert.equal(hasCustomAdjustments(updated), true);

  const resetPart = resetCharacterPartAdjustment(updated, 'head');
  assert.equal(getPartDimensions(resetPart, 'head').width, 1);
  assert.equal(hasCustomAdjustments(resetPart), false);

  const multi = updateCharacterAdjustment(
    updateCharacterAdjustment(c1, 'arms', 'height', 0.2),
    'legs',
    'depth',
    -0.1
  );
  const resetAll = resetCharacterAdjustments(multi);
  assert.equal(hasCustomAdjustments(resetAll), false);
});

test('updateCharacterAdjustment ignores invalid part or dimension', () => {
  const c = createCharacter('Safe', { id: 'safe' });
  assert.equal(updateCharacterAdjustment(c, 'wings', 'width', 0.2), c);
  assert.equal(updateCharacterAdjustment(c, 'head', 'radius', 0.2), c);
  assert.equal(BODY_PART_IDS.length, 4);
});

// 2. Camera controller tests
test('camera presets position camera on expected axes', () => {
  const state = createCameraState('default');

  const front = setCameraPreset(state, 'front');
  const frontPos = getCameraPosition(front.goal);
  assert.ok(Math.abs(frontPos.x) < 1e-6, 'front x should be 0');
  assert.ok(frontPos.z > 0, 'front z should be positive');

  const side = setCameraPreset(state, 'side');
  const sidePos = getCameraPosition(side.goal);
  assert.ok(sidePos.x > 0, 'side x should be positive');
  assert.ok(Math.abs(sidePos.z) < 1e-6, 'side z should be 0');

  const back = setCameraPreset(state, 'back');
  const backPos = getCameraPosition(back.goal);
  assert.ok(Math.abs(backPos.x) < 1e-6, 'back x should be 0');
  assert.ok(backPos.z < 0, 'back z should be negative');

  const reset = resetCamera(back);
  assert.equal(reset.activePreset, 'default');
});

test('orbit, pan, and zoom respect safety limits', () => {
  let state = createCameraState('default');
  state = orbitCamera(state, 1.0, 100);
  assert.equal(state.goal.polar, CAMERA_LIMITS.maxPolar);
  assert.equal(state.activePreset, 'custom');

  state = orbitCamera(state, 0, -200);
  assert.equal(state.goal.polar, CAMERA_LIMITS.minPolar);

  state = zoomCamera(state, -100);
  assert.equal(state.goal.radius, CAMERA_LIMITS.minRadius);
  state = zoomCamera(state, 100);
  assert.equal(state.goal.radius, CAMERA_LIMITS.maxRadius);

  state = panCamera(state, 50000, -50000);
  assert.equal(state.goal.targetY, CAMERA_LIMITS.minTargetY);
  assert.ok(state.goal.targetX >= CAMERA_LIMITS.minTargetX && state.goal.targetX <= CAMERA_LIMITS.maxTargetX);
});

test('stepCamera smoothly interpolates toward goal', () => {
  const initial = createCameraState('default');
  const target = setCameraPreset(initial, 'side');
  const stepped = stepCamera(target, 0.5);
  assert.ok(stepped.current.azimuth > initial.current.azimuth);
  assert.ok(stepped.current.azimuth < target.goal.azimuth);
});

// 3. Localization tests
test('AR (RTL) and EN (LTR) translation objects share matching top-level keys', () => {
  const ar = getStrings('ar');
  const en = getStrings('en');
  assert.equal(isRTL('ar'), true);
  assert.equal(isRTL('en'), false);
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.tabs).sort(), Object.keys(en.tabs).sort());
  assert.deepEqual(Object.keys(ar.parts).sort(), Object.keys(en.parts).sort());
  assert.deepEqual(Object.keys(ar.camera).sort(), Object.keys(en.camera).sort());
  assert.deepEqual(Object.keys(ar.viewport).sort(), Object.keys(en.viewport).sort());
});

test('manual orbit and pan always clear preset to custom', () => {
  for (const preset of ['front', 'side', 'back']) {
    const start = setCameraPreset(createCameraState('default'), preset);
    assert.equal(start.activePreset, preset);
    assert.equal(orbitCamera(start, 0.1, 0).activePreset, 'custom');
    assert.equal(panCamera(start, 10, 5).activePreset, 'custom');
  }
});

test('camera.custom label is localized in both AR and EN', () => {
  assert.equal(getStrings('ar').camera.custom, 'مخصص');
  assert.equal(getStrings('en').camera.custom, 'Custom');
});

console.log(`\nALL ${passed} UNIT TESTS PASSED`);
