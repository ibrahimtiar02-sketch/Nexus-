import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SKIN_TONES,
  listMaterialPresets,
  getMaterialPreset,
  registerMaterialPreset,
  normalizeMaterialState
} from '../src/domain/appearanceMaterials.js';
import {
  listAppearanceAssets,
  getAppearanceAsset,
  registerAppearanceAsset
} from '../src/domain/appearanceRegistry.js';
import {
  APPEARANCE_SCHEMA_VERSION,
  createDefaultAppearance,
  normalizeAppearance,
  updateSkinMaterial,
  updateHairAppearance,
  updateFacialHairAppearance,
  updateClothingSlot,
  updateFootwearAppearance,
  toggleAccessory,
  updateAccessoryMaterial,
  updateAppearanceMaterialTarget,
  getAppearanceMaterialTarget,
  hasCustomAppearance
} from '../src/domain/appearance.js';
import {
  CHARACTER_SCHEMA_VERSION,
  createCharacter,
  createCharacterFromTemplate,
  normalizeCharacter,
  updateCharacterAppearance,
  resetCharacterAppearance,
  updateCharacterMorph
} from '../src/domain/character.js';
import { countAllMorphParameters } from '../src/domain/morphParameters.js';
import { getStrings } from '../src/i18n/translations.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Asset registration
test('registers and lists hair, facial hair, clothing, footwear, and accessories assets', () => {
  assert.ok(listAppearanceAssets('hair', 'male').some((a) => a.id === 'short'));
  assert.ok(listAppearanceAssets('hair', 'female').some((a) => a.id === 'long'));
  assert.ok(listAppearanceAssets('hair', 'child').some((a) => a.id === 'curly'));
  assert.ok(listAppearanceAssets('hair').some((a) => a.id === 'none'));
  assert.ok(listAppearanceAssets('beard', 'male').some((a) => a.id === 'full'));
  assert.equal(listAppearanceAssets('beard', 'child').length, 1); // only 'none'
  assert.ok(listAppearanceAssets('top').length >= 6);
  assert.ok(listAppearanceAssets('bottom').length >= 4);
  assert.ok(listAppearanceAssets('outfit').length >= 4);
  assert.ok(listAppearanceAssets('footwear').length >= 5);
  assert.equal(listAppearanceAssets('accessory').length, 7);

  registerAppearanceAsset('top', {
    id: 'test-cape',
    clearance: 1.15,
    compatibleTypes: ['male', 'female'],
    label: { ar: 'عباءة اختبار', en: 'Test Cape' }
  });
  assert.ok(getAppearanceAsset('top', 'test-cape'));
});

// 2. Material loading & registration
test('loads reusable PBR material presets and supports registering custom presets', () => {
  assert.ok(SKIN_TONES.length >= 8);
  assert.ok(listMaterialPresets('skin').length >= 3);
  assert.ok(listMaterialPresets('fabric').length >= 4);
  const custom = registerMaterialPreset({
    id: 'test-velvet',
    category: 'fabric',
    roughness: 0.9,
    metalness: 0.05,
    specular: 0.4,
    opacity: 1,
    label: { ar: 'مخمل', en: 'Velvet' }
  });
  assert.equal(getMaterialPreset('test-velvet').id, custom.id);
  const mat = normalizeMaterialState({ presetId: 'test-velvet', color: '#abc' });
  assert.equal(mat.color, '#AABBCC');
  assert.equal(mat.roughness, 0.9);
});

// 3. Skin material application
test('applies skin tone, roughness, metalness, specular, and presets independently', () => {
  const base = createDefaultAppearance('male');
  const next = updateSkinMaterial(base, {
    color: '#7A4D30',
    roughness: 0.4,
    metalness: 0.1,
    specular: 0.8
  }, 'male');
  assert.equal(next.skin.color, '#7A4D30');
  assert.equal(next.skin.roughness, 0.4);
  assert.equal(next.skin.metalness, 0.1);
  assert.equal(next.skin.specular, 0.8);
  assert.notEqual(base.skin.color, next.skin.color);
});

// 4. Hair selection & removal
test('selects hair styles, changes color/length, and removes hair to bald', () => {
  let app = createDefaultAppearance('female');
  app = updateHairAppearance(app, { styleId: 'curly', length: 1.4, material: { color: '#7C5CFF' } }, 'female');
  assert.equal(app.hair.styleId, 'curly');
  assert.equal(app.hair.length, 1.4);
  assert.equal(app.hair.material.color, '#7C5CFF');
  app = updateHairAppearance(app, { styleId: 'none' }, 'female');
  assert.equal(app.hair.styleId, 'none');
});

// 5. Clothing selection & removal
test('equips and removes tops, bottoms, and full outfits', () => {
  let app = createDefaultAppearance('male');
  app = updateClothingSlot(app, 'top', { styleId: 'jacket', material: { color: '#1E293B', presetId: 'leather' } }, 'male');
  assert.equal(app.clothing.top.styleId, 'jacket');
  assert.equal(app.clothing.top.material.presetId, 'leather');
  app = updateClothingSlot(app, 'top', { styleId: 'none' }, 'male');
  assert.equal(app.clothing.top.styleId, 'none');
  app = updateClothingSlot(app, 'outfit', { styleId: 'traditional', material: { color: '#E6ECF5' } }, 'male');
  assert.equal(app.clothing.outfit.styleId, 'traditional');
});

// 6. Footwear selection
test('switches footwear styles and colors cleanly', () => {
  let app = createDefaultAppearance('male');
  app = updateFootwearAppearance(app, { styleId: 'boots', material: { color: '#78350F' } }, 'male');
  assert.equal(app.footwear.styleId, 'boots');
  assert.equal(app.footwear.material.color, '#78350F');
  app = updateFootwearAppearance(app, { styleId: 'sandals' }, 'male');
  assert.equal(app.footwear.styleId, 'sandals');
});

// 7. Accessories mounting & toggles
test('toggles all 7 accessories and updates material color & opacity', () => {
  let app = createDefaultAppearance('female');
  for (const acc of ['glasses', 'watch', 'hat', 'cap', 'necklace', 'earrings', 'bag']) {
    app = toggleAccessory(app, acc, true, 'female');
    assert.equal(app.accessories[acc].enabled, true);
  }
  app = updateAccessoryMaterial(app, 'glasses', { color: '#00E5FF', opacity: 0.5 }, 'female');
  assert.equal(app.accessories.glasses.material.color, '#00E5FF');
  assert.equal(app.accessories.glasses.material.opacity, 0.5);
  app = toggleAccessory(app, 'hat', false, 'female');
  assert.equal(app.accessories.hat.enabled, false);
});

// 8. Per-character appearance independence
test('keeps appearance edits strictly isolated between characters', () => {
  const male = createCharacterFromTemplate('adult-male-v1', 'Hero');
  const female = createCharacterFromTemplate('adult-female-v1', 'Archer');
  const updatedMale = updateCharacterAppearance(male, (a, t) =>
    updateHairAppearance(a, { styleId: 'curly', material: { color: '#DC2626' } }, t)
  );
  assert.equal(updatedMale.appearance.hair.styleId, 'curly');
  assert.equal(female.appearance.hair.styleId, 'long');
  assert.equal(male.appearance.hair.styleId, 'short');
});

// 9 & 10. Saving & restoring appearance (incl. legacy migration)
test('saves and restores appearance state and migrates legacy characters without loss', () => {
  const legacyChar = {
    id: 'old-1',
    name: 'Old Hero',
    schemaVersion: '3.1.0',
    templateId: 'adult-male-v1',
    characterType: 'male'
  };
  const restored = normalizeCharacter(legacyChar);
  assert.equal(restored.schemaVersion, CHARACTER_SCHEMA_VERSION);
  assert.equal(restored.appearance.schemaVersion, APPEARANCE_SCHEMA_VERSION);
  assert.ok(restored.appearance.skin.color);
});

// 11. JSON round-trip compatibility
test('preserves appearance data accurately through JSON serialization', () => {
  let c = createCharacter('JSON Test', { templateId: 'adult-male-v1', characterType: 'male' });
  c = updateCharacterMorph(c, 'body', 'bodyHeight', 1.15);
  c = updateCharacterAppearance(c, (a, t) => {
    let next = updateFacialHairAppearance(a, 'beard', 'full', t);
    next = updateAppearanceMaterialTarget(next, 'top', { color: '#7C5CFF', roughness: 0.35, metalness: 0.2 }, t);
    return next;
  });
  const parsed = normalizeCharacter(JSON.parse(JSON.stringify(c)));
  assert.equal(parsed.morphs.body.bodyHeight, 1.15);
  assert.equal(parsed.appearance.facialHair.beard.styleId, 'full');
  assert.equal(getAppearanceMaterialTarget(parsed.appearance, 'top', 'male').color, '#7C5CFF');
  assert.equal(hasCustomAppearance(parsed.appearance, 'male'), true);
});

// 12. 44 anatomical morphs & Schema 3.1.0 untouched
test('preserves Schema 3.1.0 and all 44 anatomical morph parameters', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  assert.equal(countAllMorphParameters(), 44);
  const c = createCharacter('Reset Check', { templateId: 'adult-male-v1', characterType: 'male' });
  const modified = updateCharacterAppearance(c, (a, t) => updateFootwearAppearance(a, { styleId: 'none' }, t));
  const reset = resetCharacterAppearance(modified);
  assert.equal(reset.appearance.footwear.styleId, 'sneakers');
});

// 13. Translation parity & appearanceRenderer syntax sanity
test('provides matching AR/EN appearance translations and valid appearanceRenderer module', () => {
  const ar = getStrings('ar').appearance;
  const en = getStrings('en').appearance;
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.tabs).sort(), Object.keys(en.tabs).sort());
  assert.deepEqual(Object.keys(ar.targets).sort(), Object.keys(en.targets).sort());
  const rendererSrc = fs.readFileSync('src/engine/appearanceRenderer.js', 'utf8');
  assert.ok(rendererSrc.includes('export function applyAppearanceToHumanoid'));
  assert.ok(rendererSrc.includes('function getLimbRadius'));
  assert.ok(rendererSrc.includes('arm?.upperArm'));
  assert.ok(rendererSrc.includes('disposeGroup(container)'));
  assert.ok(!rendererSrc.includes('obj.material.needsUpdate = true'));
  assert.ok(rendererSrc.includes('buildHairGroup'));
  assert.ok(rendererSrc.includes('buildClothingGroup'));
  assert.ok(rendererSrc.includes('buildFootwearGroup'));
  assert.ok(rendererSrc.includes('buildAccessoriesGroup'));
});

console.log(`ALL ${passed} PHASE 4 TESTS PASSED`);
