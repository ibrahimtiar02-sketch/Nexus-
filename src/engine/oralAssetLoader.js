// Additional Asset — Three.js Oral GLB Loader & Head-Attached Mounter
// Loads `oral-tongue-v1` (tongue.glb) with geometry/material caching (no duplication),
// preserves original geometry & COLOR_0 vertex colors, attaches under the Head bone
// (or head part group), supports independent visibility, and disposes safely.
import * as THREE from 'three';
import {
  ORAL_TONGUE_ASSET_ID,
  computeTonguePlacement
} from '../domain/oralAnatomy.js';

export const ORAL_TONGUE_GROUP_NAME = 'NEXUS_ORAL_TONGUE_GROUP';

const sharedAssetCache = new Map();

/**
 * Ensures vertex colors (COLOR_0) are preserved on materials when geometry has a `color` attribute
 * and no embedded textures exist (as verified for tongue.glb).
 */
function ensureVertexColorsPreserved(rootObject) {
  rootObject.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.material) return;
    const hasColorAttr = Boolean(obj.geometry.getAttribute?.('color'));
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      if (hasColorAttr && 'vertexColors' in mat) {
        mat.vertexColors = true;
        mat.needsUpdate = true;
      }
    }
  });
}

/**
 * Loads a GLB scene once into sharedAssetCache using a caller-supplied GLTFLoader instance
 * or Three.js GLTFLoader (keeping Expo/Node environments decoupled from bundler specifics).
 */
export async function loadOralGlbCached(assetId, sourceUrl, loader) {
  if (sharedAssetCache.has(assetId)) {
    return sharedAssetCache.get(assetId);
  }
  if (!loader || typeof loader.loadAsync !== 'function') {
    throw new Error(`A valid GLTFLoader instance with loadAsync() is required to load ${assetId}`);
  }
  const gltf = await loader.loadAsync(sourceUrl);
  ensureVertexColorsPreserved(gltf.scene);
  const entry = {
    assetId,
    gltf,
    templateScene: gltf.scene,
    refCount: 0
  };
  sharedAssetCache.set(assetId, entry);
  return entry;
}

/**
 * Creates a lightweight instance sharing cached BufferGeometries (zero geometry duplication)
 * and attaches it to the character's Head bone (preferred) or head part group so it moves
 * naturally with head rotations.
 */
export function mountTongueOnCharacter(characterRoot, cachedEntry, options = {}) {
  const {
    morphs = {},
    adjustments = {},
    visible = true
  } = options;

  const ud = characterRoot?.userData;
  if (!ud?.template || !cachedEntry?.templateScene) {
    return null;
  }

  // Remove any previously mounted tongue instance safely
  unmountTongueFromCharacter(characterRoot);

  const placement = computeTonguePlacement(ud.template, morphs, adjustments, { visible });
  const anchorGroup = new THREE.Group();
  anchorGroup.name = ORAL_TONGUE_GROUP_NAME;
  anchorGroup.visible = placement.visible;
  anchorGroup.userData = {
    assetId: ORAL_TONGUE_ASSET_ID,
    attachmentBone: 'Head',
    isStatic: true,
    hasAnimations: false,
    rigBoneId: 'Head'
  };

  // Clone hierarchy while REUSING BufferGeometry instances (avoids duplicating 99,634 vertices!)
  const modelClone = cachedEntry.templateScene.clone(true);
  modelClone.position.set(
    placement.pivotOffset.x,
    placement.pivotOffset.y,
    placement.pivotOffset.z
  );
  modelClone.scale.set(placement.scale.x, placement.scale.y, placement.scale.z);
  anchorGroup.rotation.set(placement.rotation.x, placement.rotation.y, placement.rotation.z);
  anchorGroup.add(modelClone);

  const headBone = ud.rigData?.boneMap?.Head;
  const headGroup = ud.parts?.head;
  if (headBone) {
    anchorGroup.position.set(
      placement.localToHeadOffset.x,
      placement.localToHeadOffset.y,
      placement.localToHeadOffset.z
    );
    headBone.add(anchorGroup);
  } else if (headGroup) {
    anchorGroup.position.set(
      placement.worldPosition.x,
      placement.worldPosition.y,
      placement.worldPosition.z
    );
    headGroup.add(anchorGroup);
  } else {
    anchorGroup.position.set(
      placement.worldPosition.x,
      placement.worldPosition.y,
      placement.worldPosition.z
    );
    characterRoot.add(anchorGroup);
  }

  cachedEntry.refCount = (cachedEntry.refCount || 0) + 1;
  ud.oralTongue = {
    group: anchorGroup,
    cacheEntry: cachedEntry,
    placement
  };
  return ud.oralTongue;
}

export function updateTonguePlacement(characterRoot, morphs = {}, adjustments = {}) {
  const mounted = characterRoot?.userData?.oralTongue;
  const template = characterRoot?.userData?.template;
  if (!mounted?.group || !template) return false;

  const placement = computeTonguePlacement(template, morphs, adjustments, {
    visible: mounted.group.visible
  });
  const attachedToBone = Boolean(characterRoot.userData?.rigData?.boneMap?.Head && mounted.group.parent === characterRoot.userData.rigData.boneMap.Head);
  const pos = attachedToBone ? placement.localToHeadOffset : placement.worldPosition;
  mounted.group.position.set(pos.x, pos.y, pos.z);
  mounted.group.rotation.set(placement.rotation.x, placement.rotation.y, placement.rotation.z);
  const modelClone = mounted.group.children[0];
  if (modelClone) {
    modelClone.position.set(placement.pivotOffset.x, placement.pivotOffset.y, placement.pivotOffset.z);
    modelClone.scale.set(placement.scale.x, placement.scale.y, placement.scale.z);
  }
  mounted.placement = placement;
  return true;
}

export function setTongueVisibility(characterRoot, visible) {
  const group = characterRoot?.userData?.oralTongue?.group;
  if (!group) return false;
  group.visible = Boolean(visible);
  return true;
}

export function unmountTongueFromCharacter(characterRoot) {
  const ud = characterRoot?.userData;
  const mounted = ud?.oralTongue;
  if (!mounted) return false;

  if (mounted.group?.parent) {
    mounted.group.parent.remove(mounted.group);
  }
  if (mounted.cacheEntry) {
    mounted.cacheEntry.refCount = Math.max(0, (mounted.cacheEntry.refCount || 1) - 1);
  }
  delete ud.oralTongue;
  return true;
}

/**
 * Safely disposes cached GLB geometries, materials, and textures when no active character
 * references the asset (or unconditionally when force=true).
 */
export function disposeOralAssetCache(assetId = null, { force = false } = {}) {
  const ids = assetId ? [assetId] : Array.from(sharedAssetCache.keys());
  let geometriesDisposed = 0;
  let materialsDisposed = 0;
  let texturesDisposed = 0;

  for (const id of ids) {
    const entry = sharedAssetCache.get(id);
    if (!entry) continue;
    if (!force && (entry.refCount || 0) > 0) continue;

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
    sharedAssetCache.delete(id);
  }

  return { geometriesDisposed, materialsDisposed, texturesDisposed };
}
