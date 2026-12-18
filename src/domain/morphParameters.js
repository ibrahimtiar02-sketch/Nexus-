export const MORPH_GROUPS = ['body', 'face', 'arms', 'legs'];

export const MORPH_SPECS = Object.freeze({
  body: Object.freeze({
    bodyHeight: Object.freeze({ min: 0.85, max: 1.15, default: 1.0, step: 0.01 }),
    overallBodyWidth: Object.freeze({ min: 0.80, max: 1.28, default: 1.0, step: 0.01 }),
    shoulderWidth: Object.freeze({ min: 0.78, max: 1.30, default: 1.0, step: 0.01 }),
    chestWidth: Object.freeze({ min: 0.78, max: 1.30, default: 1.0, step: 0.01 }),
    chestDepth: Object.freeze({ min: 0.78, max: 1.28, default: 1.0, step: 0.01 }),
    waistWidth: Object.freeze({ min: 0.72, max: 1.32, default: 1.0, step: 0.01 }),
    waistDepth: Object.freeze({ min: 0.74, max: 1.30, default: 1.0, step: 0.01 }),
    hipWidth: Object.freeze({ min: 0.76, max: 1.30, default: 1.0, step: 0.01 }),
    pelvisWidth: Object.freeze({ min: 0.76, max: 1.30, default: 1.0, step: 0.01 }),
    neckThickness: Object.freeze({ min: 0.76, max: 1.28, default: 1.0, step: 0.01 }),
    bodyProportions: Object.freeze({ min: 0.88, max: 1.12, default: 1.0, step: 0.01 })
  }),
  face: Object.freeze({
    headWidth: Object.freeze({ min: 0.82, max: 1.22, default: 1.0, step: 0.01 }),
    headHeight: Object.freeze({ min: 0.84, max: 1.20, default: 1.0, step: 0.01 }),
    headDepth: Object.freeze({ min: 0.84, max: 1.20, default: 1.0, step: 0.01 }),
    faceWidth: Object.freeze({ min: 0.80, max: 1.22, default: 1.0, step: 0.01 }),
    jawWidth: Object.freeze({ min: 0.78, max: 1.26, default: 1.0, step: 0.01 }),
    chinLength: Object.freeze({ min: 0.76, max: 1.30, default: 1.0, step: 0.01 }),
    cheekWidth: Object.freeze({ min: 0.78, max: 1.28, default: 1.0, step: 0.01 }),
    eyeSize: Object.freeze({ min: 0.72, max: 1.36, default: 1.0, step: 0.01 }),
    eyeSpacing: Object.freeze({ min: 0.78, max: 1.28, default: 1.0, step: 0.01 }),
    eyePosition: Object.freeze({ min: 0.82, max: 1.18, default: 1.0, step: 0.01 }),
    noseWidth: Object.freeze({ min: 0.70, max: 1.40, default: 1.0, step: 0.01 }),
    noseLength: Object.freeze({ min: 0.72, max: 1.38, default: 1.0, step: 0.01 }),
    mouthWidth: Object.freeze({ min: 0.72, max: 1.38, default: 1.0, step: 0.01 }),
    mouthPosition: Object.freeze({ min: 0.82, max: 1.18, default: 1.0, step: 0.01 }),
    earSize: Object.freeze({ min: 0.68, max: 1.36, default: 1.0, step: 0.01 }),
    earPosition: Object.freeze({ min: 0.82, max: 1.18, default: 1.0, step: 0.01 })
  }),
  arms: Object.freeze({
    shoulderSize: Object.freeze({ min: 0.76, max: 1.32, default: 1.0, step: 0.01 }),
    upperArmLength: Object.freeze({ min: 0.82, max: 1.22, default: 1.0, step: 0.01 }),
    upperArmThickness: Object.freeze({ min: 0.74, max: 1.36, default: 1.0, step: 0.01 }),
    forearmLength: Object.freeze({ min: 0.82, max: 1.22, default: 1.0, step: 0.01 }),
    forearmThickness: Object.freeze({ min: 0.74, max: 1.34, default: 1.0, step: 0.01 }),
    wristSize: Object.freeze({ min: 0.76, max: 1.28, default: 1.0, step: 0.01 }),
    handSize: Object.freeze({ min: 0.76, max: 1.28, default: 1.0, step: 0.01 }),
    armPosition: Object.freeze({ min: 0.88, max: 1.16, default: 1.0, step: 0.01 })
  }),
  legs: Object.freeze({
    thighLength: Object.freeze({ min: 0.82, max: 1.22, default: 1.0, step: 0.01 }),
    thighThickness: Object.freeze({ min: 0.76, max: 1.34, default: 1.0, step: 0.01 }),
    kneePosition: Object.freeze({ min: 0.88, max: 1.12, default: 1.0, step: 0.01 }),
    shinLength: Object.freeze({ min: 0.82, max: 1.22, default: 1.0, step: 0.01 }),
    shinThickness: Object.freeze({ min: 0.76, max: 1.32, default: 1.0, step: 0.01 }),
    ankleSize: Object.freeze({ min: 0.76, max: 1.28, default: 1.0, step: 0.01 }),
    footLength: Object.freeze({ min: 0.78, max: 1.26, default: 1.0, step: 0.01 }),
    footWidth: Object.freeze({ min: 0.78, max: 1.26, default: 1.0, step: 0.01 }),
    legPosition: Object.freeze({ min: 0.86, max: 1.20, default: 1.0, step: 0.01 })
  })
});

// Anatomical bounds overrides per character template type
const TEMPLATE_BOUNDS_OVERRIDES = Object.freeze({
  male: Object.freeze({
    body: {
      shoulderWidth: { min: 0.82, max: 1.30 }
    }
  }),
  female: Object.freeze({
    body: {
      waistWidth: { min: 0.70, max: 1.26 },
      hipWidth: { min: 0.80, max: 1.32 }
    }
  }),
  child: Object.freeze({
    body: {
      bodyHeight: { min: 0.86, max: 1.10 },
      shoulderWidth: { min: 0.84, max: 1.16 },
      chestWidth: { min: 0.84, max: 1.16 },
      hipWidth: { min: 0.86, max: 1.16 }
    },
    face: {
      jawWidth: { min: 0.84, max: 1.14 },
      chinLength: { min: 0.84, max: 1.16 },
      noseLength: { min: 0.78, max: 1.18 }
    },
    arms: {
      upperArmThickness: { min: 0.84, max: 1.18 }
    },
    legs: {
      thighThickness: { min: 0.84, max: 1.18 }
    }
  })
});

// Legacy key aliases for lossless Phase 3.0 -> 3.1 migration
const LEGACY_PARAM_ALIASES = Object.freeze({
  body: {
    height: 'bodyHeight',
    waistSize: 'waistWidth',
    overallMass: 'overallBodyWidth'
  },
  face: {
    faceLength: 'headHeight',
    headSize: 'headWidth',
    noseSize: 'noseWidth',
    jawShape: 'jawWidth'
  },
  arms: {
    armLength: 'upperArmLength',
    upperArmSize: 'upperArmThickness',
    forearmSize: 'forearmThickness'
  },
  legs: {
    thighSize: 'thighThickness',
    footSize: 'footLength'
  }
});

export const PART_TO_MORPH_GROUP = Object.freeze({
  torso: 'body',
  head: 'face',
  arms: 'arms',
  legs: 'legs'
});

export const MORPH_GROUP_TO_PART = Object.freeze({
  body: 'torso',
  face: 'head',
  arms: 'arms',
  legs: 'legs'
});

export function getMorphParamSpec(group, key, characterType = null) {
  const base = MORPH_SPECS[group]?.[key];
  if (!base) return null;
  const override = characterType ? TEMPLATE_BOUNDS_OVERRIDES[characterType]?.[group]?.[key] : null;
  if (!override) return base;
  return {
    ...base,
    min: override.min ?? base.min,
    max: override.max ?? base.max
  };
}

export function getMorphGroupKeys(group) {
  const specs = MORPH_SPECS[group];
  return specs ? Object.keys(specs) : [];
}

export function clampMorphValue(group, key, value, characterType = null) {
  const spec = getMorphParamSpec(group, key, characterType);
  if (!spec) return 1.0;
  const numeric = Number.isFinite(Number(value)) ? Number(value) : spec.default;
  const clamped = Math.max(spec.min, Math.min(spec.max, numeric));
  return Number(clamped.toFixed(2));
}

export function createDefaultMorphGroup(group) {
  const specs = MORPH_SPECS[group];
  if (!specs) return {};
  const result = {};
  for (const [key, spec] of Object.entries(specs)) {
    result[key] = spec.default;
  }
  return result;
}

export function createDefaultMorphs() {
  const result = {};
  for (const group of MORPH_GROUPS) {
    result[group] = createDefaultMorphGroup(group);
  }
  return result;
}

export function normalizeMorphs(rawMorphs = {}, characterType = null) {
  const result = {};
  for (const group of MORPH_GROUPS) {
    const specs = MORPH_SPECS[group];
    const source = rawMorphs && typeof rawMorphs === 'object' ? rawMorphs[group] : null;
    const aliases = LEGACY_PARAM_ALIASES[group] || {};
    const mappedSource = {};

    if (source && typeof source === 'object') {
      for (const [k, v] of Object.entries(source)) {
        const targetKey = specs[k] ? k : aliases[k];
        if (targetKey && specs[targetKey] && mappedSource[targetKey] === undefined) {
          mappedSource[targetKey] = v;
        }
      }
    }

    result[group] = {};
    for (const [key, spec] of Object.entries(specs)) {
      result[group][key] = mappedSource[key] !== undefined
        ? clampMorphValue(group, key, mappedSource[key], characterType)
        : spec.default;
    }
  }
  return result;
}

export function cloneMorphs(morphs = {}, characterType = null) {
  return normalizeMorphs(morphs, characterType);
}

export function getMorphValue(morphs, group, key, characterType = null) {
  const spec = getMorphParamSpec(group, key, characterType);
  if (!spec) return 1.0;
  const val = morphs?.[group]?.[key];
  return val !== undefined ? clampMorphValue(group, key, val, characterType) : spec.default;
}

export function setMorphParameter(morphs, group, key, value, characterType = null) {
  const spec = getMorphParamSpec(group, key, characterType);
  if (!spec) return morphs;
  const nextValue = clampMorphValue(group, key, value, characterType);
  const base = normalizeMorphs(morphs, characterType);
  return {
    ...base,
    [group]: {
      ...base[group],
      [key]: nextValue
    }
  };
}

export function resetMorphParameter(morphs, group, key, characterType = null) {
  const spec = getMorphParamSpec(group, key, characterType);
  if (!spec) return morphs;
  return setMorphParameter(morphs, group, key, spec.default, characterType);
}

export function resetMorphGroup(morphs, group, characterType = null) {
  if (!MORPH_SPECS[group]) return morphs;
  const base = normalizeMorphs(morphs, characterType);
  return {
    ...base,
    [group]: createDefaultMorphGroup(group)
  };
}

export function resetAllMorphs() {
  return createDefaultMorphs();
}

export function hasCustomMorphs(morphs, targetGroup = null, characterType = null) {
  if (!morphs || typeof morphs !== 'object') return false;
  const groups = targetGroup && MORPH_SPECS[targetGroup] ? [targetGroup] : MORPH_GROUPS;
  return groups.some((group) => {
    const specs = MORPH_SPECS[group];
    const values = morphs[group];
    if (!values || typeof values !== 'object') return false;
    return Object.entries(specs).some(([key, spec]) => {
      if (values[key] === undefined) return false;
      return clampMorphValue(group, key, values[key], characterType) !== spec.default;
    });
  });
}

export function countAllMorphParameters() {
  return MORPH_GROUPS.reduce((total, group) => total + Object.keys(MORPH_SPECS[group]).length, 0);
}
