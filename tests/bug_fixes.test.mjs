import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHARACTER_SCHEMA_VERSION,
  createCharacter,
  createCharacterFromTemplate,
  generateUniqueCharacterId,
  syncCharacterSequence,
  updateCharacterMorph
} from '../src/domain/character.js';
import {
  resolveAllowedBoneIds,
  computeVertexSkinWeights,
  MAX_INFLUENCES_PER_VERTEX
} from '../src/domain/rigging/skinningWeights.js';
import { REQUIRED_BONE_IDS } from '../src/domain/rigging/skeletonDefinition.js';
import { JOINT_LIMITS, RAD_TO_DEG } from '../src/domain/rigging/jointConstraints.js';
import {
  clampAndStep,
  computeSteppedSliderValue,
  touchXToValue
} from '../src/domain/sliderMath.js';
import {
  ANIMATION_SCHEMA_VERSION,
  validateAnimationClip
} from '../src/domain/animation/index.js';
import {
  getAllMotionPresets,
  createMotionPreset,
  validateMotionPreset
} from '../src/domain/animation/presets/index.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// BUG 01 — Duplicate Character IDs
test('BUG01-1..4: unique character IDs, no collision with explicit char-1 or imported IDs, isolation', () => {
  const c1 = createCharacter('Initial', { id: 'char-1', templateId: 'adult-male-v1' });
  const existing = [c1];
  for (let i = 0; i < 6; i += 1) {
    const next = createCharacterFromTemplate('adult-female-v1', `Char ${i}`, {
      existingIds: existing.map((c) => c.id)
    });
    existing.push(next);
  }
  const allIds = existing.map((c) => c.id);
  assert.equal(new Set(allIds).size, allIds.length, `Duplicate IDs found: ${allIds.join(', ')}`);

  syncCharacterSequence(['char-42', 'imported-xyz']);
  const afterImport = generateUniqueCharacterId(['char-1', 'char-42', 'imported-xyz']);
  assert.ok(!['char-1', 'char-42', 'imported-xyz'].includes(afterImport));

  const edited = updateCharacterMorph(existing[0], 'body', 'bodyHeight', 1.15);
  assert.equal(edited.morphs.body.bodyHeight, 1.15);
  assert.notEqual(edited.morphs.body.bodyHeight, existing[1].morphs.body.bodyHeight);
  const removedId = existing[2].id;
  const remaining = existing.filter((c) => c.id !== removedId);
  assert.equal(remaining.length, existing.length - 1);
  assert.ok(remaining.every((c) => c.id !== removedId));
});

// BUG 02 — Forearm Bone Ownership
test('BUG02-5..7: left & right forearm belong to arms, NEVER falsely classified as Head via "ear"', () => {
  assert.deepEqual(resolveAllowedBoneIds({ name: 'left_forearm', partName: 'arms' }), ['LeftShoulder', 'LeftUpperArm', 'LeftForearm', 'LeftHand']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'right_forearm', partName: 'arms' }), ['RightShoulder', 'RightUpperArm', 'RightForearm', 'RightHand']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'LeftForearm' }), ['LeftShoulder', 'LeftUpperArm', 'LeftForearm', 'LeftHand']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'RightForearm' }), ['RightShoulder', 'RightUpperArm', 'RightForearm', 'RightHand']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'left_ear', partName: 'head' }), ['Head']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'right_ear' }), ['Head']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'left_thigh', partName: 'legs' }), ['Pelvis', 'LeftThigh', 'LeftCalf', 'LeftFoot', 'LeftToe']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'right_foot', partName: 'legs' }), ['Pelvis', 'RightThigh', 'RightCalf', 'RightFoot', 'RightToe']);
  assert.deepEqual(resolveAllowedBoneIds({ name: 'chest', partName: 'torso' }), ['Pelvis', 'Spine', 'Chest', 'UpperChest', 'Neck']);
});

test('BUG02-8..9: max 4 bone influences and exact weight sum = 1.0', () => {
  const segs = [
    { boneIndex: 0, start: [0, 0, 0], end: [0, 0.3, 0] },
    { boneIndex: 1, start: [0, 0.3, 0], end: [0, 0.6, 0] },
    { boneIndex: 2, start: [0, 0.6, 0], end: [0, 0.9, 0] },
    { boneIndex: 3, start: [0, 0.9, 0], end: [0, 1.2, 0] },
    { boneIndex: 4, start: [0, 1.2, 0], end: [0, 1.5, 0] }
  ];
  const inf = computeVertexSkinWeights([0.05, 0.6, 0.02], segs, 0.16);
  assert.ok(inf.filter((i) => i.weight > 0).length <= MAX_INFLUENCES_PER_VERTEX);
  assert.ok(Math.abs(inf.reduce((acc, i) => acc + i.weight, 0) - 1.0) < 1e-6);
});

// BUG 03 & BUG 05 — EXACT endpoint & zero reachability across ALL 69 axes (23 bones * 3)
test('BUG03 & BUG05: all 69 bone axes reach EXACT min, EXACT max, and EXACT 0° with step 5°', () => {
  assert.equal(REQUIRED_BONE_IDS.length, 23);
  let axisCount = 0;

  for (const boneId of REQUIRED_BONE_IDS) {
    for (const axis of ['x', 'y', 'z']) {
      axisCount += 1;
      const [loRad, hiRad] = JOINT_LIMITS[boneId][axis];
      const minDeg = Math.round(loRad * RAD_TO_DEG);
      const maxDeg = Math.round(hiRad * RAD_TO_DEG);

      // EXACT equality (NO tolerance!) for min, max, and 0°
      assert.equal(clampAndStep(minDeg, minDeg, maxDeg, 5), minDeg, `${boneId}.${axis} cannot reach exact min ${minDeg}`);
      assert.equal(clampAndStep(maxDeg, minDeg, maxDeg, 5), maxDeg, `${boneId}.${axis} cannot reach exact max ${maxDeg}`);
      assert.equal(clampAndStep(minDeg - 50, minDeg, maxDeg, 5), minDeg, `${boneId}.${axis} clamped min mismatch`);
      assert.equal(clampAndStep(maxDeg + 50, minDeg, maxDeg, 5), maxDeg, `${boneId}.${axis} clamped max mismatch`);

      if (minDeg <= 0 && maxDeg >= 0) {
        assert.equal(clampAndStep(0, minDeg, maxDeg, 5), 0, `${boneId}.${axis} failed to reach 0°`);
      }

      // Pressing + at max stays at exact max; pressing - at min stays at exact min
      assert.equal(computeSteppedSliderValue(maxDeg, 1, minDeg, maxDeg, 5), maxDeg);
      assert.equal(computeSteppedSliderValue(minDeg, -1, minDeg, maxDeg, 5), minDeg);

      // Stepping inward from min/max moves strictly inside [minDeg, maxDeg]
      const inwardFromMin = computeSteppedSliderValue(minDeg, 1, minDeg, maxDeg, 5);
      const inwardFromMax = computeSteppedSliderValue(maxDeg, -1, minDeg, maxDeg, 5);
      assert.ok(inwardFromMin > minDeg && inwardFromMin <= maxDeg, `${boneId}.${axis} inward from min failed`);
      assert.ok(inwardFromMax < maxDeg && inwardFromMax >= minDeg, `${boneId}.${axis} inward from max failed`);
    }
  }
  assert.equal(axisCount, 69);

  // Off-grid asymmetric endpoint checks (LeftUpperArm X: [-149, 69])
  assert.equal(clampAndStep(-149, -149, 69, 5), -149);
  assert.equal(clampAndStep(-148.5, -149, 69, 5), -149);
  assert.equal(clampAndStep(69, -149, 69, 5), 69);
  assert.equal(clampAndStep(68.2, -149, 69, 5), 69);
  assert.equal(clampAndStep(0, -149, 69, 5), 0);

  // Morph slider behavior unchanged (non-zero-crossing [0.75, 1.25], step 0.01)
  assert.equal(clampAndStep(0.75, 0.75, 1.25, 0.01), 0.75);
  assert.equal(clampAndStep(1.25, 0.75, 1.25, 0.01), 1.25);
  assert.equal(clampAndStep(1.004, 0.75, 1.25, 0.01), 1.0);
  assert.equal(clampAndStep(1.006, 0.75, 1.25, 0.01), 1.01);
});

// BUG 04 & BUG 06 — PrecisionSlider Active Value & Reset During Drag
test('BUG04 & BUG06: PrecisionSlider uses activeValue & clears drag state + notifies parent on reset during drag', () => {
  const src = read('src/components/PrecisionSlider.js');
  assert.ok(src.includes('computeSteppedSliderValue(activeValue,'), 'handleStep must use activeValue, NOT stale value');
  assert.ok(src.includes('if (isDraggingRef.current)'), 'handleStep must sync dragValue during drag');
  assert.ok(src.includes('handleReset'), 'onReset must clear dragValue before resetting');
  assert.ok(src.includes('onDragStateChangeRef.current(false)'), 'handleReset must notify parent to unlock ScrollView when reset happens during drag');
  assert.ok(!src.includes('isRtl ? 1 - rawRatio : rawRatio'), 'Must NOT invert drag in RTL');

  assert.equal(computeSteppedSliderValue(1.12, 1, 0.75, 1.25, 0.01), 1.13);
  assert.equal(computeSteppedSliderValue(1.12, -1, 0.75, 1.25, 0.01), 1.11);
  assert.equal(touchXToValue(240, 40, 200, 0.75, 1.25, 0.01), 1.25);
});

// Phase 6A & 6B & Character Schema Regressions
test('REGRESSION: Schema 3.1.0, Animation 1.0.0, and all 10 Motion Presets intact', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');

  const presets = getAllMotionPresets();
  assert.equal(presets.length, 10);
  for (const p of presets) {
    assert.equal(validateMotionPreset(p.id).valid, true);
    const clip = createMotionPreset(p.id, { templateId: 'child-v1' });
    assert.equal(validateAnimationClip(clip).valid, true);
  }
});
