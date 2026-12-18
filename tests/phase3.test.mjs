import assert from 'node:assert/strict';
import {
  MORPH_GROUPS,
  MORPH_SPECS,
  PART_TO_MORPH_GROUP,
  MORPH_GROUP_TO_PART,
  getMorphParamSpec,
  clampMorphValue,
  createDefaultMorphs,
  getMorphValue,
  setMorphParameter,
  resetMorphParameter,
  resetMorphGroup,
  hasCustomMorphs,
  countAllMorphParameters
} from '../src/domain/morphParameters.js';
import {
  CHARACTER_SCHEMA_VERSION,
  PHASE3_0_SCHEMA_VERSION,
  PHASE2_SCHEMA_VERSION,
  LEGACY_SCHEMA_VERSION,
  createCharacterFromTemplate,
  isLegacyPhase1Character,
  isLegacyPhase2Character,
  normalizeCharacter,
  updateCharacterMorph,
  resetCharacterMorphParam,
  resetCharacterMorphGroup,
  resetCharacterMorphs,
  hasAnyCustomEdits
} from '../src/domain/character.js';
import { getDefaultTemplateForType } from '../src/domain/characterTemplates.js';
import { getStrings, isRTL } from '../src/i18n/translations.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Exact count: 44 real parametric controls across 4 sections
test('defines all 44 requested anatomical parameters across Body (11), Face (16), Arms (8), Legs (9)', () => {
  assert.deepEqual(MORPH_GROUPS, ['body', 'face', 'arms', 'legs']);
  assert.equal(Object.keys(MORPH_SPECS.body).length, 11);
  assert.equal(Object.keys(MORPH_SPECS.face).length, 16);
  assert.equal(Object.keys(MORPH_SPECS.arms).length, 8);
  assert.equal(Object.keys(MORPH_SPECS.legs).length, 9);
  assert.equal(countAllMorphParameters(), 44);
});

// 2. Boundary clamping for ALL 44 parameters
test('clampMorphValue strictly enforces min/max/default for all 44 parameters', () => {
  for (const group of MORPH_GROUPS) {
    for (const [key, spec] of Object.entries(MORPH_SPECS[group])) {
      assert.equal(clampMorphValue(group, key, spec.min - 5), spec.min, `${group}.${key} below min`);
      assert.equal(clampMorphValue(group, key, spec.max + 5), spec.max, `${group}.${key} above max`);
      assert.equal(clampMorphValue(group, key, NaN), spec.default, `${group}.${key} NaN`);
      assert.equal(clampMorphValue(group, key, spec.default), spec.default, `${group}.${key} default`);
    }
  }
});

// 3. Per-template anatomical bounds (Male / Female / Child)
test('respects distinct anatomical bounds per template (Male, Female, Child)', () => {
  const maleShoulder = getMorphParamSpec('body', 'shoulderWidth', 'male');
  const childShoulder = getMorphParamSpec('body', 'shoulderWidth', 'child');
  assert.ok(maleShoulder.max > childShoulder.max, 'child shoulder max narrower than adult male');

  const femaleHip = getMorphParamSpec('body', 'hipWidth', 'female');
  const childHip = getMorphParamSpec('body', 'hipWidth', 'child');
  assert.ok(femaleHip.max > childHip.max, 'child hip max narrower than adult female');

  // Clamping enforces child bounds automatically
  assert.equal(clampMorphValue('body', 'shoulderWidth', 1.30, 'child'), 1.16);
  assert.equal(clampMorphValue('body', 'shoulderWidth', 1.30, 'male'), 1.30);
});

// 4. Per-parameter reset & per-section reset independence
test('resetMorphParameter and resetMorphGroup reset only the targeted value or section', () => {
  let morphs = createDefaultMorphs();
  morphs = setMorphParameter(morphs, 'body', 'chestWidth', 1.2);
  morphs = setMorphParameter(morphs, 'body', 'waistWidth', 0.85);
  morphs = setMorphParameter(morphs, 'face', 'noseWidth', 1.25);

  const singleReset = resetMorphParameter(morphs, 'body', 'chestWidth');
  assert.equal(getMorphValue(singleReset, 'body', 'chestWidth'), 1.0);
  assert.equal(getMorphValue(singleReset, 'body', 'waistWidth'), 0.85);
  assert.equal(getMorphValue(singleReset, 'face', 'noseWidth'), 1.25);

  const sectionReset = resetMorphGroup(singleReset, 'body');
  assert.equal(hasCustomMorphs(sectionReset, 'body'), false);
  assert.equal(getMorphValue(sectionReset, 'face', 'noseWidth'), 1.25);
});

// 5. Character isolation across Male, Female, Child
test('morph edits stay isolated per character across Male, Female, and Child', () => {
  const male = createCharacterFromTemplate('adult-male-v1', 'Male', { id: 'iso-m' });
  const female = createCharacterFromTemplate('adult-female-v1', 'Female', { id: 'iso-f' });
  const child = createCharacterFromTemplate('child-v1', 'Child', { id: 'iso-c' });

  const editedMale = updateCharacterMorph(male, 'body', 'chestDepth', 1.2);
  const editedFemale = updateCharacterMorph(female, 'face', 'cheekWidth', 1.18);
  const editedChild = updateCharacterMorph(child, 'legs', 'kneePosition', 1.08);

  assert.equal(getMorphValue(editedMale.morphs, 'body', 'chestDepth', 'male'), 1.2);
  assert.equal(getMorphValue(female.morphs, 'body', 'chestDepth', 'female'), 1.0);
  assert.equal(getMorphValue(editedFemale.morphs, 'face', 'cheekWidth', 'female'), 1.18);
  assert.equal(getMorphValue(editedChild.morphs, 'legs', 'kneePosition', 'child'), 1.08);
  assert.equal(hasAnyCustomEdits(editedMale), true);
  assert.equal(hasAnyCustomEdits(male), false);

  const paramReset = resetCharacterMorphParam(editedMale, 'body', 'chestDepth');
  assert.equal(hasAnyCustomEdits(paramReset), false);

  const groupReset = resetCharacterMorphGroup(editedChild, 'legs');
  assert.equal(hasAnyCustomEdits(groupReset), false);

  const allReset = resetCharacterMorphs(editedFemale);
  assert.equal(hasAnyCustomEdits(allReset), false);
});

// 6. Lossless migration from Phase 1 (1.0.0), Phase 2 (2.0.0), and Phase 3.0 (3.0.0)
test('normalizeCharacter losslessly migrates Phase 1, Phase 2, and Phase 3.0 records to 3.1.0', () => {
  const p1 = {
    id: 'p1-hero',
    name: 'Phase 1 Hero',
    schemaVersion: LEGACY_SCHEMA_VERSION,
    adjustments: { torso: { width: 1.15, height: 1.0, depth: 1.0 } },
    model: { primitive: 'humanoid-prototype', units: 'meters', scale: [1, 1, 1] }
  };
  assert.equal(isLegacyPhase1Character(p1), true);
  const m1 = normalizeCharacter(p1);
  assert.equal(m1.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(m1.adjustments.torso.width, 1.15);
  assert.equal(getMorphValue(m1.morphs, 'face', 'chinLength'), 1.0);
  assert.equal(m1.metadata.migratedFromSchema, LEGACY_SCHEMA_VERSION);

  const p2 = {
    id: 'p2-sara',
    name: 'Sara',
    characterType: 'female',
    templateId: 'adult-female-v1',
    templateVersion: '1.0.0',
    schemaVersion: PHASE2_SCHEMA_VERSION,
    adjustments: { head: { width: 1.0, height: 1.05, depth: 1.0 } }
  };
  assert.equal(isLegacyPhase2Character(p2), true);
  const m2 = normalizeCharacter(p2);
  assert.equal(m2.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(m2.characterType, 'female');
  assert.equal(m2.adjustments.head.height, 1.05);
  assert.equal(m2.metadata.migratedFromSchema, PHASE2_SCHEMA_VERSION);

  const p30 = {
    id: 'p30-ali',
    name: 'Ali',
    characterType: 'male',
    templateId: 'adult-male-v1',
    schemaVersion: PHASE3_0_SCHEMA_VERSION,
    morphs: {
      body: { height: 1.08, waistSize: 0.92, overallMass: 1.12 },
      face: { noseSize: 1.18, jawShape: 1.10 },
      arms: { upperArmSize: 1.15 },
      legs: { footSize: 1.08 }
    }
  };
  const m30 = normalizeCharacter(p30);
  assert.equal(m30.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(getMorphValue(m30.morphs, 'body', 'bodyHeight', 'male'), 1.08);
  assert.equal(getMorphValue(m30.morphs, 'body', 'waistWidth', 'male'), 0.92);
  assert.equal(getMorphValue(m30.morphs, 'body', 'overallBodyWidth', 'male'), 1.12);
  assert.equal(getMorphValue(m30.morphs, 'face', 'noseWidth', 'male'), 1.18);
  assert.equal(getMorphValue(m30.morphs, 'face', 'jawWidth', 'male'), 1.10);
  assert.equal(getMorphValue(m30.morphs, 'arms', 'upperArmThickness', 'male'), 1.15);
  assert.equal(getMorphValue(m30.morphs, 'legs', 'footLength', 'male'), 1.08);
  assert.equal(m30.metadata.migratedFromSchema, PHASE3_0_SCHEMA_VERSION);
});

// 7. Template anatomical distinction preserved
test('templates retain distinct base geometry specs', () => {
  const male = getDefaultTemplateForType('male');
  const female = getDefaultTemplateForType('female');
  const child = getDefaultTemplateForType('child');
  assert.ok(male.geometry.chest.radiusX > female.geometry.chest.radiusX);
  assert.ok(female.geometry.pelvis.radiusX > male.geometry.pelvis.radiusX);
  assert.ok(child.geometry.head.centerY < female.geometry.head.centerY);
});

// 8. Bidirectional part-to-section mapping
test('3D body part selection maps bidirectionally to editing sections', () => {
  for (const [part, group] of Object.entries(PART_TO_MORPH_GROUP)) {
    assert.equal(MORPH_GROUP_TO_PART[group], part);
  }
});

// 9. Bilingual AR (RTL) & EN (LTR) parity for all 44 parameters
test('Phase 3 AR (RTL) and EN (LTR) translations cover all 44 parameters', () => {
  const ar = getStrings('ar');
  const en = getStrings('en');
  assert.equal(isRTL('ar'), true);
  assert.equal(isRTL('en'), false);
  for (const group of MORPH_GROUPS) {
    const keys = Object.keys(MORPH_SPECS[group]).sort();
    assert.deepEqual(Object.keys(ar.editing.params[group]).sort(), keys, `ar ${group}`);
    assert.deepEqual(Object.keys(en.editing.params[group]).sort(), keys, `en ${group}`);
  }
});

console.log(`\nALL ${passed} PHASE 3 UNIT TESTS PASSED`);
