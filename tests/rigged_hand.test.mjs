import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RIGGED_HAND_RIGHT_ASSET_ID,
  RIGGED_HAND_ASSET,
  getRiggedHandAsset,
  computeRightHandWristAttachment,
  validateHandSubRigAsset
} from '../src/domain/riggedHandAsset.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';
import { ANIMATION_SCHEMA_VERSION } from '../src/domain/animation/animationConstants.js';
import { REQUIRED_BONE_IDS } from '../src/domain/rigging/skeletonDefinition.js';
import { getAllMotionPresets } from '../src/domain/animation/presets/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HAND_DIR = path.join(ROOT, 'assets/models/rigged-hand-right-v1');

test('HAND-01: all original files, 3 textures, license.txt & ATTRIBUTION.md exist intact', () => {
  for (const rel of [
    'scene.gltf',
    'scene.bin',
    'license.txt',
    'ATTRIBUTION.md',
    'textures/lambert1_baseColor.jpeg',
    'textures/lambert1_metallicRoughness.png',
    'textures/lambert1_specularf0.png'
  ]) {
    assert.ok(fs.existsSync(path.join(HAND_DIR, rel)), `Missing ${rel}`);
  }
  const attribution = fs.readFileSync(path.join(HAND_DIR, 'ATTRIBUTION.md'), 'utf8');
  assert.ok(attribution.includes('Elena FF'));
  assert.ok(attribution.includes('Sketchfab'));
  assert.ok(attribution.includes('CC BY-SA 4.0'));
});

test('HAND-02: scene.gltf matches verified mesh, skin (69 joints), skinning & Open/Close animation', () => {
  const gltf = JSON.parse(fs.readFileSync(path.join(HAND_DIR, 'scene.gltf'), 'utf8'));
  const mesh = gltf.meshes[0];
  const prim = mesh.primitives[0];

  assert.equal(gltf.meshes.length, 1);
  assert.equal(gltf.accessors[prim.attributes.POSITION].count, 16330);
  assert.equal(gltf.accessors[prim.indices].count / 3, 28994);
  assert.ok(prim.attributes.JOINTS_0 !== undefined);
  assert.ok(prim.attributes.WEIGHTS_0 !== undefined);
  assert.equal(gltf.materials.length, 1);
  assert.equal(gltf.textures.length, 3);
  assert.equal(gltf.skins.length, 1);
  assert.equal(gltf.skins[0].joints.length, 69);
  assert.equal(gltf.animations.length, 1);
  assert.equal(gltf.animations[0].name, 'Open/Close');
  assert.equal(gltf.animations[0].channels.length, 61);
  assert.equal(gltf.animations[0].samplers.length, 61);
});

test('HAND-03: asset registry validation passes & keeps sub-rig independent from 23 core bones', () => {
  const entry = getRiggedHandAsset();
  assert.equal(entry.id, RIGGED_HAND_RIGHT_ASSET_ID);
  assert.equal(validateHandSubRigAsset(entry).valid, true);
  assert.equal(REQUIRED_BONE_IDS.length, 23);
  assert.ok(!REQUIRED_BONE_IDS.includes('pulse.R_01'));
  assert.ok(!REQUIRED_BONE_IDS.includes('thumb_01.R_08'));
  assert.ok(!REQUIRED_BONE_IDS.includes('index_01.R_017'));
});

test('HAND-04: wrist attachment calibrates independently across male, female, and child templates', () => {
  const male = computeRightHandWristAttachment('adult-male-v1');
  const female = computeRightHandWristAttachment('adult-female-v1');
  const child = computeRightHandWristAttachment('child-v1');

  assert.equal(male.attachmentBone, 'RightHand');
  assert.equal(male.independentSubRig, true);
  assert.equal(male.jointCount, 69);
  assert.equal(male.availableAnimation, 'Open/Close');
  assert.ok(male.scale.y > female.scale.y);
  assert.ok(female.scale.y > child.scale.y);
  assert.ok(male.targetHeightMeters > female.targetHeightMeters);
  assert.ok(female.targetHeightMeters > child.targetHeightMeters);

  // Morph adaptation: handSize scales attachment proportionally
  const bigger = computeRightHandWristAttachment('adult-male-v1', { arms: { handSize: 1.2 } });
  assert.ok(bigger.scale.x > male.scale.x * 1.15);
});

test('HAND-05: loader attaches to RightHand wrist, caches safely, disposes cleanly & starts NO runtime', () => {
  const loaderSrc = fs.readFileSync(path.join(ROOT, 'src/engine/riggedHandLoader.js'), 'utf8');
  assert.ok(loaderSrc.includes('handAssetCache'));
  assert.ok(loaderSrc.includes('rightHandBone.add(wristAnchor)'));
  assert.ok(loaderSrc.includes('setRiggedHandVisibility'));
  assert.ok(loaderSrc.includes('unmountRiggedHandFromCharacter'));
  assert.ok(loaderSrc.includes('disposeRiggedHandCache'));
  assert.ok(!loaderSrc.includes('AnimationMixer'), 'Must NOT start Phase 6C AnimationMixer');
});

test('HAND-06: schemas & 10 Motion Presets unchanged', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');
  assert.equal(getAllMotionPresets().length, 10);
  assert.equal(RIGGED_HAND_ASSET.animations[0].runtimeStarted, false);
});
