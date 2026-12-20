// Phase 5.9 – Real GLB/glTF Character Loader & Mobile Preview Assembler
// Uses Three.js GLTFLoader + expo-asset + expo-file-system for reliable offline
// loading inside Expo Go & signed Android Release APKs.
// Keeps core 23-bone skeleton, Schema 3.1.0, Animation Schema 1.0.0, and
// Phase 6C (NOT started) strictly intact.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import {
  getTemplateGlbProfile,
  getBodyAssetForTemplate,
  getGlbAsset,
  computeNormalizedGlbTransform
} from '../domain/glbAssetRegistry.js';
import { RIGGED_HAND_RIGHT_ASSET_ID } from '../domain/riggedHandAsset.js';
import { applyGlbClothing } from './glbAppearanceAdapter.js';

export const GLB_CHARACTER_ROOT_NAME = 'NEXUS_GLB_CHARACTER_ROOT';
export const GLB_PART_NAMES = {
  body: 'NEXUS_GLB_BODY',
  head: 'NEXUS_GLB_HEAD',
  ears: 'NEXUS_GLB_EARS',
  eyes: 'NEXUS_GLB_EYES',
  teeth: 'NEXUS_GLB_TEETH',
  tongue: 'NEXUS_GLB_TONGUE',
  leftHand: 'NEXUS_GLB_LEFT_HAND',
  rightHandRigged: 'NEXUS_GLB_RIGHT_HAND_SUBRIG',
  leftFoot: 'NEXUS_GLB_LEFT_FOOT',
  rightFoot: 'NEXUS_GLB_RIGHT_FOOT'
};

// Static Metro require() map so Expo bundles every GLB/glTF into Android APK releases.
const GLB_MODULE_MAP = {
  'body-male-v1': () => require('../../assets/models/athletic-male-base-mesh.glb'),
  'body-female-v1': () => require('../../assets/models/free_female_figure_-_base.glb'),
  'body-child-v1': () => require('../../assets/models/child.glb'),
  'head-base-v1': () => require('../../assets/models/human_head_base_mesh.glb'),
  'ears-v1': () => require('../../assets/models/ears.glb'),
  'teeth-gum-v1': () => require('../../assets/models/human_teeth_and_gum.glb'),
  'eyes-v1': () => require('../../assets/models/eye_glb.glb'),
  'oral-tongue-v1': () => require('../../assets/models/tongue.glb'),
  'hand-base-v1': () => require('../../assets/models/human_hand_base_mesh.glb'),
  'foot-base-v1': () => require('../../assets/models/human_foot_base_mesh.glb')
};

const RIGGED_HAND_MODULES = {
  gltf: () => require('../../assets/models/rigged-hand-right-v1/scene.gltf'),
  bin: () => require('../../assets/models/rigged-hand-right-v1/scene.bin'),
  baseColor: () => require('../../assets/models/rigged-hand-right-v1/textures/lambert1_baseColor.jpeg'),
  metallicRoughness: () => require('../../assets/models/rigged-hand-right-v1/textures/lambert1_metallicRoughness.png'),
  specularF0: () => require('../../assets/models/rigged-hand-right-v1/textures/lambert1_specularf0.png')
};

const gltfCache = new Map();

function base64ToArrayBuffer(base64) {
  const cleaned = String(base64 || '').replace(/\s+/g, '');
  if (typeof atob === 'function') {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(cleaned, 'base64');
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  throw new Error('No base64 decoder available in runtime');
}

async function resolveModuleLocalUri(moduleGetter) {
  const mod = moduleGetter();
  const asset = Asset.fromModule(mod);
  if (!asset.localUri) {
    await asset.downloadAsync();
  }
  return asset.localUri || asset.uri;
}

async function readLocalUriAsArrayBuffer(uri) {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64
  });
  return base64ToArrayBuffer(base64);
}

/**
 * Loads a single GLB asset once via Expo Asset + FileSystem + Three.js GLTFLoader.parse
 * and stores it in gltfCache to prevent duplicate geometry uploads on Android.
 */
export async function loadGlbAssetCached(assetId) {
  if (gltfCache.has(assetId)) {
    return gltfCache.get(assetId);
  }
  const moduleGetter = GLB_MODULE_MAP[assetId];
  if (!moduleGetter) {
    throw new Error(`No bundled module registered for GLB assetId: ${assetId}`);
  }
  const uri = await resolveModuleLocalUri(moduleGetter);
  const arrayBuffer = await readLocalUriAsArrayBuffer(uri);
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(arrayBuffer, '', resolve, reject);
  });
  const entry = {
    assetId,
    gltf,
    scene: gltf.scene,
    animations: gltf.animations || []
  };
  gltfCache.set(assetId, entry);
  return entry;
}

/**
 * Loads the multi-file `rigged-hand-right-v1` (scene.gltf + scene.bin + 3 textures)
 * offline by resolving Metro-bundled local URIs via a Three.js LoadingManager.
 * Preserves the original CC BY-SA 4.0 files completely untouched.
 */
export async function loadRiggedHandBundleCached() {
  if (gltfCache.has(RIGGED_HAND_RIGHT_ASSET_ID)) {
    return gltfCache.get(RIGGED_HAND_RIGHT_ASSET_ID);
  }

  const [gltfUri, binUri, baseColorUri, mrUri, specUri] = await Promise.all([
    resolveModuleLocalUri(RIGGED_HAND_MODULES.gltf),
    resolveModuleLocalUri(RIGGED_HAND_MODULES.bin),
    resolveModuleLocalUri(RIGGED_HAND_MODULES.baseColor),
    resolveModuleLocalUri(RIGGED_HAND_MODULES.metallicRoughness),
    resolveModuleLocalUri(RIGGED_HAND_MODULES.specularF0)
  ]);

  const [gltfJsonStr, binBase64] = await Promise.all([
    FileSystem.readAsStringAsync(gltfUri, { encoding: FileSystem.EncodingType.UTF8 }),
    FileSystem.readAsStringAsync(binUri, { encoding: FileSystem.EncodingType.Base64 })
  ]);
  const gltfJson = JSON.parse(gltfJsonStr);
  if (Array.isArray(gltfJson.buffers) && gltfJson.buffers.length > 0) {
    gltfJson.buffers[0].uri = `data:application/octet-stream;base64,${String(binBase64).replace(/\s+/g, '')}`;
  }

  const urlOverrides = {
    'textures/lambert1_baseColor.jpeg': baseColorUri,
    'textures/lambert1_metallicRoughness.png': mrUri,
    'textures/lambert1_specularf0.png': specUri
  };
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const normalized = String(url || '').replace(/^\.\//, '');
    for (const [key, localUri] of Object.entries(urlOverrides)) {
      if (normalized === key || normalized.endsWith(key)) {
        return localUri;
      }
    }
    return url;
  });

  const loader = new GLTFLoader(manager);
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(JSON.stringify(gltfJson), '', resolve, reject);
  });
  const openCloseClip = (gltf.animations || []).find((c) => c.name === 'Open/Close') || null;
  const entry = {
    assetId: RIGGED_HAND_RIGHT_ASSET_ID,
    gltf,
    scene: gltf.scene,
    animations: gltf.animations || [],
    openCloseClip
  };
  gltfCache.set(RIGGED_HAND_RIGHT_ASSET_ID, entry);
  return entry;
}

function normalizeAndGroundObject(obj, targetHeight, rotationFix = [0, 0, 0]) {
  const wrapper = new THREE.Group();
  const clone = obj.clone(true);
  clone.rotation.set(rotationFix[0], rotationFix[1], rotationFix[2]);
  wrapper.add(clone);
  wrapper.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.0001 ? targetHeight / size.y : 1;
  clone.scale.multiplyScalar(scale);
  wrapper.updateMatrixWorld(true);

  const groundedBox = new THREE.Box3().setFromObject(wrapper);
  const groundedCenter = new THREE.Vector3();
  groundedBox.getCenter(groundedCenter);

  clone.position.x -= groundedCenter.x;
  clone.position.z -= groundedCenter.z;
  clone.position.y -= groundedBox.min.y;
  wrapper.updateMatrixWorld(true);
  return wrapper;
}

function enableVertexColorsIfPresent(object3D) {
  object3D.traverse((child) => {
    if (!child.isMesh) return;
    if (child.geometry?.attributes?.color && child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && m.vertexColors !== true) {
          m.vertexColors = true;
          m.needsUpdate = true;
        }
      }
    }
  });
}

function tagSelectable(object3D, partName) {
  object3D.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = {
        ...child.userData,
        selectable: true,
        partName,
        isGlbAsset: true
      };
    }
  });
}

/**
 * Applies Phase 4 skin tone / roughness / metalness appearance updates directly
 * to loaded GLB body & anatomical materials.
 */
export function applyGlbAppearance(glbRoot, appearance = {}) {
  if (!glbRoot) return;
  const skinColorHex = appearance?.skin?.color || appearance?.skinTone || '#D8B298';
  const roughness = typeof appearance?.skin?.roughness === 'number' ? appearance.skin.roughness : 0.62;
  const metalness = typeof appearance?.skin?.metalness === 'number' ? appearance.skin.metalness : 0.04;
  const tint = new THREE.Color(skinColorHex);

  const body = glbRoot.getObjectByName(GLB_PART_NAMES.body);
  if (!body) return;
  body.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of mats) {
      if (!m || !m.color) continue;
      // Preserve embedded texture detail while gently tinting toward selected skin tone
      if (m.map) {
        m.color.copy(tint).lerp(new THREE.Color('#FFFFFF'), 0.45);
      } else {
        m.color.copy(tint);
      }
      if (typeof m.roughness === 'number') m.roughness = roughness;
      if (typeof m.metalness === 'number') m.metalness = metalness;
      m.needsUpdate = true;
    }
  });
}

/**
 * Evaluates the embedded 'Open/Close' clip directly on the 69-joint hand sub-rig
 * bones at normalized amount ∈ [0, 1] (0 = Open, 1 = Closed), WITHOUT starting
 * Phase 6C's global Animation Runtime or mixer.
 */
export function applyRightHandOpenClosePose(glbRoot, normalizedAmount = 0) {
  const handContainer = glbRoot?.getObjectByName(GLB_PART_NAMES.rightHandRigged);
  const clip = glbRoot?.userData?.riggedHandClip;
  if (!handContainer || !clip || !Array.isArray(clip.tracks)) return false;

  const tClamped = Math.max(0, Math.min(1, Number(normalizedAmount) || 0));
  const duration = clip.duration || 1;
  const sampleTime = tClamped * duration;

  const nodeMap = new Map();
  handContainer.traverse((obj) => {
    if (obj.name) nodeMap.set(obj.name, obj);
  });

  let applied = 0;
  for (const track of clip.tracks) {
    const dotIdx = track.name.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const nodeName = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);
    const target = nodeMap.get(nodeName);
    if (!target) continue;

    const times = track.times;
    const values = track.values;
    if (!times || times.length === 0) continue;

    const stride = track.getValueSize ? track.getValueSize() : (prop === 'quaternion' ? 4 : 3);
    let idx0 = 0;
    let idx1 = times.length - 1;
    for (let i = 0; i < times.length - 1; i += 1) {
      if (sampleTime >= times[i] && sampleTime <= times[i + 1]) {
        idx0 = i;
        idx1 = i + 1;
        break;
      }
    }
    const span = times[idx1] - times[idx0];
    const alpha = span > 0.00001 ? Math.max(0, Math.min(1, (sampleTime - times[idx0]) / span)) : 0;

    if (prop === 'quaternion' && stride === 4) {
      const q0 = new THREE.Quaternion().fromArray(values, idx0 * 4);
      const q1 = new THREE.Quaternion().fromArray(values, idx1 * 4);
      q0.slerp(q1, alpha);
      target.quaternion.copy(q0);
      applied += 1;
    } else if (prop === 'position' && stride === 3) {
      target.position.set(
        values[idx0 * 3] + (values[idx1 * 3] - values[idx0 * 3]) * alpha,
        values[idx0 * 3 + 1] + (values[idx1 * 3 + 1] - values[idx0 * 3 + 1]) * alpha,
        values[idx0 * 3 + 2] + (values[idx1 * 3 + 2] - values[idx0 * 3 + 2]) * alpha
      );
      applied += 1;
    } else if (prop === 'scale' && stride === 3) {
      target.scale.set(
        values[idx0 * 3] + (values[idx1 * 3] - values[idx0 * 3]) * alpha,
        values[idx0 * 3 + 1] + (values[idx1 * 3 + 1] - values[idx0 * 3 + 1]) * alpha,
        values[idx0 * 3 + 2] + (values[idx1 * 3 + 2] - values[idx0 * 3 + 2]) * alpha
      );
      applied += 1;
    }
  }
  return applied > 0;
}

/**
 * Builds the complete real GLB character assembly for the active template.
 * Returns { root, loadedParts, failedParts, warnings }.
 */
export async function buildGlbCharacter(templateId = 'adult-male-v1', options = {}) {
  const {
    appearance = {},
    showTongue = false,
    showEyes = false,
    showTeeth = false,
    handCloseAmount = 0,
    onProgress
  } = options;

  const profile = getTemplateGlbProfile(templateId);
  const bodyAsset = getBodyAssetForTemplate(templateId);
  const normTransform = computeNormalizedGlbTransform(bodyAsset, profile.targetHeight);

  const root = new THREE.Group();
  root.name = GLB_CHARACTER_ROOT_NAME;
  root.userData = {
    isGlbCharacter: true,
    templateId,
    bodyAssetId: bodyAsset.id,
    targetHeight: normTransform.targetHeight,
    independentRightHandSubRig: false,
    riggedHandClip: null
  };

  const loadedParts = [];
  const failedParts = [];
  const warnings = [];

  // 1. Load & normalize primary template body
  onProgress?.('body');
  const bodyEntry = await loadGlbAssetCached(bodyAsset.id);
  const bodyGroup = normalizeAndGroundObject(bodyEntry.scene, normTransform.targetHeight, normTransform.rotation);
  bodyGroup.name = GLB_PART_NAMES.body;
  tagSelectable(bodyGroup, 'torso');
  bodyGroup.traverse((c) => { if (c.isMesh) c.userData.isGlbBody = true; });
  root.add(bodyGroup);
  loadedParts.push(bodyAsset.id);

  // 2. Attach lightweight facial parts (ears, teeth) without failing whole body if one fails
  try {
    onProgress?.('ears');
    const earsEntry = await loadGlbAssetCached('ears-v1');
    const ears = earsEntry.scene.clone(true);
    ears.name = GLB_PART_NAMES.ears;
    ears.position.set(...profile.earOffset);
    ears.scale.setScalar(profile.earScale);
    tagSelectable(ears, 'head');
    root.add(ears);
    loadedParts.push('ears-v1');
  } catch (err) {
    failedParts.push({ id: 'ears-v1', reason: err?.message || 'load failed' });
  }

  if (showTeeth) {
    try {
      onProgress?.('teeth');
      const teethEntry = await loadGlbAssetCached('teeth-gum-v1');
      const teeth = teethEntry.scene.clone(true);
      teeth.name = GLB_PART_NAMES.teeth;
      teeth.position.set(...profile.mouthCenter);
      teeth.scale.setScalar(profile.teethScale);
      tagSelectable(teeth, 'head');
      root.add(teeth);
      loadedParts.push('teeth-gum-v1');
    } catch (err) {
      failedParts.push({ id: 'teeth-gum-v1', reason: err?.message || 'load failed' });
    }
  }

  // 3. Optional lazy high-poly tongue (`tongue.glb`) inside mouth
  if (showTongue) {
    try {
      onProgress?.('tongue');
      const tongueEntry = await loadGlbAssetCached('oral-tongue-v1');
      const tongue = tongueEntry.scene.clone(true);
      tongue.name = GLB_PART_NAMES.tongue;
      enableVertexColorsIfPresent(tongue);
      tongue.position.set(profile.mouthCenter[0], profile.mouthCenter[1] - 0.008, profile.mouthCenter[2] - 0.004);
      tongue.scale.setScalar(profile.tongueScale);
      tagSelectable(tongue, 'head');
      root.add(tongue);
      loadedParts.push('oral-tongue-v1');
    } catch (err) {
      failedParts.push({ id: 'oral-tongue-v1', reason: err?.message || 'load failed' });
    }
  }

  // 4. Optional lazy high-texture eyes (`eye_glb.glb`, 16.87 MB)
  if (showEyes) {
    try {
      onProgress?.('eyes');
      const eyeEntry = await loadGlbAssetCached('eyes-v1');
      const eyeGroup = new THREE.Group();
      eyeGroup.name = GLB_PART_NAMES.eyes;
      const leftEye = eyeEntry.scene.clone(true);
      leftEye.position.set(profile.eyeSpreadX, profile.eyeCenterY, profile.eyeZ);
      leftEye.scale.setScalar(profile.eyeScale);
      const rightEye = eyeEntry.scene.clone(true);
      rightEye.position.set(-profile.eyeSpreadX, profile.eyeCenterY, profile.eyeZ);
      rightEye.scale.setScalar(profile.eyeScale);
      eyeGroup.add(leftEye, rightEye);
      tagSelectable(eyeGroup, 'head');
      root.add(eyeGroup);
      loadedParts.push('eyes-v1');
    } catch (err) {
      failedParts.push({ id: 'eyes-v1', reason: err?.message || 'load failed' });
    }
  } else {
    const eyesMeta = getGlbAsset('eyes-v1');
    if (eyesMeta?.mobileWarning) warnings.push(eyesMeta.mobileWarning);
  }

  // 5. Independent 69-joint rigged right hand attached to right wrist anchor
  try {
    onProgress?.('rightHand');
    const handEntry = await loadRiggedHandBundleCached();
    const handAnchor = new THREE.Group();
    handAnchor.name = GLB_PART_NAMES.rightHandRigged;
    handAnchor.userData = {
      assetId: RIGGED_HAND_RIGHT_ASSET_ID,
      independentSubRig: true,
      joints: 69
    };
    const handClone = handEntry.scene.clone(true);
    handClone.scale.setScalar(profile.handScale);
    handAnchor.position.set(...profile.rightWristAnchor);
    handAnchor.add(handClone);
    tagSelectable(handAnchor, 'rightArm');
    handAnchor.traverse((c) => { if (c.isMesh) c.userData.isRiggedHandPart = true; });
    root.add(handAnchor);

    root.userData.independentRightHandSubRig = true;
    root.userData.riggedHandClip = handEntry.openCloseClip;
    if (handEntry.openCloseClip) {
      applyRightHandOpenClosePose(root, handCloseAmount);
    }
    loadedParts.push(RIGGED_HAND_RIGHT_ASSET_ID);
  } catch (err) {
    failedParts.push({ id: RIGGED_HAND_RIGHT_ASSET_ID, reason: err?.message || 'load failed' });
  }

  applyGlbAppearance(root, appearance);
  applyGlbClothing(root, appearance, { templateId, targetHeight: normTransform.targetHeight });
  return { root, loadedParts, failedParts, warnings };
}

export function disposeGlbCharacterTree(glbRoot) {
  if (!glbRoot) return;
  if (glbRoot.parent) glbRoot.parent.remove(glbRoot);
  // Cloned instances share cached geometry/material references, so do not dispose cached buffers here.
}

export function disposeGlbAssetCache() {
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();

  for (const entry of gltfCache.values()) {
    entry?.scene?.traverse((obj) => {
      if (obj.geometry && !geos.has(obj.geometry)) {
        geos.add(obj.geometry);
        obj.geometry.dispose?.();
      }
      const list = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of list) {
        if (!m || mats.has(m)) continue;
        mats.add(m);
        for (const v of Object.values(m)) {
          if (v && v.isTexture && !texs.has(v)) {
            texs.add(v);
            v.dispose?.();
          }
        }
        m.dispose?.();
      }
    });
  }
  gltfCache.clear();
  return {
    geometriesDisposed: geos.size,
    materialsDisposed: mats.size,
    texturesDisposed: texs.size
  };
}
