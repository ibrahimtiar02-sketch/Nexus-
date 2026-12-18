export const CAMERA_LIMITS = Object.freeze({
  minRadius: 2.4,
  maxRadius: 9.0,
  minPolar: 0.18,
  maxPolar: Math.PI * 0.49,
  minTargetX: -1.5,
  maxTargetX: 1.5,
  minTargetY: 0.2,
  maxTargetY: 2.2,
  minTargetZ: -1.5,
  maxTargetZ: 1.5
});

export const CAMERA_PRESETS = Object.freeze({
  default: Object.freeze({
    azimuth: 0.56,
    polar: 1.24,
    radius: 5.8,
    targetX: 0,
    targetY: 1.05,
    targetZ: 0
  }),
  front: Object.freeze({
    azimuth: 0,
    polar: 1.38,
    radius: 5.4,
    targetX: 0,
    targetY: 1.05,
    targetZ: 0
  }),
  side: Object.freeze({
    azimuth: Math.PI / 2,
    polar: 1.38,
    radius: 5.4,
    targetX: 0,
    targetY: 1.05,
    targetZ: 0
  }),
  back: Object.freeze({
    azimuth: Math.PI,
    polar: 1.38,
    radius: 5.4,
    targetX: 0,
    targetY: 1.05,
    targetZ: 0
  })
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeState(values = {}) {
  return {
    azimuth: Number.isFinite(values.azimuth) ? values.azimuth : CAMERA_PRESETS.default.azimuth,
    polar: clamp(
      Number.isFinite(values.polar) ? values.polar : CAMERA_PRESETS.default.polar,
      CAMERA_LIMITS.minPolar,
      CAMERA_LIMITS.maxPolar
    ),
    radius: clamp(
      Number.isFinite(values.radius) ? values.radius : CAMERA_PRESETS.default.radius,
      CAMERA_LIMITS.minRadius,
      CAMERA_LIMITS.maxRadius
    ),
    targetX: clamp(
      Number.isFinite(values.targetX) ? values.targetX : 0,
      CAMERA_LIMITS.minTargetX,
      CAMERA_LIMITS.maxTargetX
    ),
    targetY: clamp(
      Number.isFinite(values.targetY) ? values.targetY : 1.05,
      CAMERA_LIMITS.minTargetY,
      CAMERA_LIMITS.maxTargetY
    ),
    targetZ: clamp(
      Number.isFinite(values.targetZ) ? values.targetZ : 0,
      CAMERA_LIMITS.minTargetZ,
      CAMERA_LIMITS.maxTargetZ
    )
  };
}

export function createCameraState(presetName = 'default') {
  const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.default;
  return {
    current: normalizeState(preset),
    goal: normalizeState(preset),
    activePreset: CAMERA_PRESETS[presetName] ? presetName : 'default'
  };
}

export function orbitCamera(state, deltaAzimuth, deltaPolar = 0) {
  const goal = normalizeState({
    ...state.goal,
    azimuth: state.goal.azimuth + deltaAzimuth,
    polar: state.goal.polar + deltaPolar
  });
  return { ...state, goal, activePreset: 'custom' };
}

export function zoomCamera(state, deltaRadius) {
  const goal = normalizeState({
    ...state.goal,
    radius: state.goal.radius + deltaRadius
  });
  return { ...state, goal };
}

export function panCamera(state, deltaScreenX, deltaScreenY) {
  const panScale = state.goal.radius * 0.0018;
  const sinA = Math.sin(state.goal.azimuth);
  const cosA = Math.cos(state.goal.azimuth);

  // Move target perpendicular to camera forward direction on the horizontal plane + vertical Y
  const moveRightX = cosA;
  const moveRightZ = -sinA;

  const goal = normalizeState({
    ...state.goal,
    targetX: state.goal.targetX - deltaScreenX * panScale * moveRightX,
    targetZ: state.goal.targetZ - deltaScreenX * panScale * moveRightZ,
    targetY: state.goal.targetY + deltaScreenY * panScale
  });
  return { ...state, goal, activePreset: 'custom' };
}

export function setCameraPreset(state, presetName) {
  const preset = CAMERA_PRESETS[presetName];
  if (!preset) return state;
  return {
    ...state,
    goal: normalizeState(preset),
    activePreset: presetName
  };
}

export function resetCamera(state) {
  return setCameraPreset(state, 'default');
}

export function stepCamera(state, factor = 0.18) {
  const alpha = clamp(factor, 0.01, 1);
  const lerp = (a, b) => a + (b - a) * alpha;
  const nextCurrent = normalizeState({
    azimuth: lerp(state.current.azimuth, state.goal.azimuth),
    polar: lerp(state.current.polar, state.goal.polar),
    radius: lerp(state.current.radius, state.goal.radius),
    targetX: lerp(state.current.targetX, state.goal.targetX),
    targetY: lerp(state.current.targetY, state.goal.targetY),
    targetZ: lerp(state.current.targetZ, state.goal.targetZ)
  });
  return { ...state, current: nextCurrent };
}

export function getCameraPosition(cameraValues) {
  const { azimuth, polar, radius, targetX, targetY, targetZ } = normalizeState(cameraValues);
  const sinPolar = Math.sin(polar);
  return {
    x: targetX + radius * sinPolar * Math.sin(azimuth),
    y: targetY + radius * Math.cos(polar),
    z: targetZ + radius * sinPolar * Math.cos(azimuth),
    targetX,
    targetY,
    targetZ
  };
}
