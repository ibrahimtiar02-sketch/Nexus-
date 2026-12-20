// Phase 5.9 – Real GLB Character Asset Registry (Pure JS, zero Three.js/React imports)
// Verified directly from binary glTF v2 headers & bounding boxes of files in assets/models/.
// Keeps CHARACTER_SCHEMA_VERSION = '3.1.0', ANIMATION_SCHEMA_VERSION = '1.0.0',
// 44 anatomy morph parameters, 23 core skeleton bones, and 10 Motion Presets unchanged.

export const GLB_ASSET_REGISTRY_VERSION = '1.0.0';

export const TEMPLATE_TARGET_HEIGHTS = {
  'adult-male-v1': 1.82,
  'adult-female-v1': 1.68,
  'child-v1': 1.22
};

export const GLB_ASSETS = {
  'body-male-v1': {
    id: 'body-male-v1',
    role: 'body',
    templateId: 'adult-male-v1',
    filename: 'athletic-male-base-mesh.glb',
    repoPath: 'assets/models/athletic-male-base-mesh.glb',
    sizeBytes: 1297536,
    sha256: 'b2e95bc79d789e3c24f334d3cde9acc9ce8e43320ee5d53d1fa4b93a4f54ef1d',
    meshes: 1,
    vertices: 12228,
    triangles: 18900,
    materials: 1,
    textures: 3,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [1.1287, 1.8995, 0.3494],
    sourceMin: [-0.5646, -0.9483, -0.1746],
    sourceMax: [0.5642, 0.9512, 0.1749],
    rotationFix: [0, 0, 0],
    targetHeight: 1.82,
    supportsAnatomyMorphs: false,
    morphAdapterNote: 'Static GLB mesh (0 morph targets, 0 skin). Requires Geometry Adapter / blendshapes for direct 44-parameter vertex deformation.',
    status: 'integrated'
  },
  'body-female-v1': {
    id: 'body-female-v1',
    role: 'body',
    templateId: 'adult-female-v1',
    filename: 'free_female_figure_-_base.glb',
    repoPath: 'assets/models/free_female_figure_-_base.glb',
    sizeBytes: 977312,
    sha256: 'ca1a9ed95cf0f51eedc25d25647be62e4c140d5fc5a295370b80e72399ca1f00',
    meshes: 7,
    vertices: 18011,
    triangles: 32736,
    materials: 7,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Z',
    sourceDimensions: [1263.2456, 286.439, 1791.6172],
    sourceMin: [-631.6223, -152.3652, 8.3802],
    sourceMax: [631.6234, 134.0738, 1799.9974],
    rotationFix: [-Math.PI / 2, 0, 0],
    targetHeight: 1.68,
    supportsAnatomyMorphs: false,
    morphAdapterNote: 'Static Z-up millimeter GLB (0 morph targets, 0 skin). Normalized to Y-up meters; requires Geometry Adapter for direct 44-parameter morphing.',
    status: 'integrated'
  },
  'body-child-v1': {
    id: 'body-child-v1',
    role: 'body',
    templateId: 'child-v1',
    filename: 'child.glb',
    repoPath: 'assets/models/child.glb',
    sizeBytes: 517152,
    sha256: '42bb1684d20195e5d9e9b5a692e87b5afbc6d5f003129493743d1bcb10131d38',
    meshes: 1,
    vertices: 10752,
    triangles: 14182,
    materials: 1,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [1107.3833, 1432.1998, 223.113],
    sourceMin: [-553.6917, -716.0999, -111.5565],
    sourceMax: [553.6917, 716.0999, 111.5565],
    rotationFix: [0, 0, 0],
    targetHeight: 1.22,
    supportsAnatomyMorphs: false,
    morphAdapterNote: 'Static millimeter GLB (0 morph targets, 0 skin). Normalized to Y-up 1.22m; requires Geometry Adapter for direct 44-parameter morphing.',
    status: 'integrated'
  },
  'head-base-v1': {
    id: 'head-base-v1',
    role: 'head',
    filename: 'human_head_base_mesh.glb',
    repoPath: 'assets/models/human_head_base_mesh.glb',
    sizeBytes: 139788,
    sha256: '3afd8971483424de62384c091376ded469c42dbababd3f10fd724231df1e3d9c',
    meshes: 2,
    vertices: 2975,
    triangles: 3442,
    materials: 2,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [5.7001, 6.6449, 9.5489],
    supportsAnatomyMorphs: false,
    status: 'integrated'
  },
  'ears-v1': {
    id: 'ears-v1',
    role: 'ears',
    filename: 'ears.glb',
    repoPath: 'assets/models/ears.glb',
    sizeBytes: 21704,
    sha256: '64279b957d50f9eb650ec4ea40b5a4266d791eac5f0106e85c701b2ac9476a22',
    meshes: 1,
    vertices: 368,
    triangles: 527,
    materials: 1,
    textures: 1,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [10.4163, 3.5316, 2.7191],
    supportsAnatomyMorphs: false,
    status: 'integrated'
  },
  'teeth-gum-v1': {
    id: 'teeth-gum-v1',
    role: 'teeth',
    filename: 'human_teeth_and_gum.glb',
    repoPath: 'assets/models/human_teeth_and_gum.glb',
    sizeBytes: 7967304,
    sha256: 'ecaa823aeda70ceb7705db10aaa4c544501bd8334fc532242e6bc0abcf878fc9',
    meshes: 1,
    vertices: 4813,
    triangles: 9018,
    materials: 1,
    textures: 3,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [1.2185, 1.7134, 1.1831],
    supportsAnatomyMorphs: false,
    status: 'integrated'
  },
  'eyes-v1': {
    id: 'eyes-v1',
    role: 'eyes',
    filename: 'eye_glb.glb',
    repoPath: 'assets/models/eye_glb.glb',
    sizeBytes: 16867148,
    sha256: 'b619a6093194cfd34cd3abe7ee9be79038cdd46ed94646fc64462057d08f6eb3',
    meshes: 4,
    vertices: 1059,
    triangles: 1944,
    materials: 4,
    textures: 15,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [1.8984, 2.0127, 1.8984],
    supportsAnatomyMorphs: false,
    mobileWarning: '16.87 MB with 15 textures & KHR_materials_transmission; loaded lazily on demand to avoid OOM on low-RAM Android devices.',
    status: 'integrated-lazy'
  },
  'oral-tongue-v1': {
    id: 'oral-tongue-v1',
    role: 'tongue',
    filename: 'tongue.glb',
    repoPath: 'assets/models/tongue.glb',
    sizeBytes: 6347424,
    sha256: '4fa7d5564534ca5c87c14643cc0dca3022a2d7e2043571d097024354040a5383',
    meshes: 2,
    vertices: 99634,
    triangles: 196608,
    materials: 1,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    hasVertexColors: true,
    sourceDimensions: [73.3165, 94.0835, 32.1219],
    supportsAnatomyMorphs: false,
    mobileWarning: 'Static high-poly mesh (99,634 verts, 0 skins, 0 animations). Toggleable in preview; NO tongue animation claimed.',
    status: 'integrated-lazy'
  },
  'hand-base-v1': {
    id: 'hand-base-v1',
    role: 'hand-static',
    filename: 'human_hand_base_mesh.glb',
    repoPath: 'assets/models/human_hand_base_mesh.glb',
    sizeBytes: 58660,
    sha256: 'f9073c6223c6e8ffc37768d31a7d4cc5ca7b31a1f5de8162b839f6bd2a88a251',
    meshes: 1,
    vertices: 1029,
    triangles: 1950,
    materials: 1,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [0.817, 0.3345, 1.4703],
    supportsAnatomyMorphs: false,
    status: 'integrated'
  },
  'foot-base-v1': {
    id: 'foot-base-v1',
    role: 'foot-static',
    filename: 'human_foot_base_mesh.glb',
    repoPath: 'assets/models/human_foot_base_mesh.glb',
    sizeBytes: 47656,
    sha256: '181ab6aab258aa539d69cb62209a653005ecac405e42aed6e7d2678fbd72da13',
    meshes: 1,
    vertices: 822,
    triangles: 1586,
    materials: 1,
    textures: 0,
    skins: 0,
    joints: 0,
    animations: [],
    upAxis: 'Y',
    sourceDimensions: [0.4058, 0.9583, 0.746],
    supportsAnatomyMorphs: false,
    status: 'integrated'
  },
  'rigged-hand-right-v1': {
    id: 'rigged-hand-right-v1',
    role: 'hand-rigged',
    filename: 'scene.gltf',
    repoPath: 'assets/models/rigged-hand-right-v1/scene.gltf',
    meshes: 1,
    vertices: 16330,
    triangles: 28994,
    materials: 1,
    textures: 3,
    skins: 1,
    joints: 69,
    animations: ['Open/Close'],
    license: 'CC BY-SA 4.0',
    author: 'Elena FF',
    sourcePlatform: 'Sketchfab',
    supportsAnatomyMorphs: false,
    independentSubRig: true,
    status: 'integrated'
  }
};

export const EXCLUDED_UPLOADED_ASSETS = [
  {
    filename: 'anatomy_study.glb',
    sizeBytes: 4779168,
    reason: 'Reference anatomical study model (not a character template or modular facial part).'
  },
  {
    filename: 'cool_bundle_free_fire.glb',
    sizeBytes: 1305576,
    reason: 'Third-party game outfit bundle (Z-up, 0.87m, unrigged to NEXUS 23-bone skeleton).'
  },
  {
    filename: 'free_fire_tatto_bundle.glb',
    sizeBytes: 830804,
    reason: 'Third-party game outfit bundle (Z-up, 0.88m, unrigged to NEXUS 23-bone skeleton).'
  },
  {
    filename: 'athletic-male-base-mesh-obj.zip',
    sizeBytes: 1100000,
    reason: 'Duplicate OBJ archive of athletic-male-base-mesh.glb already integrated.'
  }
];

export const TEMPLATE_GLB_PROFILES = {
  'adult-male-v1': {
    bodyAssetId: 'body-male-v1',
    targetHeight: 1.82,
    headAnchor: [0, 1.62, 0.0],
    headScale: 0.025,
    earOffset: [0, 1.64, -0.02],
    earScale: 0.017,
    eyeCenterY: 1.655,
    eyeSpreadX: 0.032,
    eyeZ: 0.088,
    eyeScale: 0.013,
    mouthCenter: [0, 1.568, 0.072],
    teethScale: 0.034,
    tongueScale: 0.00052,
    rightWristAnchor: [-0.52, 0.92, 0.01],
    leftWristAnchor: [0.52, 0.92, 0.01],
    handScale: 0.125,
    footOffsetX: 0.095,
    footScale: 0.25
  },
  'adult-female-v1': {
    bodyAssetId: 'body-female-v1',
    targetHeight: 1.68,
    headAnchor: [0, 1.495, 0.0],
    headScale: 0.023,
    earOffset: [0, 1.51, -0.018],
    earScale: 0.0155,
    eyeCenterY: 1.528,
    eyeSpreadX: 0.029,
    eyeZ: 0.081,
    eyeScale: 0.012,
    mouthCenter: [0, 1.448, 0.066],
    teethScale: 0.031,
    tongueScale: 0.00048,
    rightWristAnchor: [-0.47, 0.86, 0.008],
    leftWristAnchor: [0.47, 0.86, 0.008],
    handScale: 0.112,
    footOffsetX: 0.085,
    footScale: 0.225
  },
  'child-v1': {
    bodyAssetId: 'body-child-v1',
    targetHeight: 1.22,
    headAnchor: [0, 1.04, 0.0],
    headScale: 0.021,
    earOffset: [0, 1.055, -0.015],
    earScale: 0.014,
    eyeCenterY: 1.072,
    eyeSpreadX: 0.027,
    eyeZ: 0.074,
    eyeScale: 0.011,
    mouthCenter: [0, 1.005, 0.058],
    teethScale: 0.026,
    tongueScale: 0.00038,
    rightWristAnchor: [-0.36, 0.62, 0.006],
    leftWristAnchor: [0.36, 0.62, 0.006],
    handScale: 0.085,
    footOffsetX: 0.072,
    footScale: 0.175
  }
};

export function getGlbAsset(assetId) {
  return GLB_ASSETS[assetId] || null;
}

export function getTemplateGlbProfile(templateId) {
  return TEMPLATE_GLB_PROFILES[templateId] || TEMPLATE_GLB_PROFILES['adult-male-v1'];
}

export function getBodyAssetForTemplate(templateId) {
  const profile = getTemplateGlbProfile(templateId);
  return GLB_ASSETS[profile.bodyAssetId] || GLB_ASSETS['body-male-v1'];
}

export function listIntegratedGlbAssets() {
  return Object.values(GLB_ASSETS);
}

export function computeNormalizedGlbTransform(asset, targetHeightOverride = null) {
  if (!asset || !Array.isArray(asset.sourceDimensions)) {
    return { scale: 1, rotation: [0, 0, 0], targetHeight: 1 };
  }
  const targetHeight = targetHeightOverride ?? asset.targetHeight ?? 1.82;
  const heightAxisIndex = asset.upAxis === 'Z' ? 2 : 1;
  const rawHeight = Math.max(0.0001, asset.sourceDimensions[heightAxisIndex]);
  return {
    scale: targetHeight / rawHeight,
    rotation: asset.rotationFix ? [...asset.rotationFix] : [0, 0, 0],
    targetHeight
  };
}

export function validateGlbAssetRegistry() {
  const errors = [];
  const requiredTemplates = ['adult-male-v1', 'adult-female-v1', 'child-v1'];
  for (const tid of requiredTemplates) {
    const profile = TEMPLATE_GLB_PROFILES[tid];
    if (!profile) {
      errors.push(`Missing template GLB profile: ${tid}`);
      continue;
    }
    const bodyAsset = GLB_ASSETS[profile.bodyAssetId];
    if (!bodyAsset) errors.push(`Template ${tid} points to unknown bodyAssetId: ${profile.bodyAssetId}`);
  }
  for (const [id, asset] of Object.entries(GLB_ASSETS)) {
    if (asset.id !== id) errors.push(`Asset key mismatch: ${id} vs ${asset.id}`);
    if (!asset.repoPath || !asset.filename) errors.push(`Asset ${id} missing repoPath or filename`);
    if (asset.vertices <= 0 || asset.triangles <= 0) errors.push(`Asset ${id} has invalid geometry counts`);
  }
  return { valid: errors.length === 0, errors };
}
