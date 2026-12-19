// Phase 6A — Animation Domain Type Guards & JSDoc Contracts (Pure JS)
import { IDENTITY_QUATERNION, ZERO_VECTOR3, VALID_INTERPOLATION_TYPES } from './animationConstants.js';

/**
 * @typedef {{ x: number, y: number, z: number, w: number }} Quaternion
 * @typedef {{ x: number, y: number, z: number }} Vector3
 * @typedef {'STEP'|'LINEAR'|'SMOOTH'} InterpolationType
 * @typedef {{
 *   time: number,
 *   boneId: string,
 *   rotation: Quaternion,
 *   interpolation: InterpolationType,
 *   easing?: string|null
 * }} AnimationKeyframe
 * @typedef {{
 *   time: number,
 *   offset: Vector3,
 *   interpolation: InterpolationType
 * }} RootOffsetKeyframe
 * @typedef {{
 *   id: string,
 *   name: string,
 *   duration: number,
 *   frameRate: number,
 *   loop: boolean,
 *   tracks: Record<string, AnimationKeyframe[]>,
 *   rootOffset: RootOffsetKeyframe[],
 *   metadata: Record<string, unknown>,
 *   schemaVersion: string
 * }} AnimationClip
 */

export function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isValidQuaternionObject(q) {
  if (!q || typeof q !== 'object') return false;
  return (
    isFiniteNumber(q.x) &&
    isFiniteNumber(q.y) &&
    isFiniteNumber(q.z) &&
    isFiniteNumber(q.w)
  );
}

export function quaternionLength(q) {
  if (!isValidQuaternionObject(q)) return 0;
  return Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
}

export function isValidNonZeroQuaternion(q) {
  return isValidQuaternionObject(q) && quaternionLength(q) > 1e-8;
}

export function cloneQuaternion(q = IDENTITY_QUATERNION) {
  if (!isValidQuaternionObject(q)) return { ...IDENTITY_QUATERNION };
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

export function isValidVector3Object(v) {
  if (!v || typeof v !== 'object') return false;
  return isFiniteNumber(v.x) && isFiniteNumber(v.y) && isFiniteNumber(v.z);
}

export function cloneVector3(v = ZERO_VECTOR3) {
  if (!isValidVector3Object(v)) return { ...ZERO_VECTOR3 };
  return { x: v.x, y: v.y, z: v.z };
}

export function isValidInterpolationType(type) {
  return VALID_INTERPOLATION_TYPES.includes(type);
}
