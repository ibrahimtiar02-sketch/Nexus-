// Phase 6A — Animation Domain Constants (Pure JS, zero Three.js / React imports)

export const ANIMATION_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_ANIMATION_SCHEMA_VERSIONS = Object.freeze([ANIMATION_SCHEMA_VERSION]);

export const DEFAULT_FRAME_RATE = 30;
export const MIN_FRAME_RATE = 1;
export const MAX_FRAME_RATE = 120;

export const MIN_CLIP_DURATION = 0.001;
export const MAX_CLIP_DURATION = 3600;

export const TIME_EPSILON = 1e-6;
export const QUATERNION_EPSILON = 1e-6;

export const INTERPOLATION_TYPES = Object.freeze({
  STEP: 'STEP',
  LINEAR: 'LINEAR',
  SMOOTH: 'SMOOTH'
});

export const VALID_INTERPOLATION_TYPES = Object.freeze(Object.values(INTERPOLATION_TYPES));

export const IDENTITY_QUATERNION = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
export const ZERO_VECTOR3 = Object.freeze({ x: 0, y: 0, z: 0 });
