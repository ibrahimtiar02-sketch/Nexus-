// Phase 5 — Skeleton, Hierarchy & Skinning Validation Utilities
import { REQUIRED_BONE_IDS } from './skeletonDefinition.js';
import { MAX_INFLUENCES_PER_VERTEX } from './skinningWeights.js';

export function validateBoneHierarchy(bones = []) {
  const errors = [];
  const warnings = [];
  const byId = new Map();

  for (const bone of bones) {
    const id = bone?.name || bone?.id;
    if (!id) {
      errors.push('Bone entry missing id/name');
      continue;
    }
    if (byId.has(id)) {
      errors.push(`Duplicate bone id: ${id}`);
    }
    byId.set(id, bone);
  }

  for (const req of REQUIRED_BONE_IDS) {
    if (!byId.has(req)) {
      errors.push(`Missing required bone: ${req}`);
    }
  }

  // Check single root & no cycles
  let rootCount = 0;
  for (const bone of bones) {
    const id = bone?.name || bone?.id;
    const parentRef = bone?.parent;
    const parentId = typeof parentRef === 'string' ? parentRef : parentRef?.name || parentRef?.id || null;
    if (!parentId) {
      rootCount += 1;
    } else if (!byId.has(parentId)) {
      errors.push(`Bone "${id}" references missing parent "${parentId}"`);
    }
  }

  if (rootCount !== 1) {
    errors.push(`Expected exactly 1 root bone, found ${rootCount}`);
  }

  // Cycle detection
  for (const bone of bones) {
    const visited = new Set();
    let curr = bone;
    while (curr) {
      const id = curr.name || curr.id;
      if (visited.has(id)) {
        errors.push(`Cycle detected in bone hierarchy involving "${id}"`);
        break;
      }
      visited.add(id);
      const pRef = curr.parent;
      const pId = typeof pRef === 'string' ? pRef : pRef?.name || pRef?.id || null;
      curr = pId ? byId.get(pId) : null;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    boneCount: bones.length
  };
}

export function validateSkinAttributes(skinIndices, skinWeights, boneCount, tolerance = 1e-3) {
  const errors = [];
  if (!skinIndices || !skinWeights) {
    return { valid: false, errors: ['Missing skinIndices or skinWeights buffers'] };
  }
  if (skinIndices.length !== skinWeights.length) {
    errors.push('skinIndices and skinWeights length mismatch');
  }
  if (skinIndices.length % MAX_INFLUENCES_PER_VERTEX !== 0) {
    errors.push(`Skin buffer length must be multiple of ${MAX_INFLUENCES_PER_VERTEX}`);
  }

  const vertexCount = Math.floor(skinWeights.length / MAX_INFLUENCES_PER_VERTEX);
  let maxNonZeroInfluences = 0;

  for (let i = 0; i < vertexCount; i += 1) {
    let sum = 0;
    let nonZero = 0;
    for (let j = 0; j < MAX_INFLUENCES_PER_VERTEX; j += 1) {
      const idx = skinIndices[i * 4 + j];
      const w = skinWeights[i * 4 + j];
      if (!Number.isFinite(w) || w < -tolerance) {
        errors.push(`Invalid negative/NaN weight at vertex ${i}, slot ${j}`);
      }
      if (idx < 0 || idx >= boneCount) {
        errors.push(`Bone index out of range (${idx}) at vertex ${i}`);
      }
      if (w > 1e-5) nonZero += 1;
      sum += w;
    }
    if (nonZero > maxNonZeroInfluences) maxNonZeroInfluences = nonZero;
    if (Math.abs(sum - 1) > tolerance) {
      errors.push(`Unnormalized weights at vertex ${i} (sum=${sum.toFixed(4)})`);
    }
    if (errors.length >= 20) break;
  }

  return {
    valid: errors.length === 0,
    errors,
    vertexCount,
    maxNonZeroInfluences
  };
}

export function validateRigSummary(summary) {
  const errors = [];
  if (!summary) {
    return { valid: false, errors: ['Rig summary is missing'] };
  }
  if (summary.boneCount < REQUIRED_BONE_IDS.length) {
    errors.push(`Incomplete skeleton: ${summary.boneCount}/${REQUIRED_BONE_IDS.length} bones`);
  }
  if (!summary.hasInverseBindMatrices) {
    errors.push('Missing inverse bind matrices');
  }
  return {
    valid: errors.length === 0,
    errors
  };
}
