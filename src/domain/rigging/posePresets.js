// Phase 5 — Rig Testing Pose Presets (Preview only, NOT an animation system)
import { clampBoneRotation, createZeroRotations, normalizeRigState } from './jointConstraints.js';

export const POSE_PRESETS = Object.freeze([
  Object.freeze({
    id: 'neutral-standing',
    label: { ar: 'وقوف محايد', en: 'Neutral Standing' },
    rotations: Object.freeze({})
  }),
  Object.freeze({
    id: 'arms-out',
    label: { ar: 'مد الذراعين', en: 'Arms Out' },
    rotations: Object.freeze({
      LeftUpperArm: { x: 0, y: 0, z: 1.35 },
      RightUpperArm: { x: 0, y: 0, z: -1.35 }
    })
  }),
  Object.freeze({
    id: 'arms-down',
    label: { ar: 'إنزال الذراعين', en: 'Arms Down' },
    rotations: Object.freeze({
      LeftUpperArm: { x: 0.05, y: 0, z: -0.15 },
      RightUpperArm: { x: 0.05, y: 0, z: 0.15 },
      LeftForearm: { x: -0.12, y: 0, z: 0 },
      RightForearm: { x: -0.12, y: 0, z: 0 }
    })
  }),
  Object.freeze({
    id: 'left-arm-raised',
    label: { ar: 'رفع الذراع اليسرى', en: 'Left Arm Raised' },
    rotations: Object.freeze({
      LeftUpperArm: { x: -1.8, y: 0, z: 0.35 },
      LeftForearm: { x: -0.3, y: 0, z: 0 }
    })
  }),
  Object.freeze({
    id: 'right-arm-raised',
    label: { ar: 'رفع الذراع اليمنى', en: 'Right Arm Raised' },
    rotations: Object.freeze({
      RightUpperArm: { x: -1.8, y: 0, z: -0.35 },
      RightForearm: { x: -0.3, y: 0, z: 0 }
    })
  }),
  Object.freeze({
    id: 'left-leg-raised',
    label: { ar: 'رفع الساق اليسرى', en: 'Left Leg Raised' },
    rotations: Object.freeze({
      LeftThigh: { x: -1.05, y: 0, z: 0.08 },
      LeftCalf: { x: 0.95, y: 0, z: 0 },
      LeftFoot: { x: -0.25, y: 0, z: 0 }
    })
  }),
  Object.freeze({
    id: 'right-leg-raised',
    label: { ar: 'رفع الساق اليمنى', en: 'Right Leg Raised' },
    rotations: Object.freeze({
      RightThigh: { x: -1.05, y: 0, z: -0.08 },
      RightCalf: { x: 0.95, y: 0, z: 0 },
      RightFoot: { x: -0.25, y: 0, z: 0 }
    })
  }),
  Object.freeze({
    id: 'basic-sitting',
    label: { ar: 'جلوس أساسي', en: 'Basic Sitting Pose' },
    rotations: Object.freeze({
      Spine: { x: -0.08, y: 0, z: 0 },
      LeftThigh: { x: -1.45, y: 0, z: 0.06 },
      RightThigh: { x: -1.45, y: 0, z: -0.06 },
      LeftCalf: { x: 1.48, y: 0, z: 0 },
      RightCalf: { x: 1.48, y: 0, z: 0 },
      LeftUpperArm: { x: -0.45, y: 0, z: 0.1 },
      RightUpperArm: { x: -0.45, y: 0, z: -0.1 },
      LeftForearm: { x: -0.6, y: 0, z: 0 },
      RightForearm: { x: -0.6, y: 0, z: 0 }
    })
  })
]);

const POSE_MAP = new Map(POSE_PRESETS.map((p) => [p.id, p]));

export function listPosePresets() {
  return POSE_PRESETS;
}

export function getPosePreset(poseId) {
  return POSE_MAP.get(poseId) || null;
}

export function applyPosePreset(rigState, poseId) {
  const preset = getPosePreset(poseId);
  if (!preset) return rigState;
  const base = normalizeRigState(rigState);
  const rotations = createZeroRotations();
  for (const [boneId, rot] of Object.entries(preset.rotations)) {
    rotations[boneId] = clampBoneRotation(boneId, rot);
  }
  return {
    ...base,
    activePose: preset.id,
    rotations
  };
}
