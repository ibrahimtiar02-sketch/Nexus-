import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  computeEffectiveAnatomySnapshot,
  computeEffectiveBoneBindPositions,
  buildEffectiveBoneSegments,
  computeAppearanceFitMetrics,
  computeSyncSignatures,
  classifySyncChanges
} from '../src/domain/characterSync.js';
import {
  MAX_INFLUENCES_PER_VERTEX,
  computeGeometrySkinAttributes,
  resolveAllowedBoneIds
} from '../src/domain/rigging/skinningWeights.js';
import {
  REQUIRED_BONE_IDS,
  SKELETON_BONES,
  getBoneIndex
} from '../src/domain/rigging/skeletonDefinition.js';
import {
  validateBoneHierarchy,
  validateSkinAttributes
} from '../src/domain/rigging/rigValidation.js';
import {
  createDefaultRigState,
  setBoneRotation,
  clampBoneRotation,
  getJointLimits
} from '../src/domain/rigging/jointConstraints.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';
import { ANIMATION_SCHEMA_VERSION } from '../src/domain/animation/animationConstants.js';
import { getAllMotionPresets } from '../src/domain/animation/presets/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEMPLATES = ['adult-male-v1', 'adult-female-v1', 'child-v1'];

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

// 1. Clothing & Hair synchronization with chest, waist, shoulders, limbs & head across ALL 3 templates
test('5.8-01: torso clothing tracks chestWidth, chestDepth, waistWidth & waistDepth on all 3 templates', () => {
  for (const templateId of TEMPLATES) {
    const baseSnap = computeEffectiveAnatomySnapshot(templateId, {}, {});
    const baseFit = computeAppearanceFitMetrics(baseSnap);

    const wideChestSnap = computeEffectiveAnatomySnapshot(
      templateId,
      { body: { chestWidth: 1.25, chestDepth: 1.2, waistWidth: 1.25, waistDepth: 1.2, hipWidth: 1.18 } },
      {}
    );
    const wideChestFit = computeAppearanceFitMetrics(wideChestSnap);

    assert.ok(
      wideChestFit.torsoShell.topRadiusX > baseFit.torsoShell.topRadiusX * 1.15,
      `${templateId}: torso topRadiusX must expand with chestWidth`
    );
    assert.ok(
      wideChestFit.torsoShell.topRadiusZ > baseFit.torsoShell.topRadiusZ * 1.1,
      `${templateId}: torso topRadiusZ must expand with chestDepth`
    );
    assert.ok(
      wideChestFit.dressSkirt.topRadiusX > baseFit.dressSkirt.topRadiusX * 1.15,
      `${templateId}: dressSkirt waist topRadiusX must expand with waistWidth`
    );
    assert.ok(
      wideChestFit.torsoShell.bottomRadiusX > baseFit.torsoShell.bottomRadiusX,
      `${templateId}: torso bottomRadiusX must expand with waistWidth/hipWidth`
    );
    // On adult-female-v1 the pelvis is naturally deeper than the waist, so verify both
    // clearance outside waist/pelvis AND expansion when waistDepth exceeds pelvis or pelvis widens.
    assert.ok(wideChestFit.torsoShell.bottomRadiusX > wideChestSnap.waist.rx);
    assert.ok(wideChestFit.torsoShell.bottomRadiusZ > wideChestSnap.waist.rz);
    assert.ok(wideChestFit.torsoShell.bottomRadiusX >= wideChestSnap.pelvis.rx);
    assert.ok(wideChestFit.torsoShell.bottomRadiusZ >= wideChestSnap.pelvis.rz);

    const widePelvisSnap = computeEffectiveAnatomySnapshot(
      templateId,
      { body: { pelvisWidth: 1.18, waistDepth: 1.25 } },
      {}
    );
    const widePelvisFit = computeAppearanceFitMetrics(widePelvisSnap);
    assert.ok(
      widePelvisFit.torsoShell.bottomRadiusZ > baseFit.torsoShell.bottomRadiusZ,
      `${templateId}: torso bottomRadiusZ must expand with pelvis/waist depth`
    );
    // Garment must always stay strictly outside the body surface (zero clipping)
    assert.ok(wideChestFit.torsoShell.topRadiusX > wideChestSnap.chest.rx);
    assert.ok(wideChestFit.torsoShell.topRadiusZ > wideChestSnap.chest.rz);
    assert.ok(wideChestFit.dressSkirt.topRadiusX > wideChestSnap.waist.rx);
    assert.ok(wideChestFit.belt.topRadiusX > wideChestSnap.pelvis.rx);
  }
});

test('5.8-02: shoulderWidth and limb lengths synchronize sleeves, pants & bones on all 3 templates', () => {
  for (const templateId of TEMPLATES) {
    const baseSnap = computeEffectiveAnatomySnapshot(templateId, {}, {});
    const baseFit = computeAppearanceFitMetrics(baseSnap);
    const baseBones = computeEffectiveBoneBindPositions(baseSnap);

    const morphSnap = computeEffectiveAnatomySnapshot(
      templateId,
      {
        body: { shoulderWidth: 1.22 },
        arms: { upperArmLength: 1.25, forearmLength: 1.2 },
        legs: { thighLength: 1.2, shinLength: 1.18 }
      },
      {}
    );
    const morphFit = computeAppearanceFitMetrics(morphSnap);
    const morphBones = computeEffectiveBoneBindPositions(morphSnap);

    assert.ok(Math.abs(morphBones.LeftUpperArm.x) > Math.abs(baseBones.LeftUpperArm.x));
    assert.ok(Math.abs(morphBones.RightUpperArm.x) > Math.abs(baseBones.RightUpperArm.x));
    assert.ok(morphFit.arms.left.upperLength > baseFit.arms.left.upperLength * 1.15);
    assert.ok(morphFit.arms.left.forearmLength > baseFit.arms.left.forearmLength * 1.1);
    assert.ok(morphFit.legs.left.thighLength > baseFit.legs.left.thighLength * 1.1);
    assert.ok(morphFit.legs.left.shinLength > baseFit.legs.left.shinLength * 1.1);
    // Crucial Phase 5 bug fix check: LeftForearm/RightForearm MUST move dynamically with upperArmLength
    const baseUpperSeg = Math.hypot(
      baseBones.LeftForearm.x - baseBones.LeftUpperArm.x,
      baseBones.LeftForearm.y - baseBones.LeftUpperArm.y
    );
    const morphUpperSeg = Math.hypot(
      morphBones.LeftForearm.x - morphBones.LeftUpperArm.x,
      morphBones.LeftForearm.y - morphBones.LeftUpperArm.y
    );
    assert.ok(
      morphUpperSeg > baseUpperSeg * 1.15,
      `${templateId}: LeftForearm bone must move with upperArmLength morph (got ${morphUpperSeg} vs ${baseUpperSeg})`
    );
  }
});

test('5.8-03: hair and head accessories scale elliptically in X/Y/Z with head size on all 3 templates', () => {
  for (const templateId of TEMPLATES) {
    const baseSnap = computeEffectiveAnatomySnapshot(templateId, {}, {});
    const baseFit = computeAppearanceFitMetrics(baseSnap);

    const bigHeadSnap = computeEffectiveAnatomySnapshot(
      templateId,
      { face: { headWidth: 1.2, headHeight: 1.18, headDepth: 1.22 } },
      {}
    );
    const bigHeadFit = computeAppearanceFitMetrics(bigHeadSnap);

    assert.ok(bigHeadFit.hairCap.scale.x > baseFit.hairCap.scale.x * 1.15);
    assert.ok(bigHeadFit.hairCap.scale.y > baseFit.hairCap.scale.y * 1.12);
    assert.ok(bigHeadFit.hairCap.scale.z > baseFit.hairCap.scale.z * 1.15);
    assert.ok(bigHeadFit.capDome.scale.x > bigHeadSnap.head.rx);
    assert.ok(bigHeadFit.capDome.scale.z > bigHeadSnap.head.rz);
    assert.ok(bigHeadFit.hood.scale.y > baseFit.hood.scale.y * 1.12);
  }
});

test('5.8-04: coarse body adjustments (part:torso/head/arms/legs) synchronize BOTH appearance and bones', () => {
  const baseSnap = computeEffectiveAnatomySnapshot('adult-male-v1', {}, {});
  const adjSnap = computeEffectiveAnatomySnapshot(
    'adult-male-v1',
    {},
    {
      torso: { width: 1.2, height: 1.1, depth: 1.25 },
      head: { width: 1.15, height: 1.15, depth: 1.1 },
      arms: { width: 1.15, height: 1.12, depth: 1.1 },
      legs: { width: 1.12, height: 1.15, depth: 1.1 }
    }
  );
  const baseFit = computeAppearanceFitMetrics(baseSnap);
  const adjFit = computeAppearanceFitMetrics(adjSnap);
  const baseBones = computeEffectiveBoneBindPositions(baseSnap);
  const adjBones = computeEffectiveBoneBindPositions(adjSnap);

  assert.ok(adjFit.torsoShell.topRadiusX > baseFit.torsoShell.topRadiusX * 1.15);
  assert.ok(adjFit.torsoShell.topRadiusZ > baseFit.torsoShell.topRadiusZ * 1.2);
  assert.ok(adjFit.hairCap.scale.x > baseFit.hairCap.scale.x * 1.12);
  assert.ok(adjFit.bag.depth > baseFit.bag.depth * 1.2);
  assert.ok(adjBones.Chest.y > baseBones.Chest.y * 1.05);
  assert.ok(adjBones.Head.y > baseBones.Head.y * 1.05);
  assert.ok(adjBones.LeftThigh.y > baseBones.LeftThigh.y * 1.05);
  assert.ok(Math.abs(adjBones.LeftHand.x) > Math.abs(baseBones.LeftHand.x) * 1.1);
});

// 2. Rig Synchronization, Weights & Anatomical Isolation
test('5.8-05: all 23 bones remain valid, acyclic, and synchronized with template proportions', () => {
  const hierarchy = validateBoneHierarchy(SKELETON_BONES);
  assert.equal(hierarchy.valid, true, hierarchy.errors.join('; '));
  assert.equal(hierarchy.boneCount, 23);

  for (const templateId of TEMPLATES) {
    const snap = computeEffectiveAnatomySnapshot(templateId, {}, {});
    const bones = computeEffectiveBoneBindPositions(snap);
    for (const boneId of REQUIRED_BONE_IDS) {
      const p = bones[boneId];
      assert.ok(p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), `${templateId} ${boneId} invalid`);
    }
    const segments = buildEffectiveBoneSegments(bones);
    assert.equal(segments.length, 22);
    // Child height < Female height < Male height reflected in Head bone Y
    if (templateId === 'child-v1') {
      assert.ok(bones.Head.y < 1.3);
    }
  }
});

test('5.8-06: skin weights after anatomy changes satisfy max 4 influences and exact sum = 1.0', () => {
  const snap = computeEffectiveAnatomySnapshot(
    'adult-female-v1',
    {
      body: { bodyHeight: 1.12, chestWidth: 1.18, hipWidth: 1.2 },
      arms: { upperArmLength: 1.2 },
      legs: { thighLength: 1.15 }
    },
    {}
  );
  const bones = computeEffectiveBoneBindPositions(snap);
  const segments = buildEffectiveBoneSegments(bones);

  const sampleVerts = new Float32Array([
    bones.Pelvis.x, bones.Pelvis.y, bones.Pelvis.z,
    bones.Chest.x, bones.Chest.y, bones.Chest.z,
    bones.Head.x, bones.Head.y, bones.Head.z,
    bones.LeftForearm.x, bones.LeftForearm.y, bones.LeftForearm.z,
    bones.RightHand.x, bones.RightHand.y, bones.RightHand.z,
    bones.LeftCalf.x, bones.LeftCalf.y, bones.LeftCalf.z,
    bones.RightFoot.x, bones.RightFoot.y, bones.RightFoot.z
  ]);

  const { skinIndices, skinWeights } = computeGeometrySkinAttributes(sampleVerts, segments, 0.15);
  const check = validateSkinAttributes(skinIndices, skinWeights, SKELETON_BONES.length);
  assert.equal(check.valid, true, check.errors.join('; '));
  assert.ok(check.maxNonZeroInfluences <= MAX_INFLUENCES_PER_VERTEX);

  const vCount = sampleVerts.length / 3;
  for (let i = 0; i < vCount; i += 1) {
    let sum = 0;
    for (let j = 0; j < 4; j += 1) {
      sum += skinWeights[i * 4 + j];
    }
    assert.ok(Math.abs(sum - 1.0) < 1e-5, `vertex ${i} weight sum = ${sum}`);
  }
});

test('5.8-07: anatomical bone isolation prevents arm/leg/head bleed into clothing & accessories', () => {
  const torsoShellAllowed = resolveAllowedBoneIds({
    name: 'clothing-torso-shell',
    partName: 'torso',
    parentGroupName: 'appearance:clothing'
  });
  assert.ok(Array.isArray(torsoShellAllowed));
  assert.ok(!torsoShellAllowed.includes('LeftHand'));
  assert.ok(!torsoShellAllowed.includes('RightThigh'));
  assert.ok(!torsoShellAllowed.includes('Head'));

  const skirtAllowed = resolveAllowedBoneIds({
    name: 'clothing-dress-skirt',
    parentGroupName: 'appearance:clothing'
  });
  assert.ok(skirtAllowed.includes('Pelvis'));
  assert.ok(!skirtAllowed.includes('LeftUpperArm'));
  assert.ok(!skirtAllowed.includes('Head'));

  const collarAllowed = resolveAllowedBoneIds({
    name: 'clothing-collar',
    parentGroupName: 'appearance:clothing'
  });
  assert.ok(collarAllowed.includes('Neck'));
  assert.ok(!collarAllowed.includes('LeftFoot'));

  const hoodAllowed = resolveAllowedBoneIds({
    name: 'clothing-hoodie-hood',
    parentGroupName: 'appearance:clothing'
  });
  assert.deepEqual(hoodAllowed, ['Head']);

  const unknownClothing = resolveAllowedBoneIds({
    name: 'custom-shirt-panel',
    parentGroupName: 'appearance:clothing'
  });
  assert.ok(Array.isArray(unknownClothing));
  assert.ok(!unknownClothing.includes('LeftHand'));
  assert.ok(!unknownClothing.includes('LeftFoot'));

  const forearmAllowed = resolveAllowedBoneIds({
    name: 'forearm-left',
    partName: 'arms'
  });
  assert.ok(!forearmAllowed.includes('Head'));
  assert.ok(forearmAllowed.includes('LeftForearm'));
});

test('5.8-08: dirty-checking skips redundant rebuilds during rapid sequential updates', () => {
  const baseSnap = computeEffectiveAnatomySnapshot('adult-male-v1', {}, {});
  const app = { hair: { styleId: 'short' } };
  const sig0 = computeSyncSignatures(baseSnap, app);

  // Exact same state => ZERO work
  const noChange = classifySyncChanges(sig0, computeSyncSignatures(baseSnap, app));
  assert.equal(noChange.needsAppearanceSync, false);
  assert.equal(noChange.needsBoneUpdate, false);
  assert.equal(noChange.needsWeightRebind, false);

  // Appearance-only change => skip bone position update!
  const appOnly = classifySyncChanges(sig0, computeSyncSignatures(baseSnap, { hair: { styleId: 'long' } }));
  assert.equal(appOnly.needsAppearanceSync, true);
  assert.equal(appOnly.needsBoneUpdate, false);
  assert.equal(appOnly.needsWeightRebind, true);

  // Anatomy change => update appearance + bones + weights
  const morphSnap = computeEffectiveAnatomySnapshot('adult-male-v1', { body: { chestWidth: 1.2 } }, {});
  const anatomyDiff = classifySyncChanges(sig0, computeSyncSignatures(morphSnap, app));
  assert.equal(anatomyDiff.anatomyChanged, true);
  assert.equal(anatomyDiff.needsAppearanceSync, true);
  assert.equal(anatomyDiff.needsBoneUpdate, true);
  assert.equal(anatomyDiff.needsWeightRebind, true);

  // Rapid sequential drag steps always produce strictly updated signatures
  let prev = sig0;
  for (let i = 1; i <= 10; i += 1) {
    const nextSnap = computeEffectiveAnatomySnapshot(
      'adult-male-v1',
      { body: { chestWidth: 1.0 + i * 0.02 } },
      {}
    );
    const nextSig = computeSyncSignatures(nextSnap, app);
    const diff = classifySyncChanges(prev, nextSig);
    assert.equal(diff.anatomyChanged, true);
    prev = nextSig;
  }
});

test('5.8-09: resource disposal, pose preservation & CharacterViewport rAF coalescing wired cleanly', () => {
  const appSrc = readSrc('src/engine/appearanceRenderer.js');
  const rigSrc = readSrc('src/engine/riggingEngine.js');
  const skelSrc = readSrc('src/engine/skeletonBuilder.js');
  const vpSrc = readSrc('src/components/CharacterViewport.js');
  const syncSrc = readSrc('src/engine/characterSyncEngine.js');

  // Texture + material + geometry disposal present
  assert.ok(appSrc.includes('texturesDisposed'));
  assert.ok(appSrc.includes('materialsDisposed'));
  assert.ok(appSrc.includes('geometriesDisposed'));

  // In-place skeleton update saves & restores pose rotations
  assert.ok(skelSrc.includes('export function updateSkeletonBindPositions'));
  assert.ok(skelSrc.includes('savedRotations'));
  assert.ok(rigSrc.includes('export function updateCharacterRigForGeometry'));
  assert.ok(rigSrc.includes('disposeSkinnedGroupChildren'));

  // CharacterViewport coalesces rapid slider updates & syncs adjustments
  assert.ok(vpSrc.includes('synchronizeCharacter'));
  assert.ok(vpSrc.includes('scheduleCharacterSync'));
  assert.ok(vpSrc.includes('pendingSyncFrameRef'));
  assert.ok(syncSrc.includes('classifySyncChanges'));

  // Ensure joint constraints stay intact after pose updates
  let rig = createDefaultRigState();
  rig = setBoneRotation(rig, 'LeftUpperArm', 'z', 99);
  const limits = getJointLimits('LeftUpperArm');
  assert.equal(rig.rotations.LeftUpperArm.z, clampBoneRotation('LeftUpperArm', { z: 99 }).z);
  assert.ok(rig.rotations.LeftUpperArm.z <= limits.z[1]);
});

test('5.8-10: Schema versions, 10 Motion Presets intact & Phase 6C NOT started', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');
  assert.equal(getAllMotionPresets().length, 10);

  // Ensure Phase 6C AnimationMixer / Timeline runtime was NOT introduced
  const srcFiles = [
    'src/components/CharacterViewport.js',
    'src/engine/characterSyncEngine.js',
    'src/engine/riggingEngine.js',
    'src/engine/appearanceRenderer.js'
  ];
  for (const rel of srcFiles) {
    const code = readSrc(rel);
    assert.ok(!code.includes('AnimationMixer'), `${rel} must not contain AnimationMixer (Phase 6C)`);
  }
});
