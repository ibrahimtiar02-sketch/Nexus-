// Phase 5 — Three.js Rigging & SkinnedMesh Binding Engine
// Binds the 23-bone THREE.Skeleton to the character's geometry using anatomically
// scoped smooth normalized skin weights (max 4 influences per vertex), computes
// exact bindMatrix / bindMatrixInverse / boneInverses, and disposes cleanly.
import * as THREE from 'three';
import {
  computeGeometrySkinAttributes,
  resolveAllowedBoneIds
} from '../domain/rigging/skinningWeights.js';
import { normalizeRigState } from '../domain/rigging/jointConstraints.js';
import { buildCharacterSkeleton } from './skeletonBuilder.js';

export const RIG_ROOT_NAME = 'NEXUS_RIG_ROOT';
const SKINNED_GROUP_NAME = 'NEXUS_SKINNED_MESH_GROUP';

function collectBindableMeshes(characterRoot) {
  const meshes = [];
  characterRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    if (obj.userData?.selectableBone) return;
    if (obj.name.startsWith('joint:')) return;
    meshes.push(obj);
  });
  return meshes;
}

function filterSegmentsForMesh(sourceMesh, boneSegments) {
  const allowedIds = resolveAllowedBoneIds({
    name: sourceMesh.name,
    partName: sourceMesh.userData?.partName,
    rigidBoneId: sourceMesh.userData?.rigBoneId || null,
    parentGroupName: sourceMesh.parent?.name || ''
  });
  if (!allowedIds || allowedIds.length === 0) return boneSegments;
  const set = new Set(allowedIds);
  const filtered = boneSegments.filter((seg) => set.has(seg.boneId));
  return filtered.length > 0 ? filtered : boneSegments;
}

/**
 * Converts a static mesh's geometry into a SkinnedMesh bound to the character skeleton
 * with anatomically filtered Gaussian weights (max 4 influences per vertex).
 */
function createBoundSkinnedMesh(sourceMesh, boneSegments, skeleton, characterInverseMatrix, skinnedGroup) {
  const geom = sourceMesh.geometry.clone();
  geom.applyMatrix4(sourceMesh.matrixWorld);
  geom.applyMatrix4(characterInverseMatrix);

  const posAttr = geom.getAttribute('position');
  if (!posAttr) {
    geom.dispose();
    return null;
  }

  const candidateSegments = filterSegmentsForMesh(sourceMesh, boneSegments);
  const { skinIndices, skinWeights } = computeGeometrySkinAttributes(
    posAttr.array,
    candidateSegments,
    0.15
  );

  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const skinned = new THREE.SkinnedMesh(geom, sourceMesh.material);
  skinned.name = `skinned:${sourceMesh.name || 'part'}`;
  skinned.userData.partName = sourceMesh.userData?.partName || null;
  skinned.userData.selectable = Boolean(sourceMesh.userData?.selectable);
  skinned.castShadow = true;
  skinned.receiveShadow = true;

  // Add to parent group & update world matrix BEFORE binding so bindMatrix & bindMatrixInverse are exact
  skinnedGroup.add(skinned);
  skinned.updateMatrixWorld(true);
  skinned.bind(skeleton, skinned.matrixWorld.clone());
  return skinned;
}

function setSourceMeshesVisibility(sourceMeshes, visible) {
  for (const m of sourceMeshes) {
    m.visible = visible;
  }
}

export function disposeCharacterRig(characterRoot) {
  const ud = characterRoot?.userData;
  const rigData = ud?.rigData;
  if (!rigData) return;

  if (Array.isArray(rigData.sourceMeshes)) {
    setSourceMeshesVisibility(rigData.sourceMeshes, true);
  }

  if (rigData.skinnedGroup) {
    const geometries = new Set();
    rigData.skinnedGroup.traverse((obj) => {
      if (obj.geometry && !geometries.has(obj.geometry)) {
        geometries.add(obj.geometry);
        obj.geometry.dispose();
      }
    });
    if (rigData.skinnedGroup.parent) {
      rigData.skinnedGroup.parent.remove(rigData.skinnedGroup);
    }
  }

  if (rigData.jointGeo && typeof rigData.jointGeo.dispose === 'function') {
    rigData.jointGeo.dispose();
  }
  if (rigData.jointMeshes) {
    Object.values(rigData.jointMeshes).forEach((m) => {
      if (m.material && typeof m.material.dispose === 'function') {
        m.material.dispose();
      }
    });
  }
  if (rigData.skeletonHelper && typeof rigData.skeletonHelper.dispose === 'function') {
    rigData.skeletonHelper.dispose();
  }
  if (rigData.rigRoot?.parent) {
    rigData.rigRoot.parent.remove(rigData.rigRoot);
  }
  if (rigData.helperGroup?.parent) {
    rigData.helperGroup.parent.remove(rigData.helperGroup);
  }

  delete ud.rigData;
}

export function buildCharacterRig(characterRoot) {
  if (!characterRoot?.userData?.nodes) return null;

  disposeCharacterRig(characterRoot);
  characterRoot.updateMatrixWorld(true);

  const built = buildCharacterSkeleton(characterRoot);
  if (!built) return null;

  const rigRoot = new THREE.Group();
  rigRoot.name = RIG_ROOT_NAME;
  rigRoot.add(built.rootBone);
  characterRoot.add(rigRoot);
  characterRoot.add(built.helperGroup);

  const skinnedGroup = new THREE.Group();
  skinnedGroup.name = SKINNED_GROUP_NAME;
  characterRoot.add(skinnedGroup);

  // Recompute boneInverses AFTER attaching rigRoot to characterRoot for exact world-space alignment
  characterRoot.updateMatrixWorld(true);
  built.skeleton.calculateInverses();

  const charInv = new THREE.Matrix4().copy(characterRoot.matrixWorld).invert();
  const sourceMeshes = collectBindableMeshes(characterRoot);

  let skinnedMeshCount = 0;
  for (const mesh of sourceMeshes) {
    if (mesh.isSkinnedMesh) continue;
    const skinned = createBoundSkinnedMesh(mesh, built.boneSegments, built.skeleton, charInv, skinnedGroup);
    if (skinned) {
      skinnedMeshCount += 1;
    }
  }

  setSourceMeshesVisibility(sourceMeshes, false);

  const rigData = {
    ...built,
    rigRoot,
    skinnedGroup,
    sourceMeshes,
    skinnedMeshCount,
    hasInverseBindMatrices: Array.isArray(built.skeleton.boneInverses) && built.skeleton.boneInverses.length === built.bones.length
  };

  characterRoot.userData.rigData = rigData;
  return rigData;
}

export function setSkeletonVisible(characterRoot, visible, selectedBoneId = null) {
  const rigData = characterRoot?.userData?.rigData;
  if (!rigData) return;

  if (rigData.helperGroup) {
    rigData.helperGroup.visible = Boolean(visible);
  }
  if (rigData.jointMeshes) {
    for (const [boneId, mesh] of Object.entries(rigData.jointMeshes)) {
      mesh.visible = Boolean(visible);
      if (mesh.material?.color) {
        const isSelected = boneId === selectedBoneId;
        mesh.material.color.setHex(isSelected ? 0x00E5FF : 0x7C5CFF);
        mesh.scale.setScalar(isSelected ? 1.45 : 1.0);
      }
    }
  }
}

export function applyRigPose(characterRoot, rawRigState = {}) {
  const rigData = characterRoot?.userData?.rigData;
  if (!rigData?.boneMap) return false;

  const state = normalizeRigState(rawRigState);
  for (const [boneId, bone] of Object.entries(rigData.boneMap)) {
    const rot = state.rotations[boneId] || { x: 0, y: 0, z: 0 };
    bone.rotation.set(rot.x, rot.y, rot.z);
  }

  rigData.rootBone.updateMatrixWorld(true);
  setSkeletonVisible(characterRoot, state.showSkeleton, state.selectedBone);
  return true;
}

export function getRigSummary(characterRoot) {
  const rigData = characterRoot?.userData?.rigData;
  if (!rigData) return null;
  return {
    boneCount: rigData.bones.length,
    skinnedMeshCount: rigData.skinnedMeshCount,
    hasInverseBindMatrices: rigData.hasInverseBindMatrices,
    helperVisible: Boolean(rigData.helperGroup?.visible)
  };
}
