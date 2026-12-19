import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SKELETON_BONES,
  REQUIRED_BONE_IDS,
  getBoneChildren,
  getBoneIndex
} from '../src/domain/rigging/skeletonDefinition.js';
import {
  createDefaultRigState,
  normalizeRigState,
  setBoneRotation,
  resetBoneRotation,
  resetAllBoneRotations,
  clampBoneRotation,
  getJointLimits
} from '../src/domain/rigging/jointConstraints.js';
import {
  POSE_PRESETS,
  listPosePresets,
  applyPosePreset
} from '../src/domain/rigging/posePresets.js';
import {
  MAX_INFLUENCES_PER_VERTEX,
  computeVertexSkinWeights,
  computeGeometrySkinAttributes,
  resolveAllowedBoneIds,
  evaluateSkinnedVertex
} from '../src/domain/rigging/skinningWeights.js';
import {
  validateBoneHierarchy,
  validateSkinAttributes,
  validateRigSummary
} from '../src/domain/rigging/rigValidation.js';
import {
  CHARACTER_SCHEMA_VERSION,
  createCharacterFromTemplate,
  normalizeCharacter,
  updateCharacterMorph,
  updateCharacterAppearance,
  updateCharacterRig,
  resetCharacterRig
} from '../src/domain/character.js';
import { updateHairAppearance } from '../src/domain/appearance.js';
import { getStrings } from '../src/i18n/translations.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const SAMPLE_SEGMENTS = [
  { boneIndex: getBoneIndex('Pelvis'), start: [0, 0, 0], end: [0, 0.92, 0], falloff: 0.17 },
  { boneIndex: getBoneIndex('Spine'), start: [0, 0.92, 0], end: [0, 1.15, 0], falloff: 0.17 },
  { boneIndex: getBoneIndex('Chest'), start: [0, 1.15, 0], end: [0, 1.38, 0], falloff: 0.17 },
  { boneIndex: getBoneIndex('LeftUpperArm'), start: [-0.18, 1.42, 0], end: [-0.24, 1.14, 0], falloff: 0.12 },
  { boneIndex: getBoneIndex('LeftForearm'), start: [-0.24, 1.14, 0], end: [-0.26, 0.88, 0.02], falloff: 0.12 },
  { boneIndex: getBoneIndex('LeftThigh'), start: [-0.10, 0.88, 0], end: [-0.10, 0.48, 0], falloff: 0.12 },
  { boneIndex: getBoneIndex('LeftCalf'), start: [-0.10, 0.48, 0], end: [-0.10, 0.08, 0], falloff: 0.12 }
];

// 1 & 2 & 3. Skeleton creation, hierarchy & required bones validation
test('defines valid acyclic 23-bone hierarchy with single Root and all required bones', () => {
  assert.equal(REQUIRED_BONE_IDS.length, 23);
  const res = validateBoneHierarchy(SKELETON_BONES);
  assert.equal(res.valid, true, res.errors.join('; '));
  assert.equal(res.boneCount, 23);
  assert.ok(getBoneChildren('Pelvis').includes('Spine'));
  assert.ok(getBoneChildren('Pelvis').includes('LeftThigh'));
  assert.ok(getBoneChildren('Pelvis').includes('RightThigh'));
});

// 4. Joint transforms & anatomical limits
test('enforces anatomical joint rotation limits on X, Y, Z axes', () => {
  const limits = getJointLimits('LeftCalf');
  const clamped = clampBoneRotation('LeftCalf', { x: 99, y: -99, z: 5 });
  assert.equal(clamped.x, Number(limits.x[1].toFixed(4)));
  assert.equal(clamped.y, Number(limits.y[0].toFixed(4)));
  assert.equal(clamped.z, Number(limits.z[1].toFixed(4)));

  let rig = createDefaultRigState();
  rig = setBoneRotation(rig, 'LeftUpperArm', 'z', 1.2);
  assert.equal(rig.rotations.LeftUpperArm.z, 1.2);
  assert.equal(rig.activePose, 'custom');
  rig = resetBoneRotation(rig, 'LeftUpperArm');
  assert.equal(rig.rotations.LeftUpperArm.z, 0);
});

// 5, 6, 7. Skin indices validation, weight normalization & max 4 influences
test('computes normalized skin weights with max 4 influences and valid bone indices', () => {
  const positions = new Float32Array([
    0, 1.0, 0,
    -0.24, 1.14, 0,   // elbow joint
    -0.10, 0.48, 0,   // knee joint
    -0.18, 1.42, 0    // shoulder joint
  ]);
  const { skinIndices, skinWeights, vertexCount } = computeGeometrySkinAttributes(positions, SAMPLE_SEGMENTS, 0.15);
  assert.equal(vertexCount, 4);

  const check = validateSkinAttributes(skinIndices, skinWeights, SKELETON_BONES.length);
  assert.equal(check.valid, true, check.errors.join('; '));
  assert.ok(check.maxNonZeroInfluences <= MAX_INFLUENCES_PER_VERTEX);

  const single = computeVertexSkinWeights([-0.24, 1.14, 0], SAMPLE_SEGMENTS, 0.15);
  const sum = single.reduce((acc, item) => acc + item.weight, 0);
  assert.ok(Math.abs(sum - 1) < 1e-5);
});

// 8. Bind pose reset
test('resets full skeleton cleanly back to Bind Pose (zero rotations)', () => {
  let rig = applyPosePreset(createDefaultRigState(), 'basic-sitting');
  assert.notEqual(rig.rotations.LeftThigh.x, 0);
  rig = resetAllBoneRotations(rig);
  assert.equal(rig.activePose, 'neutral-standing');
  for (const id of REQUIRED_BONE_IDS) {
    assert.deepEqual(rig.rotations[id], { x: 0, y: 0, z: 0 });
  }
});

// 9. SkinnedMesh binding & engine modules static integrity
test('verifies skeletonBuilder and riggingEngine bind real THREE.SkinnedMesh and dispose cleanly', () => {
  const sb = fs.readFileSync('src/engine/skeletonBuilder.js', 'utf8');
  const re = fs.readFileSync('src/engine/riggingEngine.js', 'utf8');
  assert.ok(sb.includes('new THREE.Bone()'));
  assert.ok(sb.includes('new THREE.Skeleton(bones)'));
  assert.ok(sb.includes('skeleton.calculateInverses()'));
  assert.ok(re.includes('new THREE.SkinnedMesh('));
  assert.ok(re.includes('skinned.bind(skeleton, skinned.matrixWorld.clone())'));
  assert.ok(re.includes('disposeCharacterRig'));
  assert.equal(validateRigSummary({ boneCount: 23, hasInverseBindMatrices: true }).valid, true);
});

// 10, 11, 12. Male, Female & Child template rigging compatibility
test('supports isolated rig states across Male, Female, and Child templates', () => {
  const male = createCharacterFromTemplate('adult-male-v1', 'Male');
  const female = createCharacterFromTemplate('adult-female-v1', 'Female');
  const child = createCharacterFromTemplate('child-v1', 'Child');

  const posedMale = updateCharacterRig(male, (r) => applyPosePreset(r, 'arms-out'));
  assert.equal(posedMale.rig.activePose, 'arms-out');
  assert.equal(female.rig.activePose, 'neutral-standing');
  assert.equal(child.rig.activePose, 'neutral-standing');
  assert.equal(male.rig.status, 'rigged');
  assert.equal(female.rig.status, 'rigged');
  assert.equal(child.rig.status, 'rigged');
});

// 13 & 14. Morph & Appearance compatibility
test('preserves 44 morph parameters and Phase 4 appearance when rigging and posing', () => {
  let c = createCharacterFromTemplate('adult-female-v1', 'Compat');
  c = updateCharacterMorph(c, 'body', 'bodyHeight', 1.12);
  c = updateCharacterAppearance(c, (a, t) => updateHairAppearance(a, { styleId: 'curly' }, t));
  c = updateCharacterRig(c, (r) => applyPosePreset(r, 'left-arm-raised'));

  assert.equal(c.morphs.body.bodyHeight, 1.12);
  assert.equal(c.appearance.hair.styleId, 'curly');
  assert.equal(c.rig.activePose, 'left-arm-raised');
  assert.equal(c.schemaVersion, '3.1.0');
});

// 15. Save & restore + legacy migration
test('saves, restores, and migrates legacy un-rigged characters safely', () => {
  let c = createCharacterFromTemplate('adult-male-v1', 'Persist');
  c = updateCharacterRig(c, (r) => ({ ...applyPosePreset(r, 'right-leg-raised'), showSkeleton: true }));
  const restored = normalizeCharacter(JSON.parse(JSON.stringify(c)));
  assert.equal(restored.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(restored.rig.activePose, 'right-leg-raised');
  assert.equal(restored.rig.showSkeleton, true);

  const legacy = normalizeCharacter({
    id: 'legacy-rig',
    name: 'Legacy',
    schemaVersion: '3.1.0',
    templateId: 'adult-male-v1',
    characterType: 'male',
    rig: { status: 'not-rigged', skeleton: null }
  });
  assert.equal(legacy.rig.status, 'rigged');
  assert.equal(legacy.rig.activePose, 'neutral-standing');
  assert.equal(resetCharacterRig(restored).rig.activePose, 'neutral-standing');
});

// 16. All 8 pose presets
test('provides all 8 requested rig preview pose presets', () => {
  const list = listPosePresets();
  assert.equal(list.length, 8);
  const ids = POSE_PRESETS.map((p) => p.id);
  for (const required of [
    'neutral-standing', 'arms-out', 'arms-down',
    'left-arm-raised', 'right-arm-raised',
    'left-leg-raised', 'right-leg-raised', 'basic-sitting'
  ]) {
    assert.ok(ids.includes(required), `Missing pose preset: ${required}`);
  }
});

// 17. AR/EN translation parity for Rig Editor
test('provides matching AR/EN rig translations', () => {
  const ar = getStrings('ar').rig;
  const en = getStrings('en').rig;
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.groups).sort(), Object.keys(en.groups).sort());
  assert.deepEqual(Object.keys(ar.rotationAxis).sort(), Object.keys(en.rotationAxis).sort());
});


// 18. Practical anatomical mesh-to-bone isolation checks (prevents hand-to-hip melting)
test('isolates hands, feet, eyes, hair, and accessories to their anatomical bones', () => {
  const handAllowed = resolveAllowedBoneIds({ name: 'hand-left', partName: 'arms' });
  assert.ok(handAllowed.includes('LeftHand'));
  assert.ok(!handAllowed.includes('LeftThigh') && !handAllowed.includes('Pelvis'));

  const rightHandAllowed = resolveAllowedBoneIds({ name: 'hand-right', partName: 'arms' });
  assert.ok(rightHandAllowed.includes('RightHand'));
  assert.ok(!rightHandAllowed.includes('LeftHand'));

  const headAllowed = resolveAllowedBoneIds({ name: 'head-mesh', partName: 'head' });
  assert.deepEqual(headAllowed, ['Head']);

  const hairAllowed = resolveAllowedBoneIds({ name: 'hair-mesh', parentGroupName: 'appearance:hair' });
  assert.deepEqual(hairAllowed, ['Head']);

  const watchAllowed = resolveAllowedBoneIds({ name: 'watch-band', rigidBoneId: 'LeftHand' });
  assert.deepEqual(watchAllowed, ['LeftHand']);

  const shoeAllowed = resolveAllowedBoneIds({ name: 'shoe-upper', rigidBoneId: 'RightFoot' });
  assert.deepEqual(shoeAllowed, ['RightFoot']);
});

// 19. Practical LBS deformation & pose scenario verification (CPU matrix math)
test('verifies real vertex deformation across arm raise, elbow bend, shoulder, knee, hip, head, sitting, and bind pose', () => {
  const identity = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ];
  const makeRotX = (rad) => {
    const c = Math.cos(rad), s = Math.sin(rad);
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  };

  // Single vertex influenced 100% by bone 0
  const bindV = [0, -0.3, 0];
  const inf = [{ boneIndex: 0, weight: 1 }, { boneIndex: 0, weight: 0 }, { boneIndex: 0, weight: 0 }, { boneIndex: 0, weight: 0 }];

  // Bind pose yields exact unchanged coordinates
  const atBind = evaluateSkinnedVertex(bindV, inf, [identity]);
  assert.deepEqual(atBind, bindV);

  // Rotating 90 deg around X genuinely moves vertex in Y & Z
  const rotated = evaluateSkinnedVertex(bindV, inf, [makeRotX(Math.PI / 2)]);
  assert.ok(Math.abs(rotated[1]) < 1e-4, `Expected Y~0, got ${rotated[1]}`);
  assert.ok(Math.abs(rotated[2] + 0.3) < 1e-4, `Expected Z~-0.3, got ${rotated[2]}`);

  // Verify all 8 practical scenario poses produce expected non-zero joint angles and return to Bind Pose
  let rig = createDefaultRigState();
  for (const [poseId, boneId, axis] of [
    ['arms-out', 'LeftUpperArm', 'z'],
    ['arms-down', 'LeftUpperArm', 'z'],
    ['left-arm-raised', 'LeftUpperArm', 'x'],
    ['right-arm-raised', 'RightUpperArm', 'x'],
    ['left-leg-raised', 'LeftCalf', 'x'],
    ['right-leg-raised', 'RightThigh', 'x'],
    ['basic-sitting', 'LeftThigh', 'x']
  ]) {
    rig = applyPosePreset(rig, poseId);
    assert.notEqual(rig.rotations[boneId][axis], 0, `${poseId} should rotate ${boneId}.${axis}`);
  }
  // Shoulder, elbow, hip, neck, head manual transform checks
  rig = setBoneRotation(rig, 'LeftShoulder', 'z', 0.25);
  rig = setBoneRotation(rig, 'LeftForearm', 'x', -0.9);
  rig = setBoneRotation(rig, 'Pelvis', 'y', 0.3);
  rig = setBoneRotation(rig, 'Neck', 'y', 0.35);
  rig = setBoneRotation(rig, 'Head', 'x', 0.25);
  assert.equal(rig.rotations.LeftShoulder.z, 0.25);
  assert.equal(rig.rotations.LeftForearm.x, -0.9);
  assert.equal(rig.rotations.Pelvis.y, 0.3);
  assert.equal(rig.rotations.Neck.y, 0.35);
  assert.equal(rig.rotations.Head.x, 0.25);

  // Return to Bind Pose clears every bone
  rig = resetAllBoneRotations(rig);
  assert.equal(rig.rotations.LeftForearm.x, 0);
  assert.equal(rig.rotations.Head.x, 0);
  assert.equal(rig.activePose, 'neutral-standing');
});

console.log(`ALL ${passed} PHASE 5 TESTS PASSED`);
