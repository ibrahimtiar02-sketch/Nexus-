// Phase 5 / 5.8 — Three.js Skeleton Builder
// Builds and updates a real 23-bone THREE.Bone hierarchy & THREE.Skeleton directly
// from the live characterRoot.userData.nodes and part:* adjustment scales so bones
// automatically stay synchronized with Male, Female, Child, all 44 morphs, and adjustments.
import * as THREE from 'three';
import {
  SKELETON_BONES,
  getBoneIndex
} from '../domain/rigging/skeletonDefinition.js';

export const SKELETON_HELPER_GROUP_NAME = 'NEXUS_SKELETON_HELPER_GROUP';

function getPartScale(parts, partName) {
  const s = parts?.[partName]?.scale;
  if (!s) return new THREE.Vector3(1, 1, 1);
  return new THREE.Vector3(
    Number.isFinite(s.x) ? s.x : 1,
    Number.isFinite(s.y) ? s.y : 1,
    Number.isFinite(s.z) ? s.z : 1
  );
}

function getEffectivePos(node, partScale, fallback = [0, 0, 0]) {
  if (!node?.position) return new THREE.Vector3(...fallback);
  return new THREE.Vector3(
    node.position.x * partScale.x,
    node.position.y * partScale.y,
    node.position.z * partScale.z
  );
}

function getLimbEndpoint(limbMesh, partScale, endSign = -1) {
  if (!limbMesh?.position || !limbMesh?.quaternion) return null;
  const baseLen = limbMesh.userData?.baseLength ?? 0.3;
  const scaledLen = baseLen * (limbMesh.scale?.y || 1);
  const localDir = new THREE.Vector3(0, endSign * scaledLen * 0.5, 0);
  localDir.applyQuaternion(limbMesh.quaternion);
  const p = limbMesh.position.clone().add(localDir);
  return new THREE.Vector3(p.x * partScale.x, p.y * partScale.y, p.z * partScale.z);
}

/**
 * Computes world-space bind positions for all 23 skeleton bones from live humanoid nodes
 * AND optional part:* group scales (coarse body adjustments).
 * Fixes Phase 5 bug where elbow/hip fell back to hard-coded offsets.
 */
export function extractBoneBindPositions(nodes = {}, parts = null) {
  const torsoScale = getPartScale(parts, 'torso');
  const headScale = getPartScale(parts, 'head');
  const armsScale = getPartScale(parts, 'arms');
  const legsScale = getPartScale(parts, 'legs');

  const pelvisP = getEffectivePos(nodes.pelvis, torsoScale, [0, 0.92, 0]);
  const chestP = getEffectivePos(nodes.chest, torsoScale, [0, 1.32, 0]);
  const waistP = nodes.waist
    ? getEffectivePos(nodes.waist, torsoScale)
    : pelvisP.clone().lerp(chestP, 0.45);
  const neckP = getEffectivePos(nodes.neck, torsoScale, [0, 1.50, 0]);
  const headP = getEffectivePos(nodes.headMesh, headScale, [0, 1.66, 0]);
  const chestHalfY = (nodes.chest?.scale?.y || 0.14) * torsoScale.y;
  const upperChestP = new THREE.Vector3(0, chestP.y + chestHalfY * 0.62, 0);

  const leftShoulderP = nodes.arms?.left?.shoulder
    ? getEffectivePos(nodes.arms.left.shoulder, armsScale)
    : new THREE.Vector3(-0.18, upperChestP.y, 0);
  const rightShoulderP = nodes.arms?.right?.shoulder
    ? getEffectivePos(nodes.arms.right.shoulder, armsScale)
    : new THREE.Vector3(0.18, upperChestP.y, 0);

  const leftClavicleP = upperChestP.clone().lerp(leftShoulderP, 0.42);
  const rightClavicleP = upperChestP.clone().lerp(rightShoulderP, 0.42);

  // Derive true elbow joint from actual upperArm bottom / forearm top (fixes missing .elbow node bug)
  const leftElbowP = nodes.arms?.left?.elbow
    ? getEffectivePos(nodes.arms.left.elbow, armsScale)
    : getLimbEndpoint(nodes.arms?.left?.upperArm, armsScale, -1)
      || getLimbEndpoint(nodes.arms?.left?.forearm, armsScale, 1)
      || leftShoulderP.clone().add(new THREE.Vector3(-0.04, -0.28, 0));
  const rightElbowP = nodes.arms?.right?.elbow
    ? getEffectivePos(nodes.arms.right.elbow, armsScale)
    : getLimbEndpoint(nodes.arms?.right?.upperArm, armsScale, -1)
      || getLimbEndpoint(nodes.arms?.right?.forearm, armsScale, 1)
      || rightShoulderP.clone().add(new THREE.Vector3(0.04, -0.28, 0));

  const leftWristP = nodes.arms?.left?.wrist
    ? getEffectivePos(nodes.arms.left.wrist, armsScale)
    : leftElbowP.clone().add(new THREE.Vector3(-0.02, -0.26, 0.02));
  const rightWristP = nodes.arms?.right?.wrist
    ? getEffectivePos(nodes.arms.right.wrist, armsScale)
    : rightElbowP.clone().add(new THREE.Vector3(0.02, -0.26, 0.02));

  // Derive true hip joints from actual thigh top endpoints (fixes missing .hip node bug)
  const leftHipP = nodes.legs?.left?.hip
    ? getEffectivePos(nodes.legs.left.hip, legsScale)
    : getLimbEndpoint(nodes.legs?.left?.thigh, legsScale, 1)
      || new THREE.Vector3((nodes.legs?.left?.thigh?.position?.x ?? -0.10) * legsScale.x, pelvisP.y - 0.04, 0);
  const rightHipP = nodes.legs?.right?.hip
    ? getEffectivePos(nodes.legs.right.hip, legsScale)
    : getLimbEndpoint(nodes.legs?.right?.thigh, legsScale, 1)
      || new THREE.Vector3((nodes.legs?.right?.thigh?.position?.x ?? 0.10) * legsScale.x, pelvisP.y - 0.04, 0);

  const leftKneeP = nodes.legs?.left?.knee
    ? getEffectivePos(nodes.legs.left.knee, legsScale)
    : new THREE.Vector3(leftHipP.x, leftHipP.y * 0.54, 0);
  const rightKneeP = nodes.legs?.right?.knee
    ? getEffectivePos(nodes.legs.right.knee, legsScale)
    : new THREE.Vector3(rightHipP.x, rightHipP.y * 0.54, 0);

  const leftAnkleP = nodes.legs?.left?.ankle
    ? getEffectivePos(nodes.legs.left.ankle, legsScale)
    : new THREE.Vector3(leftHipP.x, 0.08 * legsScale.y, 0);
  const rightAnkleP = nodes.legs?.right?.ankle
    ? getEffectivePos(nodes.legs.right.ankle, legsScale)
    : new THREE.Vector3(rightHipP.x, 0.08 * legsScale.y, 0);

  const leftToeP = nodes.legs?.left?.foot
    ? getEffectivePos(nodes.legs.left.foot, legsScale).add(
        new THREE.Vector3(0, -0.02 * legsScale.y, nodes.legs.left.foot.scale.z * legsScale.z * 0.95)
      )
    : leftAnkleP.clone().add(new THREE.Vector3(0, -0.05 * legsScale.y, 0.16 * legsScale.z));
  const rightToeP = nodes.legs?.right?.foot
    ? getEffectivePos(nodes.legs.right.foot, legsScale).add(
        new THREE.Vector3(0, -0.02 * legsScale.y, nodes.legs.right.foot.scale.z * legsScale.z * 0.95)
      )
    : rightAnkleP.clone().add(new THREE.Vector3(0, -0.05 * legsScale.y, 0.16 * legsScale.z));

  return {
    Root: new THREE.Vector3(0, 0, 0),
    Pelvis: pelvisP,
    Spine: waistP,
    Chest: chestP,
    UpperChest: upperChestP,
    Neck: new THREE.Vector3(0, neckP.y, 0),
    Head: headP,
    LeftShoulder: leftClavicleP,
    RightShoulder: rightClavicleP,
    LeftUpperArm: leftShoulderP,
    RightUpperArm: rightShoulderP,
    LeftForearm: leftElbowP,
    RightForearm: rightElbowP,
    LeftHand: leftWristP,
    RightHand: rightWristP,
    LeftThigh: leftHipP,
    RightThigh: rightHipP,
    LeftCalf: leftKneeP,
    RightCalf: rightKneeP,
    LeftFoot: leftAnkleP,
    RightFoot: rightAnkleP,
    LeftToe: leftToeP,
    RightToe: rightToeP
  };
}

/**
 * Builds bone segments array suitable for smooth Gaussian skinning weight calculation.
 */
export function buildBoneSegments(bindPositions) {
  const segments = [];
  for (const def of SKELETON_BONES) {
    if (!def.parent || def.id === 'Root') continue;
    const start = bindPositions[def.parent];
    const end = bindPositions[def.id];
    const boneIndex = getBoneIndex(def.id);
    if (!start || !end || boneIndex < 0) continue;
    segments.push({
      boneId: def.id,
      boneIndex,
      start: [start.x, start.y, start.z],
      end: [end.x, end.y, end.z],
      falloff: def.group === 'head' ? 0.11 : def.group === 'core' ? 0.17 : 0.12
    });
  }
  return segments;
}

/**
 * Builds THREE.Bone hierarchy, THREE.Skeleton with inverse bind matrices, and visual joint helpers.
 */
export function buildCharacterSkeleton(characterRoot) {
  const nodes = characterRoot?.userData?.nodes;
  const parts = characterRoot?.userData?.parts || null;
  if (!nodes) return null;

  const bindPositions = extractBoneBindPositions(nodes, parts);
  const boneMap = {};
  const bones = [];

  for (const def of SKELETON_BONES) {
    const bone = new THREE.Bone();
    bone.name = def.id;
    bone.userData.boneId = def.id;
    bone.userData.boneGroup = def.group;
    boneMap[def.id] = bone;
    bones.push(bone);
  }

  let rootBone = null;
  for (const def of SKELETON_BONES) {
    const bone = boneMap[def.id];
    const worldPos = bindPositions[def.id];
    if (!def.parent) {
      bone.position.copy(worldPos);
      rootBone = bone;
    } else {
      const parentBone = boneMap[def.parent];
      const parentWorldPos = bindPositions[def.parent];
      bone.position.copy(worldPos).sub(parentWorldPos);
      parentBone.add(bone);
    }
    bone.userData.bindPosition = bone.position.clone();
    bone.userData.bindRotation = new THREE.Euler(0, 0, 0);
  }

  if (!rootBone) return null;
  rootBone.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();

  // Visual overlay helper (SkeletonHelper lines + selectable joint spheres)
  const helperGroup = new THREE.Group();
  helperGroup.name = SKELETON_HELPER_GROUP_NAME;
  helperGroup.visible = false;

  const skeletonHelper = new THREE.SkeletonHelper(rootBone);
  if (skeletonHelper.material) {
    skeletonHelper.material.depthTest = false;
    skeletonHelper.material.transparent = true;
    skeletonHelper.material.opacity = 0.9;
  }
  skeletonHelper.renderOrder = 999;
  helperGroup.add(skeletonHelper);

  const jointGeo = new THREE.SphereGeometry(0.028, 12, 10);
  const jointMeshes = {};
  for (const def of SKELETON_BONES) {
    const mat = new THREE.MeshBasicMaterial({
      color: def.id === 'Pelvis' ? 0x00E5FF : 0x7C5CFF,
      depthTest: false,
      transparent: true,
      opacity: 0.92
    });
    const sphere = new THREE.Mesh(jointGeo, mat);
    sphere.name = `joint:${def.id}`;
    sphere.userData.boneId = def.id;
    sphere.userData.selectableBone = true;
    sphere.renderOrder = 1000;
    boneMap[def.id].add(sphere);
    jointMeshes[def.id] = sphere;
  }

  return {
    rootBone,
    bones,
    boneMap,
    skeleton,
    bindPositions,
    boneSegments: buildBoneSegments(bindPositions),
    helperGroup,
    skeletonHelper,
    jointMeshes,
    jointGeo
  };
}

/**
 * Updates all 23 THREE.Bone bind positions IN-PLACE after anatomy/adjustment changes.
 * Preserves bone object instances, hierarchy, bone IDs, and current saved pose rotations!
 */
export function updateSkeletonBindPositions(rigData, characterRoot) {
  const nodes = characterRoot?.userData?.nodes;
  const parts = characterRoot?.userData?.parts || null;
  if (!rigData?.boneMap || !rigData?.rootBone || !rigData?.skeleton || !nodes) {
    return false;
  }

  // Save current pose rotations so they are NEVER lost during anatomy updates
  const savedRotations = {};
  for (const def of SKELETON_BONES) {
    const bone = rigData.boneMap[def.id];
    if (!bone) continue;
    savedRotations[def.id] = bone.rotation.clone();
    bone.rotation.set(0, 0, 0);
  }

  const bindPositions = extractBoneBindPositions(nodes, parts);
  for (const def of SKELETON_BONES) {
    const bone = rigData.boneMap[def.id];
    if (!bone) continue;
    const worldPos = bindPositions[def.id];
    if (!def.parent) {
      bone.position.copy(worldPos);
    } else {
      const parentWorldPos = bindPositions[def.parent];
      bone.position.copy(worldPos).sub(parentWorldPos);
    }
    bone.userData.bindPosition = bone.position.clone();
  }

  // Recompute exact inverse bind matrices in neutral bind pose
  characterRoot.updateMatrixWorld(true);
  rigData.skeleton.calculateInverses();

  // Restore saved pose rotations immediately
  for (const def of SKELETON_BONES) {
    const bone = rigData.boneMap[def.id];
    if (bone && savedRotations[def.id]) {
      bone.rotation.copy(savedRotations[def.id]);
    }
  }
  rigData.rootBone.updateMatrixWorld(true);

  rigData.bindPositions = bindPositions;
  rigData.boneSegments = buildBoneSegments(bindPositions);
  return true;
}
