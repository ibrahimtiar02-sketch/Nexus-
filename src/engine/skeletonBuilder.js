// Phase 5 — Three.js Skeleton Builder
// Builds a real THREE.Bone hierarchy & THREE.Skeleton directly from the live
// characterRoot.userData.nodes so bones automatically fit Male, Female, Child,
// and all 44 anatomical morph parameters.
import * as THREE from 'three';
import {
  SKELETON_BONES,
  getBoneIndex
} from '../domain/rigging/skeletonDefinition.js';

export const SKELETON_HELPER_GROUP_NAME = 'NEXUS_SKELETON_HELPER_GROUP';

function getWorldPos(node, fallback = [0, 0, 0]) {
  if (!node?.position) return new THREE.Vector3(...fallback);
  return new THREE.Vector3(node.position.x, node.position.y, node.position.z);
}

/**
 * Computes world-space bind positions for all 23 skeleton bones from live humanoid nodes.
 */
export function extractBoneBindPositions(nodes = {}) {
  const pelvisP = getWorldPos(nodes.pelvis, [0, 0.92, 0]);
  const chestP = getWorldPos(nodes.chest, [0, 1.32, 0]);
  const waistP = nodes.waist ? getWorldPos(nodes.waist) : pelvisP.clone().lerp(chestP, 0.45);
  const neckP = getWorldPos(nodes.neck, [0, 1.50, 0]);
  const headP = getWorldPos(nodes.headMesh, [0, 1.66, 0]);
  const chestHalfY = nodes.chest?.scale?.y || 0.14;
  const upperChestP = new THREE.Vector3(0, chestP.y + chestHalfY * 0.62, 0);

  const leftShoulderP = nodes.arms?.left?.shoulder
    ? getWorldPos(nodes.arms.left.shoulder)
    : new THREE.Vector3(-0.18, upperChestP.y, 0);
  const rightShoulderP = nodes.arms?.right?.shoulder
    ? getWorldPos(nodes.arms.right.shoulder)
    : new THREE.Vector3(0.18, upperChestP.y, 0);

  const leftClavicleP = upperChestP.clone().lerp(leftShoulderP, 0.42);
  const rightClavicleP = upperChestP.clone().lerp(rightShoulderP, 0.42);

  const leftElbowP = nodes.arms?.left?.elbow
    ? getWorldPos(nodes.arms.left.elbow)
    : leftShoulderP.clone().add(new THREE.Vector3(-0.04, -0.28, 0));
  const rightElbowP = nodes.arms?.right?.elbow
    ? getWorldPos(nodes.arms.right.elbow)
    : rightShoulderP.clone().add(new THREE.Vector3(0.04, -0.28, 0));

  const leftWristP = nodes.arms?.left?.wrist
    ? getWorldPos(nodes.arms.left.wrist)
    : leftElbowP.clone().add(new THREE.Vector3(-0.02, -0.26, 0.02));
  const rightWristP = nodes.arms?.right?.wrist
    ? getWorldPos(nodes.arms.right.wrist)
    : rightElbowP.clone().add(new THREE.Vector3(0.02, -0.26, 0.02));

  const leftHipX = nodes.legs?.left?.hip
    ? nodes.legs.left.hip.position.x
    : (nodes.legs?.left?.thigh?.position?.x ?? -0.10);
  const rightHipX = nodes.legs?.right?.hip
    ? nodes.legs.right.hip.position.x
    : (nodes.legs?.right?.thigh?.position?.x ?? 0.10);
  const hipY = nodes.legs?.left?.hip?.position?.y ?? pelvisP.y - 0.05;

  const leftKneeP = nodes.legs?.left?.knee
    ? getWorldPos(nodes.legs.left.knee)
    : new THREE.Vector3(leftHipX, hipY * 0.54, 0);
  const rightKneeP = nodes.legs?.right?.knee
    ? getWorldPos(nodes.legs.right.knee)
    : new THREE.Vector3(rightHipX, hipY * 0.54, 0);

  const leftAnkleP = nodes.legs?.left?.ankle
    ? getWorldPos(nodes.legs.left.ankle)
    : new THREE.Vector3(leftHipX, 0.08, 0);
  const rightAnkleP = nodes.legs?.right?.ankle
    ? getWorldPos(nodes.legs.right.ankle)
    : new THREE.Vector3(rightHipX, 0.08, 0);

  const leftToeP = nodes.legs?.left?.foot
    ? getWorldPos(nodes.legs.left.foot).add(new THREE.Vector3(0, -0.02, nodes.legs.left.foot.scale.z * 0.95))
    : leftAnkleP.clone().add(new THREE.Vector3(0, -0.05, 0.16));
  const rightToeP = nodes.legs?.right?.foot
    ? getWorldPos(nodes.legs.right.foot).add(new THREE.Vector3(0, -0.02, nodes.legs.right.foot.scale.z * 0.95))
    : rightAnkleP.clone().add(new THREE.Vector3(0, -0.05, 0.16));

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
    LeftThigh: new THREE.Vector3(leftHipX, hipY, 0),
    RightThigh: new THREE.Vector3(rightHipX, hipY, 0),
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
  if (!nodes) return null;

  const bindPositions = extractBoneBindPositions(nodes);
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
