import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANIMATION_SCHEMA_VERSION,
  INTERPOLATION_TYPES,
  IDENTITY_QUATERNION,
  createKeyframe,
  createRootOffsetKeyframe,
  createAnimationClip,
  evaluateAnimationClip,
  validateBoneId,
  validateAnimationClip,
  normalizeQuaternion,
  interpolateQuaternions,
  serializeAnimationClip,
  deserializeAnimationClip,
  validateAnimationJSON,
  quaternionLength
} from '../src/domain/animation/index.js';
import { REQUIRED_BONE_IDS } from '../src/domain/rigging/skeletonDefinition.js';
import { CHARACTER_SCHEMA_VERSION, createCharacter } from '../src/domain/character.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function quatFromAxisAngleX(rad) {
  const half = rad / 2;
  return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
}

function makeSampleClip(overrides = {}) {
  return createAnimationClip({
    id: 'clip-test-01',
    name: 'Arm Lift Test',
    duration: 2.0,
    frameRate: 30,
    loop: true,
    tracks: {
      LeftUpperArm: [
        { time: 0.0, rotation: IDENTITY_QUATERNION, interpolation: INTERPOLATION_TYPES.LINEAR },
        { time: 1.0, rotation: quatFromAxisAngleX(-Math.PI / 2), interpolation: INTERPOLATION_TYPES.SMOOTH },
        { time: 2.0, rotation: IDENTITY_QUATERNION, interpolation: INTERPOLATION_TYPES.LINEAR }
      ]
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: 0, z: 0 }, interpolation: INTERPOLATION_TYPES.LINEAR },
      { time: 1.0, offset: { x: 0, y: 0.12, z: 0 }, interpolation: INTERPOLATION_TYPES.LINEAR },
      { time: 2.0, offset: { x: 0, y: 0, z: 0 }, interpolation: INTERPOLATION_TYPES.LINEAR }
    ],
    metadata: { author: 'NEXUS', note: 'unit-test' },
    ...overrides
  });
}

test('6A-01: creates valid AnimationClip with schemaVersion and defaults', () => {
  const clip = makeSampleClip();
  assert.equal(clip.id, 'clip-test-01');
  assert.equal(clip.name, 'Arm Lift Test');
  assert.equal(clip.duration, 2.0);
  assert.equal(clip.frameRate, 30);
  assert.equal(clip.loop, true);
  assert.equal(clip.schemaVersion, ANIMATION_SCHEMA_VERSION);
  assert.equal(validateAnimationClip(clip).valid, true);
});

test('6A-02: creates valid normalized Quaternion Keyframes', () => {
  const kf = createKeyframe({
    time: 0.5,
    boneId: 'RightForearm',
    rotation: { x: 0, y: 2, z: 0, w: 2 },
    interpolation: INTERPOLATION_TYPES.SMOOTH,
    easing: 'ease-in-out'
  });
  assert.equal(kf.boneId, 'RightForearm');
  assert.equal(kf.interpolation, 'SMOOTH');
  assert.equal(kf.easing, 'ease-in-out');
  assert.ok(Math.abs(quaternionLength(kf.rotation) - 1) < 1e-6);
});

test('6A-03: rejects clip without id', () => {
  assert.throws(() => createAnimationClip({ name: 'No ID', duration: 1.0 }));
  const report = validateAnimationClip({
    id: '',
    name: 'No ID',
    duration: 1.0,
    frameRate: 30,
    loop: false,
    tracks: {},
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.toLowerCase().includes('id')));
});

test('6A-04: rejects zero or negative duration', () => {
  assert.throws(() => createAnimationClip({ id: 'c1', name: 'Zero', duration: 0 }));
  assert.throws(() => createAnimationClip({ id: 'c2', name: 'Neg', duration: -1.5 }));
  const report = validateAnimationClip({
    id: 'c3',
    name: 'BadDur',
    duration: 0,
    frameRate: 30,
    loop: false,
    tracks: {},
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.toLowerCase().includes('duration')));
});

test('6A-05: rejects invalid quaternions (NaN, Infinity, zero-length)', () => {
  assert.throws(() => normalizeQuaternion({ x: 0, y: 0, z: 0, w: 0 }));
  assert.throws(() => normalizeQuaternion({ x: NaN, y: 0, z: 0, w: 1 }));
  assert.throws(() => normalizeQuaternion({ x: 0, y: Infinity, z: 0, w: 1 }));

  const report = validateAnimationClip({
    id: 'bad-q',
    name: 'Bad Quat',
    duration: 1.0,
    frameRate: 30,
    loop: false,
    tracks: {
      Head: [{ time: 0, boneId: 'Head', rotation: { x: 0, y: 0, z: 0, w: 0 }, interpolation: 'LINEAR' }]
    },
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.toLowerCase().includes('quaternion')));
});

test('6A-06: validates all 23 real skeleton bone IDs', () => {
  assert.equal(REQUIRED_BONE_IDS.length, 23);
  for (const id of REQUIRED_BONE_IDS) {
    assert.equal(validateBoneId(id), true, `Expected valid boneId: ${id}`);
  }
});

test('6A-07: rejects unknown / nonexistent bone IDs', () => {
  assert.equal(validateBoneId('LeftWing'), false);
  assert.equal(validateBoneId('FakeBone'), false);
  const report = validateAnimationClip({
    id: 'bad-bone',
    name: 'Bad Bone',
    duration: 1.0,
    frameRate: 30,
    loop: false,
    tracks: {
      FakeBone: [{ time: 0, boneId: 'FakeBone', rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' }]
    },
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.includes('FakeBone')));
});

test('6A-08: sorts keyframes ascending on creation and warns if unsorted on raw validation', () => {
  const clip = createAnimationClip({
    id: 'sort-test',
    name: 'Sort Test',
    duration: 2.0,
    tracks: {
      Head: [
        { time: 1.5, rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' },
        { time: 0.2, rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' },
        { time: 0.9, rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' }
      ]
    }
  });
  assert.deepEqual(clip.tracks.Head.map((k) => k.time), [0.2, 0.9, 1.5]);

  const rawReport = validateAnimationClip({
    id: 'unsorted',
    name: 'Unsorted',
    duration: 2.0,
    frameRate: 30,
    loop: false,
    tracks: {
      Head: [
        { time: 1.0, boneId: 'Head', rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' },
        { time: 0.2, boneId: 'Head', rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' }
      ]
    },
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(rawReport.valid, true);
  assert.ok(rawReport.warnings.some((w) => w.toLowerCase().includes('not sorted')));
});

test('6A-09: detects duplicate keyframes at same time for same bone', () => {
  const report = validateAnimationClip({
    id: 'dup-kf',
    name: 'Duplicate KF',
    duration: 1.0,
    frameRate: 30,
    loop: false,
    tracks: {
      Neck: [
        { time: 0.5, boneId: 'Neck', rotation: IDENTITY_QUATERNION, interpolation: 'LINEAR' },
        { time: 0.5, boneId: 'Neck', rotation: quatFromAxisAngleX(0.3), interpolation: 'LINEAR' }
      ]
    },
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.toLowerCase().includes('duplicate keyframe')));
});

test('6A-10: STEP interpolation holds start value until t=1', () => {
  const q0 = IDENTITY_QUATERNION;
  const q1 = quatFromAxisAngleX(Math.PI / 2);
  const mid = interpolateQuaternions(q0, q1, 0.75, INTERPOLATION_TYPES.STEP);
  const end = interpolateQuaternions(q0, q1, 1.0, INTERPOLATION_TYPES.STEP);
  assert.ok(Math.abs(mid.w - q0.w) < 1e-6);
  assert.ok(Math.abs(end.w - q1.w) < 1e-6);
});

test('6A-11: LINEAR interpolation produces exact quaternion midpoint', () => {
  const q0 = IDENTITY_QUATERNION;
  const q1 = quatFromAxisAngleX(Math.PI / 2);
  const mid = interpolateQuaternions(q0, q1, 0.5, INTERPOLATION_TYPES.LINEAR);
  const expected = quatFromAxisAngleX(Math.PI / 4);
  assert.ok(Math.abs(mid.x - expected.x) < 1e-5);
  assert.ok(Math.abs(mid.w - expected.w) < 1e-5);
});

test('6A-12: SMOOTH interpolation eases slowly near endpoints and matches midpoint', () => {
  const q0 = IDENTITY_QUATERNION;
  const q1 = quatFromAxisAngleX(Math.PI / 2);
  const linEarly = interpolateQuaternions(q0, q1, 0.25, INTERPOLATION_TYPES.LINEAR);
  const smEarly = interpolateQuaternions(q0, q1, 0.25, INTERPOLATION_TYPES.SMOOTH);
  const smMid = interpolateQuaternions(q0, q1, 0.5, INTERPOLATION_TYPES.SMOOTH);
  assert.ok(Math.abs(smEarly.x) < Math.abs(linEarly.x), 'Smoothstep must ease slower near t=0');
  const expectedMid = quatFromAxisAngleX(Math.PI / 4);
  assert.ok(Math.abs(smMid.x - expectedMid.x) < 1e-5);
});

test('6A-13: rootOffset is optional, validated, and independent from rig.rotations & morphs', () => {
  const ch = createCharacter('Test Char', { templateId: 'adult-male-v1' });
  const beforeRig = JSON.stringify(ch.rig);
  const beforeMorphs = JSON.stringify(ch.morphs);

  const clip = makeSampleClip();
  const sample = evaluateAnimationClip(clip, 0.5);
  assert.ok(Math.abs(sample.rootOffset.y - 0.06) < 1e-5);

  assert.equal(JSON.stringify(ch.rig), beforeRig);
  assert.equal(JSON.stringify(ch.morphs), beforeMorphs);

  assert.throws(() => createRootOffsetKeyframe({ time: 0, offset: { x: NaN, y: 0, z: 0 } }));
});

test('6A-14 & 6A-15 & 6A-18: JSON serialize/deserialize roundtrip preserves all clip data losslessly', () => {
  const original = makeSampleClip();
  const json = serializeAnimationClip(original);
  const restored = deserializeAnimationClip(json);
  assert.deepEqual(restored, original);
  assert.equal(validateAnimationClip(restored).valid, true);
});

test('6A-16: rejects malformed JSON with descriptive error message', () => {
  const res = validateAnimationJSON('{ broken json');
  assert.equal(res.valid, false);
  assert.ok(res.errors[0].includes('Malformed JSON'));
  assert.throws(() => deserializeAnimationClip('{ broken json'));
});

test('6A-17: rejects unsupported animation schemaVersion', () => {
  const bad = { ...makeSampleClip(), schemaVersion: '9.9.9' };
  const report = validateAnimationClip(bad);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((e) => e.includes('9.9.9')));
});

test('6A-19: Animation Domain Core has zero Three.js / React / React Native imports', () => {
  const dir = path.join(ROOT, 'src/domain/animation');
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.js')) continue;
    const src = read(`src/domain/animation/${file}`);
    assert.ok(!/from\s+['"]three['"]/.test(src), `${file} must NOT import three`);
    assert.ok(!/from\s+['"]react['"]/.test(src), `${file} must NOT import react`);
    assert.ok(!/from\s+['"]react-native['"]/.test(src), `${file} must NOT import react-native`);
  }
});

test('6A-20: Character Schema remains 3.1.0 with animations array intact', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  const ch = createCharacter('Guard', { templateId: 'adult-female-v1' });
  assert.ok(Array.isArray(ch.animations));
});
