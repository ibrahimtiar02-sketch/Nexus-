import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getAllMotionPresets,
  getMotionPresetById,
  getMotionPresetsByCategory,
  createMotionPreset,
  validateMotionPreset,
  getTemplateHeightScale
} from '../src/domain/animation/presets/index.js';
import {
  ANIMATION_SCHEMA_VERSION,
  validateAnimationClip,
  validateBoneId,
  quaternionLength,
  serializeAnimationClip,
  deserializeAnimationClip
} from '../src/domain/animation/index.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';

const ROOT = process.cwd();
const EXPECTED_IDS = [
  'motion.idle',
  'motion.walk',
  'motion.run',
  'motion.jump',
  'motion.sit',
  'motion.stand-up',
  'motion.wave',
  'motion.talk',
  'motion.turn-left',
  'motion.turn-right'
];

test('6B-01 & 6B-02: registers all 10 required presets with unique stable IDs', () => {
  const all = getAllMotionPresets();
  assert.equal(all.length, 10);
  const ids = all.map((p) => p.id);
  assert.equal(new Set(ids).size, 10);
  for (const expectedId of EXPECTED_IDS) {
    assert.ok(ids.includes(expectedId), `Missing preset id: ${expectedId}`);
  }
});

test('6B-03: retrieves preset by ID and returns null for unknown ID', () => {
  const walk = getMotionPresetById('motion.walk');
  assert.ok(walk);
  assert.equal(walk.name, 'Walking');
  assert.equal(getMotionPresetById('motion.nonexistent'), null);
});

test('6B-04: filters presets accurately by category', () => {
  const loco = getMotionPresetsByCategory('locomotion');
  assert.deepEqual(loco.map((p) => p.id).sort(), ['motion.run', 'motion.walk']);
  assert.equal(getMotionPresetsByCategory('gesture').length, 2);
  assert.equal(getMotionPresetsByCategory('transition').length, 2);
  assert.equal(getMotionPresetsByCategory('turn').length, 2);
  assert.equal(getMotionPresetsByCategory('idle').length, 1);
  assert.equal(getMotionPresetsByCategory('action').length, 1);
});

test('6B-05 & 6B-06: createMotionPreset returns independent clone without mutating registry', () => {
  const copy1 = createMotionPreset('motion.idle');
  const copy2 = createMotionPreset('motion.idle');
  assert.notEqual(copy1, copy2);
  copy1.name = 'MUTATED';
  copy1.tracks.Head[0].time = 999;
  assert.equal(getMotionPresetById('motion.idle').name, 'Idle');
  assert.equal(getMotionPresetById('motion.idle').tracks.Head[0].time, 0);
  assert.equal(copy2.name, 'Idle');
});

test('6B-07 to 6B-10: all 10 presets pass Phase 6A validation (schema, bones, normalized quaternions, timing)', () => {
  for (const id of EXPECTED_IDS) {
    const report = validateMotionPreset(id);
    assert.equal(report.valid, true, `${id} failed validation: ${report.errors.join(' | ')}`);
    assert.equal(report.errors.length, 0);

    const clip = createMotionPreset(id);
    assert.equal(clip.schemaVersion, ANIMATION_SCHEMA_VERSION);
    assert.ok(clip.duration > 0);
    assert.ok(Object.keys(clip.tracks).length >= 4, `${id} must animate at least 4 bones`);

    for (const [boneId, list] of Object.entries(clip.tracks)) {
      assert.equal(validateBoneId(boneId), true, `${id} uses invalid bone ${boneId}`);
      assert.ok(list.length >= 2, `${id} track ${boneId} must have >= 2 keyframes`);
      for (const kf of list) {
        assert.ok(Math.abs(quaternionLength(kf.rotation) - 1) < 1e-5, `${id}:${boneId} quaternion not normalized`);
        assert.ok(kf.time >= 0 && kf.time <= clip.duration);
      }
    }
  }
});

test('6B-11 & 6B-14 & 6B-15: looping vs transitional presets use appropriate loop policies', () => {
  for (const id of ['motion.idle', 'motion.walk', 'motion.run', 'motion.wave', 'motion.talk']) {
    assert.equal(getMotionPresetById(id).loop, true, `${id} should loop`);
  }
  for (const id of ['motion.jump', 'motion.sit', 'motion.stand-up', 'motion.turn-left', 'motion.turn-right']) {
    assert.equal(getMotionPresetById(id).loop, false, `${id} should NOT loop`);
  }
});

test('6B-12 & 6B-13: rootOffset scales proportionally across Male, Female, and Child templates', () => {
  const sMale = getTemplateHeightScale('adult-male-v1');
  const sFemale = getTemplateHeightScale('adult-female-v1');
  const sChild = getTemplateHeightScale('child-v1');

  assert.equal(sMale, 1);
  assert.ok(sFemale < sMale && sFemale > 0.85);
  assert.ok(sChild < sFemale && sChild > 0.5);

  for (const templateId of ['adult-male-v1', 'adult-female-v1', 'child-v1']) {
    for (const id of EXPECTED_IDS) {
      const clip = createMotionPreset(id, { templateId });
      assert.equal(validateAnimationClip(clip).valid, true, `${id} invalid on ${templateId}`);
      assert.equal(clip.metadata.templateId, templateId);
    }
  }

  const jumpMale = createMotionPreset('motion.jump', { templateId: 'adult-male-v1' });
  const jumpChild = createMotionPreset('motion.jump', { templateId: 'child-v1' });
  const peakMale = Math.max(...jumpMale.rootOffset.map((k) => k.offset.y));
  const peakChild = Math.max(...jumpChild.rootOffset.map((k) => k.offset.y));
  assert.ok(peakChild < peakMale, 'Child jump height must scale proportionally smaller than Male');
});

test('6B-16: rejects invalid / unknown preset IDs', () => {
  assert.throws(() => createMotionPreset('motion.fly'));
  const report = validateMotionPreset('motion.fly');
  assert.equal(report.valid, false);
  assert.ok(report.errors.length > 0);
});

test('6B-17: all 10 presets roundtrip cleanly through JSON serialization without data loss', () => {
  for (const id of EXPECTED_IDS) {
    const original = createMotionPreset(id, { templateId: 'adult-female-v1' });
    const json = serializeAnimationClip(original);
    const restored = deserializeAnimationClip(json);
    assert.deepEqual(restored, original, `${id} lost data during JSON roundtrip`);
  }
});

test('6B-18: presets layer is pure JS (zero Three.js/React imports) & Schema 3.1.0 untouched', () => {
  const dir = path.join(ROOT, 'src/domain/animation/presets');
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.ok(!/from\s+['"]three['"]/.test(src), `${file} must NOT import three`);
    assert.ok(!/from\s+['"]react['"]/.test(src), `${file} must NOT import react`);
    assert.ok(!/from\s+['"]react-native['"]/.test(src), `${file} must NOT import react-native`);
  }
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
});
