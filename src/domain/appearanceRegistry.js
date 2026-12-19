// Phase 4 — Extensible Appearance Asset Registry
// Supports procedural Three.js geometry out of the box and is structured to accept
// future local GLB/GLTF assets without rewriting the rendering engine.

export const APPEARANCE_ASSET_CATEGORIES = Object.freeze([
  'hair',
  'beard',
  'mustache',
  'eyebrows',
  'top',
  'bottom',
  'outfit',
  'footwear',
  'accessory'
]);

const BUILTIN_ASSETS = {
  hair: [
    { id: 'none', supportsLength: false, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'أصلع', en: 'Bald' } },
    { id: 'short', supportsLength: true, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'قصير', en: 'Short Hair' } },
    { id: 'medium', supportsLength: true, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'متوسط', en: 'Medium Hair' } },
    { id: 'long', supportsLength: true, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'طويل', en: 'Long Hair' } },
    { id: 'curly', supportsLength: true, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'مجعد', en: 'Curly Hair' } },
    { id: 'straight', supportsLength: true, compatibleTypes: ['male', 'female', 'child'], label: { ar: 'مستقيم', en: 'Straight Hair' } }
  ],
  beard: [
    { id: 'none', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون', en: 'None' } },
    { id: 'stubble', compatibleTypes: ['male'], label: { ar: 'لحية خفيفة', en: 'Stubble' } },
    { id: 'short', compatibleTypes: ['male'], label: { ar: 'لحية قصيرة', en: 'Short Beard' } },
    { id: 'full', compatibleTypes: ['male'], label: { ar: 'لحية كاملة', en: 'Full Beard' } }
  ],
  mustache: [
    { id: 'none', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون', en: 'None' } },
    { id: 'classic', compatibleTypes: ['male'], label: { ar: 'كلاسيكي', en: 'Classic' } },
    { id: 'handlebar', compatibleTypes: ['male'], label: { ar: 'مقوّس', en: 'Handlebar' } }
  ],
  eyebrows: [
    { id: 'none', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون', en: 'None' } },
    { id: 'natural', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'طبيعي', en: 'Natural' } },
    { id: 'thick', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'كثيف', en: 'Thick' } },
    { id: 'arched', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'مقوّس', en: 'Arched' } }
  ],
  top: [
    { id: 'none', clearance: 0, defaultPreset: 'cotton', defaultColor: '#2563EB', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون', en: 'None' } },
    { id: 'tshirt', clearance: 1.07, defaultPreset: 'cotton', defaultColor: '#2563EB', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'تيشيرت', en: 'T-Shirt' } },
    { id: 'shirt', clearance: 1.09, defaultPreset: 'silk', defaultColor: '#E6ECF5', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'قميص', en: 'Shirt' } },
    { id: 'jacket', clearance: 1.13, defaultPreset: 'leather', defaultColor: '#1E293B', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'جاكيت', en: 'Jacket' } },
    { id: 'hoodie', clearance: 1.12, defaultPreset: 'wool', defaultColor: '#334155', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'هودي', en: 'Hoodie' } },
    { id: 'sport-top', clearance: 1.06, defaultPreset: 'sport-mesh', defaultColor: '#00B8D4', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'قميص رياضي', en: 'Sport Top' } }
  ],
  bottom: [
    { id: 'none', clearance: 0, defaultPreset: 'cotton', defaultColor: '#1E293B', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون', en: 'None' } },
    { id: 'trousers', clearance: 1.08, defaultPreset: 'cotton', defaultColor: '#1E293B', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بنطال رسمي', en: 'Trousers' } },
    { id: 'jeans', clearance: 1.09, defaultPreset: 'denim', defaultColor: '#1D4ED8', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'جينز', en: 'Jeans' } },
    { id: 'sport-shorts', clearance: 1.08, defaultPreset: 'sport-mesh', defaultColor: '#0F172A', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'شورت رياضي', en: 'Sport Shorts' } }
  ],
  outfit: [
    { id: 'none', clearance: 0, defaultPreset: 'cotton', defaultColor: '#7C5CFF', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بدون (قطع منفصلة)', en: 'None (Separates)' } },
    { id: 'dress', clearance: 1.10, defaultPreset: 'silk', defaultColor: '#7C5CFF', compatibleTypes: ['female', 'child'], label: { ar: 'فستان', en: 'Dress' } },
    { id: 'traditional', clearance: 1.12, defaultPreset: 'cotton', defaultColor: '#E6ECF5', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'لباس تقليدي', en: 'Traditional' } },
    { id: 'sportswear', clearance: 1.07, defaultPreset: 'sport-mesh', defaultColor: '#0284C7', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'طقم رياضي', en: 'Sportswear' } }
  ],
  footwear: [
    { id: 'none', defaultPreset: 'leather', defaultColor: '#111827', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'حافي', en: 'Barefoot' } },
    { id: 'shoes', defaultPreset: 'leather', defaultColor: '#27272A', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'حذاء رسمي', en: 'Shoes' } },
    { id: 'sneakers', defaultPreset: 'sport-mesh', defaultColor: '#F8FAFC', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'حذاء رياضي', en: 'Sneakers' } },
    { id: 'boots', defaultPreset: 'leather', defaultColor: '#78350F', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'بوت', en: 'Boots' } },
    { id: 'sandals', defaultPreset: 'leather', defaultColor: '#92400E', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'صندل', en: 'Sandals' } }
  ],
  accessory: [
    { id: 'glasses', anchor: 'head-eyes', defaultPreset: 'metallic', defaultColor: '#0F172A', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'نظارات', en: 'Glasses' } },
    { id: 'watch', anchor: 'left-wrist', defaultPreset: 'metallic', defaultColor: '#C0C0C0', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'ساعة يد', en: 'Watch' } },
    { id: 'hat', anchor: 'head-crown', defaultPreset: 'wool', defaultColor: '#1E293B', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'قبعة كلاسيكية', en: 'Hat' } },
    { id: 'cap', anchor: 'head-crown', defaultPreset: 'cotton', defaultColor: '#00E5FF', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'كاب', en: 'Cap' } },
    { id: 'necklace', anchor: 'neck', defaultPreset: 'metallic', defaultColor: '#D4AF37', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'قلادة', en: 'Necklace' } },
    { id: 'earrings', anchor: 'ears', defaultPreset: 'metallic', defaultColor: '#D4AF37', compatibleTypes: ['female', 'male', 'child'], label: { ar: 'أقراط', en: 'Earrings' } },
    { id: 'bag', anchor: 'right-hip', defaultPreset: 'leather', defaultColor: '#78350F', compatibleTypes: ['male', 'female', 'child'], label: { ar: 'حقيبة', en: 'Bag' } }
  ]
};

const assetRegistries = new Map();
for (const category of APPEARANCE_ASSET_CATEGORIES) {
  const map = new Map();
  for (const item of BUILTIN_ASSETS[category]) {
    map.set(item.id, Object.freeze({
      ...item,
      category,
      source: 'procedural-threejs',
      license: 'Internal / MIT'
    }));
  }
  assetRegistries.set(category, map);
}

export function listAppearanceAssets(category, characterType = null) {
  const map = assetRegistries.get(category);
  if (!map) return [];
  const all = Array.from(map.values());
  if (!characterType) return all;
  return all.filter((asset) =>
    !Array.isArray(asset.compatibleTypes) || asset.compatibleTypes.includes(characterType)
  );
}

export function getAppearanceAsset(category, assetId) {
  const map = assetRegistries.get(category);
  if (!map || !assetId) return null;
  return map.get(assetId) || null;
}

export function registerAppearanceAsset(category, asset) {
  if (!APPEARANCE_ASSET_CATEGORIES.includes(category)) {
    throw new Error(`Unsupported appearance asset category: ${category}`);
  }
  if (!asset || !asset.id || typeof asset.id !== 'string') {
    throw new Error('Appearance asset requires a string id');
  }
  const normalized = Object.freeze({
    ...asset,
    category,
    compatibleTypes: Array.isArray(asset.compatibleTypes) && asset.compatibleTypes.length > 0
      ? [...asset.compatibleTypes]
      : ['male', 'female', 'child'],
    source: asset.source || 'procedural-threejs',
    license: asset.license || 'Internal / MIT',
    label: asset.label || { ar: asset.id, en: asset.id }
  });
  assetRegistries.get(category).set(normalized.id, normalized);
  return normalized;
}
