// Phase 4 — Procedural 3D Appearance Renderer for Three.js
// Builds real 3D meshes for Hair, Facial Hair, Clothing, Footwear & Accessories,
// and applies real PBR Skin/Material properties directly onto the humanoid scene graph.
import * as THREE from 'three';
import { normalizeAppearance } from '../domain/appearance.js';
import { getAppearanceAsset } from '../domain/appearanceRegistry.js';

export const APPEARANCE_GROUP_NAME = 'NEXUS_APPEARANCE_GROUP';

const SKIN_NODE_NAMES = new Set([
  'head-mesh', 'jaw', 'chin', 'left-cheek', 'right-cheek',
  'nose', 'left-ear', 'right-ear', 'neck'
]);

function makePbrMaterial(matState = {}, extra = {}) {
  const opacity = Number.isFinite(matState.opacity) ? matState.opacity : 1;
  const transparent = opacity < 0.99 || Boolean(extra.transparent);
  const color = new THREE.Color(matState.color || '#CCCCCC');
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: Number.isFinite(matState.roughness) ? matState.roughness : 0.72,
    metalness: Number.isFinite(matState.metalness) ? matState.metalness : 0.04,
    opacity,
    transparent,
    depthWrite: !transparent,
    side: extra.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  if (extra.emissiveHex !== undefined) {
    mat.emissive = new THREE.Color(extra.emissiveHex);
    mat.emissiveIntensity = extra.emissiveIntensity ?? 0.08;
  }
  return mat;
}

function disposeGroup(group) {
  if (!group) return;
  const geometries = new Set();
  const materials = new Set();
  group.traverse((obj) => {
    if (obj.geometry && !geometries.has(obj.geometry)) {
      geometries.add(obj.geometry);
      obj.geometry.dispose();
    }
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (m && !materials.has(m)) {
          materials.add(m);
          m.dispose();
        }
      }
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function getOrCreateAppearanceGroup(characterRoot) {
  const container = characterRoot.getObjectByName('NEXUS_CHARACTER_BODY') || characterRoot;
  let group = container.getObjectByName(APPEARANCE_GROUP_NAME);
  if (!group) {
    group = new THREE.Group();
    group.name = APPEARANCE_GROUP_NAME;
    container.add(group);
  }
  return group;
}

function applySkinMaterialToCharacter(characterRoot, skinMatState) {
  const skinColor = new THREE.Color(skinMatState.color || '#D9A782');
  const roughness = Number.isFinite(skinMatState.roughness) ? skinMatState.roughness : 0.62;
  const metalness = Number.isFinite(skinMatState.metalness) ? skinMatState.metalness : 0.02;
  const specularBoost = Number.isFinite(skinMatState.specular) ? skinMatState.specular : 0.35;

  // Approximate specular intensity smoothly via effective roughness adjustment on MeshStandardMaterial
  const effectiveRoughness = Math.max(0.08, Math.min(1, roughness * (1.18 - specularBoost * 0.45)));

  characterRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (SKIN_NODE_NAMES.has(obj.name) || obj.name.includes('hand') || obj.name.includes('wrist')) {
      obj.material.color.copy(skinColor);
      obj.material.roughness = effectiveRoughness;
      obj.material.metalness = metalness;
    }
  });
}

function buildHairGroup(nodes, hairState) {
  const g = new THREE.Group();
  g.name = 'appearance:hair';

  // Hide legacy static hair cap/back so Phase 4 3D hair takes full control
  if (nodes.hairCap) nodes.hairCap.visible = false;
  if (nodes.hairBack) nodes.hairBack.visible = false;

  const styleId = hairState?.styleId || 'none';
  if (styleId === 'none' || !nodes.headMesh) return g;

  const mat = makePbrMaterial(hairState.material, { doubleSide: true });
  const hp = nodes.headMesh.position;
  const hs = nodes.headMesh.scale;
  const len = Number.isFinite(hairState.length) ? hairState.length : 1.0;

  // Crown base cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat
  );
  cap.position.set(hp.x, hp.y + hs.y * 0.08, hp.z - hs.z * 0.02);
  cap.scale.set(hs.x * 1.06, hs.y * 1.05, hs.z * 1.07);
  cap.castShadow = true;
  g.add(cap);

  if (styleId === 'short') {
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 1.4, hs.y * 0.22 * len, hs.z * 0.5), mat);
    fringe.position.set(hp.x, hp.y + hs.y * 0.72, hp.z + hs.z * 0.62);
    fringe.rotation.x = 0.25;
    g.add(fringe);
  } else if (styleId === 'medium' || styleId === 'straight') {
    const backLen = (styleId === 'straight' ? 1.55 : 1.15) * len;
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(hs.x * 0.96, hs.x * 0.9, hs.y * backLen, 20),
      mat
    );
    back.position.set(hp.x, hp.y - hs.y * (0.35 + 0.35 * len), hp.z - hs.z * 0.32);
    back.scale.set(1, 1, 0.58);
    g.add(back);

    for (const side of [-1, 1]) {
      const strand = new THREE.Mesh(
        new THREE.CylinderGeometry(hs.x * 0.24, hs.x * 0.16, hs.y * backLen * 0.9, 12),
        mat
      );
      strand.position.set(hp.x + side * hs.x * 0.88, hp.y - hs.y * (0.28 + 0.28 * len), hp.z + hs.z * 0.08);
      g.add(strand);
    }
  } else if (styleId === 'long') {
    const longLen = 2.0 * len;
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(hs.x * 0.98, hs.x * 1.15, hs.y * longLen, 22),
      mat
    );
    back.position.set(hp.x, hp.y - hs.y * (0.45 + 0.5 * len), hp.z - hs.z * 0.34);
    back.scale.set(1.05, 1, 0.55);
    g.add(back);

    for (const side of [-1, 1]) {
      const sideLock = new THREE.Mesh(
        new THREE.CylinderGeometry(hs.x * 0.26, hs.x * 0.2, hs.y * longLen * 0.82, 12),
        mat
      );
      sideLock.position.set(hp.x + side * hs.x * 0.9, hp.y - hs.y * (0.36 + 0.42 * len), hp.z + hs.z * 0.1);
      g.add(sideLock);
    }
  } else if (styleId === 'curly') {
    const clusterGeo = new THREE.SphereGeometry(hs.x * 0.36 * Math.min(1.25, 0.85 + 0.25 * len), 12, 10);
    const offsets = [
      [0, 1.05, 0], [-0.55, 0.92, 0.2], [0.55, 0.92, 0.2],
      [-0.78, 0.58, -0.1], [0.78, 0.58, -0.1], [0, 0.72, -0.78],
      [-0.55, 0.45, -0.68], [0.55, 0.45, -0.68],
      [-0.45, 0.88, 0.55], [0.45, 0.88, 0.55], [0, 0.92, 0.58]
    ];
    for (const [ox, oy, oz] of offsets) {
      const puff = new THREE.Mesh(clusterGeo, mat);
      puff.position.set(hp.x + ox * hs.x, hp.y + oy * hs.y, hp.z + oz * hs.z);
      g.add(puff);
    }
  }

  return g;
}

function buildFacialHairGroup(nodes, appearance) {
  const g = new THREE.Group();
  g.name = 'appearance:facial-hair';
  if (!nodes.headMesh) return g;

  const hp = nodes.headMesh.position;
  const hs = nodes.headMesh.scale;
  const mat = makePbrMaterial(appearance.hair?.material || { color: '#1F1B18', roughness: 0.88 });

  // Eyebrows
  const browStyle = appearance.facialHair?.eyebrows?.styleId || 'none';
  if (browStyle !== 'none' && nodes.leftEye && nodes.rightEye) {
    const thickness = browStyle === 'thick' ? 0.09 : browStyle === 'arched' ? 0.055 : 0.065;
    for (const [side, eye] of [[-1, nodes.leftEye], [1, nodes.rightEye]]) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.34, hs.y * thickness, hs.z * 0.09), mat);
      brow.position.set(eye.position.x, eye.position.y + hs.y * 0.14, eye.position.z + hs.z * 0.02);
      brow.rotation.z = browStyle === 'arched' ? side * -0.18 : side * -0.05;
      g.add(brow);
    }
  }

  // Mustache
  const mustacheStyle = appearance.facialHair?.mustache?.styleId || 'none';
  if (mustacheStyle !== 'none' && nodes.mouth) {
    const mp = nodes.mouth.position;
    if (mustacheStyle === 'classic') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.56, hs.y * 0.10, hs.z * 0.14), mat);
      m.position.set(mp.x, mp.y + hs.y * 0.11, mp.z + hs.z * 0.06);
      g.add(m);
    } else if (mustacheStyle === 'handlebar') {
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CylinderGeometry(hs.x * 0.04, hs.x * 0.075, hs.x * 0.36, 10), mat);
        wing.position.set(mp.x + side * hs.x * 0.2, mp.y + hs.y * 0.09, mp.z + hs.z * 0.06);
        wing.rotation.z = side * 1.25;
        g.add(wing);
      }
    }
  }

  // Beard
  const beardStyle = appearance.facialHair?.beard?.styleId || 'none';
  if (beardStyle !== 'none' && nodes.jaw) {
    const jp = nodes.jaw.position;
    const js = nodes.jaw.scale;
    const beardMat = beardStyle === 'stubble'
      ? makePbrMaterial({ ...(appearance.hair?.material || {}), opacity: 0.45, roughness: 0.95 })
      : mat;
    const scaleY = beardStyle === 'full' ? 1.15 : beardStyle === 'short' ? 0.85 : 0.72;
    const offsetY = beardStyle === 'full' ? -js.y * 0.42 : -js.y * 0.18;
    const beard = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), beardMat);
    beard.position.set(jp.x, jp.y + offsetY, jp.z + js.z * 0.24);
    beard.scale.set(js.x * 1.04, js.y * scaleY, js.z * 0.92);
    g.add(beard);
  }

  return g;
}

function getLimbRadius(mesh, fallback = 0.06) {
  if (!mesh) return fallback;
  const baseR = mesh.userData?.baseRadius ?? fallback;
  return baseR * (mesh.scale?.x || 1);
}

function getLimbLength(mesh, fallback = 0.3) {
  if (!mesh) return fallback;
  const baseL = mesh.userData?.baseLength ?? fallback;
  return baseL * (mesh.scale?.y || 1);
}

function buildClothingGroup(nodes, clothing) {
  const g = new THREE.Group();
  g.name = 'appearance:clothing';
  if (!nodes.chest || !nodes.pelvis) return g;

  const chestP = nodes.chest.position;
  const chestS = nodes.chest.scale;
  const pelvisP = nodes.pelvis.position;
  const pelvisS = nodes.pelvis.scale;
  const waistS = nodes.waist ? nodes.waist.scale : chestS;
  const waistP = nodes.waist ? nodes.waist.position : pelvisP;

  const outfitId = clothing?.outfit?.styleId || 'none';
  const topId = outfitId !== 'none' ? 'none' : (clothing?.top?.styleId || 'none');
  const bottomId = outfitId !== 'none' ? 'none' : (clothing?.bottom?.styleId || 'none');

  // Helper for torso shell garment
  const addTorsoShell = (mat, clearance = 1.08, includeSleeves = 'short', extraLength = 0) => {
    const topY = chestP.y + chestS.y * 0.92;
    const bottomY = pelvisP.y + pelvisS.y * 0.15 - extraLength;
    const h = Math.max(0.1, topY - bottomY);
    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(chestS.x * clearance, waistS.x * clearance * 1.02, h, 22),
      mat
    );
    torsoMesh.position.set(0, (topY + bottomY) * 0.5, 0);
    torsoMesh.scale.set(1, 1, (chestS.z / Math.max(0.05, chestS.x)) * 1.05);
    torsoMesh.castShadow = true;
    g.add(torsoMesh);

    if (includeSleeves !== 'none') {
      for (const side of ['left', 'right']) {
        const arm = nodes.arms?.[side];
        const upperArm = arm?.upperArm || arm?.upper;
        if (!upperArm) continue;
        const sx = getLimbRadius(upperArm, 0.048) * (clearance + 0.05);
        const sLen = getLimbLength(upperArm, 0.28) * (includeSleeves === 'long' ? 1.0 : 0.72);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(sx * 0.9, sx, sLen, 14), mat);
        sleeve.position.copy(upperArm.position);
        sleeve.quaternion.copy(upperArm.quaternion);
        sleeve.userData.rigBoneId = side === 'left' ? 'LeftUpperArm' : 'RightUpperArm';
        g.add(sleeve);

        if (includeSleeves === 'long' && arm.forearm) {
          const fx = getLimbRadius(arm.forearm, 0.04) * (clearance + 0.04);
          const fLen = getLimbLength(arm.forearm, 0.25) * 0.92;
          const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(fx * 0.88, fx, fLen, 14), mat);
          lowerSleeve.position.copy(arm.forearm.position);
          lowerSleeve.quaternion.copy(arm.forearm.quaternion);
          lowerSleeve.userData.rigBoneId = side === 'left' ? 'LeftForearm' : 'RightForearm';
          g.add(lowerSleeve);
        }
      }
    }
  };

  // Full Outfit overrides separates visually
  if (outfitId !== 'none') {
    const def = getAppearanceAsset('outfit', outfitId);
    const mat = makePbrMaterial(clothing.outfit.material, { doubleSide: true });
    const c = def?.clearance || 1.1;
    if (outfitId === 'dress') {
      addTorsoShell(mat, c, 'short', 0);
      const legL = nodes.legs?.left;
      const skirtBottomY = legL?.knee ? legL.knee.position.y - 0.14 : pelvisP.y - 0.5;
      const skirtTopY = waistP.y;
      const skirtH = Math.max(0.25, skirtTopY - skirtBottomY);
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(waistS.x * 1.06, pelvisS.x * 1.72, skirtH, 26),
        mat
      );
      skirt.position.set(0, (skirtTopY + skirtBottomY) * 0.5, 0);
      skirt.castShadow = true;
      g.add(skirt);
    } else if (outfitId === 'traditional') {
      addTorsoShell(mat, c, 'long', 0);
      const legL = nodes.legs?.left;
      const robeBottomY = legL?.ankle ? legL.ankle.position.y + 0.04 : 0.12;
      const robeTopY = chestP.y;
      const robeH = Math.max(0.4, robeTopY - robeBottomY);
      const robe = new THREE.Mesh(
        new THREE.CylinderGeometry(chestS.x * 1.08, pelvisS.x * 1.38, robeH, 26),
        mat
      );
      robe.position.set(0, (robeTopY + robeBottomY) * 0.5, 0);
      robe.castShadow = true;
      g.add(robe);
    } else if (outfitId === 'sportswear') {
      addTorsoShell(mat, c, 'short', 0);
      const trimMat = makePbrMaterial({ color: '#00E5FF', roughness: 0.45, metalness: 0.2 });
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(chestS.x * 2.08, 0.035, chestS.z * 2.06),
        trimMat
      );
      stripe.position.set(0, chestP.y, 0);
      g.add(stripe);
      for (const side of ['left', 'right']) {
        const leg = nodes.legs?.[side];
        if (!leg?.thigh) continue;
        const tLen = getLimbLength(leg.thigh, 0.42) * 0.65;
        const tRad = getLimbRadius(leg.thigh, 0.075);
        const sMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(tRad * 1.16, tRad * 1.1, tLen, 16),
          mat
        );
        sMesh.position.set(leg.thigh.position.x, leg.thigh.position.y + tLen * 0.22, leg.thigh.position.z);
        sMesh.userData.rigBoneId = side === 'left' ? 'LeftThigh' : 'RightThigh';
        g.add(sMesh);
      }
    }
    return g;
  }

  // Tops
  if (topId !== 'none') {
    const def = getAppearanceAsset('top', topId);
    const mat = makePbrMaterial(clothing.top.material, { doubleSide: true });
    const c = def?.clearance || 1.08;
    const isLong = topId === 'shirt' || topId === 'jacket' || topId === 'hoodie';
    addTorsoShell(mat, c, isLong ? 'long' : 'short', topId === 'jacket' ? 0.06 : 0);

    if (topId === 'shirt' || topId === 'jacket') {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(getLimbRadius(nodes.neck, 0.065) * 1.38, 0.016, 10, 20),
        mat
      );
      collar.position.set(0, chestP.y + chestS.y * 0.96, 0);
      collar.rotation.x = Math.PI / 2;
      g.add(collar);
    }
    if (topId === 'hoodie' && nodes.headMesh) {
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(nodes.headMesh.scale.x * 1.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
        mat
      );
      hood.position.set(0, nodes.headMesh.position.y - nodes.headMesh.scale.y * 0.55, -nodes.headMesh.scale.z * 0.45);
      hood.rotation.x = -0.65;
      g.add(hood);
    }
  }

  // Bottoms
  if (bottomId !== 'none') {
    const def = getAppearanceAsset('bottom', bottomId);
    const mat = makePbrMaterial(clothing.bottom.material, { doubleSide: true });
    const c = def?.clearance || 1.08;

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(pelvisS.x * c, pelvisS.x * (c + 0.02), pelvisS.y * 1.4, 22),
      mat
    );
    belt.position.set(0, pelvisP.y, 0);
    belt.scale.set(1, 1, Math.max(0.7, pelvisS.z / Math.max(0.05, pelvisS.x)) * 1.08);
    g.add(belt);

    for (const side of ['left', 'right']) {
      const leg = nodes.legs?.[side];
      if (!leg?.thigh) continue;
      const tLen = getLimbLength(leg.thigh, 0.42) * (bottomId === 'sport-shorts' ? 0.62 : 1.0);
      const tRad = getLimbRadius(leg.thigh, 0.075);
      const tMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(tRad * (c + 0.06), tRad * (c + 0.02), tLen, 16),
        mat
      );
      tMesh.position.set(
        leg.thigh.position.x,
        bottomId === 'sport-shorts' ? leg.thigh.position.y + tLen * 0.25 : leg.thigh.position.y,
        leg.thigh.position.z
      );
      tMesh.quaternion.copy(leg.thigh.quaternion);
      tMesh.userData.rigBoneId = side === 'left' ? 'LeftThigh' : 'RightThigh';
      g.add(tMesh);

      if (bottomId !== 'sport-shorts' && leg.shin) {
        const sLen = getLimbLength(leg.shin, 0.42);
        const sRad = getLimbRadius(leg.shin, 0.06);
        const sMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(sRad * (c + 0.05), sRad * (c + 0.01), sLen, 16),
          mat
        );
        sMesh.position.copy(leg.shin.position);
        sMesh.quaternion.copy(leg.shin.quaternion);
        sMesh.userData.rigBoneId = side === 'left' ? 'LeftCalf' : 'RightCalf';
        g.add(sMesh);
      }
    }
  }

  return g;
}

function buildFootwearGroup(nodes, footwear) {
  const g = new THREE.Group();
  g.name = 'appearance:footwear';
  const styleId = footwear?.styleId || 'none';
  if (styleId === 'none') return g;

  const mat = makePbrMaterial(footwear.material);
  const soleMat = makePbrMaterial({ color: styleId === 'sneakers' ? '#E2E8F0' : '#0F172A', roughness: 0.9, metalness: 0.02 });

  for (const side of ['left', 'right']) {
    const leg = nodes.legs?.[side];
    if (!leg?.foot) continue;
    const fp = leg.foot.position;
    const fs = leg.foot.scale;

    const shoeW = fs.x * 2.25;
    const shoeH = styleId === 'sandals' ? fs.y * 0.72 : styleId === 'boots' ? fs.y * 2.2 : fs.y * 1.45;
    const shoeL = fs.z * 2.25;

    // Main sole
    const sole = new THREE.Mesh(new THREE.BoxGeometry(shoeW * 1.04, fs.y * 0.48, shoeL * 1.04), soleMat);
    sole.position.set(fp.x, Math.max(0.015, fp.y - fs.y * 0.42), fp.z);
    sole.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
    g.add(sole);

    if (styleId === 'sandals') {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(shoeW * 1.02, fs.y * 0.25, shoeL * 0.35), mat);
      strap.position.set(fp.x, fp.y + fs.y * 0.12, fp.z + shoeL * 0.15);
      strap.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
      g.add(strap);
    } else {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(shoeW, shoeH, shoeL), mat);
      upper.position.set(fp.x, fp.y + shoeH * 0.16, fp.z);
      upper.castShadow = true;
      upper.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
      g.add(upper);

      if (styleId === 'boots' && leg.ankle) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(fs.x * 1.05, fs.x * 1.08, fs.y * 3.1, 14),
          mat
        );
        cuff.position.set(fp.x, fp.y + fs.y * 2.1, leg.ankle.position.z);
        cuff.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
        g.add(cuff);
      }
    }
  }

  return g;
}

function buildAccessoriesGroup(nodes, accessories = {}) {
  const g = new THREE.Group();
  g.name = 'appearance:accessories';

  const headP = nodes.headMesh?.position;
  const headS = nodes.headMesh?.scale;

  // Glasses
  if (accessories.glasses?.enabled && headP && nodes.leftEye && nodes.rightEye) {
    const frameMat = makePbrMaterial(accessories.glasses.material);
    const lensMat = makePbrMaterial({ color: '#00E5FF', roughness: 0.12, metalness: 0.15, opacity: 0.42 });
    const z = Math.max(nodes.leftEye.position.z, nodes.rightEye.position.z) + headS.z * 0.18;
    const y = (nodes.leftEye.position.y + nodes.rightEye.position.y) * 0.5;
    for (const eye of [nodes.leftEye, nodes.rightEye]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(headS.x * 0.24, 0.008, 10, 20), frameMat);
      rim.position.set(eye.position.x, y, z);
      rim.userData.rigBoneId = 'Head';
      g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(headS.x * 0.23, 18), lensMat);
      lens.position.set(eye.position.x, y, z - 0.002);
      lens.userData.rigBoneId = 'Head';
      g.add(lens);
    }
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(nodes.rightEye.position.x - nodes.leftEye.position.x) * 0.45, 0.012, 0.012),
      frameMat
    );
    bridge.position.set(0, y + 0.01, z);
    bridge.userData.rigBoneId = 'Head';
    g.add(bridge);
  }

  // Hat
  if (accessories.hat?.enabled && headP) {
    const mat = makePbrMaterial(accessories.hat.material);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(headS.x * 1.55, headS.x * 1.62, headS.y * 0.12, 24), mat);
    brim.position.set(headP.x, headP.y + headS.y * 0.82, headP.z);
    brim.userData.rigBoneId = 'Head';
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(headS.x * 0.92, headS.x * 1.04, headS.y * 0.65, 22), mat);
    crown.position.set(headP.x, headP.y + headS.y * 1.15, headP.z);
    crown.userData.rigBoneId = 'Head';
    g.add(crown);
  }

  // Cap
  if (accessories.cap?.enabled && headP) {
    const mat = makePbrMaterial(accessories.cap.material);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(headS.x * 1.08, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat
    );
    dome.position.set(headP.x, headP.y + headS.y * 0.35, headP.z);
    dome.userData.rigBoneId = 'Head';
    g.add(dome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(headS.x * 1.25, headS.y * 0.09, headS.z * 0.95), mat);
    visor.position.set(headP.x, headP.y + headS.y * 0.52, headP.z + headS.z * 0.98);
    visor.rotation.x = 0.12;
    visor.userData.rigBoneId = 'Head';
    g.add(visor);
  }

  // Necklace
  if (accessories.necklace?.enabled && nodes.neck) {
    const mat = makePbrMaterial(accessories.necklace.material);
    const np = nodes.neck.position;
    const neckR = getLimbRadius(nodes.neck, 0.065);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(neckR * 1.48, 0.011, 10, 24), mat);
    ring.position.set(0, np.y - 0.03, 0.02);
    ring.rotation.x = Math.PI * 0.42;
    ring.userData.rigBoneId = 'Neck';
    g.add(ring);
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.022), mat);
    pendant.position.set(0, np.y - 0.08, neckR * 1.58);
    pendant.userData.rigBoneId = 'Neck';
    g.add(pendant);
  }

  // Earrings
  if (accessories.earrings?.enabled && nodes.leftEar && nodes.rightEar) {
    const mat = makePbrMaterial(accessories.earrings.material);
    for (const ear of [nodes.leftEar, nodes.rightEar]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0045, 8, 16), mat);
      hoop.position.set(ear.position.x, ear.position.y - ear.scale.y * 0.95, ear.position.z);
      hoop.rotation.y = Math.PI / 2;
      hoop.userData.rigBoneId = 'Head';
      g.add(hoop);
    }
  }

  // Watch (left wrist)
  if (accessories.watch?.enabled && nodes.arms?.left?.wrist) {
    const mat = makePbrMaterial(accessories.watch.material);
    const wp = nodes.arms.left.wrist.position;
    const wr = nodes.arms.left.wrist.scale.x || 0.035;
    const band = new THREE.Mesh(new THREE.TorusGeometry(wr * 1.18, 0.009, 10, 20), mat);
    band.position.copy(wp);
    band.rotation.x = Math.PI / 2;
    band.userData.rigBoneId = 'LeftHand';
    g.add(band);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(wr * 0.65, wr * 0.65, 0.014, 16),
      makePbrMaterial({ color: '#00E5FF', roughness: 0.15, metalness: 0.7 })
    );
    dial.position.set(wp.x - wr * 1.05, wp.y, wp.z);
    dial.rotation.z = Math.PI / 2;
    dial.userData.rigBoneId = 'LeftHand';
    g.add(dial);
  }

  // Bag (right hip strap)
  if (accessories.bag?.enabled && nodes.pelvis && nodes.chest) {
    const mat = makePbrMaterial(accessories.bag.material);
    const pp = nodes.pelvis.position;
    const ps = nodes.pelvis.scale;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.22), mat);
    body.position.set(ps.x * 1.48, pp.y - 0.02, 0.02);
    body.castShadow = true;
    body.userData.rigBoneId = 'Pelvis';
    g.add(body);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(nodes.chest.scale.x * 1.25, 0.012, 8, 28), mat);
    strap.position.set(0.06, (nodes.chest.position.y + pp.y) * 0.52, 0.01);
    strap.rotation.set(0.15, 0.35, -0.58);
    strap.userData.rigBoneId = 'Chest';
    g.add(strap);
  }

  return g;
}

export function applyAppearanceToHumanoid(characterRoot, rawAppearance = {}) {
  const ud = characterRoot?.userData;
  if (!ud?.nodes) return { applied: false, meshCount: 0 };

  const characterType = ud.characterType || 'male';
  const appearance = normalizeAppearance(rawAppearance, characterType);

  // 1. Apply real PBR skin material properties
  applySkinMaterialToCharacter(characterRoot, appearance.skin);

  // 2. Rebuild managed 3D appearance group cleanly (disposing previous meshes/materials)
  const container = getOrCreateAppearanceGroup(characterRoot);
  disposeGroup(container);

  container.add(buildHairGroup(ud.nodes, appearance.hair));
  container.add(buildFacialHairGroup(ud.nodes, appearance));
  container.add(buildClothingGroup(ud.nodes, appearance.clothing));
  container.add(buildFootwearGroup(ud.nodes, appearance.footwear));
  container.add(buildAccessoriesGroup(ud.nodes, appearance.accessories));

  let meshCount = 0;
  container.traverse((obj) => {
    if (obj.isMesh) meshCount += 1;
  });

  ud.lastAppearance = appearance;
  return { applied: true, meshCount };
}

export function clearAppearanceFromHumanoid(characterRoot) {
  const container = characterRoot?.getObjectByName?.(APPEARANCE_GROUP_NAME);
  if (container) disposeGroup(container);
  const nodes = characterRoot?.userData?.nodes;
  if (nodes?.hairCap) nodes.hairCap.visible = true;
  if (nodes?.hairBack) nodes.hairBack.visible = true;
}
