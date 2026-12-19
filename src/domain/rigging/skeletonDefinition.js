// Phase 5 — Humanoid Skeleton Architecture Definition
// Pure data specification for the 23-bone hierarchy (no Three.js import so it runs
// cleanly in both React Native/Three.js and Node.js unit tests).

export const SKELETON_DEFINITION_VERSION = '1.0.0';

export const BONE_GROUPS = Object.freeze(['core', 'head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']);

export const SKELETON_BONES = Object.freeze([
  // Core & Spine
  Object.freeze({ id: 'Root', parent: null, group: 'core', side: 'center', label: { ar: 'الجذر (Root)', en: 'Root' } }),
  Object.freeze({ id: 'Pelvis', parent: 'Root', group: 'core', side: 'center', label: { ar: 'الحوض', en: 'Pelvis' } }),
  Object.freeze({ id: 'Spine', parent: 'Pelvis', group: 'core', side: 'center', label: { ar: 'العمود الفقري', en: 'Spine' } }),
  Object.freeze({ id: 'Chest', parent: 'Spine', group: 'core', side: 'center', label: { ar: 'الصدر', en: 'Chest' } }),
  Object.freeze({ id: 'UpperChest', parent: 'Chest', group: 'core', side: 'center', label: { ar: 'أعلى الصدر', en: 'Upper Chest' } }),

  // Neck & Head
  Object.freeze({ id: 'Neck', parent: 'UpperChest', group: 'head', side: 'center', label: { ar: 'الرقبة', en: 'Neck' } }),
  Object.freeze({ id: 'Head', parent: 'Neck', group: 'head', side: 'center', label: { ar: 'الرأس', en: 'Head' } }),

  // Left Arm
  Object.freeze({ id: 'LeftShoulder', parent: 'UpperChest', group: 'leftArm', side: 'left', label: { ar: 'الكتف الأيسر', en: 'Left Shoulder' } }),
  Object.freeze({ id: 'LeftUpperArm', parent: 'LeftShoulder', group: 'leftArm', side: 'left', label: { ar: 'العضد الأيسر', en: 'Left Upper Arm' } }),
  Object.freeze({ id: 'LeftForearm', parent: 'LeftUpperArm', group: 'leftArm', side: 'left', label: { ar: 'الساعد الأيسر', en: 'Left Forearm' } }),
  Object.freeze({ id: 'LeftHand', parent: 'LeftForearm', group: 'leftArm', side: 'left', label: { ar: 'اليد اليسرى', en: 'Left Hand' } }),

  // Right Arm
  Object.freeze({ id: 'RightShoulder', parent: 'UpperChest', group: 'rightArm', side: 'right', label: { ar: 'الكتف الأيمن', en: 'Right Shoulder' } }),
  Object.freeze({ id: 'RightUpperArm', parent: 'RightShoulder', group: 'rightArm', side: 'right', label: { ar: 'العضد الأيمن', en: 'Right Upper Arm' } }),
  Object.freeze({ id: 'RightForearm', parent: 'RightUpperArm', group: 'rightArm', side: 'right', label: { ar: 'الساعد الأيمن', en: 'Right Forearm' } }),
  Object.freeze({ id: 'RightHand', parent: 'RightForearm', group: 'rightArm', side: 'right', label: { ar: 'اليد اليمنى', en: 'Right Hand' } }),

  // Left Leg
  Object.freeze({ id: 'LeftThigh', parent: 'Pelvis', group: 'leftLeg', side: 'left', label: { ar: 'الفخذ الأيسر', en: 'Left Thigh' } }),
  Object.freeze({ id: 'LeftCalf', parent: 'LeftThigh', group: 'leftLeg', side: 'left', label: { ar: 'الساق اليسرى', en: 'Left Calf' } }),
  Object.freeze({ id: 'LeftFoot', parent: 'LeftCalf', group: 'leftLeg', side: 'left', label: { ar: 'القدم اليسرى', en: 'Left Foot' } }),
  Object.freeze({ id: 'LeftToe', parent: 'LeftFoot', group: 'leftLeg', side: 'left', label: { ar: 'أصابع القدم اليسرى', en: 'Left Toe' } }),

  // Right Leg
  Object.freeze({ id: 'RightThigh', parent: 'Pelvis', group: 'rightLeg', side: 'right', label: { ar: 'الفخذ الأيمن', en: 'Right Thigh' } }),
  Object.freeze({ id: 'RightCalf', parent: 'RightThigh', group: 'rightLeg', side: 'right', label: { ar: 'الساق اليمنى', en: 'Right Calf' } }),
  Object.freeze({ id: 'RightFoot', parent: 'RightCalf', group: 'rightLeg', side: 'right', label: { ar: 'القدم اليمنى', en: 'Right Foot' } }),
  Object.freeze({ id: 'RightToe', parent: 'RightFoot', group: 'rightLeg', side: 'right', label: { ar: 'أصابع القدم اليمنى', en: 'Right Toe' } })
]);

export const REQUIRED_BONE_IDS = Object.freeze(SKELETON_BONES.map((b) => b.id));

const BONE_MAP = new Map(SKELETON_BONES.map((b) => [b.id, b]));
const BONE_INDEX_MAP = new Map(SKELETON_BONES.map((b, i) => [b.id, i]));

export function getBoneDefinition(boneId) {
  return BONE_MAP.get(boneId) || null;
}

export function getBoneIndex(boneId) {
  return BONE_INDEX_MAP.has(boneId) ? BONE_INDEX_MAP.get(boneId) : -1;
}

export function getBoneChildren(boneId) {
  return SKELETON_BONES.filter((b) => b.parent === boneId).map((b) => b.id);
}

export function getBonesByGroup(group) {
  return SKELETON_BONES.filter((b) => b.group === group);
}

export function getBoneLabel(boneId, language = 'ar') {
  const def = getBoneDefinition(boneId);
  if (!def) return boneId;
  return language === 'en' ? def.label.en : def.label.ar;
}
