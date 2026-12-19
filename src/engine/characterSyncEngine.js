// Phase 5.8 — Unified Character Geometry, Appearance & Rig Synchronization Engine
// Coordinates morphs, coarse adjustments, appearance (clothing/hair/facial hair/footwear/accessories),
// and the 23-bone skeleton/skinning weights using dirty-checking so rapid slider updates
// never recreate the WebGL renderer, scene, or untouched resources.
import {
  computeEffectiveAnatomySnapshot,
  computeSyncSignatures,
  classifySyncChanges
} from '../domain/characterSync.js';
import {
  applyCharacterMorphs,
  applyBodyAdjustments
} from './createHumanoid.js';
import { applyAppearanceToHumanoid } from './appearanceRenderer.js';
import {
  buildCharacterRig,
  updateCharacterRigForGeometry,
  applyRigPose,
  disposeCharacterRig
} from './riggingEngine.js';

/**
 * Synchronizes a live Three.js characterRoot with the latest morphs, adjustments,
 * appearance, and rig state while doing the minimum necessary work.
 */
export function synchronizeCharacter(
  characterRoot,
  {
    morphs = {},
    adjustments = {},
    appearance = {},
    rig = null,
    isRigActive = false,
    forceAppearance = false,
    forceWeights = false
  } = {}
) {
  const ud = characterRoot?.userData;
  if (!ud?.template || !ud?.nodes) {
    return { synced: false, reason: 'invalid-character-root' };
  }

  const snapshot = computeEffectiveAnatomySnapshot(ud.template, morphs, adjustments);
  const nextSigs = computeSyncSignatures(snapshot, appearance);
  const prevSigs = ud.lastSyncSignatures || null;
  const changes = classifySyncChanges(prevSigs, nextSigs);

  const shouldHaveRig = Boolean(isRigActive || rig?.showSkeleton);
  const hadRig = Boolean(ud.rigData);

  let morphsApplied = false;
  let adjustmentsApplied = false;
  let appearanceResult = null;
  let rigAction = 'none';

  // 1. Apply anatomy morphs when changed
  if (changes.anatomyChanged) {
    applyCharacterMorphs(characterRoot, morphs);
    morphsApplied = true;
  }

  // 2. Apply coarse body-part adjustments when changed
  if (changes.adjustmentsChanged) {
    applyBodyAdjustments(characterRoot, adjustments);
    adjustmentsApplied = true;
  }

  if (morphsApplied || adjustmentsApplied) {
    characterRoot.updateMatrixWorld(true);
  }

  // 3. Synchronize appearance (clothing, hair, facial hair, footwear, accessories)
  if (forceAppearance || changes.needsAppearanceSync) {
    // Restore hidden source meshes briefly if rig is active so appearance group swaps cleanly
    appearanceResult = applyAppearanceToHumanoid(characterRoot, appearance);
    characterRoot.updateMatrixWorld(true);
  }

  // 4. Synchronize 23-bone Skeleton & SkinnedMesh weights
  if (shouldHaveRig) {
    if (!hadRig) {
      buildCharacterRig(characterRoot);
      applyRigPose(characterRoot, rig);
      rigAction = 'built';
    } else if (changes.needsBoneUpdate || changes.needsWeightRebind || forceAppearance || forceWeights) {
      updateCharacterRigForGeometry(characterRoot, {
        updateBones: changes.needsBoneUpdate,
        rebindWeights: Boolean(changes.needsWeightRebind || forceAppearance || forceWeights)
      });
      if (rig) {
        applyRigPose(characterRoot, rig);
      }
      rigAction = changes.needsBoneUpdate ? 'updated-bones-and-weights' : 'updated-weights';
    } else if (rig) {
      applyRigPose(characterRoot, rig);
      rigAction = 'pose-only';
    }
  } else if (hadRig) {
    disposeCharacterRig(characterRoot);
    rigAction = 'disposed';
  }

  ud.lastSyncSignatures = nextSigs;
  ud.lastEffectiveSnapshot = snapshot;

  return {
    synced: true,
    changes,
    morphsApplied,
    adjustmentsApplied,
    appearanceApplied: Boolean(appearanceResult?.applied),
    appearanceDisposed: appearanceResult?.disposed || null,
    rigAction
  };
}
