import * as THREE from 'three';
import { BODY_PART_IDS, clampDimension } from '../domain/character.js';
import { resolveTemplate } from '../domain/characterTemplates.js';
import { normalizeMorphs } from '../domain/morphParameters.js';

export const SCENE_GRAPH_VERSION = '3.1.0';
export const HIGHLIGHT_EMISSIVE_HEX = 0x264A96;
export const HIGHLIGHT_EMISSIVE_INTENSITY = 0.65;
export const DEFAULT_EMISSIVE_HEX = 0x000000;

function makeMaterial(color, roughness = 0.72, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: new THREE.Color(DEFAULT_EMISSIVE_HEX),
    emissiveIntensity: 0
  });
}

function createPartMaterials(palette) {
  const cache = {};
  return (key, roughness, metalness) => {
    if (!cache[key]) {
      cache[key] = makeMaterial(palette[key] ?? 0x808080, roughness, metalness);
    }
    return cache[key];
  };
}

function tagSelectable(mesh, partName) {
  mesh.userData.partName = partName;
  mesh.userData.selectable = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sphere(parent, position, scale, material, name, partName) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    material
  );
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.userData.basePos = [...position];
  mesh.userData.baseScale = [...scale];
  parent.add(tagSelectable(mesh, partName));
  return mesh;
}

function positionLimb(mesh, start, end, radiusX, radiusZ, baseLength) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = Math.max(0.01, direction.length());
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.scale.set(radiusX, length / baseLength, radiusZ);
}

function limb(parent, start, end, radius, material, name, partName) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = Math.max(0.01, direction.length());
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius, length, 16),
    material
  );
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.userData.baseStart = [...start];
  mesh.userData.baseEnd = [...end];
  mesh.userData.baseRadius = radius;
  mesh.userData.baseLength = length;
  parent.add(tagSelectable(mesh, partName));
  return mesh;
}

export function createHumanoid(adjustments = {}, templateOrOptions = {}, morphs = {}) {
  const template = resolveTemplate(templateOrOptions);
  const { geometry, palette, stats } = template;

  const root = new THREE.Group();
  root.name = 'NEXUS_HUMANOID_ROOT';

  const characterContainer = new THREE.Group();
  characterContainer.name = 'NEXUS_CHARACTER_BODY';
  root.add(characterContainer);

  const parts = {};
  const nodes = {
    arms: {},
    legs: {}
  };

  const makePart = (name) => {
    const group = new THREE.Group();
    group.name = `part:${name}`;
    group.userData.partName = name;
    characterContainer.add(group);
    parts[name] = group;
    return { group, mat: createPartMaterials(palette) };
  };

  // Torso group
  const torsoPart = makePart('torso');
  nodes.chest = sphere(
    torsoPart.group,
    [0, geometry.chest.centerY, 0],
    [geometry.chest.radiusX, geometry.chest.radiusY, geometry.chest.radiusZ],
    torsoPart.mat('shirt', 0.78, 0.02),
    'chest',
    'torso'
  );
  nodes.waist = geometry.waist
    ? sphere(
        torsoPart.group,
        [0, geometry.waist.centerY, 0],
        [geometry.waist.radiusX, geometry.waist.radiusY, geometry.waist.radiusZ],
        torsoPart.mat('shirt', 0.78, 0.02),
        'waist',
        'torso'
      )
    : null;
  nodes.pelvis = sphere(
    torsoPart.group,
    [0, geometry.pelvis.centerY, 0],
    [geometry.pelvis.radiusX, geometry.pelvis.radiusY, geometry.pelvis.radiusZ],
    torsoPart.mat('pants', 0.8, 0.02),
    'pelvis',
    'torso'
  );
  nodes.neck = limb(
    torsoPart.group,
    [0, geometry.neck.baseY, 0],
    [0, geometry.neck.topY, 0],
    geometry.neck.radius,
    torsoPart.mat('skin', 0.65, 0.02),
    'neck',
    'torso'
  );

  // Head & Face group (head, hair, jaw, chin, cheeks, eyes, nose, mouth, ears)
  const headPart = makePart('head');
  const h = geometry.head;
  const e = geometry.eye;

  nodes.headMesh = sphere(
    headPart.group,
    [0, h.centerY, 0],
    [h.radiusX, h.radiusY, h.radiusZ],
    headPart.mat('skin', 0.65, 0.02),
    'head-mesh',
    'head'
  );
  nodes.jaw = sphere(
    headPart.group,
    [0, h.centerY - h.radiusY * 0.48, h.radiusZ * 0.2],
    [h.radiusX * 0.72, h.radiusY * 0.42, h.radiusZ * 0.68],
    headPart.mat('skin', 0.65, 0.02),
    'jaw',
    'head'
  );
  nodes.chin = sphere(
    headPart.group,
    [0, h.centerY - h.radiusY * 0.78, h.radiusZ * 0.42],
    [h.radiusX * 0.34, h.radiusY * 0.20, h.radiusZ * 0.34],
    headPart.mat('skin', 0.65, 0.02),
    'chin',
    'head'
  );
  nodes.leftCheek = sphere(
    headPart.group,
    [-h.radiusX * 0.56, h.centerY - h.radiusY * 0.14, h.radiusZ * 0.56],
    [h.radiusX * 0.28, h.radiusY * 0.22, h.radiusZ * 0.26],
    headPart.mat('skin', 0.65, 0.02),
    'left-cheek',
    'head'
  );
  nodes.rightCheek = sphere(
    headPart.group,
    [h.radiusX * 0.56, h.centerY - h.radiusY * 0.14, h.radiusZ * 0.56],
    [h.radiusX * 0.28, h.radiusY * 0.22, h.radiusZ * 0.26],
    headPart.mat('skin', 0.65, 0.02),
    'right-cheek',
    'head'
  );
  nodes.hairCap = sphere(
    headPart.group,
    [0, h.centerY + geometry.hair.capOffsetY, geometry.hair.capOffsetZ],
    geometry.hair.capScale,
    headPart.mat('hair', 0.85, 0.05),
    'hair-cap',
    'head'
  );
  nodes.hairBack = geometry.hair.backVolume
    ? sphere(
        headPart.group,
        [0, h.centerY + geometry.hair.backVolume.offsetY, geometry.hair.backVolume.offsetZ],
        geometry.hair.backVolume.scale,
        headPart.mat('hair', 0.85, 0.05),
        'hair-back',
        'head'
      )
    : null;

  nodes.leftEye = sphere(
    headPart.group,
    [-e.offsetX, h.centerY + e.offsetY, e.offsetZ],
    [e.radiusX, e.radiusY, e.radiusZ],
    headPart.mat('eye', 0.2, 0.1),
    'left-eye',
    'head'
  );
  nodes.rightEye = sphere(
    headPart.group,
    [e.offsetX, h.centerY + e.offsetY, e.offsetZ],
    [e.radiusX, e.radiusY, e.radiusZ],
    headPart.mat('eye', 0.2, 0.1),
    'right-eye',
    'head'
  );

  nodes.nose = sphere(
    headPart.group,
    [0, h.centerY - h.radiusY * 0.1, h.radiusZ * 0.96],
    [h.radiusX * 0.14, h.radiusY * 0.18, h.radiusZ * 0.18],
    headPart.mat('skin', 0.6, 0.02),
    'nose',
    'head'
  );
  const mouthMat = makeMaterial(0x7A4844, 0.55, 0.02);
  nodes.mouth = sphere(
    headPart.group,
    [0, h.centerY - h.radiusY * 0.42, h.radiusZ * 0.87],
    [h.radiusX * 0.24, h.radiusY * 0.045, h.radiusZ * 0.08],
    mouthMat,
    'mouth',
    'head'
  );
  nodes.leftEar = sphere(
    headPart.group,
    [-h.radiusX * 0.96, h.centerY + h.radiusY * 0.02, -0.01],
    [h.radiusX * 0.15, h.radiusY * 0.21, h.radiusZ * 0.12],
    headPart.mat('skin', 0.65, 0.02),
    'left-ear',
    'head'
  );
  nodes.rightEar = sphere(
    headPart.group,
    [h.radiusX * 0.96, h.centerY + h.radiusY * 0.02, -0.01],
    [h.radiusX * 0.15, h.radiusY * 0.21, h.radiusZ * 0.12],
    headPart.mat('skin', 0.65, 0.02),
    'right-ear',
    'head'
  );

  // Arms group (shoulder, upper arm, forearm, wrist, hand)
  const armsPart = makePart('arms');
  const a = geometry.arm;
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    nodes.arms[label] = {
      shoulder: sphere(
        armsPart.group,
        [side * a.shoulderX, a.shoulderY, 0],
        a.shoulderScale,
        armsPart.mat('shirt', 0.78, 0.02),
        `shoulder-${label}`,
        'arms'
      ),
      upperArm: limb(
        armsPart.group,
        [side * a.shoulderX, a.shoulderY, 0],
        [side * a.elbowX, a.elbowY, 0],
        a.upperRadius,
        armsPart.mat('shirt', 0.78, 0.02),
        `upper-arm-${label}`,
        'arms'
      ),
      forearm: limb(
        armsPart.group,
        [side * a.elbowX, a.elbowY, 0],
        [side * a.wristX, a.wristY, 0.015],
        a.forearmRadius,
        armsPart.mat('skin', 0.65, 0.02),
        `forearm-${label}`,
        'arms'
      ),
      wrist: sphere(
        armsPart.group,
        [side * a.wristX, a.wristY, 0.015],
        [a.forearmRadius * 0.78, a.forearmRadius * 0.65, a.forearmRadius * 0.78],
        armsPart.mat('skin', 0.65, 0.02),
        `wrist-${label}`,
        'arms'
      ),
      hand: sphere(
        armsPart.group,
        [side * a.wristX, a.wristY + a.handOffsetY, 0.02],
        a.handScale,
        armsPart.mat('skin', 0.65, 0.02),
        `hand-${label}`,
        'arms'
      )
    };
  }

  // Legs group (thigh, knee, shin, ankle, foot)
  const legsPart = makePart('legs');
  const l = geometry.leg;
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const x = side * l.hipX;
    nodes.legs[label] = {
      thigh: limb(
        legsPart.group,
        [x, l.hipY, 0],
        [x, l.kneeY, 0],
        l.thighRadius,
        legsPart.mat('pants', 0.8, 0.02),
        `thigh-${label}`,
        'legs'
      ),
      knee: sphere(
        legsPart.group,
        [x, l.kneeY, 0.01],
        [l.shinRadius * 1.12, l.shinRadius * 0.92, l.shinRadius * 1.12],
        legsPart.mat('pants', 0.8, 0.02),
        `knee-${label}`,
        'legs'
      ),
      shin: limb(
        legsPart.group,
        [x, l.kneeY, 0],
        [x, l.ankleY, 0],
        l.shinRadius,
        legsPart.mat('pants', 0.8, 0.02),
        `shin-${label}`,
        'legs'
      ),
      ankle: sphere(
        legsPart.group,
        [x, l.ankleY, 0.01],
        [l.shinRadius * 0.76, l.shinRadius * 0.56, l.shinRadius * 0.78],
        legsPart.mat('shoes', 0.55, 0.1),
        `ankle-${label}`,
        'legs'
      ),
      foot: sphere(
        legsPart.group,
        [x, l.footY, l.footOffsetZ],
        l.footScale,
        legsPart.mat('shoes', 0.55, 0.1),
        `foot-${label}`,
        'legs'
      )
    };
  }

  root.position.y = -0.02;
  root.userData = {
    isPrototypeMannequin: true,
    sceneGraphVersion: SCENE_GRAPH_VERSION,
    templateId: template.id,
    templateVersion: template.version,
    characterType: template.type,
    heightMeters: stats?.heightMeters ?? Number((h.centerY + h.radiusY).toFixed(2)),
    template,
    characterContainer,
    parts,
    nodes
  };

  applyCharacterMorphs(root, morphs);
  applyBodyAdjustments(root, adjustments);
  return root;
}

export function computeMorphMetrics(template, rawMorphs = {}) {
  const m = normalizeMorphs(rawMorphs, template.type);
  const g = template.geometry;
  const b = m.body;
  const f = m.face;
  const l = m.legs;

  const torsoRatio = b.bodyProportions;
  const legRatio = 2.0 - torsoRatio;

  const thighLen = (g.leg.hipY - g.leg.kneeY) * l.thighLength * b.bodyHeight * legRatio;
  const shinLen = (g.leg.kneeY - g.leg.ankleY) * l.shinLength * b.bodyHeight * legRatio;
  const ankleY = g.leg.ankleY;
  const baseKneeY = ankleY + shinLen;
  const hipY = baseKneeY + thighLen;
  const kneeShift = (l.kneePosition - 1.0) * (thighLen + shinLen) * 0.35;
  const kneeY = Math.max(ankleY + 0.08, Math.min(hipY - 0.08, baseKneeY + kneeShift));
  const legDeltaY = hipY - g.leg.hipY;

  const pelvisY = g.pelvis.centerY + legDeltaY;
  const waistY = (g.waist ? g.waist.centerY : g.pelvis.centerY + 0.14) + legDeltaY;
  const chestY = g.chest.centerY + legDeltaY + (torsoRatio - 1.0) * 0.14;
  const neckBaseY = g.neck.baseY + legDeltaY + (torsoRatio - 1.0) * 0.22;
  const neckTopY = g.neck.topY + legDeltaY + (torsoRatio - 1.0) * 0.22;

  const headCenterY = g.head.centerY + legDeltaY + (torsoRatio - 1.0) * 0.22 + g.head.radiusY * (f.headHeight - 1);
  const headTopY = headCenterY + g.head.radiusY * f.headHeight;

  return {
    morphs: m,
    ankleY,
    kneeY,
    hipY,
    legDeltaY,
    pelvisY,
    waistY,
    chestY,
    neckBaseY,
    neckTopY,
    headCenterY,
    computedHeightMeters: Number(headTopY.toFixed(2))
  };
}

export function applyCharacterMorphs(characterRoot, rawMorphs = {}) {
  const ud = characterRoot?.userData;
  const template = ud?.template;
  const nodes = ud?.nodes;
  if (!template || !nodes) return null;

  const g = template.geometry;
  const metrics = computeMorphMetrics(template, rawMorphs);
  const m = metrics.morphs;
  const b = m.body;
  const f = m.face;
  const ar = m.arms;
  const lg = m.legs;

  const wAll = b.overallBodyWidth;

  // Body / Torso
  if (nodes.chest) {
    nodes.chest.position.set(0, metrics.chestY, 0);
    nodes.chest.scale.set(
      g.chest.radiusX * b.chestWidth * wAll,
      g.chest.radiusY * b.bodyHeight * b.bodyProportions,
      g.chest.radiusZ * b.chestDepth * (0.65 + 0.35 * wAll)
    );
  }
  if (nodes.waist && g.waist) {
    nodes.waist.position.set(0, metrics.waistY, 0);
    nodes.waist.scale.set(
      g.waist.radiusX * b.waistWidth * wAll,
      g.waist.radiusY * b.bodyProportions,
      g.waist.radiusZ * b.waistDepth * (0.65 + 0.35 * wAll)
    );
  }
  if (nodes.pelvis) {
    nodes.pelvis.position.set(0, metrics.pelvisY, 0);
    nodes.pelvis.scale.set(
      g.pelvis.radiusX * b.pelvisWidth * b.hipWidth * wAll,
      g.pelvis.radiusY,
      g.pelvis.radiusZ * (0.6 + 0.4 * b.pelvisWidth) * (0.7 + 0.3 * wAll)
    );
  }
  if (nodes.neck) {
    positionLimb(
      nodes.neck,
      [0, metrics.neckBaseY, 0],
      [0, metrics.neckTopY, 0],
      b.neckThickness * (0.75 + 0.25 * wAll),
      b.neckThickness * (0.75 + 0.25 * wAll),
      nodes.neck.userData.baseLength
    );
  }

  // Head & Face (16 real parameters)
  const h = g.head;
  const headRX = h.radiusX * f.headWidth * (0.6 + 0.4 * f.faceWidth);
  const headRY = h.radiusY * f.headHeight;
  const headRZ = h.radiusZ * f.headDepth;
  const hcY = metrics.headCenterY;

  if (nodes.headMesh) {
    nodes.headMesh.position.set(0, hcY, 0);
    nodes.headMesh.scale.set(headRX, headRY, headRZ);
  }
  if (nodes.jaw) {
    nodes.jaw.position.set(0, hcY - headRY * 0.48, headRZ * 0.2);
    nodes.jaw.scale.set(
      headRX * 0.72 * f.jawWidth,
      headRY * 0.42,
      headRZ * 0.68
    );
  }
  if (nodes.chin) {
    nodes.chin.position.set(0, hcY - headRY * (0.70 + 0.14 * f.chinLength), headRZ * 0.42);
    nodes.chin.scale.set(
      headRX * 0.34 * (0.75 + 0.25 * f.jawWidth),
      headRY * 0.20 * f.chinLength,
      headRZ * 0.34
    );
  }
  if (nodes.leftCheek) {
    nodes.leftCheek.position.set(-headRX * (0.50 + 0.10 * f.cheekWidth), hcY - headRY * 0.14, headRZ * 0.56);
    nodes.leftCheek.scale.set(headRX * 0.28 * f.cheekWidth, headRY * 0.22, headRZ * 0.26 * f.cheekWidth);
  }
  if (nodes.rightCheek) {
    nodes.rightCheek.position.set(headRX * (0.50 + 0.10 * f.cheekWidth), hcY - headRY * 0.14, headRZ * 0.56);
    nodes.rightCheek.scale.set(headRX * 0.28 * f.cheekWidth, headRY * 0.22, headRZ * 0.26 * f.cheekWidth);
  }
  if (nodes.hairCap) {
    nodes.hairCap.position.set(
      0,
      hcY + g.hair.capOffsetY * f.headHeight,
      g.hair.capOffsetZ * f.headDepth
    );
    nodes.hairCap.scale.set(
      g.hair.capScale[0] * f.headWidth * (0.6 + 0.4 * f.faceWidth),
      g.hair.capScale[1] * f.headHeight,
      g.hair.capScale[2] * f.headDepth
    );
  }
  if (nodes.hairBack && g.hair.backVolume) {
    const bv = g.hair.backVolume;
    nodes.hairBack.position.set(
      0,
      hcY + bv.offsetY * f.headHeight,
      bv.offsetZ * f.headDepth
    );
    nodes.hairBack.scale.set(
      bv.scale[0] * f.headWidth,
      bv.scale[1] * f.headHeight,
      bv.scale[2] * f.headDepth
    );
  }

  const e = g.eye;
  const eyeX = e.offsetX * f.headWidth * f.eyeSpacing;
  const eyeY = hcY + e.offsetY * f.headHeight + (f.eyePosition - 1.0) * headRY * 0.45;
  const eyeZ = e.offsetZ * f.headDepth * 1.01;
  if (nodes.leftEye) {
    nodes.leftEye.position.set(-eyeX, eyeY, eyeZ);
    nodes.leftEye.scale.set(e.radiusX * f.eyeSize, e.radiusY * f.eyeSize, e.radiusZ * f.eyeSize);
  }
  if (nodes.rightEye) {
    nodes.rightEye.position.set(eyeX, eyeY, eyeZ);
    nodes.rightEye.scale.set(e.radiusX * f.eyeSize, e.radiusY * f.eyeSize, e.radiusZ * f.eyeSize);
  }

  if (nodes.nose) {
    nodes.nose.position.set(0, hcY - headRY * (0.08 + 0.06 * f.noseLength), headRZ * 0.96);
    nodes.nose.scale.set(
      h.radiusX * 0.14 * f.noseWidth,
      h.radiusY * 0.18 * f.noseLength,
      h.radiusZ * 0.18 * (0.7 + 0.3 * f.noseLength)
    );
  }
  if (nodes.mouth) {
    nodes.mouth.position.set(
      0,
      hcY - headRY * 0.42 + (f.mouthPosition - 1.0) * headRY * 0.42,
      headRZ * 0.87
    );
    nodes.mouth.scale.set(h.radiusX * 0.24 * f.mouthWidth, h.radiusY * 0.045, h.radiusZ * 0.08);
  }
  const earY = hcY + headRY * 0.02 + (f.earPosition - 1.0) * headRY * 0.5;
  if (nodes.leftEar) {
    nodes.leftEar.position.set(-headRX * 0.96, earY, -0.01);
    nodes.leftEar.scale.set(h.radiusX * 0.15 * f.earSize, h.radiusY * 0.21 * f.earSize, h.radiusZ * 0.12 * f.earSize);
  }
  if (nodes.rightEar) {
    nodes.rightEar.position.set(headRX * 0.96, earY, -0.01);
    nodes.rightEar.scale.set(h.radiusX * 0.15 * f.earSize, h.radiusY * 0.21 * f.earSize, h.radiusZ * 0.12 * f.earSize);
  }

  // Arms (8 real parameters)
  const a = g.arm;
  const upperLen = (a.shoulderY - a.elbowY) * ar.upperArmLength;
  const forearmLen = (a.elbowY - a.wristY) * ar.forearmLength;
  const shoulderY = a.shoulderY + metrics.legDeltaY + (b.bodyProportions - 1.0) * 0.16;
  const elbowY = shoulderY - upperLen;
  const wristY = elbowY - forearmLen;

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const armSet = nodes.arms[label];
    if (!armSet) continue;

    const sx = side * a.shoulderX * b.shoulderWidth * ar.armPosition * (0.65 + 0.35 * wAll);
    const ex = sx + side * (a.elbowX - a.shoulderX);
    const wx = ex + side * (a.wristX - a.elbowX);

    if (armSet.shoulder) {
      armSet.shoulder.position.set(sx, shoulderY, 0);
      armSet.shoulder.scale.set(
        a.shoulderScale[0] * ar.shoulderSize,
        a.shoulderScale[1] * ar.shoulderSize,
        a.shoulderScale[2] * ar.shoulderSize
      );
    }
    if (armSet.upperArm) {
      positionLimb(
        armSet.upperArm,
        [sx, shoulderY, 0],
        [ex, elbowY, 0],
        ar.upperArmThickness * (0.75 + 0.25 * wAll),
        ar.upperArmThickness * (0.75 + 0.25 * wAll),
        armSet.upperArm.userData.baseLength
      );
    }
    if (armSet.forearm) {
      positionLimb(
        armSet.forearm,
        [ex, elbowY, 0],
        [wx, wristY, 0.015],
        ar.forearmThickness * (0.75 + 0.25 * wAll),
        ar.forearmThickness * (0.75 + 0.25 * wAll),
        armSet.forearm.userData.baseLength
      );
    }
    if (armSet.wrist) {
      armSet.wrist.position.set(wx, wristY, 0.015);
      armSet.wrist.scale.set(
        a.forearmRadius * 0.78 * ar.wristSize,
        a.forearmRadius * 0.65 * ar.wristSize,
        a.forearmRadius * 0.78 * ar.wristSize
      );
    }
    if (armSet.hand) {
      armSet.hand.position.set(wx, wristY + a.handOffsetY * ar.handSize, 0.02);
      armSet.hand.scale.set(
        a.handScale[0] * ar.handSize,
        a.handScale[1] * ar.handSize,
        a.handScale[2] * ar.handSize
      );
    }
  }

  // Legs (9 real parameters, feet grounded near y = 0)
  const l = g.leg;
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const legSet = nodes.legs[label];
    if (!legSet) continue;

    const hipX = side * l.hipX * b.hipWidth * lg.legPosition;
    if (legSet.thigh) {
      positionLimb(
        legSet.thigh,
        [hipX, metrics.hipY, 0],
        [hipX, metrics.kneeY, 0],
        lg.thighThickness * (0.75 + 0.25 * wAll),
        lg.thighThickness * (0.75 + 0.25 * wAll),
        legSet.thigh.userData.baseLength
      );
    }
    if (legSet.knee) {
      legSet.knee.position.set(hipX, metrics.kneeY, 0.01);
      legSet.knee.scale.set(
        l.shinRadius * 1.12 * (0.5 + 0.5 * lg.thighThickness),
        l.shinRadius * 0.92,
        l.shinRadius * 1.12 * (0.5 + 0.5 * lg.thighThickness)
      );
    }
    if (legSet.shin) {
      positionLimb(
        legSet.shin,
        [hipX, metrics.kneeY, 0],
        [hipX, metrics.ankleY, 0],
        lg.shinThickness * (0.75 + 0.25 * wAll),
        lg.shinThickness * (0.75 + 0.25 * wAll),
        legSet.shin.userData.baseLength
      );
    }
    if (legSet.ankle) {
      legSet.ankle.position.set(hipX, metrics.ankleY, 0.01);
      legSet.ankle.scale.set(
        l.shinRadius * 0.76 * lg.ankleSize,
        l.shinRadius * 0.56 * lg.ankleSize,
        l.shinRadius * 0.78 * lg.ankleSize
      );
    }
    if (legSet.foot) {
      legSet.foot.position.set(hipX, l.footY, l.footOffsetZ * lg.footLength);
      legSet.foot.scale.set(
        l.footScale[0] * lg.footWidth,
        l.footScale[1],
        l.footScale[2] * lg.footLength
      );
    }
  }

  ud.heightMeters = metrics.computedHeightMeters;
  return metrics;
}

export function getHumanoidSummary(characterRoot) {
  const ud = characterRoot?.userData;
  if (!ud?.parts) return null;
  let meshCount = 0;
  for (const group of Object.values(ud.parts)) {
    group.traverse((obj) => {
      if (obj.isMesh) meshCount += 1;
    });
  }
  return {
    sceneGraphVersion: ud.sceneGraphVersion,
    templateId: ud.templateId,
    templateVersion: ud.templateVersion,
    characterType: ud.characterType,
    heightMeters: ud.heightMeters,
    partCount: Object.keys(ud.parts).length,
    meshCount
  };
}

export function applyBodyAdjustments(characterRoot, adjustments = {}) {
  const parts = characterRoot?.userData?.parts;
  if (!parts) return 0;
  let updated = 0;
  for (const name of BODY_PART_IDS) {
    const group = parts[name];
    if (!group) continue;
    const adj = adjustments[name] || {};
    group.scale.set(
      clampDimension(adj.width ?? 1),
      clampDimension(adj.height ?? 1),
      clampDimension(adj.depth ?? 1)
    );
    updated += 1;
  }
  return updated;
}

export function highlightBodyPart(characterRoot, selectedPart) {
  const parts = characterRoot?.userData?.parts;
  if (!parts) return 0;
  let highlightedMeshes = 0;

  for (const [name, group] of Object.entries(parts)) {
    const isSelected = name === selectedPart;
    const colorHex = isSelected ? HIGHLIGHT_EMISSIVE_HEX : DEFAULT_EMISSIVE_HEX;
    const intensity = isSelected ? HIGHLIGHT_EMISSIVE_INTENSITY : 0;

    group.traverse((object) => {
      if (!object.isMesh || !object.material?.emissive) return;
      object.material.emissive.setHex(colorHex);
      if ('emissiveIntensity' in object.material) {
        object.material.emissiveIntensity = intensity;
      }
      if (isSelected) highlightedMeshes += 1;
    });
  }
  return highlightedMeshes;
}

export function disposeObjectTree(root) {
  const summary = {
    geometriesDisposed: 0,
    materialsDisposed: 0,
    texturesDisposed: 0
  };
  if (!root || typeof root.traverse !== 'function') return summary;

  const disposedGeometries = new Set();
  const disposedMaterials = new Set();
  const disposedTextures = new Set();

  const disposeMaterial = (material) => {
    if (!material || disposedMaterials.has(material)) return;
    disposedMaterials.add(material);
    Object.values(material).forEach((value) => {
      if (value && value.isTexture && !disposedTextures.has(value) && typeof value.dispose === 'function') {
        disposedTextures.add(value);
        value.dispose();
        summary.texturesDisposed += 1;
      }
    });
    if (typeof material.dispose === 'function') {
      material.dispose();
      summary.materialsDisposed += 1;
    }
  };

  root.traverse((object) => {
    if (object.geometry && !disposedGeometries.has(object.geometry) && typeof object.geometry.dispose === 'function') {
      disposedGeometries.add(object.geometry);
      object.geometry.dispose();
      summary.geometriesDisposed += 1;
    }
    if (Array.isArray(object.material)) {
      object.material.forEach(disposeMaterial);
    } else if (object.material) {
      disposeMaterial(object.material);
    }
  });

  if (root.userData) {
    root.userData = {};
  }
  return summary;
}
