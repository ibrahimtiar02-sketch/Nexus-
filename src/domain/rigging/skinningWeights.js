// Phase 5 / 5.8 — Pure Smooth Skinning Weight System
// Computes normalized distance-based bone weights with max 4 influences per vertex.
// Pure math module (no Three.js import) so it is fully unit-testable in Node.js.

export const MAX_INFLUENCES_PER_VERTEX = 4;

export function distancePointToSegment(p, a, b) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) {
    const dx = p[0] - a[0];
    const dy = p[1] - a[1];
    const dz = p[2] - a[2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  let t = ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = a[0] + t * abx;
  const cy = a[1] + t * aby;
  const cz = a[2] + t * abz;
  const dx = p[0] - cx;
  const dy = p[1] - cy;
  const dz = p[2] - cz;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function normalizeInfluences(influences = [], maxInfluences = MAX_INFLUENCES_PER_VERTEX) {
  const filtered = influences
    .filter((item) => item && Number.isInteger(item.boneIndex) && item.boneIndex >= 0 && Number.isFinite(item.weight) && item.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxInfluences);

  if (filtered.length === 0) {
    return [
      { boneIndex: 0, weight: 1 },
      { boneIndex: 0, weight: 0 },
      { boneIndex: 0, weight: 0 },
      { boneIndex: 0, weight: 0 }
    ];
  }

  const total = filtered.reduce((sum, item) => sum + item.weight, 0);
  const result = filtered.map((item) => ({
    boneIndex: item.boneIndex,
    weight: item.weight / total
  }));

  // Ensure exact float sum = 1.0
  const roundedSum = result.reduce((sum, item) => sum + item.weight, 0);
  result[0].weight += 1 - roundedSum;

  while (result.length < maxInfluences) {
    result.push({ boneIndex: 0, weight: 0 });
  }
  return result;
}

/**
 * Computes smooth normalized skin indices and weights for a single vertex given bone segments.
 * boneSegments: Array<{ boneIndex: number, start: [x,y,z], end: [x,y,z], falloff?: number }>
 */
export function computeVertexSkinWeights(vertex, boneSegments = [], falloffSigma = 0.14) {
  const sigma = Math.max(0.03, falloffSigma);
  const twoSigmaSq = 2 * sigma * sigma;
  const raw = [];

  for (const seg of boneSegments) {
    const dist = distancePointToSegment(vertex, seg.start, seg.end);
    const localSigmaSq = seg.falloff ? 2 * seg.falloff * seg.falloff : twoSigmaSq;
    // Smooth Gaussian falloff around joint capsules prevents harsh elbow/knee/shoulder creases
    const weight = Math.exp(-(dist * dist) / localSigmaSq);
    if (weight > 1e-4) {
      raw.push({ boneIndex: seg.boneIndex, weight });
    }
  }

  return normalizeInfluences(raw, MAX_INFLUENCES_PER_VERTEX);
}

/**
 * Computes flat Uint16Array skinIndices and Float32Array skinWeights arrays for a vertex buffer.
 */
export function computeGeometrySkinAttributes(positions, boneSegments, falloffSigma = 0.14) {
  const vertexCount = Math.floor(positions.length / 3);
  const skinIndices = new Uint16Array(vertexCount * 4);
  const skinWeights = new Float32Array(vertexCount * 4);

  for (let i = 0; i < vertexCount; i += 1) {
    const vx = positions[i * 3];
    const vy = positions[i * 3 + 1];
    const vz = positions[i * 3 + 2];
    const influences = computeVertexSkinWeights([vx, vy, vz], boneSegments, falloffSigma);
    for (let j = 0; j < 4; j += 1) {
      skinIndices[i * 4 + j] = influences[j].boneIndex;
      skinWeights[i * 4 + j] = influences[j].weight;
    }
  }

  return { skinIndices, skinWeights, vertexCount };
}

/**
 * Maps a mesh's anatomical identity (name, partName, rigidBoneId, parentGroupName)
 * to the exact set of candidate bone IDs allowed to deform it.
 * Prevents hands from grabbing thigh weights, glasses/hair from stretching to chest,
 * and torso clothing from grabbing arms/legs/head weights.
 */
export function resolveAllowedBoneIds({ name = '', partName = '', rigidBoneId = null, parentGroupName = '' } = {}) {
  if (rigidBoneId) return [rigidBoneId];

  const n = String(name).toLowerCase();
  const pg = String(parentGroupName).toLowerCase();

  // Arms FIRST (strictly left vs right so 'forearm' never matches 'ear' and hands never grab hips!)
  if (partName === 'arms' || /\b(arm|upperarm|forearm|elbow|wrist|hand|shoulder)\b/.test(n) || n.includes('forearm') || n.includes('upperarm') || n.includes('elbow') || n.includes('wrist') || n.includes('hand') || n.includes('shoulder')) {
    const isLeft = n.includes('left');
    const isRight = n.includes('right');
    if (isLeft) return ['LeftShoulder', 'LeftUpperArm', 'LeftForearm', 'LeftHand'];
    if (isRight) return ['RightShoulder', 'RightUpperArm', 'RightForearm', 'RightHand'];
  }

  // Rigid head & facial features + head accessories (word-boundary regex for 'ear'!)
  if (pg.includes('appearance:hair') || pg.includes('appearance:facial-hair')) {
    return ['Head'];
  }
  if (
    /(?:^|[^a-z])(head|eye|eyes|nose|mouth|ear|ears|jaw|chin|cheek|cheeks|brow|brows|eyebrow|eyebrows|hair|beard|mustache|hood)(?:$|[^a-z])/.test(n) ||
    n.includes('head') || n.includes('nose') || n.includes('mouth') ||
    n.includes('jaw') || n.includes('chin') || n.includes('cheek') ||
    n.includes('eyebrow')
  ) {
    return ['Head'];
  }
  if (n === 'neck' || n.includes('collar') || n.includes('necklace')) return ['UpperChest', 'Neck', 'Head'];

  // Legs & feet (strictly left vs right)
  if (partName === 'legs' || pg.includes('appearance:footwear') || n.includes('thigh') || n.includes('knee') || n.includes('shin') || n.includes('calf') || n.includes('ankle') || n.includes('foot')) {
    const isLeft = n.includes('left');
    const isRight = n.includes('right');
    if (isLeft) return ['Pelvis', 'LeftThigh', 'LeftCalf', 'LeftFoot', 'LeftToe'];
    if (isRight) return ['Pelvis', 'RightThigh', 'RightCalf', 'RightFoot', 'RightToe'];
  }

  // Lower-body garments (skirts & robes follow pelvis + thighs without arm/head bleed)
  if (n.includes('skirt') || n.includes('robe')) {
    return ['Pelvis', 'Spine', 'LeftThigh', 'RightThigh'];
  }

  // Torso core & torso garments (belt, torso-shell, trim stripe)
  if (partName === 'torso' || n === 'chest' || n === 'waist' || n === 'pelvis' || n.includes('torso') || n.includes('belt') || n.includes('stripe')) {
    return ['Pelvis', 'Spine', 'Chest', 'UpperChest', 'Neck'];
  }

  // Safe fallback for any remaining untagged clothing mesh so it stays on torso core
  if (pg.includes('appearance:clothing')) {
    return ['Pelvis', 'Spine', 'Chest', 'UpperChest'];
  }

  return null;
}

/**
 * Computes Linear Blend Skinning (LBS) deformed vertex position for verification & CPU tests.
 */
export function evaluateSkinnedVertex(bindPos, influences, boneDeltaMatrices) {
  let rx = 0, ry = 0, rz = 0;
  for (const inf of influences) {
    if (inf.weight <= 0) continue;
    const m = boneDeltaMatrices[inf.boneIndex];
    if (!m) continue;
    // Column-major 4x4 matrix multiply with bindPos (w=1)
    const x = m[0] * bindPos[0] + m[4] * bindPos[1] + m[8] * bindPos[2] + m[12];
    const y = m[1] * bindPos[0] + m[5] * bindPos[1] + m[9] * bindPos[2] + m[13];
    const z = m[2] * bindPos[0] + m[6] * bindPos[1] + m[10] * bindPos[2] + m[14];
    rx += x * inf.weight;
    ry += y * inf.weight;
    rz += z * inf.weight;
  }
  return [rx, ry, rz];
}
