import {
  getCharacterTemplate,
  getDefaultTemplateForType,
  isValidCharacterType
} from './characterTemplates.js';
import {
  createDefaultMorphs,
  normalizeMorphs,
  cloneMorphs,
  setMorphParameter,
  resetMorphParameter,
  resetMorphGroup,
  resetAllMorphs,
  hasCustomMorphs
} from './morphParameters.js';
import {
  createDefaultAppearance,
  normalizeAppearance,
  cloneAppearance,
  hasCustomAppearance
} from './appearance.js';
import {
  createDefaultRigState,
  normalizeRigState,
  resetAllBoneRotations
} from './rigging/jointConstraints.js';

export const CHARACTER_SCHEMA_VERSION = '3.1.0';
export const PHASE3_0_SCHEMA_VERSION = '3.0.0';
export const PHASE2_SCHEMA_VERSION = '2.0.0';
export const LEGACY_SCHEMA_VERSION = '1.0.0';
export const BODY_PART_IDS = ['head', 'torso', 'arms', 'legs'];
export const DIMENSION_IDS = ['width', 'height', 'depth'];
export const DIMENSION_MIN = 0.65;
export const DIMENSION_MAX = 1.45;
export const DIMENSION_STEP = 0.05;
export const DEFAULT_PART_DIMENSIONS = Object.freeze({
  width: 1,
  height: 1,
  depth: 1
});

let sequence = 1;

function extractNumericCharSuffix(id) {
  if (typeof id !== 'string') return 0;
  const m = /^char-(\d+)$/.exec(id.trim());
  return m ? Number(m[1]) : 0;
}

export function syncCharacterSequence(existingIds = []) {
  for (const rawId of existingIds) {
    const n = extractNumericCharSuffix(rawId);
    if (n >= sequence) sequence = n + 1;
  }
  return sequence;
}

export function generateUniqueCharacterId(existingIds = []) {
  const taken = new Set(Array.isArray(existingIds) ? existingIds : []);
  syncCharacterSequence(taken);
  let candidate = `char-${sequence++}`;
  while (taken.has(candidate)) {
    candidate = `char-${sequence++}`;
  }
  return candidate;
}

export function clampDimension(value) {
  const numeric = Number.isFinite(Number(value)) ? Number(value) : 1;
  const clamped = Math.max(DIMENSION_MIN, Math.min(DIMENSION_MAX, numeric));
  return Number(clamped.toFixed(2));
}

function resolveCharacterTemplateMeta(options = {}) {
  if (options.templateId) {
    const found = getCharacterTemplate(options.templateId);
    if (found) return found;
  }
  if (options.characterType && isValidCharacterType(options.characterType)) {
    return getDefaultTemplateForType(options.characterType);
  }
  return getDefaultTemplateForType('male');
}

export function createCharacter(name = 'New Character', options = {}) {
  const existingIds = Array.isArray(options.existingIds) ? options.existingIds : [];
  if (options.id) {
    syncCharacterSequence([options.id, ...existingIds]);
  }
  const taken = new Set(existingIds);
  const id = (options.id && !taken.has(options.id))
    ? options.id
    : generateUniqueCharacterId(existingIds);
  const now = new Date().toISOString();
  const template = resolveCharacterTemplateMeta(options);
  const characterType = isValidCharacterType(options.characterType)
    ? options.characterType
    : template.type;
  const templateId = template.id;
  const templateVersion = options.templateVersion || template.version;

  return {
    id,
    name: String(name || 'New Character'),
    kind: 'humanoid',
    characterType,
    templateId,
    templateVersion,
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    createdAt: options.createdAt || now,
    updatedAt: options.updatedAt || now,
    adjustments: options.adjustments ? cloneAdjustments(options.adjustments) : {},
    morphs: options.morphs ? cloneMorphs(options.morphs, characterType) : createDefaultMorphs(),
    appearance: options.appearance
      ? cloneAppearance(options.appearance, characterType)
      : createDefaultAppearance(characterType),
    model: {
      primitive: 'humanoid-template',
      templateId,
      templateVersion,
      characterType,
      units: 'meters',
      scale: [1, 1, 1]
    },
    rig: options.rig ? normalizeRigState(options.rig) : createDefaultRigState(),
    animations: Array.isArray(options.animations) ? [...options.animations] : [],
    materials: Array.isArray(options.materials) ? [...options.materials] : [],
    metadata: options.metadata ? { ...options.metadata } : {}
  };
}

export function createCharacterFromTemplate(templateId, name = '', options = {}) {
  const template = getCharacterTemplate(templateId) || getDefaultTemplateForType(options.characterType || 'male');
  const fallbackName = options.language === 'en' ? template.defaultName.en : template.defaultName.ar;
  const finalName = String(name || '').trim() || fallbackName;
  return createCharacter(finalName, {
    ...options,
    characterType: template.type,
    templateId: template.id,
    templateVersion: template.version
  });
}

export function isLegacyPhase1Character(record) {
  if (!record || typeof record !== 'object') return false;
  return record.schemaVersion === LEGACY_SCHEMA_VERSION || !record.templateId || !record.characterType;
}

export function isLegacyPhase2Character(record) {
  if (!record || typeof record !== 'object') return false;
  return record.schemaVersion === PHASE2_SCHEMA_VERSION || !record.morphs;
}

export function normalizeCharacter(record) {
  if (!record || typeof record !== 'object') return null;
  const template = resolveCharacterTemplateMeta({
    templateId: record.templateId || record.model?.templateId,
    characterType: record.characterType || record.model?.characterType
  });
  const now = new Date().toISOString();
  const characterType = isValidCharacterType(record.characterType) ? record.characterType : template.type;
  const isP1 = isLegacyPhase1Character(record);
  const isP2 = !isP1 && isLegacyPhase2Character(record);
  const isP30 = !isP1 && !isP2 && record.schemaVersion === PHASE3_0_SCHEMA_VERSION;

  return {
    ...record,
    id: record.id || `char-${sequence++}`,
    name: String(record.name || 'Character'),
    kind: record.kind || 'humanoid',
    characterType,
    templateId: record.templateId || template.id,
    templateVersion: record.templateVersion || template.version,
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    createdAt: record.createdAt || now,
    updatedAt: record.updatedAt || record.createdAt || now,
    adjustments: cloneAdjustments(record.adjustments || {}),
    morphs: normalizeMorphs(record.morphs || {}, characterType),
    appearance: normalizeAppearance(record.appearance, characterType),
    model: {
      ...(record.model || {}),
      primitive: record.model?.primitive === 'humanoid-prototype'
        ? 'humanoid-template'
        : (record.model?.primitive || 'humanoid-template'),
      templateId: record.templateId || template.id,
      templateVersion: record.templateVersion || template.version,
      characterType,
      units: record.model?.units || 'meters',
      scale: Array.isArray(record.model?.scale) ? [...record.model.scale] : [1, 1, 1]
    },
    rig: normalizeRigState(record.rig),
    animations: Array.isArray(record.animations) ? [...record.animations] : [],
    materials: Array.isArray(record.materials) ? [...record.materials] : [],
    metadata: {
      ...(record.metadata || {}),
      ...(isP1
        ? { migratedFromSchema: record.schemaVersion || LEGACY_SCHEMA_VERSION }
        : isP2
          ? { migratedFromSchema: record.schemaVersion || PHASE2_SCHEMA_VERSION }
          : isP30
            ? { migratedFromSchema: PHASE3_0_SCHEMA_VERSION }
            : {})
    }
  };
}

export function cloneAdjustments(adjustments = {}) {
  const next = {};
  for (const part of BODY_PART_IDS) {
    if (!adjustments[part]) continue;
    next[part] = {
      width: clampDimension(adjustments[part].width ?? 1),
      height: clampDimension(adjustments[part].height ?? 1),
      depth: clampDimension(adjustments[part].depth ?? 1)
    };
  }
  return next;
}

export function getPartDimensions(character, part) {
  const values = character?.adjustments?.[part];
  return {
    width: clampDimension(values?.width ?? DEFAULT_PART_DIMENSIONS.width),
    height: clampDimension(values?.height ?? DEFAULT_PART_DIMENSIONS.height),
    depth: clampDimension(values?.depth ?? DEFAULT_PART_DIMENSIONS.depth)
  };
}

export function hasCustomAdjustments(character) {
  const adjustments = character?.adjustments || {};
  return BODY_PART_IDS.some((part) => {
    const dims = adjustments[part];
    if (!dims) return false;
    return DIMENSION_IDS.some((dim) => clampDimension(dims[dim] ?? 1) !== 1);
  });
}

export function hasAnyCustomEdits(character) {
  return (
    hasCustomAdjustments(character) ||
    hasCustomMorphs(character?.morphs, null, character?.characterType) ||
    hasCustomAppearance(character?.appearance, character?.characterType)
  );
}

export function updateCharacterAdjustment(character, part, dimension, delta) {
  if (!character || !BODY_PART_IDS.includes(part) || !DIMENSION_IDS.includes(dimension)) {
    return character;
  }
  const current = character.adjustments || {};
  const partValues = getPartDimensions(character, part);
  const nextValue = clampDimension(partValues[dimension] + delta);
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    adjustments: {
      ...current,
      [part]: {
        ...partValues,
        [dimension]: nextValue
      }
    }
  };
}

export function resetCharacterPartAdjustment(character, part) {
  if (!character || !BODY_PART_IDS.includes(part)) return character;
  const nextAdjustments = { ...(character.adjustments || {}) };
  delete nextAdjustments[part];
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    adjustments: nextAdjustments
  };
}

export function resetCharacterAdjustments(character) {
  if (!character) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    adjustments: {}
  };
}

export function updateCharacterMorph(character, group, key, value) {
  if (!character) return character;
  const nextMorphs = setMorphParameter(character.morphs, group, key, value, character.characterType);
  if (nextMorphs === character.morphs) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    morphs: nextMorphs
  };
}

export function resetCharacterMorphParam(character, group, key) {
  if (!character) return character;
  const nextMorphs = resetMorphParameter(character.morphs, group, key, character.characterType);
  if (nextMorphs === character.morphs) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    morphs: nextMorphs
  };
}

export function resetCharacterMorphGroup(character, group) {
  if (!character) return character;
  const nextMorphs = resetMorphGroup(character.morphs, group, character.characterType);
  if (nextMorphs === character.morphs) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    morphs: nextMorphs
  };
}

export function resetCharacterMorphs(character) {
  if (!character) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    morphs: resetAllMorphs()
  };
}

export function updateCharacterAppearance(character, updater) {
  if (!character || typeof updater !== 'function') return character;
  const baseAppearance = normalizeAppearance(character.appearance, character.characterType);
  const nextAppearance = normalizeAppearance(
    updater(baseAppearance, character.characterType),
    character.characterType
  );
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    appearance: nextAppearance
  };
}

export function resetCharacterAppearance(character) {
  if (!character) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    appearance: createDefaultAppearance(character.characterType)
  };
}

export function updateCharacterRig(character, updater) {
  if (!character || typeof updater !== 'function') return character;
  const baseRig = normalizeRigState(character.rig);
  const nextRig = normalizeRigState(updater(baseRig));
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    rig: nextRig
  };
}

export function resetCharacterRig(character) {
  if (!character) return character;
  return {
    ...character,
    updatedAt: new Date().toISOString(),
    rig: resetAllBoneRotations(character.rig)
  };
}
