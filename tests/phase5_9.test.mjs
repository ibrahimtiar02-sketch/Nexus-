import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  GLB_ASSETS,
  EXCLUDED_UPLOADED_ASSETS,
  TEMPLATE_GLB_PROFILES,
  getBodyAssetForTemplate,
  computeNormalizedGlbTransform,
  validateGlbAssetRegistry
} from '../src/domain/glbAssetRegistry.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';
import { ANIMATION_SCHEMA_VERSION } from '../src/domain/animation/animationConstants.js';
import { SKELETON_BONES } from '../src/domain/rigging/skeletonDefinition.js';
import { getAllMotionPresets } from '../src/domain/animation/presets/presetRegistry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('5.9-01: all 10 integrated GLB files exist, are valid glTF v2, and match verified SHA-256', () => {
  const glbEntries = Object.values(GLB_ASSETS).filter((a) => a.filename.endsWith('.glb'));
  assert.equal(glbEntries.length, 10, 'Expected 10 integrated GLB assets');

  for (const asset of glbEntries) {
    const fullPath = path.join(ROOT, asset.repoPath);
    assert.ok(fs.existsSync(fullPath), `Missing GLB file: ${asset.repoPath}`);
    const buf = fs.readFileSync(fullPath);
    assert.equal(buf.length, asset.sizeBytes, `Size mismatch for ${asset.filename}`);
    assert.equal(buf.readUInt32LE(0), 0x46546c67, `Invalid glTF magic in ${asset.filename}`);
    assert.equal(buf.readUInt32LE(4), 2, `Expected glTF v2 in ${asset.filename}`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(sha, asset.sha256, `SHA-256 mismatch for ${asset.filename}`);
  }
});

test('5.9-02: glbAssetRegistry is pure JS and passes validation with explicit exclusions', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/domain/glbAssetRegistry.js'), 'utf8');
  assert.ok(!src.includes("from 'three'"), 'Domain registry must not import Three.js');
  assert.ok(!src.includes("from 'react'"), 'Domain registry must not import React');

  const res = validateGlbAssetRegistry();
  assert.equal(res.valid, true, `Registry errors: ${res.errors.join(', ')}`);
  assert.ok(EXCLUDED_UPLOADED_ASSETS.length >= 3, 'Expected documented excluded uploaded assets');
});

test('5.9-03: all 3 character templates normalize to Y-up meters cleanly', () => {
  const male = getBodyAssetForTemplate('adult-male-v1');
  const female = getBodyAssetForTemplate('adult-female-v1');
  const child = getBodyAssetForTemplate('child-v1');

  assert.equal(male.filename, 'athletic-male-base-mesh.glb');
  assert.equal(female.filename, 'free_female_figure_-_base.glb');
  assert.equal(child.filename, 'child.glb');

  const mNorm = computeNormalizedGlbTransform(male, TEMPLATE_GLB_PROFILES['adult-male-v1'].targetHeight);
  const fNorm = computeNormalizedGlbTransform(female, TEMPLATE_GLB_PROFILES['adult-female-v1'].targetHeight);
  const cNorm = computeNormalizedGlbTransform(child, TEMPLATE_GLB_PROFILES['child-v1'].targetHeight);

  assert.ok(mNorm.scale > 0.9 && mNorm.scale < 1.0, `Male scale unexpected: ${mNorm.scale}`);
  assert.equal(fNorm.rotation[0], 0, 'Female Sketchfab_model matrix already converts Z-up -> Y-up; do not double-rotate');
  assert.ok(fNorm.scale > 0.0008 && fNorm.scale < 0.0012, `Female mm->m scale unexpected: ${fNorm.scale}`);
  assert.ok(cNorm.scale > 0.0007 && cNorm.scale < 0.001, `Child mm->m scale unexpected: ${cNorm.scale}`);
});

test('5.9-04: glbCharacterLoader wires GLTFLoader, Expo offline assets, Open/Close & disposal without Phase 6C', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/engine/glbCharacterLoader.js'), 'utf8');
  assert.ok(src.includes('GLTFLoader'), 'Must use Three.js GLTFLoader');
  assert.ok(src.includes('Asset.fromModule'), 'Must bundle assets via expo-asset');
  assert.ok(src.includes('FileSystem.readAsStringAsync'), 'Must read offline GLB safely via expo-file-system');
  assert.ok(src.includes('applyRightHandOpenClosePose'), 'Must expose Open/Close hand pose evaluator');
  assert.ok(src.includes('disposeGlbAssetCache'), 'Must expose safe GPU cache disposal');
  assert.ok(!src.includes('AnimationMixer'), 'Must NOT start Phase 6C AnimationMixer');
});

test('5.9-05: CharacterViewport integrates real GLB loading, hand Open/Close, tongue toggle & fallback', () => {
  const vpSrc = fs.readFileSync(path.join(ROOT, 'src/components/CharacterViewport.js'), 'utf8');
  assert.ok(vpSrc.includes('buildGlbCharacter'), 'CharacterViewport must call buildGlbCharacter');
  assert.ok(vpSrc.includes('applyGlbAppearance'), 'CharacterViewport must apply appearance to GLB');
  assert.ok(vpSrc.includes('applyRightHandOpenClosePose'), 'CharacterViewport must wire hand Open/Close');
  assert.ok(vpSrc.includes('GLB واقعي'), 'CharacterViewport must display real GLB status chip');
  assert.ok(vpSrc.includes('يد: مفتوحة'), 'CharacterViewport must expose Open/Close button');
  assert.ok(vpSrc.includes('اللسان'), 'CharacterViewport must expose tongue toggle');
});

test('5.9-06: phaseBadge updated to 5.9 while schemas, 23 bones, 10 presets & attribution remain intact', () => {
  const i18nSrc = fs.readFileSync(path.join(ROOT, 'src/i18n/translations.js'), 'utf8');
  assert.ok(i18nSrc.includes("phaseBadge: 'المرحلة 5.9 R2'"), 'Arabic phaseBadge must be 5.9');
  assert.ok(i18nSrc.includes("phaseBadge: 'PHASE 5.9 R2'"), 'English phaseBadge must be 5.9');
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');
  assert.equal(SKELETON_BONES.length, 23);
  assert.equal(getAllMotionPresets().length, 10);
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/models/rigged-hand-right-v1/ATTRIBUTION.md')));
});
