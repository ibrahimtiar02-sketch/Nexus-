// Phase 6B — Immutable Motion Preset Registry (Pure JS)
import { validateAnimationClip } from '../animationValidation.js';
import { MOTION_PRESET_DEFINITIONS } from './presetDefinitions.js';
import { buildPresetClip } from './presetFactory.js';

const PRESET_MAP = new Map();

for (const def of MOTION_PRESET_DEFINITIONS) {
  if (PRESET_MAP.has(def.id)) {
    throw new Error(`Duplicate motion preset id detected: "${def.id}".`);
  }
  const report = validateAnimationClip(def);
  if (!report.valid) {
    throw new Error(`Motion preset "${def.id}" failed validation: ${report.errors.join(' | ')}`);
  }
  PRESET_MAP.set(def.id, def);
}

/**
 * Returns metadata + definition summaries for all 10 built-in motion presets.
 * Returned array is a shallow copy so callers cannot mutate the registry.
 */
export function getAllMotionPresets() {
  return MOTION_PRESET_DEFINITIONS.map((def) => ({
    id: def.id,
    name: def.name,
    description: def.description,
    category: def.category,
    duration: def.duration,
    frameRate: def.frameRate,
    loop: def.loop,
    schemaVersion: def.schemaVersion,
    boneCount: Object.keys(def.tracks || {}).length,
    hasRootOffset: Array.isArray(def.rootOffset) && def.rootOffset.length > 0,
    metadata: { ...def.metadata }
  }));
}

export function getMotionPresetById(id) {
  if (typeof id !== 'string') return null;
  return PRESET_MAP.get(id) || null;
}

export function getMotionPresetsByCategory(category) {
  if (typeof category !== 'string') return [];
  return getAllMotionPresets().filter((p) => p.category === category);
}

/**
 * Creates a fresh, independent, validated AnimationClip copy for a preset ID.
 * Mutating the returned clip never affects the registry.
 */
export function createMotionPreset(id, options = {}) {
  const def = getMotionPresetById(id);
  if (!def) {
    throw new Error(`Unknown motion preset id: "${id}".`);
  }
  return buildPresetClip(def, options);
}

/**
 * Validates a registered motion preset by ID using Phase 6A's AnimationClip validator.
 */
export function validateMotionPreset(id) {
  const def = getMotionPresetById(id);
  if (!def) {
    return {
      valid: false,
      errors: [`Unknown motion preset id: "${id}".`],
      warnings: []
    };
  }
  return validateAnimationClip(def);
}
