import assert from 'node:assert/strict';
import {
  CHARACTER_TYPES,
  isValidCharacterType,
  getCharacterTypes,
  listCharacterTemplates,
  getCharacterTemplate,
  getDefaultTemplateForType,
  registerCharacterTemplate,
  resolveTemplate
} from '../src/domain/characterTemplates.js';
import {
  CHARACTER_SCHEMA_VERSION,
  LEGACY_SCHEMA_VERSION,
  createCharacter,
  createCharacterFromTemplate,
  isLegacyPhase1Character,
  normalizeCharacter,
  getPartDimensions,
  hasCustomAdjustments,
  updateCharacterAdjustment
} from '../src/domain/character.js';
import {
  createCameraState,
  orbitCamera,
  panCamera,
  zoomCamera,
  setCameraPreset,
  resetCamera,
  stepCamera
} from '../src/engine/cameraController.js';
import { getStrings, isRTL } from '../src/i18n/translations.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Character types & built-in templates
test('defines exactly Male, Female, and Child character types', () => {
  assert.deepEqual(getCharacterTypes(), ['male', 'female', 'child']);
  assert.equal(CHARACTER_TYPES.length, 3);
  assert.equal(isValidCharacterType('male'), true);
  assert.equal(isValidCharacterType('female'), true);
  assert.equal(isValidCharacterType('child'), true);
  assert.equal(isValidCharacterType('alien'), false);
});

test('provides distinct built-in templates for male, female, and child', () => {
  const male = getDefaultTemplateForType('male');
  const female = getDefaultTemplateForType('female');
  const child = getDefaultTemplateForType('child');

  assert.equal(male.id, 'adult-male-v1');
  assert.equal(female.id, 'adult-female-v1');
  assert.equal(child.id, 'child-v1');

  // Distinct template heights
  assert.ok(male.stats.heightMeters > female.stats.heightMeters, 'male taller than female');
  assert.ok(female.stats.heightMeters > child.stats.heightMeters, 'female taller than child');

  // Distinct head-to-body ratio (child has larger relative head)
  assert.ok(child.stats.headToBodyRatio < female.stats.headToBodyRatio);
  assert.ok(child.stats.headToBodyRatio < male.stats.headToBodyRatio);

  // Distinct anatomical proportions in real geometry specs
  assert.ok(male.geometry.arm.shoulderX > female.geometry.arm.shoulderX, 'male shoulders wider than female');
  assert.ok(female.geometry.pelvis.radiusX > male.geometry.pelvis.radiusX, 'female hips wider than male');
  assert.ok(female.geometry.waist.radiusX < male.geometry.waist.radiusX, 'female waist narrower than male');
  assert.ok(female.geometry.hair.backVolume !== null, 'female template defines distinct hair volume');
  assert.ok(child.geometry.head.radiusX > female.geometry.head.radiusX, 'child head larger relative radius');
  assert.ok(child.geometry.leg.hipY < female.geometry.leg.hipY, 'child legs shorter than female');
  assert.ok(female.geometry.leg.hipY < male.geometry.leg.hipY, 'female legs shorter than male');
});

// 2. Creating characters from each template
test('createCharacterFromTemplate creates Male, Female, and Child with template identity', () => {
  const maleChar = createCharacterFromTemplate('adult-male-v1', 'أحمد', { id: 'm1', language: 'ar' });
  const femaleChar = createCharacterFromTemplate('adult-female-v1', 'سارة', { id: 'f1', language: 'ar' });
  const childChar = createCharacterFromTemplate('child-v1', 'عمر', { id: 'c1', language: 'ar' });

  assert.equal(maleChar.characterType, 'male');
  assert.equal(maleChar.templateId, 'adult-male-v1');
  assert.equal(maleChar.templateVersion, '1.0.0');
  assert.equal(maleChar.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(maleChar.model.templateId, 'adult-male-v1');
  assert.equal(maleChar.model.characterType, 'male');

  assert.equal(femaleChar.characterType, 'female');
  assert.equal(femaleChar.templateId, 'adult-female-v1');
  assert.equal(femaleChar.name, 'سارة');

  assert.equal(childChar.characterType, 'child');
  assert.equal(childChar.templateId, 'child-v1');
  assert.equal(childChar.name, 'عمر');
});

test('createCharacterFromTemplate falls back to localized default name when blank', () => {
  const arFemale = createCharacterFromTemplate('adult-female-v1', '   ', { language: 'ar' });
  const enChild = createCharacterFromTemplate('child-v1', '', { language: 'en' });
  assert.equal(arFemale.name, 'امرأة');
  assert.equal(enChild.name, 'Child');
});

// 3. Per-character independence
test('adjustments on one character never affect other characters or templates', () => {
  const male = createCharacterFromTemplate('adult-male-v1', 'Male 1', { id: 'm-iso' });
  const female = createCharacterFromTemplate('adult-female-v1', 'Female 1', { id: 'f-iso' });
  const child = createCharacterFromTemplate('child-v1', 'Child 1', { id: 'c-iso' });

  const modifiedMale = updateCharacterAdjustment(male, 'arms', 'width', 0.25);
  assert.equal(getPartDimensions(modifiedMale, 'arms').width, 1.25);
  assert.equal(getPartDimensions(male, 'arms').width, 1);
  assert.equal(getPartDimensions(female, 'arms').width, 1);
  assert.equal(getPartDimensions(child, 'arms').width, 1);
  assert.equal(hasCustomAdjustments(modifiedMale), true);
  assert.equal(hasCustomAdjustments(female), false);
  assert.equal(hasCustomAdjustments(child), false);

  // Template registry remains unmodified
  assert.equal(getCharacterTemplate('adult-male-v1').geometry.arm.upperRadius, 0.068);
});

// 4. Phase 1 legacy compatibility & migration
test('normalizeCharacter upgrades Phase 1 characters without losing adjustments or identity', () => {
  const legacyPhase1 = {
    id: 'legacy-char-1',
    name: 'Legacy Hero',
    kind: 'humanoid',
    schemaVersion: LEGACY_SCHEMA_VERSION,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    adjustments: {
      head: { width: 1.1, height: 0.95, depth: 1.05 }
    },
    model: {
      primitive: 'humanoid-prototype',
      units: 'meters',
      scale: [1, 1, 1]
    },
    rig: { status: 'not-rigged', skeleton: null },
    animations: [],
    materials: [],
    metadata: { source: 'phase-1' }
  };

  assert.equal(isLegacyPhase1Character(legacyPhase1), true);
  const migrated = normalizeCharacter(legacyPhase1);

  assert.equal(migrated.id, 'legacy-char-1');
  assert.equal(migrated.name, 'Legacy Hero');
  assert.equal(migrated.createdAt, '2026-12-01T00:00:00.000Z');
  assert.equal(migrated.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(migrated.characterType, 'male');
  assert.equal(migrated.templateId, 'adult-male-v1');
  assert.equal(migrated.templateVersion, '1.0.0');
  assert.equal(migrated.model.primitive, 'humanoid-template');
  assert.equal(migrated.metadata.source, 'phase-1');
  assert.equal(migrated.metadata.migratedFromSchema, LEGACY_SCHEMA_VERSION);
  assert.deepEqual(migrated.adjustments.head, { width: 1.1, height: 0.95, depth: 1.05 });
});

// 5. Extensible template registry
test('registerCharacterTemplate allows adding future templates without rebuilding engine', () => {
  const baseMale = getDefaultTemplateForType('male');
  const tallMale = registerCharacterTemplate({
    ...baseMale,
    id: 'athletic-male-test-v1',
    version: '1.1.0',
    labels: { ar: 'رجل رياضي', en: 'Athletic Male' },
    stats: { ...baseMale.stats, heightMeters: 1.90 }
  });

  assert.equal(tallMale.id, 'athletic-male-test-v1');
  assert.equal(listCharacterTemplates('male').some((t) => t.id === 'athletic-male-test-v1'), true);
  assert.equal(resolveTemplate({ templateId: 'athletic-male-test-v1' }).version, '1.1.0');

  const customChar = createCharacterFromTemplate('athletic-male-test-v1', 'Runner');
  assert.equal(customChar.templateId, 'athletic-male-test-v1');
  assert.equal(customChar.templateVersion, '1.1.0');
  assert.equal(customChar.characterType, 'male');
});

// 6. Camera & editor continuity
test('camera controller functions continue to operate cleanly', () => {
  let state = createCameraState('default');
  state = setCameraPreset(state, 'front');
  assert.equal(state.activePreset, 'front');
  state = orbitCamera(state, 0.25, -0.1);
  assert.equal(state.activePreset, 'custom');
  state = panCamera(state, 5, -5);
  state = zoomCamera(state, -0.4);
  state = stepCamera(state, 0.5);
  assert.ok(Number.isFinite(state.current.radius));
  state = resetCamera(state);
  assert.equal(state.activePreset, 'default');
});

// 7. Localization parity for Phase 2 UI
test('Phase 2 AR (RTL) and EN (LTR) translation keys match', () => {
  const ar = getStrings('ar');
  const en = getStrings('en');
  assert.equal(isRTL('ar'), true);
  assert.equal(isRTL('en'), false);
  assert.deepEqual(Object.keys(ar.characterTypes).sort(), Object.keys(en.characterTypes).sort());
  assert.deepEqual(Object.keys(ar.creation).sort(), Object.keys(en.creation).sort());
  assert.equal(ar.characterTypes.male, 'رجل');
  assert.equal(ar.characterTypes.female, 'امرأة');
  assert.equal(ar.characterTypes.child, 'طفل');
  assert.equal(en.characterTypes.male, 'Male');
  assert.equal(en.characterTypes.female, 'Female');
  assert.equal(en.characterTypes.child, 'Child');
});

console.log(`\nALL ${passed} PHASE 2 UNIT TESTS PASSED`);
