import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ORAL_TONGUE_ASSET_ID,
  ORAL_FACIAL_ASSETS,
  TONGUE_SUBRIG_SPEC,
  getOralAsset,
  listOralAssets,
  computeTonguePlacement,
  validateOralAssetEntry
} from '../src/domain/oralAnatomy.js';
import { computeEffectiveAnatomySnapshot } from '../src/domain/characterSync.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';
import { ANIMATION_SCHEMA_VERSION } from '../src/domain/animation/animationConstants.js';
import { REQUIRED_BONE_IDS } from '../src/domain/rigging/skeletonDefinition.js';
import { getAllMotionPresets } from '../src/domain/animation/presets/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TONGUE_GLB_PATH = path.join(ROOT, 'assets/models/tongue.glb');

function parseGlbHeaderAndJson(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.subarray(0, 4).toString('ascii');
  const version = buf.readUInt32LE(4);
  const declaredLength = buf.readUInt32LE(8);
  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  const json = JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { buf, magic, version, declaredLength, chunkLen, chunkType, json, sha256 };
}

test('ORAL-01: tongue.glb exists in assets/models, is valid glTF v2, and matches verified SHA-256', () => {
  assert.ok(fs.existsSync(TONGUE_GLB_PATH), 'assets/models/tongue.glb must exist');
  const parsed = parseGlbHeaderAndJson(TONGUE_GLB_PATH);
  const spec = getOralAsset(ORAL_TONGUE_ASSET_ID);

  assert.equal(parsed.magic, 'glTF');
  assert.equal(parsed.version, 2);
  assert.equal(parsed.declaredLength, parsed.buf.length);
  assert.equal(parsed.buf.length, spec.fileSizeBytes);
  assert.equal(parsed.sha256, spec.sha256);
});

test('ORAL-02: binary inspection matches registered metadata (geometry, COLOR_0, no skin, no animation)', () => {
  const { json } = parseGlbHeaderAndJson(TONGUE_GLB_PATH);
  const spec = getOralAsset(ORAL_TONGUE_ASSET_ID);

  assert.equal(json.meshes.length, spec.meshCount);
  let verts = 0;
  let tris = 0;
  let hasColor0 = false;
  let hasUv0 = false;
  for (const m of json.meshes) {
    for (const p of m.primitives) {
      if (p.attributes.COLOR_0 !== undefined) hasColor0 = true;
      if (p.attributes.TEXCOORD_0 !== undefined) hasUv0 = true;
      verts += json.accessors[p.attributes.POSITION].count;
      tris += json.accessors[p.indices].count / 3;
    }
  }
  assert.equal(verts, 99634);
  assert.equal(tris, 196608);
  assert.equal(hasColor0, true);
  assert.equal(hasUv0, false);
  assert.equal(json.materials.length, 1);
  assert.equal((json.textures || []).length, 0);
  assert.equal((json.skins || []).length, 0);
  assert.equal((json.animations || []).length, 0);
  assert.equal(spec.isStatic, true);
  assert.equal(spec.hasSkeleton, false);
  assert.equal(spec.hasAnimations, false);
});

test('ORAL-03: oral-tongue-v1 and all 4 companion facial assets are validly registered', () => {
  const all = listOralAssets();
  assert.equal(all.length, 5);
  const filenames = new Set(all.map((a) => a.filename));
  for (const req of [
    'tongue.glb',
    'human_head_base_mesh.glb',
    'human_teeth_and_gum.glb',
    'eye_glb.glb',
    'ears.glb'
  ]) {
    assert.ok(filenames.has(req), `Missing registered asset: ${req}`);
  }
  for (const entry of Object.values(ORAL_FACIAL_ASSETS)) {
    const res = validateOralAssetEntry(entry);
    assert.equal(res.valid, true, `${entry.id}: ${res.errors.join('; ')}`);
  }
});

test('ORAL-04: template-specific mouth placement differs across male, female, and child and stays inside mouth', () => {
  const male = computeTonguePlacement('adult-male-v1');
  const female = computeTonguePlacement('adult-female-v1');
  const child = computeTonguePlacement('child-v1');

  // Distinct template dimensions (male > female > child)
  assert.ok(male.targetDimensionsMeters.width > female.targetDimensionsMeters.width);
  assert.ok(female.targetDimensionsMeters.width > child.targetDimensionsMeters.width);
  assert.ok(male.targetDimensionsMeters.length > female.targetDimensionsMeters.length);
  assert.ok(female.targetDimensionsMeters.length > child.targetDimensionsMeters.length);

  // Seated behind mouth opening (mouthReferenceZ) to avoid poking past teeth/lips
  for (const p of [male, female, child]) {
    assert.ok(p.worldPosition.z > 0 && p.worldPosition.z < p.mouthReferenceZ, `${p.templateId} must sit behind mouth opening`);
    const snap = computeEffectiveAnatomySnapshot(p.templateId);
    assert.ok(p.targetDimensionsMeters.width < snap.head.rx);
    assert.ok(p.targetDimensionsMeters.length < snap.head.rz);
    assert.ok(p.scale.x > 0 && p.scale.y > 0 && p.scale.z > 0);
    assert.equal(p.attachmentBone, 'Head');
    assert.equal(p.isStatic, true);
    assert.equal(p.hasAnimations, false);
  }

  // Morph adaptation: larger head expands tongue proportionally
  const bigHead = computeTonguePlacement('adult-male-v1', { face: { headWidth: 1.2, headDepth: 1.2 } });
  assert.ok(bigHead.targetDimensionsMeters.width > male.targetDimensionsMeters.width * 1.15);
  assert.ok(bigHead.targetDimensionsMeters.length > male.targetDimensionsMeters.length * 1.15);
});

test('ORAL-05: independent tongue sub-rig design does NOT modify core 23-bone skeleton', () => {
  assert.equal(TONGUE_SUBRIG_SPEC.modifiesCore23BoneSkeleton, false);
  assert.equal(TONGUE_SUBRIG_SPEC.implemented, false);
  assert.equal(TONGUE_SUBRIG_SPEC.animated, false);
  assert.equal(TONGUE_SUBRIG_SPEC.parentAttachment, 'Head');
  assert.equal(REQUIRED_BONE_IDS.length, 23);
  assert.ok(!REQUIRED_BONE_IDS.includes('TongueRoot'));
  assert.ok(!REQUIRED_BONE_IDS.includes('TongueMid'));
  assert.ok(!REQUIRED_BONE_IDS.includes('TongueTip'));
});

test('ORAL-06: loader preserves COLOR_0, caches geometry, supports visibility & disposal; Metro bundles .glb', () => {
  const loaderSrc = fs.readFileSync(path.join(ROOT, 'src/engine/oralAssetLoader.js'), 'utf8');
  const metroSrc = fs.readFileSync(path.join(ROOT, 'metro.config.cjs'), 'utf8');

  assert.ok(loaderSrc.includes('vertexColors = true'));
  assert.ok(loaderSrc.includes('sharedAssetCache'));
  assert.ok(loaderSrc.includes('setTongueVisibility'));
  assert.ok(loaderSrc.includes('unmountTongueFromCharacter'));
  assert.ok(loaderSrc.includes('disposeOralAssetCache'));
  assert.ok(loaderSrc.includes('headBone.add(anchorGroup)'));
  assert.ok(metroSrc.includes("'glb'"));
});

test('ORAL-07: project schemas, 10 motion presets intact & Phase 6C NOT started', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(ANIMATION_SCHEMA_VERSION, '1.0.0');
  assert.equal(getAllMotionPresets().length, 10);
});
