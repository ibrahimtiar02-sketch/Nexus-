// Phase 5.8 — Pure Character Geometry & Rig Synchronization Domain
// Zero Three.js / React / React Native imports so all geometry-to-appearance and
// geometry-to-skeleton math is 100% unit-testable in Node.js across all 3 templates.
import { clampDimension } from './character.js';
import { resolveTemplate } from './characterTemplates.js';
import { normalizeMorphs } from './morphParameters.js';
import { SKELETON_BONES, getBoneIndex } from './rigging/skeletonDefinition.js';

export const CHARACTER_SYNC_VERSION = '1.0.0';

function safeScale(val, fallback = 1) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? clampDimension(n) : fallback;
}

export function computeEffectivePartScales(adjustments = {}) {
  const make = (partName) => {
    const p = adjustments?.[partName] || {};
    return {
      width: safeScale(p.width, 1),
      height: safeScale(p.height, 1),
      depth: safeScale(p.depth, 1)
    };
  };
  return {
    head: make('head'),
    torso: make('torso'),
    arms: make('arms'),
    legs: make('legs')
  };
}

function roundNum(v) {
  if (!Number.isFinite(v)) return 0;
  const r = Number(v.toFixed(5));
  return Object.is(r, -0) ? 0 : r;
}

/**
 * Computes exact effective world-space anatomical landmarks for ANY template
 * (adult-male-v1, adult-female-v1, child-v1) combining all 44 morph parameters
 * AND coarse body-part adjustments ({ width, height, depth }).
 */
export function computeEffectiveAnatomySnapshot(templateOrId, rawMorphs = {}, rawAdjustments = {}) {
  const template = resolveTemplate(templateOrId);
  const g = template.geometry;
  const m = normalizeMorphs(rawMorphs, template.type);
  const partScales = computeEffectivePartScales(rawAdjustments);

  const b = m.body;
  const f = m.face;
  const ar = m.arms;
  const lg = m.legs;

  const wAll = b.overallBodyWidth;
  const torsoRatio = b.bodyProportions;
  const legRatio = 2.0 - torsoRatio;

  // Base morph Y metrics (mirrors createHumanoid.computeMorphMetrics)
  const rawThighLen = (g.leg.hipY - g.leg.kneeY) * lg.thighLength * b.bodyHeight * legRatio;
  const rawShinLen = (g.leg.kneeY - g.leg.ankleY) * lg.shinLength * b.bodyHeight * legRatio;
  const ankleYLocal = g.leg.ankleY;
  const baseKneeY = ankleYLocal + rawShinLen;
  const hipYLocal = baseKneeY + rawThighLen;
  const kneeShift = (lg.kneePosition - 1.0) * (rawThighLen + rawShinLen) * 0.35;
  const kneeYLocal = Math.max(ankleYLocal + 0.08, Math.min(hipYLocal - 0.08, baseKneeY + kneeShift));
  const legDeltaY = hipYLocal - g.leg.hipY;

  const pelvisYLocal = g.pelvis.centerY + legDeltaY;
  const waistYLocal = (g.waist ? g.waist.centerY : g.pelvis.centerY + 0.14) + legDeltaY;
  const chestYLocal = g.chest.centerY + legDeltaY + (torsoRatio - 1.0) * 0.14;
  const neckBaseYLocal = g.neck.baseY + legDeltaY + (torsoRatio - 1.0) * 0.22;
  const neckTopYLocal = g.neck.topY + legDeltaY + (torsoRatio - 1.0) * 0.22;

  const headCenterYLocal = g.head.centerY + legDeltaY + (torsoRatio - 1.0) * 0.22 + g.head.radiusY * (f.headHeight - 1);

  // Effective torso dimensions (with part:torso adjustments)
  const ts = partScales.torso;
  const chest = {
    x: 0,
    y: roundNum(chestYLocal * ts.height),
    z: 0,
    rx: roundNum(g.chest.radiusX * b.chestWidth * wAll * ts.width),
    ry: roundNum(g.chest.radiusY * b.bodyHeight * b.bodyProportions * ts.height),
    rz: roundNum(g.chest.radiusZ * b.chestDepth * (0.65 + 0.35 * wAll) * ts.depth)
  };
  const waistBase = g.waist || {
    centerY: waistYLocal,
    radiusX: g.chest.radiusX * 0.78,
    radiusY: 0.14,
    radiusZ: g.chest.radiusZ * 0.85
  };
  const waist = {
    x: 0,
    y: roundNum(waistYLocal * ts.height),
    z: 0,
    rx: roundNum(waistBase.radiusX * b.waistWidth * wAll * ts.width),
    ry: roundNum(waistBase.radiusY * b.bodyProportions * ts.height),
    rz: roundNum(waistBase.radiusZ * b.waistDepth * (0.65 + 0.35 * wAll) * ts.depth)
  };
  const pelvis = {
    x: 0,
    y: roundNum(pelvisYLocal * ts.height),
    z: 0,
    rx: roundNum(g.pelvis.radiusX * b.pelvisWidth * b.hipWidth * wAll * ts.width),
    ry: roundNum(g.pelvis.radiusY * ts.height),
    rz: roundNum(g.pelvis.radiusZ * (0.6 + 0.4 * b.pelvisWidth) * (0.7 + 0.3 * wAll) * ts.depth)
  };
  const neckRadiusScale = b.neckThickness * (0.75 + 0.25 * wAll);
  const neckBaseY = roundNum(neckBaseYLocal * ts.height);
  const neckTopY = roundNum(neckTopYLocal * ts.height);
  const neck = {
    x: 0,
    y: roundNum((neckBaseY + neckTopY) * 0.5),
    z: 0,
    baseY: neckBaseY,
    topY: neckTopY,
    length: roundNum(Math.max(0.02, neckTopY - neckBaseY)),
    rx: roundNum(g.neck.radius * neckRadiusScale * ts.width),
    rz: roundNum(g.neck.radius * neckRadiusScale * ts.depth)
  };

  // Effective head & face dimensions (with part:head adjustments)
  const hs = partScales.head;
  const headRX = g.head.radiusX * f.headWidth * (0.6 + 0.4 * f.faceWidth) * hs.width;
  const headRY = g.head.radiusY * f.headHeight * hs.height;
  const headRZ = g.head.radiusZ * f.headDepth * hs.depth;
  const head = {
    x: 0,
    y: roundNum(headCenterYLocal * hs.height),
    z: 0,
    rx: roundNum(headRX),
    ry: roundNum(headRY),
    rz: roundNum(headRZ)
  };
  const jaw = {
    x: 0,
    y: roundNum(head.y - headRY * 0.48),
    z: roundNum(headRZ * 0.2),
    rx: roundNum(headRX * 0.72 * f.jawWidth),
    ry: roundNum(headRY * 0.42),
    rz: roundNum(headRZ * 0.68)
  };
  const eyeX = g.eye.offsetX * f.headWidth * f.eyeSpacing * hs.width;
  const eyeY = head.y + g.eye.offsetY * f.headHeight * hs.height + (f.eyePosition - 1.0) * headRY * 0.45;
  const eyeZ = g.eye.offsetZ * f.headDepth * 1.01 * hs.depth;
  const eyes = {
    left: { x: roundNum(-eyeX), y: roundNum(eyeY), z: roundNum(eyeZ) },
    right: { x: roundNum(eyeX), y: roundNum(eyeY), z: roundNum(eyeZ) },
    rx: roundNum(g.eye.radiusX * f.eyeSize * hs.width),
    ry: roundNum(g.eye.radiusY * f.eyeSize * hs.height),
    rz: roundNum(g.eye.radiusZ * f.eyeSize * hs.depth)
  };
  const mouth = {
    x: 0,
    y: roundNum(head.y - headRY * 0.42 + (f.mouthPosition - 1.0) * headRY * 0.42),
    z: roundNum(headRZ * 0.87)
  };
  const earY = head.y + headRY * 0.02 + (f.earPosition - 1.0) * headRY * 0.5;
  const ears = {
    left: { x: roundNum(-headRX * 0.96), y: roundNum(earY), z: roundNum(-0.01 * hs.depth) },
    right: { x: roundNum(headRX * 0.96), y: roundNum(earY), z: roundNum(-0.01 * hs.depth) },
    ry: roundNum(g.head.radiusY * 0.21 * f.earSize * hs.height)
  };

  // Effective arms dimensions (with part:arms adjustments)
  const as = partScales.arms;
  const a = g.arm;
  const upperLenLocal = (a.shoulderY - a.elbowY) * ar.upperArmLength;
  const forearmLenLocal = (a.elbowY - a.wristY) * ar.forearmLength;
  const shoulderYLocal = a.shoulderY + legDeltaY + (torsoRatio - 1.0) * 0.16;
  const elbowYLocal = shoulderYLocal - upperLenLocal;
  const wristYLocal = elbowYLocal - forearmLenLocal;
  const upperRScale = ar.upperArmThickness * (0.75 + 0.25 * wAll);
  const forearmRScale = ar.forearmThickness * (0.75 + 0.25 * wAll);

  const arms = {};
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const sx = side * a.shoulderX * b.shoulderWidth * ar.armPosition * (0.65 + 0.35 * wAll) * as.width;
    const ex = sx + side * (a.elbowX - a.shoulderX) * as.width;
    const wx = ex + side * (a.wristX - a.elbowX) * as.width;
    const sy = shoulderYLocal * as.height;
    const ey = elbowYLocal * as.height;
    const wy = wristYLocal * as.height;
    const handY = wy + a.handOffsetY * ar.handSize * as.height;

    const uDx = ex - sx;
    const uDy = ey - sy;
    const fDx = wx - ex;
    const fDy = wy - ey;
    const fDz = 0.015 * as.depth;

    arms[label] = {
      shoulder: { x: roundNum(sx), y: roundNum(sy), z: 0 },
      elbow: { x: roundNum(ex), y: roundNum(ey), z: 0 },
      wrist: { x: roundNum(wx), y: roundNum(wy), z: roundNum(0.015 * as.depth) },
      hand: { x: roundNum(wx), y: roundNum(handY), z: roundNum(0.02 * as.depth) },
      upperArmCenter: { x: roundNum((sx + ex) * 0.5), y: roundNum((sy + ey) * 0.5), z: 0 },
      forearmCenter: { x: roundNum((ex + wx) * 0.5), y: roundNum((ey + wy) * 0.5), z: roundNum(0.0075 * as.depth) },
      upperArmLength: roundNum(Math.max(0.04, Math.hypot(uDx, uDy))),
      forearmLength: roundNum(Math.max(0.04, Math.hypot(fDx, fDy, fDz))),
      upperArmRadiusX: roundNum(a.upperRadius * upperRScale * as.width),
      upperArmRadiusZ: roundNum(a.upperRadius * upperRScale * as.depth),
      forearmRadiusX: roundNum(a.forearmRadius * forearmRScale * as.width),
      forearmRadiusZ: roundNum(a.forearmRadius * forearmRScale * as.depth),
      wristRadiusX: roundNum(a.forearmRadius * 0.78 * ar.wristSize * as.width),
      wristRadiusZ: roundNum(a.forearmRadius * 0.78 * ar.wristSize * as.depth)
    };
  }

  // Effective legs dimensions (with part:legs adjustments)
  const ls = partScales.legs;
  const l = g.leg;
  const thighRScale = lg.thighThickness * (0.75 + 0.25 * wAll);
  const shinRScale = lg.shinThickness * (0.75 + 0.25 * wAll);

  const legs = {};
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const hipX = side * l.hipX * b.hipWidth * lg.legPosition * ls.width;
    const hipY = hipYLocal * ls.height;
    const kneeY = kneeYLocal * ls.height;
    const ankleY = ankleYLocal * ls.height;
    const footY = l.footY * ls.height;
    const footZ = l.footOffsetZ * lg.footLength * ls.depth;

    legs[label] = {
      hip: { x: roundNum(hipX), y: roundNum(hipY), z: 0 },
      knee: { x: roundNum(hipX), y: roundNum(kneeY), z: roundNum(0.01 * ls.depth) },
      ankle: { x: roundNum(hipX), y: roundNum(ankleY), z: roundNum(0.01 * ls.depth) },
      foot: { x: roundNum(hipX), y: roundNum(footY), z: roundNum(footZ) },
      thighCenter: { x: roundNum(hipX), y: roundNum((hipY + kneeY) * 0.5), z: 0 },
      shinCenter: { x: roundNum(hipX), y: roundNum((kneeY + ankleY) * 0.5), z: 0 },
      thighLength: roundNum(Math.max(0.08, hipY - kneeY)),
      shinLength: roundNum(Math.max(0.08, kneeY - ankleY)),
      thighRadiusX: roundNum(l.thighRadius * thighRScale * ls.width),
      thighRadiusZ: roundNum(l.thighRadius * thighRScale * ls.depth),
      shinRadiusX: roundNum(l.shinRadius * shinRScale * ls.width),
      shinRadiusZ: roundNum(l.shinRadius * shinRScale * ls.depth),
      footScaleX: roundNum(l.footScale[0] * lg.footWidth * ls.width),
      footScaleY: roundNum(l.footScale[1] * ls.height),
      footScaleZ: roundNum(l.footScale[2] * lg.footLength * ls.depth)
    };
  }

  return {
    templateId: template.id,
    characterType: template.type,
    morphs: m,
    partScales,
    chest,
    waist,
    pelvis,
    neck,
    head,
    jaw,
    eyes,
    mouth,
    ears,
    arms,
    legs,
    heightMeters: roundNum(head.y + head.ry)
  };
}

/**
 * Computes world-space bind positions for all 23 skeleton bones from an effective anatomy snapshot.
 * Fixes Phase 5 bugs where elbow/hip fell back to hard-coded offsets ignoring limb morphs & template scale.
 */
export function computeEffectiveBoneBindPositions(snapshot) {
  const { pelvis, waist, chest, neck, head, arms, legs } = snapshot;

  const upperChestY = roundNum(chest.y + chest.ry * 0.62);
  const upperChest = { x: 0, y: upperChestY, z: 0 };

  const leftShoulder = arms.left.shoulder;
  const rightShoulder = arms.right.shoulder;

  const lerp = (a, b, t) => ({
    x: roundNum(a.x + (b.x - a.x) * t),
    y: roundNum(a.y + (b.y - a.y) * t),
    z: roundNum(a.z + (b.z - a.z) * t)
  });

  const leftFoot = legs.left.foot;
  const rightFoot = legs.right.foot;

  return {
    Root: { x: 0, y: 0, z: 0 },
    Pelvis: { x: pelvis.x, y: pelvis.y, z: pelvis.z },
    Spine: { x: waist.x, y: waist.y, z: waist.z },
    Chest: { x: chest.x, y: chest.y, z: chest.z },
    UpperChest: upperChest,
    Neck: { x: 0, y: neck.y, z: 0 },
    Head: { x: head.x, y: head.y, z: head.z },
    LeftShoulder: lerp(upperChest, leftShoulder, 0.42),
    RightShoulder: lerp(upperChest, rightShoulder, 0.42),
    LeftUpperArm: { ...leftShoulder },
    RightUpperArm: { ...rightShoulder },
    LeftForearm: { ...arms.left.elbow },
    RightForearm: { ...arms.right.elbow },
    LeftHand: { ...arms.left.wrist },
    RightHand: { ...arms.right.wrist },
    LeftThigh: { ...legs.left.hip },
    RightThigh: { ...legs.right.hip },
    LeftCalf: { ...legs.left.knee },
    RightCalf: { ...legs.right.knee },
    LeftFoot: { ...legs.left.ankle },
    RightFoot: { ...legs.right.ankle },
    LeftToe: {
      x: roundNum(leftFoot.x),
      y: roundNum(Math.max(0.01, leftFoot.y - legs.left.footScaleY * 0.35)),
      z: roundNum(leftFoot.z + legs.left.footScaleZ * 0.95)
    },
    RightToe: {
      x: roundNum(rightFoot.x),
      y: roundNum(Math.max(0.01, rightFoot.y - legs.right.footScaleY * 0.35)),
      z: roundNum(rightFoot.z + legs.right.footScaleZ * 0.95)
    }
  };
}

/**
 * Pure bone segment array built directly from effective bone bind positions.
 */
export function buildEffectiveBoneSegments(bindPositions) {
  const segments = [];
  for (const def of SKELETON_BONES) {
    if (!def.parent || def.id === 'Root') continue;
    const start = bindPositions[def.parent];
    const end = bindPositions[def.id];
    const boneIndex = getBoneIndex(def.id);
    if (!start || !end || boneIndex < 0) continue;
    segments.push({
      boneId: def.id,
      boneIndex,
      start: [start.x, start.y, start.z],
      end: [end.x, end.y, end.z],
      falloff: def.group === 'head' ? 0.11 : def.group === 'core' ? 0.17 : 0.12
    });
  }
  return segments;
}

/**
 * Computes proportional fit dimensions for clothing, outfits, hair, footwear, and accessories.
 * Prevents clipping and unnatural gaps across X width, Y height, AND Z depth for all 3 templates.
 */
export function computeAppearanceFitMetrics(snapshot, clearance = 1.08) {
  const { chest, waist, pelvis, neck, head, jaw, arms, legs } = snapshot;

  // Torso shell uses max of waist/pelvis at bottom and matches true Z-depth elliptically
  const topRadiusX = chest.rx * clearance;
  const topRadiusZ = chest.rz * clearance;
  const bottomAnchorX = Math.max(waist.rx, pelvis.rx * 0.94);
  const bottomAnchorZ = Math.max(waist.rz, pelvis.rz * 0.94);
  const bottomRadiusX = bottomAnchorX * clearance * 1.02;
  const bottomRadiusZ = bottomAnchorZ * clearance * 1.02;
  const torsoTopY = chest.y + chest.ry * 0.92;
  const torsoBottomY = pelvis.y + pelvis.ry * 0.12;
  const torsoHeight = Math.max(0.08, torsoTopY - torsoBottomY);
  const torsoScaleZ = roundNum(
    Math.max(0.65, ((topRadiusZ + bottomRadiusZ) * 0.5) / Math.max(0.04, (topRadiusX + bottomRadiusX) * 0.5))
  );

  // Skirt & robe elliptical ratios based on pelvis Z/X depth
  const pelvisDepthRatio = roundNum(Math.max(0.65, pelvis.rz / Math.max(0.04, pelvis.rx)));
  const dressBottomY = legs.left.knee.y - legs.left.shinLength * 0.25;
  const dressHeight = Math.max(0.2, waist.y - dressBottomY);
  const robeBottomY = legs.left.ankle.y + legs.left.shinLength * 0.08;
  const robeHeight = Math.max(0.32, chest.y - robeBottomY);

  // Headwear / hair elliptical scale multipliers
  const hairCapScale = {
    x: roundNum(head.rx * 1.06),
    y: roundNum(head.ry * 1.05),
    z: roundNum(head.rz * 1.07)
  };
  const capDomeScale = {
    x: roundNum(head.rx * 1.08),
    y: roundNum(head.ry * 0.85),
    z: roundNum(head.rz * 1.08)
  };
  const hoodScale = {
    x: roundNum(head.rx * 1.16),
    y: roundNum(head.ry * 1.12),
    z: roundNum(head.rz * 1.18)
  };

  return {
    torsoShell: {
      topRadiusX: roundNum(topRadiusX),
      bottomRadiusX: roundNum(bottomRadiusX),
      topRadiusZ: roundNum(topRadiusZ),
      bottomRadiusZ: roundNum(bottomRadiusZ),
      centerY: roundNum((torsoTopY + torsoBottomY) * 0.5),
      height: roundNum(torsoHeight),
      scaleZ: torsoScaleZ,
      topY: roundNum(torsoTopY),
      bottomY: roundNum(torsoBottomY)
    },
    dressSkirt: {
      topRadiusX: roundNum(waist.rx * 1.06),
      bottomRadiusX: roundNum(pelvis.rx * 1.72),
      scaleZ: pelvisDepthRatio,
      centerY: roundNum((waist.y + dressBottomY) * 0.5),
      height: roundNum(dressHeight)
    },
    traditionalRobe: {
      topRadiusX: roundNum(chest.rx * 1.08),
      bottomRadiusX: roundNum(pelvis.rx * 1.38),
      scaleZ: pelvisDepthRatio,
      centerY: roundNum((chest.y + robeBottomY) * 0.5),
      height: roundNum(robeHeight)
    },
    belt: {
      topRadiusX: roundNum(pelvis.rx * clearance),
      bottomRadiusX: roundNum(pelvis.rx * (clearance + 0.02)),
      height: roundNum(pelvis.ry * 1.4),
      scaleZ: roundNum(Math.max(0.65, pelvisDepthRatio * 1.06)),
      centerY: pelvis.y
    },
    collar: {
      radiusX: roundNum(neck.rx * 1.38),
      scaleZ: roundNum(Math.max(0.7, neck.rz / Math.max(0.02, neck.rx))),
      tubeRadius: roundNum(Math.max(0.008, Math.min(neck.rx, neck.rz) * 0.24)),
      centerY: roundNum(torsoTopY + neck.length * 0.08)
    },
    necklace: {
      radiusX: roundNum(neck.rx * 1.48),
      scaleZ: roundNum(Math.max(0.7, neck.rz / Math.max(0.02, neck.rx))),
      tubeRadius: roundNum(Math.max(0.006, Math.min(neck.rx, neck.rz) * 0.16)),
      centerY: roundNum(neck.baseY + neck.length * 0.22),
      pendantZ: roundNum(neck.rz * 1.56)
    },
    hairCap: {
      center: { x: head.x, y: roundNum(head.y + head.ry * 0.08), z: roundNum(head.z - head.rz * 0.02) },
      scale: hairCapScale
    },
    capDome: {
      center: { x: head.x, y: roundNum(head.y + head.ry * 0.35), z: head.z },
      scale: capDomeScale
    },
    hood: {
      center: { x: head.x, y: roundNum(head.y - head.ry * 0.55), z: roundNum(head.z - head.rz * 0.45) },
      scale: hoodScale
    },
    beardBase: {
      center: { x: jaw.x, y: jaw.y, z: jaw.z },
      rx: jaw.rx,
      ry: jaw.ry,
      rz: jaw.rz
    },
    arms: {
      left: {
        upperRadiusX: roundNum(arms.left.upperArmRadiusX * (clearance + 0.05)),
        upperRadiusZ: roundNum(arms.left.upperArmRadiusZ * (clearance + 0.05)),
        upperLength: arms.left.upperArmLength,
        forearmRadiusX: roundNum(arms.left.forearmRadiusX * (clearance + 0.04)),
        forearmRadiusZ: roundNum(arms.left.forearmRadiusZ * (clearance + 0.04)),
        forearmLength: arms.left.forearmLength
      },
      right: {
        upperRadiusX: roundNum(arms.right.upperArmRadiusX * (clearance + 0.05)),
        upperRadiusZ: roundNum(arms.right.upperArmRadiusZ * (clearance + 0.05)),
        upperLength: arms.right.upperArmLength,
        forearmRadiusX: roundNum(arms.right.forearmRadiusX * (clearance + 0.04)),
        forearmRadiusZ: roundNum(arms.right.forearmRadiusZ * (clearance + 0.04)),
        forearmLength: arms.right.forearmLength
      }
    },
    legs: {
      left: {
        thighRadiusX: roundNum(legs.left.thighRadiusX * (clearance + 0.06)),
        thighRadiusZ: roundNum(legs.left.thighRadiusZ * (clearance + 0.06)),
        thighLength: legs.left.thighLength,
        shinRadiusX: roundNum(legs.left.shinRadiusX * (clearance + 0.05)),
        shinRadiusZ: roundNum(legs.left.shinRadiusZ * (clearance + 0.05)),
        shinLength: legs.left.shinLength
      },
      right: {
        thighRadiusX: roundNum(legs.right.thighRadiusX * (clearance + 0.06)),
        thighRadiusZ: roundNum(legs.right.thighRadiusZ * (clearance + 0.06)),
        thighLength: legs.right.thighLength,
        shinRadiusX: roundNum(legs.right.shinRadiusX * (clearance + 0.05)),
        shinRadiusZ: roundNum(legs.right.shinRadiusZ * (clearance + 0.05)),
        shinLength: legs.right.shinLength
      }
    },
    bag: {
      width: roundNum(Math.max(0.06, pelvis.rx * 0.56)),
      height: roundNum(Math.max(0.11, pelvis.ry * 1.62)),
      depth: roundNum(Math.max(0.11, pelvis.rz * 1.68)),
      bodyX: roundNum(pelvis.rx * 1.48),
      bodyY: roundNum(pelvis.y - pelvis.ry * 0.14),
      strapRadiusX: roundNum(chest.rx * 1.24),
      strapScaleZ: roundNum(Math.max(0.7, chest.rz / Math.max(0.04, chest.rx))),
      strapY: roundNum((chest.y + pelvis.y) * 0.52)
    }
  };
}

function stableHash(value) {
  return JSON.stringify(value ?? null);
}

/**
 * Computes compact deterministic signatures for dirty-checking so rapid slider drags
 * never rebuild unaffected systems.
 */
export function computeSyncSignatures(snapshot, appearance = null) {
  const anatomy = stableHash({
    t: snapshot?.templateId,
    m: snapshot?.morphs
  });
  const adjustments = stableHash(snapshot?.partScales || null);
  const appearanceSig = stableHash(appearance || null);
  return {
    anatomy,
    adjustments,
    appearance: appearanceSig,
    geometry: `${anatomy}|${adjustments}`,
    full: `${anatomy}|${adjustments}|${appearanceSig}`
  };
}

/**
 * Classifies exactly what changed between two sync signatures so the engine updates
 * only the affected layers (and skips redundant skin-weight rebuilds).
 */
export function classifySyncChanges(prevSignatures = null, nextSignatures = null) {
  if (!prevSignatures || !nextSignatures) {
    return {
      anatomyChanged: true,
      adjustmentsChanged: true,
      appearanceChanged: true,
      needsAppearanceSync: true,
      needsBoneUpdate: true,
      needsWeightRebind: true
    };
  }
  const anatomyChanged = prevSignatures.anatomy !== nextSignatures.anatomy;
  const adjustmentsChanged = prevSignatures.adjustments !== nextSignatures.adjustments;
  const appearanceChanged = prevSignatures.appearance !== nextSignatures.appearance;
  const geometryChanged = anatomyChanged || adjustmentsChanged;
  return {
    anatomyChanged,
    adjustmentsChanged,
    appearanceChanged,
    needsAppearanceSync: geometryChanged || appearanceChanged,
    needsBoneUpdate: geometryChanged,
    needsWeightRebind: geometryChanged || appearanceChanged
  };
}
