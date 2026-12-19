// Independent Sub-Rig Registry — Right Rigged Hand Asset (Pure JS)
// Zero Three.js / React / React Native imports.
// IMPORTANT: Keeps all 69 hand joints completely SEPARATE from the core 23-bone skeleton.
import { computeEffectiveAnatomySnapshot } from './characterSync.js';

export const RIGGED_HAND_RIGHT_ASSET_ID = 'rigged-hand-right-v1';
export const HAND_SUBRIG_REGISTRY_VERSION = '1.0.0';

export const RIGGED_HAND_ASSET = Object.freeze({
  id: RIGGED_HAND_RIGHT_ASSET_ID,
  sourceArchive: 'rigged_hand.zip',
  repoDir: 'assets/models/rigged-hand-right-v1',
  entryFile: 'assets/models/rigged-hand-right-v1/scene.gltf',
  binFile: 'assets/models/rigged-hand-right-v1/scene.bin',
  licenseFile: 'assets/models/rigged-hand-right-v1/license.txt',
  attributionFile: 'assets/models/rigged-hand-right-v1/ATTRIBUTION.md',
  creator: 'Elena FF',
  sourcePlatform: 'Sketchfab',
  sourceUrl: 'https://sketchfab.com/3d-models/rigged-hand-eae97cc2a742413cb5338ab942b12c1e',
  license: 'CC BY-SA 4.0',
  category: 'hand-subrig',
  side: 'right',
  independentSubRig: true,
  modifiesCore23BoneSkeleton: false,
  meshCount: 1,
  vertexCount: 16330,
  triangleCount: 28994,
  materialCount: 1,
  materialNames: Object.freeze(['lambert1']),
  materialExtensions: Object.freeze(['KHR_materials_specular']),
  textures: Object.freeze([
    'assets/models/rigged-hand-right-v1/textures/lambert1_baseColor.jpeg',
    'assets/models/rigged-hand-right-v1/textures/lambert1_metallicRoughness.png',
    'assets/models/rigged-hand-right-v1/textures/lambert1_specularf0.png'
  ]),
  textureCount: 3,
  skinCount: 1,
  jointCount: 69,
  rootJointName: '_rootJoint',
  wristJointName: 'pulse.R_01',
  palmJointName: 'hand.R_02',
  attributes: Object.freeze(['JOINTS_0', 'NORMAL', 'POSITION', 'TEXCOORD_0', 'TEXCOORD_1', 'TEXCOORD_2', 'WEIGHTS_0']),
  rawBBox: Object.freeze({
    min: Object.freeze([-0.2616, 0.0947, -0.2798]),
    max: Object.freeze([0.155, 1.5755, 0.7391]),
    dimensions: Object.freeze([0.4166, 1.4809, 1.0189])
  }),
  animations: Object.freeze([
    Object.freeze({
      name: 'Open/Close',
      channelCount: 61,
      samplerCount: 61,
      runtimeStarted: false // Phase 6C NOT started; descriptor exposed independently
    })
  ]),
  attachmentBone: 'RightHand',
  defaultVisible: false
});

/**
 * Independent per-template wrist attachment calibration profiles.
 * Scales the raw glTF hand (height ~1.48 units) proportionally to each template's
 * right hand/wrist dimensions without assuming identical proportions across templates.
 */
export const HAND_WRIST_CALIBRATION = Object.freeze({
  'adult-male-v1': Object.freeze({
    targetHeightMeters: 0.19,
    localOffset: Object.freeze({ x: 0.0, y: -0.015, z: 0.008 }),
    rotation: Object.freeze({ x: Math.PI, y: 0, z: 0 })
  }),
  'adult-female-v1': Object.freeze({
    targetHeightMeters: 0.17,
    localOffset: Object.freeze({ x: 0.0, y: -0.013, z: 0.006 }),
    rotation: Object.freeze({ x: Math.PI, y: 0, z: 0 })
  }),
  'child-v1': Object.freeze({
    targetHeightMeters: 0.13,
    localOffset: Object.freeze({ x: 0.0, y: -0.01, z: 0.004 }),
    rotation: Object.freeze({ x: Math.PI, y: 0, z: 0 })
  })
});

export function getRiggedHandAsset() {
  return RIGGED_HAND_ASSET;
}

/**
 * Computes independent wrist attachment transform for `rigged-hand-right-v1`
 * anchored to the character's RightHand bone / wrist point.
 */
export function computeRightHandWristAttachment(templateOrId, rawMorphs = {}, rawAdjustments = {}, { visible = true } = {}) {
  const snap = computeEffectiveAnatomySnapshot(templateOrId, rawMorphs, rawAdjustments);
  const cal = HAND_WRIST_CALIBRATION[snap.templateId] || HAND_WRIST_CALIBRATION['adult-male-v1'];
  const rawH = RIGGED_HAND_ASSET.rawBBox.dimensions[1];
  const handSizeScale = snap.morphs?.arms?.handSize ?? 1.0;
  const armHeightScale = snap.partScales?.arms?.height ?? 1.0;
  const effectiveTargetH = cal.targetHeightMeters * handSizeScale * armHeightScale;
  const uniformScale = Number((effectiveTargetH / rawH).toFixed(6));

  const wrist = snap.arms.right.wrist;
  return {
    assetId: RIGGED_HAND_RIGHT_ASSET_ID,
    templateId: snap.templateId,
    attachmentBone: 'RightHand',
    independentSubRig: true,
    jointCount: RIGGED_HAND_ASSET.jointCount,
    visible: Boolean(visible),
    scale: { x: uniformScale, y: uniformScale, z: uniformScale },
    rotation: { ...cal.rotation },
    localToWristOffset: { ...cal.localOffset },
    worldWristAnchor: { x: wrist.x, y: wrist.y, z: wrist.z },
    targetHeightMeters: Number(effectiveTargetH.toFixed(5)),
    availableAnimation: RIGGED_HAND_ASSET.animations[0].name
  };
}

export function validateHandSubRigAsset(entry = RIGGED_HAND_ASSET) {
  const errors = [];
  if (!entry || entry.id !== RIGGED_HAND_RIGHT_ASSET_ID) errors.push('Invalid asset id');
  if (!entry.independentSubRig || entry.modifiesCore23BoneSkeleton) {
    errors.push('Hand sub-rig must remain independent from core 23-bone skeleton');
  }
  if (entry.meshCount !== 1) errors.push('Expected exactly 1 mesh');
  if (entry.vertexCount !== 16330) errors.push('Expected 16,330 vertices');
  if (entry.triangleCount !== 28994) errors.push('Expected 28,994 triangles');
  if (entry.skinCount !== 1 || entry.jointCount !== 69) errors.push('Expected 1 skin with 69 joints');
  if (entry.textureCount !== 3) errors.push('Expected 3 textures');
  if (!entry.animations?.some((a) => a.name === 'Open/Close' && a.channelCount === 61)) {
    errors.push('Missing Open/Close animation (61 channels)');
  }
  if (entry.license !== 'CC BY-SA 4.0') errors.push('Expected CC BY-SA 4.0 license metadata');
  return { valid: errors.length === 0, errors };
}
