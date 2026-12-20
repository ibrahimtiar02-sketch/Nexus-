// Phase 5.9 Remediation — GLB Fitted 3D Clothing & Appearance Adapter
// Builds real 3D garment geometry sized proportionally to each normalized GLB
// template body (male 1.82m, female 1.68m, child 1.22m), tagged with
// `isGlbClothing = true` so the 23-bone GLB rig binds and deforms clothing
// together with the body. Does NOT modify or break legacy `appearanceRenderer.js`.

import * as THREE from 'three';

export const GLB_CLOTHING_GROUP_NAME = 'NEXUS_GLB_CLOTHING_GROUP';

function disposeClothingGroup(group) {
  if (!group) return;
  const geos = new Set();
  const mats = new Set();
  group.traverse((obj) => {
    if (obj.geometry && !geos.has(obj.geometry)) {
      geos.add(obj.geometry);
      obj.geometry.dispose?.();
    }
    const list = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of list) {
      if (m && !mats.has(m)) {
        mats.add(m);
        m.dispose?.();
      }
    }
  });
  if (group.parent) group.parent.remove(group);
}

function tagGarment(mesh, partName) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = {
    isGlbClothing: true,
    selectable: true,
    partName
  };
  return mesh;
}

/**
 * Computes template-proportional garment radii/heights from the normalized
 * GLB body height (grounded at y = 0).
 */
function getGarmentMetrics(templateId, height = 1.82) {
  const s = Math.max(0.5, (Number(height) || 1.82) / 1.82);
  if (templateId === 'adult-female-v1') {
    return {
      s,
      chestTopY: 1.44 * s,
      chestBotY: 0.99 * s,
      chestTopR: 0.162 * s,
      chestBotR: 0.132 * s,
      chestScaleZ: 0.78,
      hipTopY: 1.01 * s,
      hipBotY: 0.84 * s,
      hipTopR: 0.145 * s,
      hipBotR: 0.175 * s,
      hipScaleZ: 0.78,
      thighTopY: 0.86 * s,
      thighLen: 0.30 * s,
      thighX: 0.095 * s,
      thighTopR: 0.095 * s,
      thighBotR: 0.075 * s
    };
  }
  if (templateId === 'child-v1') {
    return {
      s,
      chestTopY: 1.43 * s,
      chestBotY: 0.98 * s,
      chestTopR: 0.17 * s,
      chestBotR: 0.155 * s,
      chestScaleZ: 0.82,
      hipTopY: 1.00 * s,
      hipBotY: 0.82 * s,
      hipTopR: 0.155 * s,
      hipBotR: 0.16 * s,
      hipScaleZ: 0.82,
      thighTopY: 0.84 * s,
      thighLen: 0.28 * s,
      thighX: 0.09 * s,
      thighTopR: 0.09 * s,
      thighBotR: 0.075 * s
    };
  }
  // adult-male-v1 (athletic-male-base-mesh.glb)
  return {
    s,
    chestTopY: 1.45 * s,
    chestBotY: 0.99 * s,
    chestTopR: 0.195 * s,
    chestBotR: 0.152 * s,
    chestScaleZ: 0.74,
    hipTopY: 1.02 * s,
    hipBotY: 0.84 * s,
    hipTopR: 0.156 * s,
    hipBotR: 0.168 * s,
    hipScaleZ: 0.74,
    thighTopY: 0.87 * s,
    thighLen: 0.32 * s,
    thighX: 0.102 * s,
    thighTopR: 0.098 * s,
    thighBotR: 0.080 * s
  };
}

/**
 * Applies Phase 4 clothing state onto a real GLB character root by building
 * fitted 3D torso/hip/leg shells. Uses modest default athletic wear unless
 * explicitly set to `'none'`.
 */
export function applyGlbClothing(glbRoot, appearance = {}, options = {}) {
  if (!glbRoot) return null;
  const templateId = options.templateId || glbRoot.userData?.templateId || 'adult-male-v1';
  const targetHeight = options.targetHeight || glbRoot.userData?.targetHeight || 1.82;

  const existing = glbRoot.getObjectByName(GLB_CLOTHING_GROUP_NAME);
  if (existing) disposeClothingGroup(existing);

  const clothing = appearance?.clothing || {};
  const topId = clothing.top === undefined ? 'default-top' : clothing.top;
  const bottomId = clothing.bottom === undefined ? 'default-shorts' : clothing.bottom;

  const topHex = clothing.topColor || (templateId === 'adult-female-v1' ? '#4F46E5' : templateId === 'child-v1' ? '#0284C7' : '#2563EB');
  const bottomHex = clothing.bottomColor || '#1E293B';

  const group = new THREE.Group();
  group.name = GLB_CLOTHING_GROUP_NAME;
  const m = getGarmentMetrics(templateId, targetHeight);

  if (topId !== 'none') {
    const topMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(topHex),
      roughness: 0.78,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    const torsoH = m.chestTopY - m.chestBotY;
    const torsoGeo = new THREE.CylinderGeometry(m.chestTopR, m.chestBotR, torsoH, 24, 6, false);
    const torsoMesh = new THREE.Mesh(torsoGeo, topMat);
    torsoMesh.name = 'glb:top:torso';
    torsoMesh.position.set(0, m.chestBotY + torsoH * 0.5, 0.005 * m.s);
    torsoMesh.scale.set(1.06, 1, m.chestScaleZ);
    group.add(tagGarment(torsoMesh, 'torso'));

    // Short sleeves fitted along shoulder drop
    const sleeveGeo = new THREE.CylinderGeometry(0.068 * m.s, 0.058 * m.s, 0.16 * m.s, 16, 2, false);
    const leftSleeve = new THREE.Mesh(sleeveGeo, topMat);
    leftSleeve.name = 'glb:top:leftSleeve';
    leftSleeve.position.set(0.245 * m.s, 1.33 * m.s, 0.004 * m.s);
    leftSleeve.rotation.z = 0.62;
    group.add(tagGarment(leftSleeve, 'leftArm'));

    const rightSleeve = new THREE.Mesh(sleeveGeo, topMat);
    rightSleeve.name = 'glb:top:rightSleeve';
    rightSleeve.position.set(-0.245 * m.s, 1.33 * m.s, 0.004 * m.s);
    rightSleeve.rotation.z = -0.62;
    group.add(tagGarment(rightSleeve, 'rightArm'));
  }

  if (bottomId !== 'none') {
    const bottomMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bottomHex),
      roughness: 0.84,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const hipH = m.hipTopY - m.hipBotY;
    const hipGeo = new THREE.CylinderGeometry(m.hipTopR, m.hipBotR, hipH, 24, 4, false);
    const hipMesh = new THREE.Mesh(hipGeo, bottomMat);
    hipMesh.name = 'glb:bottom:pelvis';
    hipMesh.position.set(0, m.hipBotY + hipH * 0.5, 0.002 * m.s);
    hipMesh.scale.set(1.06, 1, m.hipScaleZ);
    group.add(tagGarment(hipMesh, 'legs'));

    const thighGeo = new THREE.CylinderGeometry(m.thighTopR, m.thighBotR, m.thighLen, 18, 3, false);
    const leftLeg = new THREE.Mesh(thighGeo, bottomMat);
    leftLeg.name = 'glb:bottom:leftThigh';
    leftLeg.position.set(m.thighX, m.thighTopY - m.thighLen * 0.5, 0);
    leftLeg.scale.set(1, 1, 0.96);
    group.add(tagGarment(leftLeg, 'leftLeg'));

    const rightLeg = new THREE.Mesh(thighGeo, bottomMat);
    rightLeg.name = 'glb:bottom:rightThigh';
    rightLeg.position.set(-m.thighX, m.thighTopY - m.thighLen * 0.5, 0);
    rightLeg.scale.set(1, 1, 0.96);
    group.add(tagGarment(rightLeg, 'rightLeg'));
  }

  glbRoot.add(group);
  return group;
}

export function clearGlbClothing(glbRoot) {
  const existing = glbRoot?.getObjectByName?.(GLB_CLOTHING_GROUP_NAME);
  if (existing) disposeClothingGroup(existing);
}
