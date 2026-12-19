// Phase 5 — Anatomical Joint Constraints & Pure Rig State Helpers
import {
  SKELETON_DEFINITION_VERSION,
  REQUIRED_BONE_IDS,
  getBoneDefinition
} from './skeletonDefinition.js';

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

const DEFAULT_LIMIT = Object.freeze({ x: [-0.8, 0.8], y: [-0.8, 0.8], z: [-0.8, 0.8] });

export const JOINT_LIMITS = Object.freeze({
  Root: Object.freeze({ x: [-0.35, 0.35], y: [-Math.PI, Math.PI], z: [-0.35, 0.35] }),
  Pelvis: Object.freeze({ x: [-0.6, 0.6], y: [-0.7, 0.7], z: [-0.45, 0.45] }),
  Spine: Object.freeze({ x: [-0.6, 0.7], y: [-0.65, 0.65], z: [-0.5, 0.5] }),
  Chest: Object.freeze({ x: [-0.45, 0.55], y: [-0.55, 0.55], z: [-0.4, 0.4] }),
  UpperChest: Object.freeze({ x: [-0.35, 0.45], y: [-0.45, 0.45], z: [-0.35, 0.35] }),
  Neck: Object.freeze({ x: [-0.65, 0.65], y: [-0.95, 0.95], z: [-0.55, 0.55] }),
  Head: Object.freeze({ x: [-0.65, 0.65], y: [-1.1, 1.1], z: [-0.55, 0.55] }),
  LeftShoulder: Object.freeze({ x: [-0.3, 0.3], y: [-0.45, 0.45], z: [-0.45, 0.45] }),
  RightShoulder: Object.freeze({ x: [-0.3, 0.3], y: [-0.45, 0.45], z: [-0.45, 0.45] }),
  LeftUpperArm: Object.freeze({ x: [-2.6, 1.2], y: [-1.4, 1.4], z: [-0.5, 2.5] }),
  RightUpperArm: Object.freeze({ x: [-2.6, 1.2], y: [-1.4, 1.4], z: [-2.5, 0.5] }),
  LeftForearm: Object.freeze({ x: [-2.4, 0.05], y: [-1.1, 1.1], z: [-0.25, 0.25] }),
  RightForearm: Object.freeze({ x: [-2.4, 0.05], y: [-1.1, 1.1], z: [-0.25, 0.25] }),
  LeftHand: Object.freeze({ x: [-1.1, 1.1], y: [-0.6, 0.6], z: [-0.65, 0.65] }),
  RightHand: Object.freeze({ x: [-1.1, 1.1], y: [-0.6, 0.6], z: [-0.65, 0.65] }),
  LeftThigh: Object.freeze({ x: [-2.0, 0.75], y: [-0.8, 0.8], z: [-0.35, 1.1] }),
  RightThigh: Object.freeze({ x: [-2.0, 0.75], y: [-0.8, 0.8], z: [-1.1, 0.35] }),
  LeftCalf: Object.freeze({ x: [-0.05, 2.4], y: [-0.2, 0.2], z: [-0.1, 0.1] }),
  RightCalf: Object.freeze({ x: [-0.05, 2.4], y: [-0.2, 0.2], z: [-0.1, 0.1] }),
  LeftFoot: Object.freeze({ x: [-0.85, 0.85], y: [-0.45, 0.45], z: [-0.4, 0.4] }),
  RightFoot: Object.freeze({ x: [-0.85, 0.85], y: [-0.45, 0.45], z: [-0.4, 0.4] }),
  LeftToe: Object.freeze({ x: [-0.6, 0.75], y: [-0.1, 0.1], z: [-0.1, 0.1] }),
  RightToe: Object.freeze({ x: [-0.6, 0.75], y: [-0.1, 0.1], z: [-0.1, 0.1] })
});

export function getJointLimits(boneId) {
  return JOINT_LIMITS[boneId] || DEFAULT_LIMIT;
}

export function clampAxis(boneId, axis, radians) {
  const limits = getJointLimits(boneId)[axis] || [-1, 1];
  const val = Number.isFinite(Number(radians)) ? Number(radians) : 0;
  return Number(Math.max(limits[0], Math.min(limits[1], val)).toFixed(4));
}

export function clampBoneRotation(boneId, rot = {}) {
  return {
    x: clampAxis(boneId, 'x', rot.x ?? 0),
    y: clampAxis(boneId, 'y', rot.y ?? 0),
    z: clampAxis(boneId, 'z', rot.z ?? 0)
  };
}

export function createZeroRotations() {
  const rotations = {};
  for (const boneId of REQUIRED_BONE_IDS) {
    rotations[boneId] = { x: 0, y: 0, z: 0 };
  }
  return rotations;
}

export function createDefaultRigState(skeletonId = 'nexus-humanoid-rig-v1') {
  return {
    status: 'rigged',
    rigVersion: SKELETON_DEFINITION_VERSION,
    skeleton: skeletonId,
    showSkeleton: false,
    selectedBone: 'Pelvis',
    activePose: 'neutral-standing',
    rotations: createZeroRotations()
  };
}

export function normalizeRigState(raw) {
  const defaults = createDefaultRigState();
  if (!raw || typeof raw !== 'object') return defaults;

  const rotations = createZeroRotations();
  if (raw.rotations && typeof raw.rotations === 'object') {
    for (const boneId of REQUIRED_BONE_IDS) {
      if (raw.rotations[boneId]) {
        rotations[boneId] = clampBoneRotation(boneId, raw.rotations[boneId]);
      }
    }
  }

  return {
    status: 'rigged',
    rigVersion: SKELETON_DEFINITION_VERSION,
    skeleton: typeof raw.skeleton === 'string' && raw.skeleton ? raw.skeleton : defaults.skeleton,
    showSkeleton: Boolean(raw.showSkeleton),
    selectedBone: getBoneDefinition(raw.selectedBone) ? raw.selectedBone : 'Pelvis',
    activePose: typeof raw.activePose === 'string' ? raw.activePose : 'neutral-standing',
    rotations
  };
}

export function setBoneRotation(rigState, boneId, axis, radians) {
  if (!getBoneDefinition(boneId) || !['x', 'y', 'z'].includes(axis)) return rigState;
  const base = normalizeRigState(rigState);
  const current = base.rotations[boneId] || { x: 0, y: 0, z: 0 };
  return {
    ...base,
    activePose: 'custom',
    rotations: {
      ...base.rotations,
      [boneId]: {
        ...current,
        [axis]: clampAxis(boneId, axis, radians)
      }
    }
  };
}

export function resetBoneRotation(rigState, boneId) {
  if (!getBoneDefinition(boneId)) return rigState;
  const base = normalizeRigState(rigState);
  return {
    ...base,
    activePose: 'custom',
    rotations: {
      ...base.rotations,
      [boneId]: { x: 0, y: 0, z: 0 }
    }
  };
}

export function resetAllBoneRotations(rigState) {
  const base = normalizeRigState(rigState);
  return {
    ...base,
    activePose: 'neutral-standing',
    rotations: createZeroRotations()
  };
}
