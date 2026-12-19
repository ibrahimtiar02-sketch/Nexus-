// Phase 5 / 5.8 — Three.js Rigging & SkinnedMesh Binding Engine
// Binds and synchronizes the 23-bone THREE.Skeleton to the character's geometry using
// anatomically scoped smooth normalized skin weights (max 4 influences per vertex),
// preserving bone instances, hierarchy, IDs, and saved poses during anatomy updates.
import * as THREE from 'three';
import {
  computeGeometrySkinAttributes,
  resolveAllowedBoneIds
} from '../domain/rigging/skinningWeights.js';
import { normalizeRigState } from '../domain/rigging/jointConstraints.js';
import {
  buildCharacterSkeleton,
  updateSkeletonBindPositions
} from './skeletonBuilder.js';

export const RIG_ROOT_NAME = 'NEXUS_RIG_ROOT';
const SKINNED_GROUP_NAME = 'NEXUS_SKINNED_MESH_GROUP';

function collectBindableMeshes(characterRoot, { includeHiddenFromRig = false } = {}) {
  const hiddenSet = new Set(includeHiddenFromRig ? (characterRoot.userData?.rigData?.sourceMeshes || []) : []);
  const meshes = [];
  characterRoot.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh) return;
    if (!obj.visible && !hiddenSet.has(obj)) return;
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
  skinned.userData.sourceMeshName = sourceMesh.name || '';
  skinned.userData.rigBoneId = sourceMesh.userData?.rigBoneId || null;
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
    if (m) m.visible = visible;
  }
}

function disposeSkinnedGroupChildren(skinnedGroup) {
  let geometriesDisposed = 0;
  if (!skinnedGroup) return geometriesDisposed;
  const geometries = new Set();
  skinnedGroup.traverse((obj) => {
    if (obj.geometry && !geometries.has(obj.geometry)) {
      geometries.add(obj.geometry);
      obj.geometry.dispose();
      geometriesDisposed += 1;
    }
  });
  while (skinnedGroup.children.length > 0) {
    skinnedGroup.remove(skinnedGroup.children[0]);
  }
  return geometriesDisposed;
}

export function disposeCharacterRig(characterRoot) {
  const ud = characterRoot?.userData;
  const rigData = ud?.rigData;
  if (!rigData) return;

  if (Array.isArray(rigData.sourceMeshes)) {
    setSourceMeshesVisibility(rigData.sourceMeshes, true);
  }

  if (rigData.skinnedGroup) {
    disposeSkinnedGroupChildren(rigData.skinnedGroup);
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
    hasInverseBindMatrices: Array.isArray(built.skeleton.boneInverses) && built.skeleton.boneInverses.length === built.bones.length,
    syncStats: {
      boneUpdates: 0,
      weightRebuilds: 1,
      geometriesDisposed: 0
    }
  };

  characterRoot.userData.rigData = rigData;
  return rigData;
}

/**
 * Phase 5.8 — In-place Rig Synchronization after anatomy, adjustment, or appearance changes.
 * Preserves the exact 23 THREE.Bone instances, hierarchy, bone IDs, helper meshes, and pose rotations.
 * Only disposes and rebuilds SkinnedMesh geometries/weights when rebindWeights is true.
 */
export function updateCharacterRigForGeometry(characterRoot, { updateBones = true, rebindWeights = true } = {}) {
  const rigData = characterRoot?.userData?.rigData;
  if (!rigData) return buildCharacterRig(characterRoot);

  if (!rigData.syncStats) {
    rigData.syncStats = { boneUpdates: 0, weightRebuilds: 0, geometriesDisposed: 0 };
  }

  // Save current pose rotations before rebinding source meshes in neutral world space
  const savedRotations = {};
  for (const [boneId, bone] of Object.entries(rigData.boneMap)) {
    savedRotations[boneId] = bone.rotation.clone();
  }

  // 1. Update all 23 THREE.Bone bind positions IN-PLACE when anatomy/adjustments changed
  if (updateBones) {
    updateSkeletonBindPositions(rigData, characterRoot);
    rigData.syncStats.boneUpdates += 1;
  }

  // 2. Rebind SkinnedMesh geometry & skin weights cleanly when geometry or appearance changed
  if (rebindWeights && rigData.skinnedGroup) {
    if (Array.isArray(rigData.sourceMeshes)) {
      setSourceMeshesVisibility(rigData.sourceMeshes, true);
    }

    // Temporarily reset bones to neutral bind pose while capturing exact bindMatrixInverse
    for (const bone of Object.values(rigData.boneMap)) {
      bone.rotation.set(0, 0, 0);
    }
    characterRoot.updateMatrixWorld(true);
    rigData.skeleton.calculateInverses();

    const disposedCount = disposeSkinnedGroupChildren(rigData.skinnedGroup);
    rigData.syncStats.geometriesDisposed += disposedCount;

    const charInv = new THREE.Matrix4().copy(characterRoot.matrixWorld).invert();
    const sourceMeshes = collectBindableMeshes(characterRoot, { includeHiddenFromRig: false });

    let skinnedMeshCount = 0;
    for (const mesh of sourceMeshes) {
      const skinned = createBoundSkinnedMesh(mesh, rigData.boneSegments, rigData.skeleton, charInv, rigData.skinnedGroup);
      if (skinned) {
        skinnedMeshCount += 1;
      }
    }

    setSourceMeshesVisibility(sourceMeshes, false);
    rigData.sourceMeshes = sourceMeshes;
    rigData.skinnedMeshCount = skinnedMeshCount;
    rigData.hasInverseBindMatrices =
      Array.isArray(rigData.skeleton.boneInverses) &&
      rigData.skeleton.boneInverses.length === rigData.bones.length;
    rigData.syncStats.weightRebuilds += 1;
  }

  // 3. Restore exact saved pose rotations
  for (const [boneId, rot] of Object.entries(savedRotations)) {
    const bone = rigData.boneMap[boneId];
    if (bone) bone.rotation.copy(rot);
  }
  rigData.rootBone.updateMatrixWorld(true);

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
    helperVisible: Boolean(rigData.helperGroup?.visible),
    syncStats: rigData.syncStats ? { ...rigData.syncStats } : null
  };
}
