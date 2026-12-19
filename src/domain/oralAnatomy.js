// Additional Asset — Oral Anatomy Domain Registry & Placement (Pure JS)
// Zero Three.js / React / React Native imports so inspection specs, placement math,
// and template compatibility are fully unit-testable in Node.js.
import { computeEffectiveAnatomySnapshot } from './characterSync.js';

export const ORAL_ANATOMY_REGISTRY_VERSION = '1.0.0';
export const ORAL_TONGUE_ASSET_ID = 'oral-tongue-v1';

/**
 * Verified glTF v2 inspection metadata for oral & facial assets.
 * Every figure below was measured directly from the uploaded GLB files.
 */
export const ORAL_FACIAL_ASSETS = Object.freeze({
  [ORAL_TONGUE_ASSET_ID]: Object.freeze({
    id: ORAL_TONGUE_ASSET_ID,
    filename: 'tongue.glb',
    repoPath: 'assets/models/tongue.glb',
    sha256: '4fa7d5564534ca5c87c14643cc0dca3022a2d7e2043571d097024354040a5383',
    category: 'oral-anatomy',
    fileSizeBytes: 6347424,
    gltfVersion: 2,
    meshCount: 2,
    meshes: Object.freeze([
      Object.freeze({ name: 'Object_0', vertices: 65532, triangles: 129732 }),
      Object.freeze({ name: 'Object_1', vertices: 34102, triangles: 66876 })
    ]),
    vertexCount: 99634,
    triangleCount: 196608,
    materialCount: 1,
    materialNames: Object.freeze(['Scene_-_Root']),
    textureCount: 0,
    imageCount: 0,
    attributes: Object.freeze({
      hasNormals: true,
      hasUV0: false,
      hasVertexColors: true, // COLOR_0 is used instead of textures!
      hasJoints: false,
      hasWeights: false,
      morphTargetCount: 0
    }),
    rawBBox: Object.freeze({
      min: Object.freeze([-36.66523, -73.1237, -2.18492]),
      max: Object.freeze([36.65125, 20.95976, 29.93694]),
      dimensions: Object.freeze([73.31647, 94.08347, 32.12187]),
      center: Object.freeze([-0.00699, -26.08197, 13.87601])
    }),
    // Node[0] 'Sketchfab_model' applies a -90 deg rotation around X: (x, y, z) -> (x, z, -y)
    rootNodeRotationXRad: -Math.PI / 2,
    worldOrientationDims: Object.freeze({
      widthX: 73.31647,
      thicknessY: 32.12187,
      lengthZ: 94.08347
    }),
    hasSkeleton: false,
    hasSkinning: false,
    hasAnimations: false,
    isStatic: true,
    isHighPoly: true,
    attachmentBone: 'Head',
    defaultVisible: true,
    notes: 'Static high-poly mesh with COLOR_0 vertex colors (no UV0 or embedded textures). Must preserve vertexColors: true.'
  }),
  'facial-head-base-v1': Object.freeze({
    id: 'facial-head-base-v1',
    filename: 'human_head_base_mesh.glb',
    category: 'facial-base',
    fileSizeBytes: 139788,
    gltfVersion: 2,
    meshCount: 2,
    vertexCount: 2975,
    triangleCount: 3442,
    materialCount: 2,
    textureCount: 0,
    imageCount: 0,
    hasSkeleton: false,
    hasAnimations: false,
    isStatic: true,
    attachmentBone: 'Head'
  }),
  'oral-teeth-gum-v1': Object.freeze({
    id: 'oral-teeth-gum-v1',
    filename: 'human_teeth_and_gum.glb',
    category: 'oral-anatomy',
    fileSizeBytes: 7967304,
    gltfVersion: 2,
    meshCount: 1,
    vertexCount: 4813,
    triangleCount: 9018,
    materialCount: 1,
    textureCount: 3,
    imageCount: 3,
    hasSkeleton: false,
    hasAnimations: false,
    isStatic: true,
    attachmentBone: 'Head'
  }),
  'facial-eyes-v1': Object.freeze({
    id: 'facial-eyes-v1',
    filename: 'eye_glb.glb',
    category: 'facial-detail',
    fileSizeBytes: 16867148,
    gltfVersion: 2,
    meshCount: 4,
    vertexCount: 1059,
    triangleCount: 1944,
    materialCount: 4,
    textureCount: 15,
    imageCount: 15,
    hasSkeleton: false,
    hasAnimations: false,
    isStatic: true,
    attachmentBone: 'Head'
  }),
  'facial-ears-v1': Object.freeze({
    id: 'facial-ears-v1',
    filename: 'ears.glb',
    category: 'facial-detail',
    fileSizeBytes: 21704,
    gltfVersion: 2,
    meshCount: 1,
    vertexCount: 368,
    triangleCount: 527,
    materialCount: 1,
    textureCount: 1,
    imageCount: 1,
    hasSkeleton: false,
    hasAnimations: false,
    isStatic: true,
    attachmentBone: 'Head'
  })
});

/**
 * Independent facial sub-rig specification for optional future tongue articulation.
 * Intentionally SEPARATE from the core 23-bone character skeleton so core compatibility
 * and Animation Schema 1.0.0 remain completely untouched.
 * STATUS: DESIGN ONLY (NOT IMPLEMENTED / NOT ANIMATED).
 */
export const TONGUE_SUBRIG_SPEC = Object.freeze({
  id: 'oral-tongue-subrig-v1',
  parentAttachment: 'Head',
  modifiesCore23BoneSkeleton: false,
  implemented: false,
  animated: false,
  reason: 'tongue.glb is a static high-poly mesh (99,634 vertices, 0 skins, 0 animations). A dedicated decimated/retopologized asset is recommended before skinning.',
  bones: Object.freeze([
    Object.freeze({ id: 'TongueRoot', parent: 'Head', role: 'anchor-base' }),
    Object.freeze({ id: 'TongueMid', parent: 'TongueRoot', role: 'arch-and-bend' }),
    Object.freeze({ id: 'TongueTip', parent: 'TongueMid', role: 'tip-articulation' })
  ])
});

/**
 * Template-specific oral cavity fit profiles (distinct mouth dimensions per template).
 * Target width/height/depth are expressed as fractions of the effective head radii so
 * the tongue stays inside the mouth cavity and avoids intersecting teeth and gums.
 */
export const TONGUE_TEMPLATE_PROFILES = Object.freeze({
  'adult-male-v1': Object.freeze({
    widthFractionOfHeadRX: 0.44,
    thicknessFractionOfHeadRY: 0.14,
    lengthFractionOfHeadRZ: 0.46,
    offsetYFractionOfHeadRY: -0.46, // slightly below mouth midline to clear upper teeth
    offsetZFractionOfHeadRZ: 0.44,  // seated behind front lips/teeth (mouth is at 0.87*headRZ)
    pitchRadians: 0.04
  }),
  'adult-female-v1': Object.freeze({
    widthFractionOfHeadRX: 0.41,
    thicknessFractionOfHeadRY: 0.13,
    lengthFractionOfHeadRZ: 0.43,
    offsetYFractionOfHeadRY: -0.45,
    offsetZFractionOfHeadRZ: 0.43,
    pitchRadians: 0.03
  }),
  'child-v1': Object.freeze({
    widthFractionOfHeadRX: 0.30,
    thicknessFractionOfHeadRY: 0.10,
    lengthFractionOfHeadRZ: 0.32,
    offsetYFractionOfHeadRY: -0.44,
    offsetZFractionOfHeadRZ: 0.41,
    pitchRadians: 0.02
  })
});

export function getOralAsset(assetId) {
  return ORAL_FACIAL_ASSETS[assetId] || null;
}

export function listOralAssets() {
  return Object.values(ORAL_FACIAL_ASSETS);
}

/**
 * Computes normalized template-specific transform for mounting `oral-tongue-v1`
 * inside the character's mouth cavity, attached to the Head coordinate frame.
 */
export function computeTonguePlacement(templateOrId, rawMorphs = {}, rawAdjustments = {}, { visible = true } = {}) {
  const asset = ORAL_FACIAL_ASSETS[ORAL_TONGUE_ASSET_ID];
  const snapshot = computeEffectiveAnatomySnapshot(templateOrId, rawMorphs, rawAdjustments);
  const profile = TONGUE_TEMPLATE_PROFILES[snapshot.templateId] || TONGUE_TEMPLATE_PROFILES['adult-male-v1'];

  const { head, mouth } = snapshot;
  const rawW = asset.worldOrientationDims.widthX;
  const rawH = asset.worldOrientationDims.thicknessY;
  const rawL = asset.worldOrientationDims.lengthZ;

  // Target dimensions in meters (kept strictly smaller than mouth/jaw envelope)
  const targetWidth = head.rx * profile.widthFractionOfHeadRX;
  const targetHeight = head.ry * profile.thicknessFractionOfHeadRY;
  const targetLength = head.rz * profile.lengthFractionOfHeadRZ;

  const scaleX = Number((targetWidth / rawW).toFixed(6));
  const scaleY = Number((targetHeight / rawH).toFixed(6));
  const scaleZ = Number((targetLength / rawL).toFixed(6));

  // Raw bbox center before Sketchfab_model -90deg X rotation: [cx, cy, cz]
  // After -90deg X rotation: (cx, cz, -cy)
  const [rcx, rcy, rcz] = asset.rawBBox.center;
  const pivotOffset = {
    x: Number((-rcx * scaleX).toFixed(6)),
    y: Number((-rcz * scaleY).toFixed(6)),
    z: Number((rcy * scaleZ).toFixed(6))
  };

  // World-space anchor inside the mouth cavity (rear of mouth opening, clearing front teeth)
  const worldPosition = {
    x: 0,
    y: Number((head.y + head.ry * profile.offsetYFractionOfHeadRY).toFixed(5)),
    z: Number((head.rz * profile.offsetZFractionOfHeadRZ).toFixed(5))
  };

  // Relative offset from Head bone origin so attaching to Head keeps tongue moving with head!
  const localToHeadOffset = {
    x: 0,
    y: Number((worldPosition.y - head.y).toFixed(5)),
    z: Number((worldPosition.z - head.z).toFixed(5))
  };

  return {
    assetId: ORAL_TONGUE_ASSET_ID,
    templateId: snapshot.templateId,
    attachmentBone: 'Head',
    visible: Boolean(visible),
    isStatic: true,
    hasAnimations: false,
    worldPosition,
    localToHeadOffset,
    pivotOffset,
    scale: { x: scaleX, y: scaleY, z: scaleZ },
    rotation: { x: profile.pitchRadians, y: 0, z: 0 },
    targetDimensionsMeters: {
      width: Number(targetWidth.toFixed(5)),
      height: Number(targetHeight.toFixed(5)),
      length: Number(targetLength.toFixed(5))
    },
    mouthReferenceZ: mouth.z
  };
}

export function validateOralAssetEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Asset entry must be an object'] };
  }
  if (!entry.id) errors.push('Missing asset id');
  if (!entry.filename || !entry.filename.endsWith('.glb')) errors.push('Invalid GLB filename');
  if (!Number.isInteger(entry.meshCount) || entry.meshCount <= 0) errors.push('Invalid meshCount');
  if (!Number.isInteger(entry.vertexCount) || entry.vertexCount <= 0) errors.push('Invalid vertexCount');
  if (!Number.isInteger(entry.triangleCount) || entry.triangleCount <= 0) errors.push('Invalid triangleCount');
  if (!entry.attachmentBone) errors.push('Missing attachmentBone');
  return { valid: errors.length === 0, errors };
}
