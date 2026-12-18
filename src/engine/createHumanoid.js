import * as THREE from 'three';
import { BODY_PART_IDS, clampDimension } from '../domain/character.js';
import { resolveTemplate } from '../domain/characterTemplates.js';

export const SCENE_GRAPH_VERSION = '2.0.0';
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
  parent.add(tagSelectable(mesh, partName));
  return mesh;
}

function limb(parent, start, end, radius, material, name, partName) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius, length, 16),
    material
  );
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(tagSelectable(mesh, partName));
  return mesh;
}

export function createHumanoid(adjustments = {}, templateOrOptions = {}) {
  const template = resolveTemplate(templateOrOptions);
  const { geometry, palette, stats } = template;

  const root = new THREE.Group();
  root.name = 'NEXUS_HUMANOID_ROOT';

  const characterContainer = new THREE.Group();
  characterContainer.name = 'NEXUS_CHARACTER_BODY';
  root.add(characterContainer);

  const parts = {};
  const makePart = (name) => {
    const group = new THREE.Group();
    group.name = `part:${name}`;
    group.userData.partName = name;
    characterContainer.add(group);
    parts[name] = group;
    return { group, mat: createPartMaterials(palette) };
  };

  // Torso group (chest, waist, pelvis, neck driven by template geometry)
  const torsoPart = makePart('torso');
  sphere(
    torsoPart.group,
    [0, geometry.chest.centerY, 0],
    [geometry.chest.radiusX, geometry.chest.radiusY, geometry.chest.radiusZ],
    torsoPart.mat('shirt', 0.78, 0.02),
    'chest',
    'torso'
  );
  if (geometry.waist) {
    sphere(
      torsoPart.group,
      [0, geometry.waist.centerY, 0],
      [geometry.waist.radiusX, geometry.waist.radiusY, geometry.waist.radiusZ],
      torsoPart.mat('shirt', 0.78, 0.02),
      'waist',
      'torso'
    );
  }
  sphere(
    torsoPart.group,
    [0, geometry.pelvis.centerY, 0],
    [geometry.pelvis.radiusX, geometry.pelvis.radiusY, geometry.pelvis.radiusZ],
    torsoPart.mat('pants', 0.8, 0.02),
    'pelvis',
    'torso'
  );
  limb(
    torsoPart.group,
    [0, geometry.neck.baseY, 0],
    [0, geometry.neck.topY, 0],
    geometry.neck.radius,
    torsoPart.mat('skin', 0.65, 0.02),
    'neck',
    'torso'
  );

  // Head group (head, hair cap, optional back hair volume, eyes)
  const headPart = makePart('head');
  const h = geometry.head;
  sphere(
    headPart.group,
    [0, h.centerY, 0],
    [h.radiusX, h.radiusY, h.radiusZ],
    headPart.mat('skin', 0.65, 0.02),
    'head-mesh',
    'head'
  );
  sphere(
    headPart.group,
    [0, h.centerY + geometry.hair.capOffsetY, geometry.hair.capOffsetZ],
    geometry.hair.capScale,
    headPart.mat('hair', 0.85, 0.05),
    'hair-cap',
    'head'
  );
  if (geometry.hair.backVolume) {
    const bv = geometry.hair.backVolume;
    sphere(
      headPart.group,
      [0, h.centerY + bv.offsetY, bv.offsetZ],
      bv.scale,
      headPart.mat('hair', 0.85, 0.05),
      'hair-back',
      'head'
    );
  }
  const e = geometry.eye;
  sphere(
    headPart.group,
    [-e.offsetX, h.centerY + e.offsetY, e.offsetZ],
    [e.radiusX, e.radiusY, e.radiusZ],
    headPart.mat('eye', 0.2, 0.1),
    'left-eye',
    'head'
  );
  sphere(
    headPart.group,
    [e.offsetX, h.centerY + e.offsetY, e.offsetZ],
    [e.radiusX, e.radiusY, e.radiusZ],
    headPart.mat('eye', 0.2, 0.1),
    'right-eye',
    'head'
  );

  // Arms group
  const armsPart = makePart('arms');
  const a = geometry.arm;
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    sphere(
      armsPart.group,
      [side * a.shoulderX, a.shoulderY, 0],
      a.shoulderScale,
      armsPart.mat('shirt', 0.78, 0.02),
      `shoulder-${label}`,
      'arms'
    );
    limb(
      armsPart.group,
      [side * a.shoulderX, a.shoulderY, 0],
      [side * a.elbowX, a.elbowY, 0],
      a.upperRadius,
      armsPart.mat('shirt', 0.78, 0.02),
      `upper-arm-${label}`,
      'arms'
    );
    limb(
      armsPart.group,
      [side * a.elbowX, a.elbowY, 0],
      [side * a.wristX, a.wristY, 0.015],
      a.forearmRadius,
      armsPart.mat('skin', 0.65, 0.02),
      `forearm-${label}`,
      'arms'
    );
    sphere(
      armsPart.group,
      [side * a.wristX, a.wristY + a.handOffsetY, 0.02],
      a.handScale,
      armsPart.mat('skin', 0.65, 0.02),
      `hand-${label}`,
      'arms'
    );
  }

  // Legs group
  const legsPart = makePart('legs');
  const l = geometry.leg;
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const x = side * l.hipX;
    limb(
      legsPart.group,
      [x, l.hipY, 0],
      [x, l.kneeY, 0],
      l.thighRadius,
      legsPart.mat('pants', 0.8, 0.02),
      `thigh-${label}`,
      'legs'
    );
    limb(
      legsPart.group,
      [x, l.kneeY, 0],
      [x, l.ankleY, 0],
      l.shinRadius,
      legsPart.mat('pants', 0.8, 0.02),
      `shin-${label}`,
      'legs'
    );
    sphere(
      legsPart.group,
      [x, l.footY, l.footOffsetZ],
      l.footScale,
      legsPart.mat('shoes', 0.55, 0.1),
      `foot-${label}`,
      'legs'
    );
  }

  root.position.y = -0.02;
  root.userData = {
    isPrototypeMannequin: true,
    sceneGraphVersion: SCENE_GRAPH_VERSION,
    templateId: template.id,
    templateVersion: template.version,
    characterType: template.type,
    heightMeters: stats?.heightMeters ?? Number((h.centerY + h.radiusY).toFixed(2)),
    characterContainer,
    parts
  };

  applyBodyAdjustments(root, adjustments);
  return root;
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
