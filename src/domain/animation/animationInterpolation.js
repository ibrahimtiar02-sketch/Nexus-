// Phase 6A — Pure Quaternion & Vector3 Interpolation Math (No Three.js imports)
import {
  INTERPOLATION_TYPES,
  IDENTITY_QUATERNION,
  QUATERNION_EPSILON,
  ZERO_VECTOR3
} from './animationConstants.js';
import {
  isValidNonZeroQuaternion,
  isValidVector3Object,
  quaternionLength
} from './animationTypes.js';

/**
 * Normalizes a quaternion to unit length. Throws on non-finite or zero-length input.
 */
export function normalizeQuaternion(q) {
  if (!isValidNonZeroQuaternion(q)) {
    throw new Error('Cannot normalize invalid or zero-length quaternion.');
  }
  const len = quaternionLength(q);
  return {
    x: q.x / len,
    y: q.y / len,
    z: q.z / len,
    w: q.w / len
  };
}

/**
 * Spherical linear interpolation (SLERP) between two unit quaternions (shortest path).
 */
export function slerpQuaternions(a, b, t) {
  const qa = normalizeQuaternion(a);
  let qb = normalizeQuaternion(b);
  const alpha = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));

  let dot = qa.x * qb.x + qa.y * qb.y + qa.z * qb.z + qa.w * qb.w;
  if (dot < 0) {
    dot = -dot;
    qb = { x: -qb.x, y: -qb.y, z: -qb.z, w: -qb.w };
  }

  if (dot > 1 - QUATERNION_EPSILON) {
    return normalizeQuaternion({
      x: qa.x + alpha * (qb.x - qa.x),
      y: qa.y + alpha * (qb.y - qa.y),
      z: qa.z + alpha * (qb.z - qa.z),
      w: qa.w + alpha * (qb.w - qa.w)
    });
  }

  const theta0 = Math.acos(Math.max(-1, Math.min(1, dot)));
  const sinTheta0 = Math.sin(theta0);
  const theta = theta0 * alpha;
  const sinTheta = Math.sin(theta);

  const s0 = Math.cos(theta) - (dot * sinTheta) / sinTheta0;
  const s1 = sinTheta / sinTheta0;

  return normalizeQuaternion({
    x: s0 * qa.x + s1 * qb.x,
    y: s0 * qa.y + s1 * qb.y,
    z: s0 * qa.z + s1 * qb.z,
    w: s0 * qa.w + s1 * qb.w
  });
}

export function smoothStep(t) {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return x * x * (3 - 2 * x);
}

export function lerpScalar(a, b, t) {
  const alpha = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return a + (b - a) * alpha;
}

export function lerpVector3(a, b, t) {
  const va = isValidVector3Object(a) ? a : ZERO_VECTOR3;
  const vb = isValidVector3Object(b) ? b : ZERO_VECTOR3;
  return {
    x: lerpScalar(va.x, vb.x, t),
    y: lerpScalar(va.y, vb.y, t),
    z: lerpScalar(va.z, vb.z, t)
  };
}

/**
 * Interpolates between two keyframes using STEP, LINEAR, or SMOOTH quaternion SLERP.
 */
export function interpolateQuaternions(qStart, qEnd, alpha, mode = INTERPOLATION_TYPES.LINEAR) {
  const t = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 0));
  if (mode === INTERPOLATION_TYPES.STEP) {
    return t >= 1 ? normalizeQuaternion(qEnd) : normalizeQuaternion(qStart);
  }
  if (mode === INTERPOLATION_TYPES.SMOOTH) {
    return slerpQuaternions(qStart, qEnd, smoothStep(t));
  }
  return slerpQuaternions(qStart, qEnd, t);
}

/**
 * Samples a sorted bone track at a given time (seconds).
 */
export function sampleBoneTrack(keyframes, time) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    return { ...IDENTITY_QUATERNION };
  }
  if (keyframes.length === 1 || time <= keyframes[0].time) {
    return normalizeQuaternion(keyframes[0].rotation);
  }
  const last = keyframes[keyframes.length - 1];
  if (time >= last.time) {
    return normalizeQuaternion(last.rotation);
  }

  for (let i = 0; i < keyframes.length - 1; i += 1) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time;
      if (span <= 0) return normalizeQuaternion(b.rotation);
      const alpha = (time - a.time) / span;
      return interpolateQuaternions(a.rotation, b.rotation, alpha, a.interpolation);
    }
  }
  return normalizeQuaternion(last.rotation);
}

/**
 * Samples a sorted rootOffset track at a given time (seconds).
 */
export function sampleRootOffsetTrack(keyframes, time) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    return { ...ZERO_VECTOR3 };
  }
  if (keyframes.length === 1 || time <= keyframes[0].time) {
    return isValidVector3Object(keyframes[0].offset) ? { ...keyframes[0].offset } : { ...ZERO_VECTOR3 };
  }
  const last = keyframes[keyframes.length - 1];
  if (time >= last.time) {
    return isValidVector3Object(last.offset) ? { ...last.offset } : { ...ZERO_VECTOR3 };
  }

  for (let i = 0; i < keyframes.length - 1; i += 1) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time;
      if (span <= 0) return { ...b.offset };
      const rawT = (time - a.time) / span;
      if (a.interpolation === INTERPOLATION_TYPES.STEP) {
        return rawT >= 1 ? { ...b.offset } : { ...a.offset };
      }
      const alpha = a.interpolation === INTERPOLATION_TYPES.SMOOTH ? smoothStep(rawT) : rawT;
      return lerpVector3(a.offset, b.offset, alpha);
    }
  }
  return { ...last.offset };
}
