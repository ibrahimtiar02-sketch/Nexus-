// Phase 4 — Character Appearance State, Defaults, Normalization & Pure Updaters
import {
  getMaterialPreset,
  normalizeHexColor,
  normalizeMaterialState,
  clampUnit
} from './appearanceMaterials.js';
import { getAppearanceAsset, listAppearanceAssets } from './appearanceRegistry.js';

export const APPEARANCE_SCHEMA_VERSION = '1.0.0';

function defaultSkinByType(characterType) {
  if (characterType === 'female') return '#E2B49A';
  if (characterType === 'child') return '#EAC1A8';
  return '#D9A782';
}

function defaultHairStyleByType(characterType) {
  if (characterType === 'female') return 'long';
  return 'short';
}

function defaultTopByType(characterType) {
  if (characterType === 'female') return { id: 'tshirt', color: '#7C5CFF', presetId: 'cotton' };
  if (characterType === 'child') return { id: 'tshirt', color: '#00B8D4', presetId: 'cotton' };
  return { id: 'tshirt', color: '#2563EB', presetId: 'cotton' };
}

function defaultAccessoriesState() {
  const accessories = {};
  for (const item of listAppearanceAssets('accessory')) {
    accessories[item.id] = {
      enabled: false,
      material: normalizeMaterialState({
        presetId: item.defaultPreset,
        color: item.defaultColor
      })
    };
  }
  return accessories;
}

export function createDefaultAppearance(characterType = 'male') {
  const topDef = defaultTopByType(characterType);
  return {
    schemaVersion: APPEARANCE_SCHEMA_VERSION,
    skin: normalizeMaterialState({
      presetId: 'skin-natural',
      color: defaultSkinByType(characterType),
      roughness: 0.62,
      metalness: 0.02,
      specular: 0.35,
      opacity: 1
    }),
    hair: {
      styleId: defaultHairStyleByType(characterType),
      length: 1.0,
      material: normalizeMaterialState({
        color: characterType === 'female' ? '#2F241D' : '#1F1B18',
        roughness: 0.82,
        metalness: 0.05,
        specular: 0.25,
        opacity: 1
      })
    },
    facialHair: {
      beard: { styleId: 'none' },
      mustache: { styleId: 'none' },
      eyebrows: { styleId: 'natural' }
    },
    clothing: {
      top: {
        styleId: topDef.id,
        material: normalizeMaterialState({
          presetId: topDef.presetId,
          color: topDef.color
        })
      },
      bottom: {
        styleId: 'jeans',
        material: normalizeMaterialState({
          presetId: 'denim',
          color: '#1E293B'
        })
      },
      outfit: {
        styleId: 'none',
        material: normalizeMaterialState({
          presetId: 'cotton',
          color: '#7C5CFF'
        })
      }
    },
    footwear: {
      styleId: 'sneakers',
      material: normalizeMaterialState({
        presetId: 'sport-mesh',
        color: '#F8FAFC'
      })
    },
    accessories: defaultAccessoriesState()
  };
}

function safeAssetId(category, candidateId, characterType, fallbackId = 'none') {
  const asset = getAppearanceAsset(category, candidateId);
  if (!asset) return fallbackId;
  if (characterType && Array.isArray(asset.compatibleTypes) && !asset.compatibleTypes.includes(characterType)) {
    return fallbackId;
  }
  return asset.id;
}

export function normalizeAppearance(raw, characterType = 'male') {
  const defaults = createDefaultAppearance(characterType);
  if (!raw || typeof raw !== 'object') return defaults;

  const accessories = {};
  for (const item of listAppearanceAssets('accessory')) {
    const incoming = raw.accessories?.[item.id];
    accessories[item.id] = {
      enabled: Boolean(incoming?.enabled),
      material: normalizeMaterialState(incoming?.material, defaults.accessories[item.id].material)
    };
  }

  return {
    schemaVersion: APPEARANCE_SCHEMA_VERSION,
    skin: normalizeMaterialState(raw.skin, defaults.skin),
    hair: {
      styleId: safeAssetId('hair', raw.hair?.styleId, characterType, defaults.hair.styleId),
      length: clampUnit(raw.hair?.length ?? defaults.hair.length, 1, 0.5, 1.6),
      material: normalizeMaterialState(raw.hair?.material, defaults.hair.material)
    },
    facialHair: {
      beard: {
        styleId: safeAssetId('beard', raw.facialHair?.beard?.styleId, characterType, 'none')
      },
      mustache: {
        styleId: safeAssetId('mustache', raw.facialHair?.mustache?.styleId, characterType, 'none')
      },
      eyebrows: {
        styleId: safeAssetId('eyebrows', raw.facialHair?.eyebrows?.styleId, characterType, 'natural')
      }
    },
    clothing: {
      top: {
        styleId: safeAssetId('top', raw.clothing?.top?.styleId, characterType, defaults.clothing.top.styleId),
        material: normalizeMaterialState(raw.clothing?.top?.material, defaults.clothing.top.material)
      },
      bottom: {
        styleId: safeAssetId('bottom', raw.clothing?.bottom?.styleId, characterType, defaults.clothing.bottom.styleId),
        material: normalizeMaterialState(raw.clothing?.bottom?.material, defaults.clothing.bottom.material)
      },
      outfit: {
        styleId: safeAssetId('outfit', raw.clothing?.outfit?.styleId, characterType, 'none'),
        material: normalizeMaterialState(raw.clothing?.outfit?.material, defaults.clothing.outfit.material)
      }
    },
    footwear: {
      styleId: safeAssetId('footwear', raw.footwear?.styleId, characterType, defaults.footwear.styleId),
      material: normalizeMaterialState(raw.footwear?.material, defaults.footwear.material)
    },
    accessories
  };
}

export function cloneAppearance(appearance, characterType = 'male') {
  return normalizeAppearance(JSON.parse(JSON.stringify(appearance || {})), characterType);
}

function applyMaterialPatch(currentMaterial, patch = {}) {
  const next = { ...currentMaterial };
  if (patch.presetId !== undefined) {
    const preset = patch.presetId ? getMaterialPreset(patch.presetId) : null;
    if (preset) {
      next.presetId = preset.id;
      next.roughness = preset.roughness;
      next.metalness = preset.metalness;
      next.specular = preset.specular;
      next.opacity = preset.opacity;
    } else if (patch.presetId === null) {
      next.presetId = null;
    }
  }
  if (patch.color !== undefined) {
    next.color = normalizeHexColor(patch.color, currentMaterial.color);
  }
  if (patch.roughness !== undefined) next.roughness = clampUnit(patch.roughness, currentMaterial.roughness, 0, 1);
  if (patch.metalness !== undefined) next.metalness = clampUnit(patch.metalness, currentMaterial.metalness, 0, 1);
  if (patch.specular !== undefined) next.specular = clampUnit(patch.specular, currentMaterial.specular, 0, 1);
  if (patch.opacity !== undefined) next.opacity = clampUnit(patch.opacity, currentMaterial.opacity, 0.15, 1);
  return next;
}

export function updateSkinMaterial(appearance, patch = {}, characterType = 'male') {
  const base = normalizeAppearance(appearance, characterType);
  return {
    ...base,
    skin: applyMaterialPatch(base.skin, patch)
  };
}

export function updateHairAppearance(appearance, patch = {}, characterType = 'male') {
  const base = normalizeAppearance(appearance, characterType);
  return {
    ...base,
    hair: {
      ...base.hair,
      ...(patch.styleId !== undefined
        ? { styleId: safeAssetId('hair', patch.styleId, characterType, base.hair.styleId) }
        : {}),
      ...(patch.length !== undefined
        ? { length: clampUnit(patch.length, base.hair.length, 0.5, 1.6) }
        : {}),
      material: patch.material
        ? applyMaterialPatch(base.hair.material, patch.material)
        : base.hair.material
    }
  };
}

export function updateFacialHairAppearance(appearance, slot, styleId, characterType = 'male') {
  if (!['beard', 'mustache', 'eyebrows'].includes(slot)) return appearance;
  const base = normalizeAppearance(appearance, characterType);
  return {
    ...base,
    facialHair: {
      ...base.facialHair,
      [slot]: {
        styleId: safeAssetId(slot, styleId, characterType, base.facialHair[slot].styleId)
      }
    }
  };
}

export function updateClothingSlot(appearance, slot, patch = {}, characterType = 'male') {
  if (!['top', 'bottom', 'outfit'].includes(slot)) return appearance;
  const base = normalizeAppearance(appearance, characterType);
  const currentSlot = base.clothing[slot];
  const nextStyleId = patch.styleId !== undefined
    ? safeAssetId(slot, patch.styleId, characterType, currentSlot.styleId)
    : currentSlot.styleId;

  const assetDef = patch.styleId !== undefined ? getAppearanceAsset(slot, nextStyleId) : null;
  let nextMaterial = currentSlot.material;
  if (patch.material) {
    nextMaterial = applyMaterialPatch(nextMaterial, patch.material);
  } else if (assetDef && nextStyleId !== 'none' && currentSlot.styleId === 'none') {
    nextMaterial = applyMaterialPatch(nextMaterial, {
      presetId: assetDef.defaultPreset,
      color: assetDef.defaultColor
    });
  }

  return {
    ...base,
    clothing: {
      ...base.clothing,
      [slot]: {
        styleId: nextStyleId,
        material: nextMaterial
      }
    }
  };
}

export function updateFootwearAppearance(appearance, patch = {}, characterType = 'male') {
  const base = normalizeAppearance(appearance, characterType);
  const nextStyleId = patch.styleId !== undefined
    ? safeAssetId('footwear', patch.styleId, characterType, base.footwear.styleId)
    : base.footwear.styleId;
  return {
    ...base,
    footwear: {
      styleId: nextStyleId,
      material: patch.material
        ? applyMaterialPatch(base.footwear.material, patch.material)
        : base.footwear.material
    }
  };
}

export function toggleAccessory(appearance, accessoryId, enabled, characterType = 'male') {
  if (!getAppearanceAsset('accessory', accessoryId)) return appearance;
  const base = normalizeAppearance(appearance, characterType);
  return {
    ...base,
    accessories: {
      ...base.accessories,
      [accessoryId]: {
        ...base.accessories[accessoryId],
        enabled: Boolean(enabled)
      }
    }
  };
}

export function updateAccessoryMaterial(appearance, accessoryId, patch = {}, characterType = 'male') {
  if (!getAppearanceAsset('accessory', accessoryId)) return appearance;
  const base = normalizeAppearance(appearance, characterType);
  return {
    ...base,
    accessories: {
      ...base.accessories,
      [accessoryId]: {
        ...base.accessories[accessoryId],
        material: applyMaterialPatch(base.accessories[accessoryId].material, patch)
      }
    }
  };
}

export function updateAppearanceMaterialTarget(appearance, target, patch = {}, characterType = 'male') {
  if (target === 'skin') return updateSkinMaterial(appearance, patch, characterType);
  if (target === 'hair') return updateHairAppearance(appearance, { material: patch }, characterType);
  if (['top', 'bottom', 'outfit'].includes(target)) {
    return updateClothingSlot(appearance, target, { material: patch }, characterType);
  }
  if (target === 'footwear') {
    return updateFootwearAppearance(appearance, { material: patch }, characterType);
  }
  if (getAppearanceAsset('accessory', target)) {
    return updateAccessoryMaterial(appearance, target, patch, characterType);
  }
  return appearance;
}

export function getAppearanceMaterialTarget(appearance, target, characterType = 'male') {
  const base = normalizeAppearance(appearance, characterType);
  if (target === 'skin') return base.skin;
  if (target === 'hair') return base.hair.material;
  if (['top', 'bottom', 'outfit'].includes(target)) return base.clothing[target].material;
  if (target === 'footwear') return base.footwear.material;
  if (getAppearanceAsset('accessory', target)) return base.accessories[target].material;
  return base.skin;
}

export function hasCustomAppearance(appearance, characterType = 'male') {
  const a = normalizeAppearance(appearance, characterType);
  const d = createDefaultAppearance(characterType);
  return JSON.stringify(a) !== JSON.stringify(d);
}
