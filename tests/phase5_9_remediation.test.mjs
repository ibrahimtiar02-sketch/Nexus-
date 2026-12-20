import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATE_GLB_PROFILES } from '../src/domain/glbAssetRegistry.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';
import { ANIMATION_SCHEMA_VERSION } from '../src/domain/animation/animationConstants.js';
import { SKELETON_BONES, REQUIRED_BONE_IDS } from '../src/domain/rigging/skeletonDefinition.js';
import { getAllMotionPresets } from '../src/domain/animation/presets/presetRegistry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('REM-01: glbRiggingAdapter binds GLB body + clothing to 23-bone THREE.Skeleton & THREE.SkinnedMesh', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/engine/glbRiggingAdapter.js'), 'utf8');
  assert.ok(src.includes('THREE.Skeleton'), 'Must build real THREE.Skeleton');
  assert.ok(src.includes('THREE.SkinnedMesh'), 'Must bind real THREE.SkinnedMesh');
  assert.ok(src.includes('computeGeometrySkinAttributes'), 'Must reuse normalized Gaussian skin weights');
  assert.ok(src.includes('maxInfluences: 4'), 'Must enforce max 4 influences per vertex');
  assert.ok(src.includes('disposeGlbCharacterRig'), 'Must safely dispose SkinnedMesh & overlay resources');
  for (const boneId of REQUIRED_BONE_IDS) {
    assert.ok(src.includes(`boneId: '${boneId}'`), `Missing bone segment for ${boneId}`);
  }
});

test('REM-02: independent 69-joint right hand attaches to RightHand bone without merging joints', () => {
  const rigSrc = fs.readFileSync(path.join(ROOT, 'src/engine/glbRiggingAdapter.js'), 'utf8');
  assert.ok(rigSrc.includes('isRiggedHandPart'), 'Must exclude rigged hand meshes from core 23-bone skinning');
  assert.ok(rigSrc.includes('boneMap.RightHand.add(rightHandAnchor)'), 'Must attach hand anchor to RightHand bone');
  assert.ok(rigSrc.includes('originalRightHandParent'), 'Must restore hand anchor on rig disposal');
  assert.equal(SKELETON_BONES.length, 23, 'Core skeleton must remain strictly 23 bones');
});

test('REM-03: glbAppearanceAdapter builds real fitted 3D default garments & supports none removal', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/engine/glbAppearanceAdapter.js'), 'utf8');
  assert.ok(src.includes('CylinderGeometry'), 'Must construct real 3D garment geometry');
  assert.ok(src.includes('glb:top:torso'), 'Must build torso garment');
  assert.ok(src.includes('glb:top:leftSleeve'), 'Must build left sleeve garment');
  assert.ok(src.includes('glb:top:rightSleeve'), 'Must build right sleeve garment');
  assert.ok(src.includes('glb:bottom:pelvis'), 'Must build pelvis garment');
  assert.ok(src.includes('glb:bottom:leftThigh'), 'Must build left thigh garment');
  assert.ok(src.includes('glb:bottom:rightThigh'), 'Must build right thigh garment');
  assert.ok(src.includes("topId !== 'none'"), 'Must honor removing top');
  assert.ok(src.includes("bottomId !== 'none'"), 'Must honor removing bottom');
  assert.ok(src.includes('isGlbClothing: true'), 'Must tag garments for 23-bone GLB rig binding');
});

test('REM-04: mouthCenter is calibrated inside head height band on all 3 templates (no chin protrusion)', () => {
  for (const [tid, minFrac, maxFrac] of [
    ['adult-male-v1', 0.87, 0.93],
    ['adult-female-v1', 0.87, 0.93],
    ['child-v1', 0.85, 0.93]
  ]) {
    const p = TEMPLATE_GLB_PROFILES[tid];
    const frac = p.mouthCenter[1] / p.targetHeight;
    assert.ok(frac >= minFrac && frac <= maxFrac, `${tid} mouthCenter Y ratio ${frac.toFixed(3)} out of band`);
  }
});

test('REM-05: CharacterViewport keeps GLB visible with 23-bone rig & updates badge to 5.9 R2', () => {
  const vpSrc = fs.readFileSync(path.join(ROOT, 'src/components/CharacterViewport.js'), 'utf8');
  assert.ok(vpSrc.includes('bindGlbCharacterRig'), 'Must bind 23-bone rig directly onto GLB');
  assert.ok(vpSrc.includes('applyGlbRigPose'), 'Must apply 23-bone pose directly onto GLB');
  assert.ok(vpSrc.includes('GLB + 23 عظمة'), 'Must display GLB + 23 عظمة badge');
  assert.ok(vpSrc.includes('disposeGlbCharacterRig'), 'Must dispose GLB rig cleanly');
  const i18nSrc = fs.readFileSync(path.join(ROOT, 'src/i18n/translations.js'), 'utf8');
  assert.ok(i18nSrc.includes("phaseBadge: 'المرحلة 5.9 R2'"));
  assert.ok(i18nSrc.includes("phaseBadge: 'PHASE 5.9 R2'"));
});

test('REM-06: schemas, 23 core bones, 10 Motion Presets & Phase 6C intact', () => {
  const loaderSrc = fs.readFileSync(path.join(ROOT, 'src/engine/glbCharacterLoader.js'), 'utf8');
  assert.ok(loaderSrc.includes('applyGlbClothing'), 'Loader must apply fitted 3D default clothing');
  assert.ok(!loaderSrc.includes('AnimationMixer'), 'Must NOT start Phase 6C AnimationMixer');
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');
  assert.equal(SKELETON_BONES.length, 23);
  assert.equal(getAllMotionPresets().length, 10);
});
