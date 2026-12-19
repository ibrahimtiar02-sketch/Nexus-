// Phase 6A — Animation Clip & Bone Track Ownership Validator (Pure JS)
// Never silently drops invalid data; returns structured { valid, errors, warnings }.
import { REQUIRED_BONE_IDS } from '../rigging/skeletonDefinition.js';
import {
  SUPPORTED_ANIMATION_SCHEMA_VERSIONS,
  MIN_FRAME_RATE,
  MAX_FRAME_RATE,
  MAX_CLIP_DURATION,
  TIME_EPSILON,
  QUATERNION_EPSILON,
  VALID_INTERPOLATION_TYPES
} from './animationConstants.js';
import {
  isFiniteNumber,
  isValidNonZeroQuaternion,
  isValidVector3Object,
  isValidInterpolationType,
  quaternionLength
} from './animationTypes.js';

const KNOWN_BONE_SET = new Set(REQUIRED_BONE_IDS);

export function validateBoneId(boneId) {
  return typeof boneId === 'string' && KNOWN_BONE_SET.has(boneId);
}

/**
 * Validates an AnimationClip thoroughly against the real 23-bone skeleton definition.
 * Returns { valid: boolean, errors: string[], warnings: string[] }.
 */
export function validateAnimationClip(clip) {
  const errors = [];
  const warnings = [];

  if (!clip || typeof clip !== 'object' || Array.isArray(clip)) {
    return {
      valid: false,
      errors: ['AnimationClip must be a plain object.'],
      warnings
    };
  }

  // Schema version
  if (!SUPPORTED_ANIMATION_SCHEMA_VERSIONS.includes(clip.schemaVersion)) {
    errors.push(
      `Unsupported animation schemaVersion: "${clip.schemaVersion}". Supported: ${SUPPORTED_ANIMATION_SCHEMA_VERSIONS.join(', ')}.`
    );
  }

  // ID & Name
  if (typeof clip.id !== 'string' || !clip.id.trim()) {
    errors.push('Clip id is required and must be a non-empty string.');
  }
  if (typeof clip.name !== 'string' || !clip.name.trim()) {
    errors.push('Clip name is required and must be a non-empty string.');
  }

  // Duration & FrameRate
  const hasValidDuration = isFiniteNumber(clip.duration) && clip.duration > 0;
  if (!hasValidDuration) {
    errors.push(`Clip duration must be a finite number greater than 0 (received ${clip.duration}).`);
  } else if (clip.duration > MAX_CLIP_DURATION) {
    warnings.push(`Clip duration (${clip.duration}s) exceeds recommended maximum of ${MAX_CLIP_DURATION}s.`);
  }

  if (!isFiniteNumber(clip.frameRate) || clip.frameRate < MIN_FRAME_RATE || clip.frameRate > MAX_FRAME_RATE) {
    errors.push(`Clip frameRate must be between ${MIN_FRAME_RATE} and ${MAX_FRAME_RATE} (received ${clip.frameRate}).`);
  }

  if (typeof clip.loop !== 'boolean') {
    errors.push('Clip loop must be a boolean.');
  }

  // Bone Tracks & Ownership
  if (!clip.tracks || typeof clip.tracks !== 'object' || Array.isArray(clip.tracks)) {
    errors.push('Clip tracks must be an object mapping boneId -> keyframe[].');
  } else {
    const seenTrackNames = new Set();
    for (const [trackBoneId, keyframes] of Object.entries(clip.tracks)) {
      const canonical = trackBoneId.trim();
      if (seenTrackNames.has(canonical)) {
        errors.push(`Duplicate bone track detected for "${canonical}".`);
      }
      seenTrackNames.add(canonical);

      if (!validateBoneId(canonical)) {
        errors.push(`Unknown boneId "${trackBoneId}". Must match one of the 23 skeleton bones.`);
      }

      if (!Array.isArray(keyframes)) {
        errors.push(`Track "${trackBoneId}" must be an array of keyframes.`);
        continue;
      }

      if (keyframes.length === 0) {
        warnings.push(`Track "${trackBoneId}" is empty.`);
        continue;
      }

      let prevTime = -Infinity;
      const seenTimes = [];
      let needsSorting = false;

      keyframes.forEach((kf, idx) => {
        const label = `Track "${trackBoneId}" keyframe[${idx}]`;
        if (!kf || typeof kf !== 'object') {
          errors.push(`${label} must be an object.`);
          return;
        }

        if (kf.boneId !== undefined && kf.boneId !== canonical) {
          errors.push(`${label} boneId "${kf.boneId}" does not match owning track "${canonical}".`);
        }

        if (!isFiniteNumber(kf.time) || kf.time < 0) {
          errors.push(`${label} has invalid time: ${kf.time}. Must be finite and >= 0.`);
        } else {
          if (hasValidDuration && kf.time > clip.duration + TIME_EPSILON) {
            errors.push(`${label} time (${kf.time}s) exceeds clip duration (${clip.duration}s).`);
          }
          if (seenTimes.some((t) => Math.abs(t - kf.time) <= TIME_EPSILON)) {
            errors.push(`Duplicate keyframe time (${kf.time}s) detected on bone "${canonical}".`);
          }
          seenTimes.push(kf.time);
          if (kf.time < prevTime) needsSorting = true;
          prevTime = kf.time;
        }

        if (!isValidNonZeroQuaternion(kf.rotation)) {
          errors.push(`${label} has invalid quaternion rotation (NaN, Infinity, or zero-length).`);
        } else {
          const len = quaternionLength(kf.rotation);
          if (Math.abs(len - 1) > 1e-3 && Math.abs(len - 1) > QUATERNION_EPSILON) {
            warnings.push(`${label} quaternion is not unit-normalized (length=${len.toFixed(4)}).`);
          }
        }

        if (!isValidInterpolationType(kf.interpolation)) {
          errors.push(
            `${label} has invalid interpolation "${kf.interpolation}". Allowed: ${VALID_INTERPOLATION_TYPES.join(', ')}.`
          );
        }
      });

      if (needsSorting) {
        warnings.push(`Track "${trackBoneId}" keyframes are not sorted in ascending time order.`);
      }
    }
  }

  // Optional Root Offset validation (independent from rig.rotations & morphs)
  if (clip.rootOffset !== undefined) {
    if (!Array.isArray(clip.rootOffset)) {
      errors.push('Clip rootOffset must be an array of { time, offset, interpolation } keyframes.');
    } else {
      const seenTimes = [];
      let prevTime = -Infinity;
      let rootNeedsSort = false;
      clip.rootOffset.forEach((rkf, idx) => {
        const label = `rootOffset[${idx}]`;
        if (!rkf || typeof rkf !== 'object') {
          errors.push(`${label} must be an object.`);
          return;
        }
        if (!isFiniteNumber(rkf.time) || rkf.time < 0) {
          errors.push(`${label} has invalid time: ${rkf.time}.`);
        } else {
          if (hasValidDuration && rkf.time > clip.duration + TIME_EPSILON) {
            errors.push(`${label} time (${rkf.time}s) exceeds clip duration (${clip.duration}s).`);
          }
          if (seenTimes.some((t) => Math.abs(t - rkf.time) <= TIME_EPSILON)) {
            errors.push(`Duplicate rootOffset keyframe time (${rkf.time}s).`);
          }
          seenTimes.push(rkf.time);
          if (rkf.time < prevTime) rootNeedsSort = true;
          prevTime = rkf.time;
        }
        if (!isValidVector3Object(rkf.offset)) {
          errors.push(`${label} has invalid offset Vector3 (must contain finite x, y, z).`);
        }
        if (!isValidInterpolationType(rkf.interpolation)) {
          errors.push(`${label} has invalid interpolation "${rkf.interpolation}".`);
        }
      });
      if (rootNeedsSort) {
        warnings.push('Clip rootOffset keyframes are not sorted in ascending time order.');
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
