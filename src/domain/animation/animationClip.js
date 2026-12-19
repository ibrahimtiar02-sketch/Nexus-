// Phase 6A — Animation Clip Model & Pure Evaluation Helpers (Pure JS)
import {
  ANIMATION_SCHEMA_VERSION,
  DEFAULT_FRAME_RATE,
  MIN_FRAME_RATE,
  MAX_FRAME_RATE,
  MIN_CLIP_DURATION
} from './animationConstants.js';
import { isFiniteNumber, cloneQuaternion, cloneVector3 } from './animationTypes.js';
import { createKeyframe, createRootOffsetKeyframe, sortKeyframesByTime } from './animationKeyframe.js';
import { sampleBoneTrack, sampleRootOffsetTrack } from './animationInterpolation.js';

/**
 * Creates a clean, immutable-friendly AnimationClip data record.
 * Never mutates character data, rig.rotations, or morph parameters.
 */
export function createAnimationClip({
  id,
  name,
  duration,
  frameRate = DEFAULT_FRAME_RATE,
  loop = false,
  tracks = {},
  rootOffset = [],
  metadata = {},
  schemaVersion = ANIMATION_SCHEMA_VERSION
} = {}) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('AnimationClip id is required and must be a non-empty string.');
  }
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('AnimationClip name is required and must be a non-empty string.');
  }
  if (!isFiniteNumber(duration) || duration < MIN_CLIP_DURATION) {
    throw new Error(`AnimationClip duration must be a finite number > 0 (received ${duration}).`);
  }
  if (!isFiniteNumber(frameRate) || frameRate < MIN_FRAME_RATE || frameRate > MAX_FRAME_RATE) {
    throw new Error(`AnimationClip frameRate must be between ${MIN_FRAME_RATE} and ${MAX_FRAME_RATE}.`);
  }

  const normalizedTracks = {};
  if (tracks && typeof tracks === 'object' && !Array.isArray(tracks)) {
    for (const [boneId, list] of Object.entries(tracks)) {
      if (!Array.isArray(list)) {
        throw new Error(`Track "${boneId}" must be an array of keyframes.`);
      }
      const created = list.map((kf) => createKeyframe({ ...kf, boneId: kf?.boneId || boneId }));
      normalizedTracks[boneId] = sortKeyframesByTime(created);
    }
  }

  const normalizedRootOffset = Array.isArray(rootOffset)
    ? sortKeyframesByTime(rootOffset.map((kf) => createRootOffsetKeyframe(kf)))
    : [];

  return {
    id: id.trim(),
    name: name.trim(),
    duration,
    frameRate,
    loop: Boolean(loop),
    tracks: normalizedTracks,
    rootOffset: normalizedRootOffset,
    metadata: metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? { ...metadata } : {},
    schemaVersion
  };
}

export function cloneAnimationClip(clip) {
  const tracks = {};
  for (const [boneId, list] of Object.entries(clip.tracks || {})) {
    tracks[boneId] = list.map((kf) => ({
      time: kf.time,
      boneId: kf.boneId,
      rotation: cloneQuaternion(kf.rotation),
      interpolation: kf.interpolation,
      easing: kf.easing ?? null
    }));
  }
  const rootOffset = Array.isArray(clip.rootOffset)
    ? clip.rootOffset.map((kf) => ({
      time: kf.time,
      offset: cloneVector3(kf.offset),
      interpolation: kf.interpolation
    }))
    : [];

  return {
    id: clip.id,
    name: clip.name,
    duration: clip.duration,
    frameRate: clip.frameRate,
    loop: clip.loop,
    tracks,
    rootOffset,
    metadata: clip.metadata ? { ...clip.metadata } : {},
    schemaVersion: clip.schemaVersion
  };
}

/**
 * Pure sampling of a clip at time `t` (no Three.js, no mutation of character/rig state).
 */
export function evaluateAnimationClip(clip, time = 0) {
  const safeDuration = isFiniteNumber(clip?.duration) && clip.duration > 0 ? clip.duration : 1;
  let t = isFiniteNumber(time) ? time : 0;
  if (clip?.loop) {
    t = ((t % safeDuration) + safeDuration) % safeDuration;
  } else {
    t = Math.max(0, Math.min(safeDuration, t));
  }

  const bones = {};
  for (const [boneId, keyframes] of Object.entries(clip?.tracks || {})) {
    bones[boneId] = sampleBoneTrack(keyframes, t);
  }
  const rootOffset = sampleRootOffsetTrack(clip?.rootOffset || [], t);
  return { time: t, bones, rootOffset };
}
