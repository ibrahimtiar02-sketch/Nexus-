// Phase 6A — Animation Keyframe Constructors & Safe Track Ordering (Pure JS)
import {
  INTERPOLATION_TYPES,
  IDENTITY_QUATERNION,
  ZERO_VECTOR3
} from './animationConstants.js';
import {
  isFiniteNumber,
  isValidNonZeroQuaternion,
  isValidVector3Object,
  isValidInterpolationType,
  cloneQuaternion,
  cloneVector3
} from './animationTypes.js';
import { normalizeQuaternion } from './animationInterpolation.js';

/**
 * Creates a validated, quaternion-normalized bone AnimationKeyframe.
 * Throws explicit descriptive errors on invalid input instead of silently dropping data.
 */
export function createKeyframe({
  time,
  boneId,
  rotation = IDENTITY_QUATERNION,
  interpolation = INTERPOLATION_TYPES.LINEAR,
  easing = null
} = {}) {
  if (!isFiniteNumber(time) || time < 0) {
    throw new Error(`Invalid keyframe time: ${time}. Must be a finite number >= 0.`);
  }
  if (typeof boneId !== 'string' || !boneId.trim()) {
    throw new Error('Keyframe boneId must be a non-empty string.');
  }
  if (!isValidNonZeroQuaternion(rotation)) {
    throw new Error(`Invalid quaternion rotation for bone "${boneId}" at time ${time}.`);
  }
  if (!isValidInterpolationType(interpolation)) {
    throw new Error(`Unsupported interpolation type: "${interpolation}".`);
  }

  return {
    time,
    boneId: boneId.trim(),
    rotation: normalizeQuaternion(cloneQuaternion(rotation)),
    interpolation,
    easing: typeof easing === 'string' && easing.trim() ? easing.trim() : null
  };
}

/**
 * Creates a validated optional Root Offset keyframe (independent from rig.rotations).
 */
export function createRootOffsetKeyframe({
  time,
  offset = ZERO_VECTOR3,
  interpolation = INTERPOLATION_TYPES.LINEAR
} = {}) {
  if (!isFiniteNumber(time) || time < 0) {
    throw new Error(`Invalid rootOffset keyframe time: ${time}. Must be a finite number >= 0.`);
  }
  if (!isValidVector3Object(offset)) {
    throw new Error(`Invalid rootOffset vector at time ${time}.`);
  }
  if (!isValidInterpolationType(interpolation)) {
    throw new Error(`Unsupported rootOffset interpolation type: "${interpolation}".`);
  }
  return {
    time,
    offset: cloneVector3(offset),
    interpolation
  };
}

/**
 * Returns a new array of keyframes sorted ascending by time without mutating input.
 */
export function sortKeyframesByTime(keyframes = []) {
  return [...keyframes].sort((a, b) => a.time - b.time);
}
