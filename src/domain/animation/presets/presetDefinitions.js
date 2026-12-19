// Phase 6B — 10 Core Humanoid Motion Preset Definitions (Pure JS, real 23-bone IDs)
import { ANIMATION_SCHEMA_VERSION, INTERPOLATION_TYPES } from '../animationConstants.js';
import { buildEulerTrack } from './presetFactory.js';

const { LINEAR, SMOOTH } = INTERPOLATION_TYPES;

function freezeDeep(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const val of Object.values(obj)) {
    freezeDeep(val);
  }
  return obj;
}

const RAW_PRESETS = [
  // 1. IDLE — breathing + relaxed stance + subtle weight shift
  {
    id: 'motion.idle',
    name: 'Idle',
    description: 'Relaxed standing pose with gentle breathing and subtle torso/head sway.',
    category: 'idle',
    duration: 4.0,
    frameRate: 30,
    loop: true,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'وقوف طبيعي', arDescription: 'وقوف مريح مع تنفس خفيف واهتزازات طبيعية بسيطة.' },
    tracks: {
      Pelvis: buildEulerTrack('Pelvis', [
        [0.0, { x: 0.0, y: 0.0, z: 0.01 }],
        [2.0, { x: 0.01, y: 0.02, z: -0.01 }],
        [4.0, { x: 0.0, y: 0.0, z: 0.01 }]
      ], SMOOTH),
      Spine: buildEulerTrack('Spine', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [2.0, { x: -0.03, y: 0.0, z: 0.0 }],
        [4.0, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Chest: buildEulerTrack('Chest', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.8, { x: -0.05, y: 0.0, z: 0.0 }],
        [4.0, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Head: buildEulerTrack('Head', [
        [0.0, { x: 0.0, y: 0.02, z: 0.0 }],
        [2.2, { x: 0.03, y: -0.03, z: 0.01 }],
        [4.0, { x: 0.0, y: 0.02, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: 0.04, y: 0.0, z: -0.08 }],
        [2.0, { x: 0.06, y: 0.0, z: -0.05 }],
        [4.0, { x: 0.04, y: 0.0, z: -0.08 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: 0.04, y: 0.0, z: 0.08 }],
        [2.0, { x: 0.06, y: 0.0, z: 0.05 }],
        [4.0, { x: 0.04, y: 0.0, z: 0.08 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH },
      { time: 2.0, offset: { x: 0, y: 0.008, z: 0 }, interpolation: SMOOTH },
      { time: 4.0, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH }
    ]
  },

  // 2. WALKING — balanced gait cycle
  {
    id: 'motion.walk',
    name: 'Walking',
    description: 'Balanced looping walk cycle with alternating arms, legs, pelvis twist, and subtle vertical bob.',
    category: 'locomotion',
    duration: 1.2,
    frameRate: 30,
    loop: true,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'مشي', arDescription: 'دورة مشي متكاملة بتناوب الذراعين والساقين وحركة الحوض والجذع.' },
    tracks: {
      Pelvis: buildEulerTrack('Pelvis', [
        [0.0, { x: 0.02, y: 0.08, z: 0.03 }],
        [0.6, { x: 0.02, y: -0.08, z: -0.03 }],
        [1.2, { x: 0.02, y: 0.08, z: 0.03 }]
      ], SMOOTH),
      Chest: buildEulerTrack('Chest', [
        [0.0, { x: 0.03, y: -0.08, z: -0.02 }],
        [0.6, { x: 0.03, y: 0.08, z: 0.02 }],
        [1.2, { x: 0.03, y: -0.08, z: -0.02 }]
      ], SMOOTH),
      LeftThigh: buildEulerTrack('LeftThigh', [
        [0.0, { x: -0.45, y: 0.0, z: 0.0 }],
        [0.3, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.6, { x: 0.35, y: 0.0, z: 0.0 }],
        [0.9, { x: -0.1, y: 0.0, z: 0.0 }],
        [1.2, { x: -0.45, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightThigh: buildEulerTrack('RightThigh', [
        [0.0, { x: 0.35, y: 0.0, z: 0.0 }],
        [0.3, { x: -0.1, y: 0.0, z: 0.0 }],
        [0.6, { x: -0.45, y: 0.0, z: 0.0 }],
        [0.9, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.2, { x: 0.35, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftCalf: buildEulerTrack('LeftCalf', [
        [0.0, { x: 0.12, y: 0.0, z: 0.0 }],
        [0.3, { x: 0.25, y: 0.0, z: 0.0 }],
        [0.6, { x: 0.18, y: 0.0, z: 0.0 }],
        [0.9, { x: 0.65, y: 0.0, z: 0.0 }],
        [1.2, { x: 0.12, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightCalf: buildEulerTrack('RightCalf', [
        [0.0, { x: 0.18, y: 0.0, z: 0.0 }],
        [0.3, { x: 0.65, y: 0.0, z: 0.0 }],
        [0.6, { x: 0.12, y: 0.0, z: 0.0 }],
        [0.9, { x: 0.25, y: 0.0, z: 0.0 }],
        [1.2, { x: 0.18, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: 0.35, y: 0.0, z: -0.08 }],
        [0.6, { x: -0.35, y: 0.0, z: -0.08 }],
        [1.2, { x: 0.35, y: 0.0, z: -0.08 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: -0.35, y: 0.0, z: 0.08 }],
        [0.6, { x: 0.35, y: 0.0, z: 0.08 }],
        [1.2, { x: -0.35, y: 0.0, z: 0.08 }]
      ], SMOOTH),
      LeftForearm: buildEulerTrack('LeftForearm', [
        [0.0, { x: -0.25, y: 0.0, z: 0.0 }],
        [0.6, { x: -0.5, y: 0.0, z: 0.0 }],
        [1.2, { x: -0.25, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: -0.5, y: 0.0, z: 0.0 }],
        [0.6, { x: -0.25, y: 0.0, z: 0.0 }],
        [1.2, { x: -0.5, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: -0.015, z: 0 }, interpolation: SMOOTH },
      { time: 0.3, offset: { x: 0, y: 0.025, z: 0 }, interpolation: SMOOTH },
      { time: 0.6, offset: { x: 0, y: -0.015, z: 0 }, interpolation: SMOOTH },
      { time: 0.9, offset: { x: 0, y: 0.025, z: 0 }, interpolation: SMOOTH },
      { time: 1.2, offset: { x: 0, y: -0.015, z: 0 }, interpolation: SMOOTH }
    ]
  },

  // 3. RUNNING — energetic stride with forward lean
  {
    id: 'motion.run',
    name: 'Running',
    description: 'Looping run cycle with forward lean, pronounced arm pump, and high knee lift.',
    category: 'locomotion',
    duration: 0.72,
    frameRate: 30,
    loop: true,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'جري', arDescription: 'دورة جري نشطة مع ميل الجذع للأمام وزيادة مدى حركة الأطراف.' },
    tracks: {
      Spine: buildEulerTrack('Spine', [
        [0.0, { x: 0.2, y: 0.06, z: 0.0 }],
        [0.36, { x: 0.2, y: -0.06, z: 0.0 }],
        [0.72, { x: 0.2, y: 0.06, z: 0.0 }]
      ], LINEAR),
      Pelvis: buildEulerTrack('Pelvis', [
        [0.0, { x: 0.1, y: 0.12, z: 0.04 }],
        [0.36, { x: 0.1, y: -0.12, z: -0.04 }],
        [0.72, { x: 0.1, y: 0.12, z: 0.04 }]
      ], LINEAR),
      LeftThigh: buildEulerTrack('LeftThigh', [
        [0.0, { x: -0.85, y: 0.0, z: 0.0 }],
        [0.18, { x: -0.1, y: 0.0, z: 0.0 }],
        [0.36, { x: 0.55, y: 0.0, z: 0.0 }],
        [0.54, { x: -0.35, y: 0.0, z: 0.0 }],
        [0.72, { x: -0.85, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightThigh: buildEulerTrack('RightThigh', [
        [0.0, { x: 0.55, y: 0.0, z: 0.0 }],
        [0.18, { x: -0.35, y: 0.0, z: 0.0 }],
        [0.36, { x: -0.85, y: 0.0, z: 0.0 }],
        [0.54, { x: -0.1, y: 0.0, z: 0.0 }],
        [0.72, { x: 0.55, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftCalf: buildEulerTrack('LeftCalf', [
        [0.0, { x: 0.35, y: 0.0, z: 0.0 }],
        [0.18, { x: 0.4, y: 0.0, z: 0.0 }],
        [0.36, { x: 0.75, y: 0.0, z: 0.0 }],
        [0.54, { x: 1.35, y: 0.0, z: 0.0 }],
        [0.72, { x: 0.35, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightCalf: buildEulerTrack('RightCalf', [
        [0.0, { x: 0.75, y: 0.0, z: 0.0 }],
        [0.18, { x: 1.35, y: 0.0, z: 0.0 }],
        [0.36, { x: 0.35, y: 0.0, z: 0.0 }],
        [0.54, { x: 0.4, y: 0.0, z: 0.0 }],
        [0.72, { x: 0.75, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: 0.75, y: 0.0, z: -0.12 }],
        [0.36, { x: -0.75, y: 0.0, z: -0.12 }],
        [0.72, { x: 0.75, y: 0.0, z: -0.12 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: -0.75, y: 0.0, z: 0.12 }],
        [0.36, { x: 0.75, y: 0.0, z: 0.12 }],
        [0.72, { x: -0.75, y: 0.0, z: 0.12 }]
      ], SMOOTH),
      LeftForearm: buildEulerTrack('LeftForearm', [
        [0.0, { x: -1.15, y: 0.0, z: 0.0 }],
        [0.36, { x: -1.35, y: 0.0, z: 0.0 }],
        [0.72, { x: -1.15, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: -1.35, y: 0.0, z: 0.0 }],
        [0.36, { x: -1.15, y: 0.0, z: 0.0 }],
        [0.72, { x: -1.35, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: -0.02, z: 0 }, interpolation: SMOOTH },
      { time: 0.18, offset: { x: 0, y: 0.055, z: 0 }, interpolation: SMOOTH },
      { time: 0.36, offset: { x: 0, y: -0.02, z: 0 }, interpolation: SMOOTH },
      { time: 0.54, offset: { x: 0, y: 0.055, z: 0 }, interpolation: SMOOTH },
      { time: 0.72, offset: { x: 0, y: -0.02, z: 0 }, interpolation: SMOOTH }
    ]
  },

  // 4. JUMPING — anticipation, push-off, air, landing, recover
  {
    id: 'motion.jump',
    name: 'Jumping',
    description: 'Full jump sequence: crouch anticipation, push-off, airborne peak, landing, and recovery.',
    category: 'action',
    duration: 1.5,
    frameRate: 30,
    loop: false,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'قفز', arDescription: 'استعداد ثم دفع للأعلى ومرحلة هواء وهبوط مع إزاحة عمودية متناسبة.' },
    tracks: {
      Spine: buildEulerTrack('Spine', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.3, { x: 0.28, y: 0.0, z: 0.0 }],
        [0.55, { x: -0.1, y: 0.0, z: 0.0 }],
        [0.85, { x: 0.08, y: 0.0, z: 0.0 }],
        [1.15, { x: 0.25, y: 0.0, z: 0.0 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftThigh: buildEulerTrack('LeftThigh', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.3, { x: -0.75, y: 0.0, z: 0.0 }],
        [0.55, { x: 0.12, y: 0.0, z: 0.0 }],
        [0.85, { x: -0.6, y: 0.0, z: 0.0 }],
        [1.15, { x: -0.7, y: 0.0, z: 0.0 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightThigh: buildEulerTrack('RightThigh', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.3, { x: -0.75, y: 0.0, z: 0.0 }],
        [0.55, { x: 0.12, y: 0.0, z: 0.0 }],
        [0.85, { x: -0.6, y: 0.0, z: 0.0 }],
        [1.15, { x: -0.7, y: 0.0, z: 0.0 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftCalf: buildEulerTrack('LeftCalf', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.3, { x: 1.1, y: 0.0, z: 0.0 }],
        [0.55, { x: 0.05, y: 0.0, z: 0.0 }],
        [0.85, { x: 0.95, y: 0.0, z: 0.0 }],
        [1.15, { x: 1.0, y: 0.0, z: 0.0 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightCalf: buildEulerTrack('RightCalf', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.3, { x: 1.1, y: 0.0, z: 0.0 }],
        [0.55, { x: 0.05, y: 0.0, z: 0.0 }],
        [0.85, { x: 0.95, y: 0.0, z: 0.0 }],
        [1.15, { x: 1.0, y: 0.0, z: 0.0 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: 0.0, y: 0.0, z: -0.08 }],
        [0.3, { x: 0.5, y: 0.0, z: -0.1 }],
        [0.75, { x: -1.65, y: 0.0, z: 0.25 }],
        [1.15, { x: -0.4, y: 0.0, z: 0.1 }],
        [1.5, { x: 0.0, y: 0.0, z: -0.08 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: 0.0, y: 0.0, z: 0.08 }],
        [0.3, { x: 0.5, y: 0.0, z: 0.1 }],
        [0.75, { x: -1.65, y: 0.0, z: -0.25 }],
        [1.15, { x: -0.4, y: 0.0, z: -0.1 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.08 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH },
      { time: 0.3, offset: { x: 0, y: -0.18, z: 0 }, interpolation: SMOOTH },
      { time: 0.78, offset: { x: 0, y: 0.42, z: 0 }, interpolation: SMOOTH },
      { time: 1.15, offset: { x: 0, y: -0.14, z: 0 }, interpolation: SMOOTH },
      { time: 1.5, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH }
    ]
  },

  // 5. SITTING — transition from standing into seated pose
  {
    id: 'motion.sit',
    name: 'Sitting',
    description: 'Smooth transition from neutral standing into a seated posture.',
    category: 'transition',
    duration: 1.6,
    frameRate: 30,
    loop: false,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'جلوس', arDescription: 'انتقال سلس من الوقوف إلى وضعية الجلوس مع ثني الوركين والركبتين.' },
    tracks: {
      Spine: buildEulerTrack('Spine', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.7, { x: 0.22, y: 0.0, z: 0.0 }],
        [1.6, { x: -0.06, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftThigh: buildEulerTrack('LeftThigh', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: -1.45, y: 0.0, z: 0.06 }]
      ], SMOOTH),
      RightThigh: buildEulerTrack('RightThigh', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: -1.45, y: 0.0, z: -0.06 }]
      ], SMOOTH),
      LeftCalf: buildEulerTrack('LeftCalf', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: 1.48, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightCalf: buildEulerTrack('RightCalf', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: 1.48, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: 0.0, y: 0.0, z: -0.06 }],
        [1.6, { x: -0.42, y: 0.0, z: 0.08 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: 0.0, y: 0.0, z: 0.06 }],
        [1.6, { x: -0.42, y: 0.0, z: -0.08 }]
      ], SMOOTH),
      LeftForearm: buildEulerTrack('LeftForearm', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: -0.62, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.6, { x: -0.62, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH },
      { time: 1.6, offset: { x: 0, y: -0.34, z: -0.06 }, interpolation: SMOOTH }
    ]
  },

  // 6. STANDING UP — transition from seated back to standing
  {
    id: 'motion.stand-up',
    name: 'Standing Up',
    description: 'Smooth transition from seated posture back to neutral standing.',
    category: 'transition',
    duration: 1.6,
    frameRate: 30,
    loop: false,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'الوقوف من الجلوس', arDescription: 'نهوض متناسق للحوض والجذع والساقين من وضعية الجلوس.' },
    tracks: {
      Spine: buildEulerTrack('Spine', [
        [0.0, { x: -0.06, y: 0.0, z: 0.0 }],
        [0.65, { x: 0.28, y: 0.0, z: 0.0 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftThigh: buildEulerTrack('LeftThigh', [
        [0.0, { x: -1.45, y: 0.0, z: 0.06 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightThigh: buildEulerTrack('RightThigh', [
        [0.0, { x: -1.45, y: 0.0, z: -0.06 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftCalf: buildEulerTrack('LeftCalf', [
        [0.0, { x: 1.48, y: 0.0, z: 0.0 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightCalf: buildEulerTrack('RightCalf', [
        [0.0, { x: 1.48, y: 0.0, z: 0.0 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: -0.42, y: 0.0, z: 0.08 }],
        [0.7, { x: -0.25, y: 0.0, z: 0.1 }],
        [1.6, { x: 0.0, y: 0.0, z: -0.06 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: -0.42, y: 0.0, z: -0.08 }],
        [0.7, { x: -0.25, y: 0.0, z: -0.1 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.06 }]
      ], SMOOTH),
      LeftForearm: buildEulerTrack('LeftForearm', [
        [0.0, { x: -0.62, y: 0.0, z: 0.0 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: -0.62, y: 0.0, z: 0.0 }],
        [1.6, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: [
      { time: 0.0, offset: { x: 0, y: -0.34, z: -0.06 }, interpolation: SMOOTH },
      { time: 1.6, offset: { x: 0, y: 0.0, z: 0 }, interpolation: SMOOTH }
    ]
  },

  // 7. WAVING — friendly looping hand wave
  {
    id: 'motion.wave',
    name: 'Waving',
    description: 'Looping friendly wave with raised right arm, forearm oscillation, and gentle head tilt.',
    category: 'gesture',
    duration: 2.0,
    frameRate: 30,
    loop: true,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'تلويح', arDescription: 'رفع الذراع اليمنى وتحريك الساعد واليد للتلويح بصورة طبيعية.' },
    tracks: {
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: -0.3, y: 0.0, z: -2.0 }],
        [1.0, { x: -0.35, y: 0.0, z: -2.08 }],
        [2.0, { x: -0.3, y: 0.0, z: -2.0 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: -0.35, y: 0.0, z: -0.2 }],
        [0.5, { x: -0.75, y: 0.0, z: 0.2 }],
        [1.0, { x: -0.35, y: 0.0, z: -0.2 }],
        [1.5, { x: -0.75, y: 0.0, z: 0.2 }],
        [2.0, { x: -0.35, y: 0.0, z: -0.2 }]
      ], SMOOTH),
      RightHand: buildEulerTrack('RightHand', [
        [0.0, { x: 0.0, y: 0.0, z: -0.25 }],
        [0.5, { x: 0.0, y: 0.0, z: 0.25 }],
        [1.0, { x: 0.0, y: 0.0, z: -0.25 }],
        [1.5, { x: 0.0, y: 0.0, z: 0.25 }],
        [2.0, { x: 0.0, y: 0.0, z: -0.25 }]
      ], SMOOTH),
      Head: buildEulerTrack('Head', [
        [0.0, { x: 0.0, y: -0.06, z: -0.06 }],
        [1.0, { x: 0.02, y: -0.04, z: -0.02 }],
        [2.0, { x: 0.0, y: -0.06, z: -0.06 }]
      ], SMOOTH)
    },
    rootOffset: []
  },

  // 8. TALKING — subtle expressive hand & head gestures
  {
    id: 'motion.talk',
    name: 'Talking',
    description: 'Subtle conversational gestures with both hands, light torso sway, and natural head nods.',
    category: 'gesture',
    duration: 3.2,
    frameRate: 30,
    loop: true,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'تحدث', arDescription: 'إيماءات حديث متزنة باليدين وحركة خفيفة للرأس والجذع.' },
    tracks: {
      Chest: buildEulerTrack('Chest', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.0, { x: 0.04, y: 0.05, z: 0.0 }],
        [2.2, { x: 0.02, y: -0.05, z: 0.0 }],
        [3.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Head: buildEulerTrack('Head', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.8, { x: 0.08, y: 0.08, z: 0.02 }],
        [1.6, { x: -0.04, y: -0.06, z: -0.02 }],
        [2.4, { x: 0.06, y: 0.03, z: 0.0 }],
        [3.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      LeftUpperArm: buildEulerTrack('LeftUpperArm', [
        [0.0, { x: -0.25, y: 0.0, z: -0.08 }],
        [1.2, { x: -0.45, y: 0.15, z: 0.18 }],
        [2.2, { x: -0.32, y: 0.05, z: 0.05 }],
        [3.2, { x: -0.25, y: 0.0, z: -0.08 }]
      ], SMOOTH),
      LeftForearm: buildEulerTrack('LeftForearm', [
        [0.0, { x: -0.75, y: 0.0, z: 0.0 }],
        [1.2, { x: -1.15, y: 0.1, z: 0.0 }],
        [2.2, { x: -0.9, y: -0.05, z: 0.0 }],
        [3.2, { x: -0.75, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      RightUpperArm: buildEulerTrack('RightUpperArm', [
        [0.0, { x: -0.28, y: 0.0, z: 0.08 }],
        [1.0, { x: -0.38, y: -0.08, z: -0.05 }],
        [2.0, { x: -0.52, y: -0.15, z: -0.18 }],
        [3.2, { x: -0.28, y: 0.0, z: 0.08 }]
      ], SMOOTH),
      RightForearm: buildEulerTrack('RightForearm', [
        [0.0, { x: -0.8, y: 0.0, z: 0.0 }],
        [1.0, { x: -0.95, y: 0.05, z: 0.0 }],
        [2.0, { x: -1.2, y: -0.1, z: 0.0 }],
        [3.2, { x: -0.8, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: []
  },

  // 9. TURNING LEFT — gradual anatomical turn +Y
  {
    id: 'motion.turn-left',
    name: 'Turning Left',
    description: 'Gradual coordinated 90-degree turn to the left across Head, Chest, Pelvis, and Root.',
    category: 'turn',
    duration: 1.2,
    frameRate: 30,
    loop: false,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'الاستدارة يساراً', arDescription: 'دوران متناسق وتدريجي للجسم نحو اليسار.' },
    tracks: {
      Root: buildEulerTrack('Root', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.2, { x: 0.0, y: Math.PI / 2, z: 0.0 }]
      ], SMOOTH),
      Pelvis: buildEulerTrack('Pelvis', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.45, { x: 0.0, y: 0.14, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Chest: buildEulerTrack('Chest', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.35, { x: 0.0, y: 0.22, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Head: buildEulerTrack('Head', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.25, { x: 0.0, y: 0.35, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: []
  },

  // 10. TURNING RIGHT — gradual anatomical turn -Y
  {
    id: 'motion.turn-right',
    name: 'Turning Right',
    description: 'Gradual coordinated 90-degree turn to the right across Head, Chest, Pelvis, and Root.',
    category: 'turn',
    duration: 1.2,
    frameRate: 30,
    loop: false,
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    metadata: { arName: 'الاستدارة يميناً', arDescription: 'دوران متناسق وتدريجي للجسم نحو اليمين.' },
    tracks: {
      Root: buildEulerTrack('Root', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [1.2, { x: 0.0, y: -Math.PI / 2, z: 0.0 }]
      ], SMOOTH),
      Pelvis: buildEulerTrack('Pelvis', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.45, { x: 0.0, y: -0.14, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Chest: buildEulerTrack('Chest', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.35, { x: 0.0, y: -0.22, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH),
      Head: buildEulerTrack('Head', [
        [0.0, { x: 0.0, y: 0.0, z: 0.0 }],
        [0.25, { x: 0.0, y: -0.35, z: 0.0 }],
        [1.2, { x: 0.0, y: 0.0, z: 0.0 }]
      ], SMOOTH)
    },
    rootOffset: []
  }
];

export const MOTION_PRESET_DEFINITIONS = freezeDeep(RAW_PRESETS);
