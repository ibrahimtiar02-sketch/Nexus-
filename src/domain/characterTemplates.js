export const TEMPLATE_SCHEMA_VERSION = '1.0.0';
export const CHARACTER_TYPES = ['male', 'female', 'child'];

const BUILTIN_TEMPLATES = [
  {
    id: 'adult-male-v1',
    version: '1.0.0',
    type: 'male',
    labels: {
      ar: 'رجل بالغ',
      en: 'Adult Male'
    },
    descriptions: {
      ar: 'نسب رجل بالغ: أكتاف أعرض، حوض أضيق، وقامة أطول.',
      en: 'Adult male proportions: broader shoulders, narrower hips, taller stature.'
    },
    badge: {
      ar: 'رجل',
      en: 'Male'
    },
    defaultName: {
      ar: 'رجل',
      en: 'Male'
    },
    stats: {
      heightMeters: 1.82,
      headToBodyRatio: 7.5,
      shoulderWidth: 0.48,
      hipWidth: 0.28
    },
    palette: {
      skin: 0xC28B6B,
      shirt: 0x4E6FA8,
      pants: 0x2F3B52,
      shoes: 0x1A202D,
      hair: 0x26222E,
      eye: 0x14171F
    },
    geometry: {
      neck: { baseY: 1.44, topY: 1.54, radius: 0.068 },
      head: { centerY: 1.69, radiusX: 0.145, radiusY: 0.175, radiusZ: 0.15 },
      hair: {
        capOffsetY: 0.115,
        capOffsetZ: -0.01,
        capScale: [0.15, 0.08, 0.155],
        backVolume: null
      },
      eye: { offsetX: 0.052, offsetY: 0.02, offsetZ: 0.132, radiusX: 0.014, radiusY: 0.019, radiusZ: 0.01 },
      chest: { centerY: 1.24, radiusX: 0.255, radiusY: 0.24, radiusZ: 0.15 },
      waist: { centerY: 1.00, radiusX: 0.195, radiusY: 0.14, radiusZ: 0.128 },
      pelvis: { centerY: 0.85, radiusX: 0.195, radiusY: 0.135, radiusZ: 0.13 },
      arm: {
        shoulderX: 0.27,
        shoulderY: 1.38,
        shoulderScale: [0.098, 0.105, 0.105],
        elbowX: 0.355,
        elbowY: 1.07,
        wristX: 0.375,
        wristY: 0.80,
        upperRadius: 0.068,
        forearmRadius: 0.052,
        handOffsetY: -0.055,
        handScale: [0.058, 0.072, 0.042]
      },
      leg: {
        hipX: 0.115,
        hipY: 0.84,
        kneeY: 0.45,
        ankleY: 0.10,
        thighRadius: 0.096,
        shinRadius: 0.066,
        footY: 0.058,
        footOffsetZ: 0.065,
        footScale: [0.076, 0.054, 0.148]
      }
    }
  },
  {
    id: 'adult-female-v1',
    version: '1.0.0',
    type: 'female',
    labels: {
      ar: 'امرأة بالغة',
      en: 'Adult Female'
    },
    descriptions: {
      ar: 'نسب امرأة بالغة: أكتاف أنعم، خصر محدد، وحوض أعرض نسبياً.',
      en: 'Adult female proportions: softer shoulders, defined waist, slightly wider hips.'
    },
    badge: {
      ar: 'امرأة',
      en: 'Female'
    },
    defaultName: {
      ar: 'امرأة',
      en: 'Female'
    },
    stats: {
      heightMeters: 1.68,
      headToBodyRatio: 7.3,
      shoulderWidth: 0.39,
      hipWidth: 0.34
    },
    palette: {
      skin: 0xCF9878,
      shirt: 0x3D8FA0,
      pants: 0x2A354D,
      shoes: 0x1D2230,
      hair: 0x3B2A28,
      eye: 0x14171F
    },
    geometry: {
      neck: { baseY: 1.31, topY: 1.42, radius: 0.054 },
      head: { centerY: 1.56, radiusX: 0.135, radiusY: 0.165, radiusZ: 0.14 },
      hair: {
        capOffsetY: 0.108,
        capOffsetZ: -0.015,
        capScale: [0.145, 0.085, 0.15],
        backVolume: { offsetY: -0.04, offsetZ: -0.08, scale: [0.15, 0.185, 0.105] }
      },
      eye: { offsetX: 0.048, offsetY: 0.018, offsetZ: 0.124, radiusX: 0.015, radiusY: 0.02, radiusZ: 0.01 },
      chest: { centerY: 1.15, radiusX: 0.205, radiusY: 0.205, radiusZ: 0.138 },
      waist: { centerY: 0.94, radiusX: 0.152, radiusY: 0.125, radiusZ: 0.108 },
      pelvis: { centerY: 0.80, radiusX: 0.222, radiusY: 0.14, radiusZ: 0.142 },
      arm: {
        shoulderX: 0.215,
        shoulderY: 1.27,
        shoulderScale: [0.078, 0.084, 0.084],
        elbowX: 0.295,
        elbowY: 0.99,
        wristX: 0.315,
        wristY: 0.74,
        upperRadius: 0.053,
        forearmRadius: 0.041,
        handOffsetY: -0.048,
        handScale: [0.048, 0.064, 0.036]
      },
      leg: {
        hipX: 0.122,
        hipY: 0.79,
        kneeY: 0.42,
        ankleY: 0.09,
        thighRadius: 0.086,
        shinRadius: 0.056,
        footY: 0.05,
        footOffsetZ: 0.055,
        footScale: [0.064, 0.046, 0.126]
      }
    }
  },
  {
    id: 'child-v1',
    version: '1.0.0',
    type: 'child',
    labels: {
      ar: 'طفل',
      en: 'Child'
    },
    descriptions: {
      ar: 'نسب طفل: قامة أقصر، رأس أكبر نسبياً، وأطراف أقصر ومستديرة.',
      en: 'Child proportions: shorter stature, larger relative head, shorter rounded limbs.'
    },
    badge: {
      ar: 'طفل',
      en: 'Child'
    },
    defaultName: {
      ar: 'طفل',
      en: 'Child'
    },
    stats: {
      heightMeters: 1.20,
      headToBodyRatio: 5.2,
      shoulderWidth: 0.30,
      hipWidth: 0.23
    },
    palette: {
      skin: 0xD4A181,
      shirt: 0xE09F43,
      pants: 0x355070,
      shoes: 0x222938,
      hair: 0x2E2420,
      eye: 0x14171F
    },
    geometry: {
      neck: { baseY: 0.85, topY: 0.92, radius: 0.052 },
      head: { centerY: 1.07, radiusX: 0.165, radiusY: 0.178, radiusZ: 0.162 },
      hair: {
        capOffsetY: 0.105,
        capOffsetZ: -0.008,
        capScale: [0.17, 0.085, 0.168],
        backVolume: null
      },
      eye: { offsetX: 0.062, offsetY: 0.008, offsetZ: 0.145, radiusX: 0.02, radiusY: 0.025, radiusZ: 0.012 },
      chest: { centerY: 0.72, radiusX: 0.168, radiusY: 0.155, radiusZ: 0.118 },
      waist: { centerY: 0.58, radiusX: 0.155, radiusY: 0.095, radiusZ: 0.112 },
      pelvis: { centerY: 0.49, radiusX: 0.158, radiusY: 0.10, radiusZ: 0.114 },
      arm: {
        shoulderX: 0.18,
        shoulderY: 0.79,
        shoulderScale: [0.068, 0.072, 0.072],
        elbowX: 0.245,
        elbowY: 0.62,
        wristX: 0.262,
        wristY: 0.46,
        upperRadius: 0.048,
        forearmRadius: 0.040,
        handOffsetY: -0.04,
        handScale: [0.044, 0.052, 0.034]
      },
      leg: {
        hipX: 0.086,
        hipY: 0.48,
        kneeY: 0.26,
        ankleY: 0.07,
        thighRadius: 0.068,
        shinRadius: 0.050,
        footY: 0.044,
        footOffsetZ: 0.048,
        footScale: [0.058, 0.042, 0.108]
      }
    }
  }
];

const templateRegistry = new Map(
  BUILTIN_TEMPLATES.map((template) => [template.id, Object.freeze(template)])
);

const DEFAULT_TEMPLATE_BY_TYPE = {
  male: 'adult-male-v1',
  female: 'adult-female-v1',
  child: 'child-v1'
};

export function isValidCharacterType(type) {
  return CHARACTER_TYPES.includes(type);
}

export function getCharacterTypes() {
  return [...CHARACTER_TYPES];
}

export function listCharacterTemplates(type = null) {
  const all = Array.from(templateRegistry.values());
  if (!type) return all;
  return all.filter((template) => template.type === type);
}

export function getCharacterTemplate(templateId) {
  if (!templateId) return null;
  if (templateRegistry.has(templateId)) {
    return templateRegistry.get(templateId);
  }
  // Allow passing a character type alias (e.g. 'female') cleanly
  if (DEFAULT_TEMPLATE_BY_TYPE[templateId]) {
    return templateRegistry.get(DEFAULT_TEMPLATE_BY_TYPE[templateId]) || null;
  }
  return null;
}

export function getDefaultTemplateForType(type = 'male') {
  const safeType = isValidCharacterType(type) ? type : 'male';
  const id = DEFAULT_TEMPLATE_BY_TYPE[safeType];
  return templateRegistry.get(id) || templateRegistry.get('adult-male-v1');
}

export function registerCharacterTemplate(template) {
  if (!template || typeof template !== 'object') {
    throw new Error('Template must be a valid object.');
  }
  const { id, version, type, labels, geometry, palette, stats } = template;
  if (!id || typeof id !== 'string') {
    throw new Error('Template must define a non-empty string id.');
  }
  if (!version || typeof version !== 'string') {
    throw new Error('Template must define a non-empty string version.');
  }
  if (!isValidCharacterType(type)) {
    throw new Error(`Unsupported character type: ${type}`);
  }
  if (!labels?.ar || !labels?.en) {
    throw new Error('Template must define Arabic and English labels.');
  }
  if (!geometry?.head || !geometry?.chest || !geometry?.pelvis || !geometry?.arm || !geometry?.leg) {
    throw new Error('Template geometry specification is incomplete.');
  }
  if (!palette?.skin || !palette?.shirt || !palette?.pants) {
    throw new Error('Template palette specification is incomplete.');
  }
  const frozen = Object.freeze({
    ...template,
    stats: stats || {
      heightMeters: Number((geometry.head.centerY + geometry.head.radiusY).toFixed(2)),
      headToBodyRatio: 7.0,
      shoulderWidth: Number((geometry.arm.shoulderX * 2).toFixed(2)),
      hipWidth: Number((geometry.pelvis.radiusX * 2).toFixed(2))
    }
  });
  templateRegistry.set(id, frozen);
  return frozen;
}

export function resolveTemplate(input) {
  if (typeof input === 'string') {
    return getCharacterTemplate(input) || getDefaultTemplateForType('male');
  }
  if (input && typeof input === 'object') {
    if (input.geometry && input.palette && input.type) {
      return input;
    }
    if (input.template && input.template.geometry) {
      return input.template;
    }
    if (input.templateId) {
      const byId = getCharacterTemplate(input.templateId);
      if (byId) return byId;
    }
    if (input.characterType) {
      return getDefaultTemplateForType(input.characterType);
    }
  }
  return getDefaultTemplateForType('male');
}
