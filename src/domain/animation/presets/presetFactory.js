// Phase 6B — Motion Preset Factory & Template-Proportional Root Offset Scaling (Pure JS)
import { getCharacterTemplate } from '../../characterTemplates.js';
import { clampBoneRotation } from '../../rigging/jointConstraints.js';
import {
  ANIMATION_SCHEMA_VERSION,
  INTERPOLATION_TYPES,
  createAnimationClip,
  cloneAnimationClip,
  normalizeQuaternion
} from '../index.js';
import { validateAnimationClip } from '../animationValidation.js';

export const REFERENCE_PELVIS_Y = 0.85; // adult-male-v1 pelvis.centerY (meters)

/**
 * Converts Euler angles (XYZ order, radians) to a normalized unit Quaternion.
 * Respects anatomical JOINT_LIMITS for the given boneId.
 */
export function eulerToQuaternion(boneId, euler = {}) {
  const clamped = clampBoneRotation(boneId, euler);
  const c1 = Math.cos(clamped.x * 0.5);
  const c2 = Math.cos(clamped.y * 0.5);
  const c3 = Math.cos(clamped.z * 0.5);
  const s1 = Math.sin(clamped.x * 0.5);
  const s2 = Math.sin(clamped.y * 0.5);
  const s3 = Math.sin(clamped.z * 0.5);

  return normalizeQuaternion({
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3
  });
}

/**
 * Returns the vertical proportion multiplier for a template relative to adult-male-v1.
 */
export function getTemplateHeightScale(templateId = 'adult-male-v1') {
  const tpl = getCharacterTemplate(templateId);
  const pelvisY = tpl?.geometry?.pelvis?.centerY;
  if (!Number.isFinite(pelvisY) || pelvisY <= 0) return 1.0;
  return Number((pelvisY / REFERENCE_PELVIS_Y).toFixed(4));
}

export function scaleRootOffsetForTemplate(rootOffset = [], templateId = 'adult-male-v1') {
  if (!Array.isArray(rootOffset) || rootOffset.length === 0) return [];
  const scale = getTemplateHeightScale(templateId);
  return rootOffset.map((kf) => ({
    time: kf.time,
    interpolation: kf.interpolation || INTERPOLATION_TYPES.SMOOTH,
    offset: {
      x: Number((kf.offset.x * scale).toFixed(4)),
      y: Number((kf.offset.y * scale).toFixed(4)),
      z: Number((kf.offset.z * scale).toFixed(4))
    }
  }));
}

/**
 * Helper to build a bone track from compact [time, {x,y,z}, interpolation] tuples.
 */
export function buildEulerTrack(boneId, keyframes, defaultInterp = INTERPOLATION_TYPES.SMOOTH) {
  return keyframes.map(([time, rot, interp = defaultInterp]) => ({
    time,
    boneId,
    rotation: eulerToQuaternion(boneId, rot),
    interpolation: interp
  }));
}

/**
 * Builds a validated, independent AnimationClip from a preset definition.
 * Optionally scales rootOffset for a target character templateId.
 */
export function buildPresetClip(definition, options = {}) {
  const templateId = options.templateId || 'adult-male-v1';
  const tracks = {};
  for (const [boneId, list] of Object.entries(definition.tracks || {})) {
    tracks[boneId] = list.map((kf) => ({
      time: kf.time,
      boneId: kf.boneId || boneId,
      rotation: { ...kf.rotation },
      interpolation: kf.interpolation,
      easing: kf.easing ?? null
    }));
  }

  const scaledRootOffset = scaleRootOffsetForTemplate(definition.rootOffset || [], templateId);

  const clip = createAnimationClip({
    id: definition.id,
    name: definition.name,
    duration: definition.duration,
    frameRate: definition.frameRate,
    loop: definition.loop,
    tracks,
    rootOffset: scaledRootOffset,
    metadata: {
      ...(definition.metadata || {}),
      description: definition.description,
      category: definition.category,
      templateId,
      heightScale: getTemplateHeightScale(templateId)
    },
    schemaVersion: ANIMATION_SCHEMA_VERSION
  });

  const report = validateAnimationClip(clip);
  if (!report.valid) {
    throw new Error(`Invalid motion preset "${definition.id}": ${report.errors.join(' | ')}`);
  }

  return cloneAnimationClip(clip);
}
