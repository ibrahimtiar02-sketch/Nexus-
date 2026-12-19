// Independent Three.js Loader & Wrist Mounter for `rigged-hand-right-v1`
// Preserves original 69-joint hierarchy, skinning weights, materials, 3 textures,
// and exposes the embedded 'Open/Close' AnimationClip WITHOUT starting any
// Animation Runtime or Phase 6C playback mixer.
import * as THREE from 'three';
import {
  RIGGED_HAND_RIGHT_ASSET_ID,
  computeRightHandWristAttachment
} from '../domain/riggedHandAsset.js';

export const RIGGED_HAND_GROUP_NAME = 'NEXUS_RIGHT_HAND_SUBRIG_GROUP';

const handAssetCache = new Map();

export async function loadRiggedHandCached(sourceUrl, loader) {
  if (handAssetCache.has(RIGGED_HAND_RIGHT_ASSET_ID)) {
    return handAssetCache.get(RIGGED_HAND_RIGHT_ASSET_ID);
  }
  if (!loader || typeof loader.loadAsync !== 'function') {
    throw new Error('A valid GLTFLoader instance with loadAsync() is required');
  }
  const gltf = await loader.loadAsync(sourceUrl);
  const openCloseClip = (gltf.animations || []).find((c) => c.name === 'Open/Close') || null;
  const entry = {
    assetId: RIGGED_HAND_RIGHT_ASSET_ID,
    gltf,
    templateScene: gltf.scene,
    openCloseClip,
    refCount: 0
  };
  handAssetCache.set(RIGGED_HAND_RIGHT_ASSET_ID, entry);
  return entry;
}

/**
 * Mounts the independent 69-joint hand sub-rig onto the character's RightHand bone
 * (preferred) so it moves with the arm while keeping its sub-rig completely separate
 * from the core 23-bone skeleton.
 */
export function mountRiggedHandOnWrist(characterRoot, cachedEntry, options = {}) {
  const { morphs = {}, adjustments = {}, visible = true } = options;
  const ud = characterRoot?.userData;
  if (!ud?.template || !cachedEntry?.templateScene) return null;

  unmountRiggedHandFromCharacter(characterRoot);

  const attachment = computeRightHandWristAttachment(ud.template, morphs, adjustments, { visible });
  const wristAnchor = new THREE.Group();
  wristAnchor.name = RIGGED_HAND_GROUP_NAME;
  wristAnchor.visible = attachment.visible;
  wristAnchor.userData = {
    assetId: RIGGED_HAND_RIGHT_ASSET_ID,
    independentSubRig: true,
    attachmentBone: 'RightHand',
    availableAnimation: attachment.availableAnimation
  };

  // Preserve original hierarchy, skin, joints & materials without merging into core 23-bone skeleton
  const handClone = cachedEntry.templateScene.clone(true);
  handClone.scale.set(attachment.scale.x, attachment.scale.y, attachment.scale.z);
  handClone.rotation.set(attachment.rotation.x, attachment.rotation.y, attachment.rotation.z);
  wristAnchor.add(handClone);

  const rightHandBone = ud.rigData?.boneMap?.RightHand;
  if (rightHandBone) {
    wristAnchor.position.set(
      attachment.localToWristOffset.x,
      attachment.localToWristOffset.y,
      attachment.localToWristOffset.z
    );
    rightHandBone.add(wristAnchor);
  } else {
    wristAnchor.position.set(
      attachment.worldWristAnchor.x + attachment.localToWristOffset.x,
      attachment.worldWristAnchor.y + attachment.localToWristOffset.y,
      attachment.worldWristAnchor.z + attachment.localToWristOffset.z
    );
    characterRoot.add(wristAnchor);
  }

  cachedEntry.refCount = (cachedEntry.refCount || 0) + 1;
  ud.rightHandSubRig = {
    group: wristAnchor,
    cacheEntry: cachedEntry,
    openCloseClip: cachedEntry.openCloseClip, // exposed independently; no runtime playback loop started
    attachment
  };
  return ud.rightHandSubRig;
}

export function setRiggedHandVisibility(characterRoot, visible) {
  const group = characterRoot?.userData?.rightHandSubRig?.group;
  if (!group) return false;
  group.visible = Boolean(visible);
  return true;
}

export function unmountRiggedHandFromCharacter(characterRoot) {
  const ud = characterRoot?.userData;
  const mounted = ud?.rightHandSubRig;
  if (!mounted) return false;

  if (mounted.group?.parent) {
    mounted.group.parent.remove(mounted.group);
  }
  if (mounted.cacheEntry) {
    mounted.cacheEntry.refCount = Math.max(0, (mounted.cacheEntry.refCount || 1) - 1);
  }
  delete ud.rightHandSubRig;
  return true;
}

export function disposeRiggedHandCache({ force = false } = {}) {
  const entry = handAssetCache.get(RIGGED_HAND_RIGHT_ASSET_ID);
  if (!entry) return { geometriesDisposed: 0, materialsDisposed: 0, texturesDisposed: 0 };
  if (!force && (entry.refCount || 0) > 0) {
    return { geometriesDisposed: 0, materialsDisposed: 0, texturesDisposed: 0 };
  }

  let geometriesDisposed = 0;
  let materialsDisposed = 0;
  let texturesDisposed = 0;
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();

  entry.templateScene?.traverse((obj) => {
    if (obj.geometry && !geos.has(obj.geometry)) {
      geos.add(obj.geometry);
      obj.geometry.dispose?.();
      geometriesDisposed += 1;
    }
    const list = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of list) {
      if (!m || mats.has(m)) continue;
      mats.add(m);
      for (const v of Object.values(m)) {
        if (v && v.isTexture && !texs.has(v)) {
          texs.add(v);
          v.dispose?.();
          texturesDisposed += 1;
        }
      }
      m.dispose?.();
      materialsDisposed += 1;
    }
  });

  handAssetCache.delete(RIGGED_HAND_RIGHT_ASSET_ID);
  return { geometriesDisposed, materialsDisposed, texturesDisposed };
}
