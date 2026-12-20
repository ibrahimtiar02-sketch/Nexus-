// Phase 5.9 Remediation — 23-Bone GLB Rigging & Skinning Adapter
// Converts static GLB body meshes (0 skins) into real THREE.SkinnedMesh instances
// bound to the existing 23-bone THREE.Skeleton (src/domain/rigging/skeletonDefinition.js)
// using normalized Gaussian skin weights (max 4 influences, exact sum = 1.0).
// Keeps the 69-joint `rigged-hand-right-v1` sub-rig COMPLETELY independent by
// attaching it to the RightHand bone without merging its joints into the 23 core bones.

import * as THREE from 'three';
import {
  computeGeometrySkinAttributes
} from '../domain/rigging/skinningWeights.js';
import { normalizeRigState } from '../domain/rigging/jointConstraints.js';
import { SKELETON_BONES, REQUIRED_BONE_IDS } from '../domain/rigging/skeletonDefinition.js';

export const GLB_RIG_ROOT_NAME = 'NEXUS_GLB_RIG_ROOT';
export const GLB_SKINNED_GROUP_NAME = 'NEXUS_GLB_SKINNED_GROUP';
export const GLB_SKELETON_OVERLAY_NAME = 'NEXUS_GLB_SKELETON_OVERLAY';

/**
 * Generates normalized 23-bone segment specs proportionally matched to a real
 * GLB character height (grounded at y = 0, centered at x = 0, z = 0).
 */
export function buildGlbBoneSegments(height = 1.82) {
  const h = Math.max(0.8, Number(height) || 1.82);
  const s = h / 1.82;
  return [
    { boneId: 'Root', start: [0, 0, 0], end: [0, 0.05 * s, 0], radius: 0.1 * s },
    { boneId: 'Pelvis', start: [0, 0.90 * s, 0], end: [0, 1.02 * s, 0], radius: 0.14 * s },
    { boneId: 'Spine', start: [0, 1.02 * s, 0], end: [0, 1.18 * s, 0], radius: 0.13 * s },
    { boneId: 'Chest', start: [0, 1.18 * s, 0], end: [0, 1.36 * s, 0], radius: 0.15 * s },
    { boneId: 'UpperChest', start: [0, 1.36 * s, 0], end: [0, 1.48 * s, 0], radius: 0.15 * s },
    { boneId: 'Neck', start: [0, 1.48 * s, 0], end: [0, 1.56 * s, 0], radius: 0.06 * s },
    { boneId: 'Head', start: [0, 1.56 * s, 0], end: [0, 1.82 * s, 0], radius: 0.12 * s },

    { boneId: 'LeftShoulder', start: [0.06 * s, 1.44 * s, 0], end: [0.18 * s, 1.44 * s, 0], radius: 0.07 * s },
    { boneId: 'LeftUpperArm', start: [0.18 * s, 1.44 * s, 0], end: [0.34 * s, 1.19 * s, 0], radius: 0.055 * s },
    { boneId: 'LeftForearm', start: [0.34 * s, 1.19 * s, 0], end: [0.47 * s, 0.96 * s, 0], radius: 0.045 * s },
    { boneId: 'LeftHand', start: [0.47 * s, 0.96 * s, 0], end: [0.54 * s, 0.84 * s, 0], radius: 0.04 * s },

    { boneId: 'RightShoulder', start: [-0.06 * s, 1.44 * s, 0], end: [-0.18 * s, 1.44 * s, 0], radius: 0.07 * s },
    { boneId: 'RightUpperArm', start: [-0.18 * s, 1.44 * s, 0], end: [-0.34 * s, 1.19 * s, 0], radius: 0.055 * s },
    { boneId: 'RightForearm', start: [-0.34 * s, 1.19 * s, 0], end: [-0.47 * s, 0.96 * s, 0], radius: 0.045 * s },
    { boneId: 'RightHand', start: [-0.47 * s, 0.96 * s, 0], end: [-0.54 * s, 0.84 * s, 0], radius: 0.04 * s },

    { boneId: 'LeftThigh', start: [0.095 * s, 0.92 * s, 0], end: [0.105 * s, 0.50 * s, 0], radius: 0.08 * s },
    { boneId: 'LeftCalf', start: [0.105 * s, 0.50 * s, 0], end: [0.11 * s, 0.09 * s, 0], radius: 0.055 * s },
    { boneId: 'LeftFoot', start: [0.11 * s, 0.09 * s, 0], end: [0.11 * s, 0.03 * s, 0.11 * s], radius: 0.05 * s },
    { boneId: 'LeftToe', start: [0.11 * s, 0.03 * s, 0.11 * s], end: [0.11 * s, 0.015 * s, 0.21 * s], radius: 0.04 * s },

    { boneId: 'RightThigh', start: [-0.095 * s, 0.92 * s, 0], end: [-0.105 * s, 0.50 * s, 0], radius: 0.08 * s },
    { boneId: 'RightCalf', start: [-0.105 * s, 0.50 * s, 0], end: [-0.11 * s, 0.09 * s, 0], radius: 0.055 * s },
    { boneId: 'RightFoot', start: [-0.11 * s, 0.09 * s, 0], end: [-0.11 * s, 0.03 * s, 0.11 * s], radius: 0.05 * s },
    { boneId: 'RightToe', start: [-0.11 * s, 0.03 * s, 0.11 * s], end: [-0.11 * s, 0.015 * s, 0.21 * s], radius: 0.04 * s }
  ];
}

function buildDirectGlbSkeleton(segments) {
  const segMap = new Map(segments.map((s) => [s.boneId, s]));
  const boneMap = {};
  const bones = [];

  for (const def of SKELETON_BONES) {
    const bone = new THREE.Bone();
    bone.name = def.id;
    boneMap[def.id] = bone;
    bones.push(bone);
  }

  let rootBone = null;
  for (const def of SKELETON_BONES) {
    const bone = boneMap[def.id];
    const seg = segMap.get(def.id);
    const worldStart = new THREE.Vector3(...(seg ? seg.start : [0, 0, 0]));
    if (!def.parent) {
      bone.position.copy(worldStart);
      rootBone = bone;
    } else {
      const parentSeg = segMap.get(def.parent);
      const parentWorldStart = new THREE.Vector3(...(parentSeg ? parentSeg.start : [0, 0, 0]));
      bone.position.copy(worldStart.sub(parentWorldStart));
      boneMap[def.parent].add(bone);
    }
  }

  const skeleton = new THREE.Skeleton(bones);
  return { rootBone, bones, boneMap, skeleton };
}

function createSkeletonOverlay(boneMap, segments) {
  const overlay = new THREE.Group();
  overlay.name = GLB_SKELETON_OVERLAY_NAME;
  overlay.visible = false;
  const jointMeshes = {};
  const jointGeo = new THREE.SphereGeometry(0.018, 10, 10);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, depthTest: false });

  for (const boneId of REQUIRED_BONE_IDS) {
    const bone = boneMap[boneId];
    if (!bone) continue;
    const mat = new THREE.MeshBasicMaterial({ color: 0x818cf8, depthTest: false });
    const sphere = new THREE.Mesh(jointGeo, mat);
    sphere.name = `joint:${boneId}`;
    sphere.renderOrder = 999;
    sphere.userData = { boneId, selectableBone: true };
    bone.add(sphere);
    jointMeshes[boneId] = sphere;
  }

  for (const seg of segments) {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...seg.start),
      new THREE.Vector3(...seg.end)
    ]);
    const line = new THREE.Line(lineGeo, lineMat);
    line.renderOrder = 998;
    line.userData = { boneId: seg.boneId };
    overlay.add(line);
  }

  return { overlay, jointMeshes, jointGeo, lineMat };
}

/**
 * Binds all static GLB body/clothing meshes inside `glbRoot` to a real 23-bone
 * THREE.Skeleton via THREE.SkinnedMesh. Keeps `rigged-hand-right-v1` (69 joints)
 * attached to the `RightHand` bone independently.
 */
export function bindGlbCharacterRig(glbRoot, targetHeight = 1.82) {
  if (!glbRoot) return null;
  if (glbRoot.userData?.glbRigData) {
    return glbRoot.userData.glbRigData;
  }

  glbRoot.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(glbRoot.matrixWorld).invert();

  const segments = buildGlbBoneSegments(targetHeight);
  const built = buildDirectGlbSkeleton(segments);
  const skeleton = built.skeleton;
  const boneMap = built.boneMap;

  const rigRoot = new THREE.Group();
  rigRoot.name = GLB_RIG_ROOT_NAME;
  rigRoot.add(built.rootBone);

  const skinnedGroup = new THREE.Group();
  skinnedGroup.name = GLB_SKINNED_GROUP_NAME;
  rigRoot.add(skinnedGroup);

  const sourceMeshes = [];
  const skinnedMeshes = [];

  // Bind ONLY body and fitted GLB clothing meshes (never merge the 69-joint rigged hand!)
  glbRoot.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh) return;
    if (obj.userData?.isRiggedHandPart) return;
    if (obj.userData?.selectableBone) return;
    if (!obj.userData?.isGlbBody && !obj.userData?.isGlbClothing) return;
    sourceMeshes.push(obj);
  });

  for (const src of sourceMeshes) {
    const geom = src.geometry.clone();
    geom.applyMatrix4(src.matrixWorld);
    geom.applyMatrix4(rootInverse);
    const posAttr = geom.getAttribute('position');
    if (!posAttr) {
      geom.dispose();
      continue;
    }

    const skinAttrs = computeGeometrySkinAttributes(posAttr.array, segments, { maxInfluences: 4 });
    geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinAttrs.skinIndices, 4));
    geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinAttrs.skinWeights, 4));

    const mat = Array.isArray(src.material)
      ? src.material.map((m) => (m?.clone ? m.clone() : m))
      : src.material?.clone
        ? src.material.clone()
        : src.material;

    const skinned = new THREE.SkinnedMesh(geom, mat);
    skinned.name = `skinned:${src.name || 'mesh'}`;
    skinned.castShadow = true;
    skinned.receiveShadow = true;
    skinned.userData = {
      ...src.userData,
      isGlbSkinned: true,
      sourceMeshName: src.name
    };
    skinned.bind(skeleton);
    skinnedGroup.add(skinned);
    skinnedMeshes.push(skinned);
    src.visible = false;
  }

  // Attach independent 69-joint right hand container directly to RightHand bone so it follows arm motion
  const rightHandAnchor = glbRoot.getObjectByName('NEXUS_GLB_RIGHT_HAND_SUBRIG');
  let originalRightHandParent = null;
  let originalRightHandPos = null;
  if (rightHandAnchor && boneMap.RightHand) {
    originalRightHandParent = rightHandAnchor.parent;
    originalRightHandPos = rightHandAnchor.position.clone();
    const rightHandWorld = new THREE.Vector3();
    boneMap.RightHand.updateMatrixWorld(true);
    boneMap.RightHand.getWorldPosition(rightHandWorld);
    boneMap.RightHand.add(rightHandAnchor);
    rightHandAnchor.position.set(0, 0, 0);
  }

  const { overlay, jointMeshes, jointGeo, lineMat } = createSkeletonOverlay(boneMap, segments);
  rigRoot.add(overlay);
  glbRoot.add(rigRoot);

  const rigData = {
    rigRoot,
    skinnedGroup,
    overlay,
    skeleton,
    boneMap,
    segments,
    sourceMeshes,
    skinnedMeshes,
    jointMeshes,
    jointGeo,
    lineMat,
    originalRightHandParent,
    originalRightHandPos,
    boneCount: Object.keys(boneMap).length
  };
  glbRoot.userData.glbRigData = rigData;
  return rigData;
}

/**
 * Applies saved 23-bone Euler rotations (degrees) to the GLB SkinnedMesh rig,
 * updating skeleton joint highlights and overlay visibility.
 */
export function applyGlbRigPose(glbRoot, rawRigState = null) {
  const rigData = glbRoot?.userData?.glbRigData;
  if (!rigData) return false;

  const state = normalizeRigState(rawRigState || {});
  const degToRad = Math.PI / 180;

  for (const boneId of REQUIRED_BONE_IDS) {
    const bone = rigData.boneMap[boneId];
    if (!bone) continue;
    const rot = state.rotations?.[boneId] || { x: 0, y: 0, z: 0 };
    bone.rotation.set(
      (Number(rot.x) || 0) * degToRad,
      (Number(rot.y) || 0) * degToRad,
      (Number(rot.z) || 0) * degToRad
    );
  }

  if (rigData.overlay) {
    rigData.overlay.visible = Boolean(state.showSkeleton);
  }
  for (const [boneId, mesh] of Object.entries(rigData.jointMeshes || {})) {
    mesh.visible = Boolean(state.showSkeleton);
    if (mesh.material?.color) {
      mesh.material.color.setHex(boneId === state.selectedBone ? 0x22d3ee : 0x818cf8);
    }
  }
  return true;
}

export function disposeGlbCharacterRig(glbRoot) {
  const rigData = glbRoot?.userData?.glbRigData;
  if (!rigData) return;

  // Restore independent 69-joint right hand before removing rigRoot
  const rightHandAnchor = rigData.boneMap?.RightHand?.getObjectByName?.('NEXUS_GLB_RIGHT_HAND_SUBRIG');
  if (rightHandAnchor && rigData.originalRightHandParent) {
    rigData.originalRightHandParent.add(rightHandAnchor);
    if (rigData.originalRightHandPos) {
      rightHandAnchor.position.copy(rigData.originalRightHandPos);
    }
  }

  for (const src of rigData.sourceMeshes || []) {
    src.visible = true;
  }
  for (const skinned of rigData.skinnedMeshes || []) {
    skinned.geometry?.dispose?.();
    const mats = Array.isArray(skinned.material) ? skinned.material : [skinned.material];
    for (const m of mats) m?.dispose?.();
  }
  rigData.jointGeo?.dispose?.();
  rigData.lineMat?.dispose?.();
  for (const m of Object.values(rigData.jointMeshes || {})) {
    m.material?.dispose?.();
  }
  if (rigData.rigRoot?.parent) {
    rigData.rigRoot.parent.remove(rigData.rigRoot);
  }
  delete glbRoot.userData.glbRigData;
}
