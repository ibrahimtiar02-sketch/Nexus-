// Phase 6A — Independent Animation Clip JSON Serialization (Pure JS)
// Clips are stored separately from Character Schema 3.1.0 without mutating character data.
import { cloneAnimationClip } from './animationClip.js';
import { validateAnimationClip } from './animationValidation.js';

/**
 * Validates raw JSON string or parsed object representing an AnimationClip.
 * Returns { valid, errors, warnings, data }.
 */
export function validateAnimationJSON(input) {
  let parsed = input;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (err) {
      return {
        valid: false,
        errors: [`Malformed JSON: ${err?.message || 'Unable to parse JSON.'}`],
        warnings: [],
        data: null
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      errors: ['Animation JSON root must be a plain object.'],
      warnings: [],
      data: null
    };
  }

  const report = validateAnimationClip(parsed);
  return {
    valid: report.valid,
    errors: report.errors,
    warnings: report.warnings,
    data: report.valid ? parsed : null
  };
}

/**
 * Serializes a validated AnimationClip to formatted JSON without mutating input.
 */
export function serializeAnimationClip(clip, { pretty = true } = {}) {
  const report = validateAnimationClip(clip);
  if (!report.valid) {
    throw new Error(`Cannot serialize invalid AnimationClip: ${report.errors.join(' | ')}`);
  }
  const copy = cloneAnimationClip(clip);
  return pretty ? JSON.stringify(copy, null, 2) : JSON.stringify(copy);
}

/**
 * Deserializes and validates an AnimationClip JSON string into a clean cloned object.
 * Preserves all clip fields including metadata and optional rootOffset.
 */
export function deserializeAnimationClip(jsonString) {
  if (typeof jsonString !== 'string') {
    throw new Error('deserializeAnimationClip expects a JSON string.');
  }
  const check = validateAnimationJSON(jsonString);
  if (!check.valid) {
    throw new Error(`Invalid AnimationClip JSON: ${check.errors.join(' | ')}`);
  }
  return cloneAnimationClip(check.data);
}
