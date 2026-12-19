// Phase 4 — Reusable Material Definitions, Skin Tones & PBR Presets
// All presets are procedural local definitions (no external URLs or licenses required).

export const SKIN_TONES = Object.freeze([
  Object.freeze({ id: 'porcelain', hex: '#F6DFD2', label: { ar: 'فاتح جداً', en: 'Porcelain' } }),
  Object.freeze({ id: 'fair', hex: '#ECC6AD', label: { ar: 'فاتح', en: 'Fair' } }),
  Object.freeze({ id: 'warm-beige', hex: '#DEB08E', label: { ar: 'حنطي فاتح', en: 'Warm Beige' } }),
  Object.freeze({ id: 'olive', hex: '#CE9B72', label: { ar: 'زيتوني', en: 'Olive' } }),
  Object.freeze({ id: 'golden-tan', hex: '#BA8358', label: { ar: 'قمحي ذهبي', en: 'Golden Tan' } }),
  Object.freeze({ id: 'caramel', hex: '#9E6841', label: { ar: 'كراميل', en: 'Caramel' } }),
  Object.freeze({ id: 'rich-brown', hex: '#7A4D30', label: { ar: 'بني غني', en: 'Rich Brown' } }),
  Object.freeze({ id: 'deep-espresso', hex: '#52321E', label: { ar: 'داكن عميق', en: 'Deep Espresso' } })
]);

export const COLOR_SWATCHES = Object.freeze({
  hair: Object.freeze([
    '#1A1817', '#2F241D', '#4E3728', '#7A5438', '#A97C50',
    '#D4B483', '#8C2D19', '#6B7280', '#D1D5DB', '#00E5FF', '#7C5CFF'
  ]),
  garment: Object.freeze([
    '#1E293B', '#334155', '#0F172A', '#E6ECF5', '#94A3B8',
    '#2563EB', '#0284C7', '#00B8D4', '#7C5CFF', '#9333EA',
    '#DC2626', '#E11D48', '#16A34A', '#0D9488', '#D97706', '#78350F'
  ]),
  footwear: Object.freeze([
    '#111827', '#27272A', '#52525B', '#F8FAFC', '#78350F',
    '#92400E', '#1D4ED8', '#B91C1C', '#0F766E'
  ]),
  accessory: Object.freeze([
    '#0F172A', '#334155', '#D4AF37', '#C0C0C0', '#B87333',
    '#00E5FF', '#7C5CFF', '#DC2626', '#78350F', '#F8FAFC'
  ])
});

const DEFAULT_MATERIAL_PRESETS = [
  {
    id: 'skin-natural',
    category: 'skin',
    roughness: 0.62,
    metalness: 0.02,
    specular: 0.35,
    opacity: 1,
    label: { ar: 'بشرة طبيعية', en: 'Natural Skin' }
  },
  {
    id: 'skin-dewy',
    category: 'skin',
    roughness: 0.38,
    metalness: 0.04,
    specular: 0.65,
    opacity: 1,
    label: { ar: 'بشرة ندية', en: 'Dewy Skin' }
  },
  {
    id: 'skin-matte',
    category: 'skin',
    roughness: 0.85,
    metalness: 0.0,
    specular: 0.15,
    opacity: 1,
    label: { ar: 'بشرة مطفية', en: 'Matte Skin' }
  },
  {
    id: 'cotton',
    category: 'fabric',
    roughness: 0.88,
    metalness: 0.02,
    specular: 0.18,
    opacity: 1,
    label: { ar: 'قطن', en: 'Cotton' }
  },
  {
    id: 'denim',
    category: 'fabric',
    roughness: 0.92,
    metalness: 0.03,
    specular: 0.15,
    opacity: 1,
    label: { ar: 'جينز', en: 'Denim' }
  },
  {
    id: 'wool',
    category: 'fabric',
    roughness: 0.96,
    metalness: 0.01,
    specular: 0.1,
    opacity: 1,
    label: { ar: 'صوف', en: 'Wool' }
  },
  {
    id: 'silk',
    category: 'fabric',
    roughness: 0.32,
    metalness: 0.12,
    specular: 0.72,
    opacity: 1,
    label: { ar: 'حرير', en: 'Silk' }
  },
  {
    id: 'sport-mesh',
    category: 'fabric',
    roughness: 0.68,
    metalness: 0.08,
    specular: 0.35,
    opacity: 1,
    label: { ar: 'نسيج رياضي', en: 'Sport Mesh' }
  },
  {
    id: 'leather',
    category: 'leather',
    roughness: 0.42,
    metalness: 0.1,
    specular: 0.58,
    opacity: 1,
    label: { ar: 'جلد', en: 'Leather' }
  },
  {
    id: 'metallic',
    category: 'metal',
    roughness: 0.24,
    metalness: 0.88,
    specular: 0.92,
    opacity: 1,
    label: { ar: 'معدني', en: 'Metallic' }
  },
  {
    id: 'glass-tint',
    category: 'glass',
    roughness: 0.1,
    metalness: 0.15,
    specular: 0.95,
    opacity: 0.52,
    label: { ar: 'زجاج مظلّل', en: 'Tinted Glass' }
  }
];

const presetRegistry = new Map();
for (const preset of DEFAULT_MATERIAL_PRESETS) {
  presetRegistry.set(preset.id, Object.freeze({ ...preset }));
}

export function clampUnit(value, fallback = 0.5, min = 0, max = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(2));
}

export function normalizeHexColor(value, fallback = '#CCCCCC') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function normalizeMaterialState(raw = {}, fallback = {}) {
  const baseColor = normalizeHexColor(raw.color, fallback.color || '#CCCCCC');
  const preset = raw.presetId ? getMaterialPreset(raw.presetId) : null;
  return {
    presetId: preset ? preset.id : (fallback.presetId || null),
    color: baseColor,
    roughness: clampUnit(raw.roughness ?? preset?.roughness ?? fallback.roughness ?? 0.72, 0.72, 0, 1),
    metalness: clampUnit(raw.metalness ?? preset?.metalness ?? fallback.metalness ?? 0.04, 0.04, 0, 1),
    specular: clampUnit(raw.specular ?? preset?.specular ?? fallback.specular ?? 0.3, 0.3, 0, 1),
    opacity: clampUnit(raw.opacity ?? preset?.opacity ?? fallback.opacity ?? 1, 1, 0.15, 1)
  };
}

export function listMaterialPresets(category = null) {
  const all = Array.from(presetRegistry.values());
  return category ? all.filter((p) => p.category === category) : all;
}

export function getMaterialPreset(presetId) {
  if (!presetId) return null;
  return presetRegistry.get(presetId) || null;
}

export function registerMaterialPreset(preset) {
  if (!preset || !preset.id || typeof preset.id !== 'string') {
    throw new Error('Material preset requires a string id');
  }
  const normalized = Object.freeze({
    id: preset.id,
    category: preset.category || 'custom',
    roughness: clampUnit(preset.roughness, 0.65, 0, 1),
    metalness: clampUnit(preset.metalness, 0.05, 0, 1),
    specular: clampUnit(preset.specular, 0.35, 0, 1),
    opacity: clampUnit(preset.opacity, 1, 0.15, 1),
    label: preset.label || { ar: preset.id, en: preset.id }
  });
  presetRegistry.set(normalized.id, normalized);
  return normalized;
}
