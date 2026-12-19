// Phase 4 / 5.8 — Procedural 3D Appearance Renderer for Three.js
// Builds real 3D meshes for Hair, Facial Hair, Clothing, Footwear & Accessories,
// synchronized accurately with ALL 44 Anatomy Morphs AND coarse body-part adjustments
// across Male, Female, and Child templates, with safe texture/material/geometry disposal.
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
  const summary = { geometriesDisposed: 0, materialsDisposed: 0, texturesDisposed: 0 };
  if (!group) return summary;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  group.traverse((obj) => {
    if (obj.geometry && !geometries.has(obj.geometry)) {
      geometries.add(obj.geometry);
      obj.geometry.dispose();
      summary.geometriesDisposed += 1;
    }
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (!m || materials.has(m)) continue;
        materials.add(m);
        for (const val of Object.values(m)) {
          if (val && val.isTexture && !textures.has(val) && typeof val.dispose === 'function') {
            textures.add(val);
            val.dispose();
            summary.texturesDisposed += 1;
          }
        }
        if (typeof m.dispose === 'function') {
          m.dispose();
          summary.materialsDisposed += 1;
        }
      }
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  return summary;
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

function getPartScaleVec(parts, partName) {
  const s = parts?.[partName]?.scale;
  if (!s) return new THREE.Vector3(1, 1, 1);
  return new THREE.Vector3(
    Number.isFinite(s.x) && s.x > 0 ? s.x : 1,
    Number.isFinite(s.y) && s.y > 0 ? s.y : 1,
    Number.isFinite(s.z) && s.z > 0 ? s.z : 1
  );
}

function effPos(node, partScale) {
  if (!node?.position) return new THREE.Vector3(0, 0, 0);
  return new THREE.Vector3(
    node.position.x * partScale.x,
    node.position.y * partScale.y,
    node.position.z * partScale.z
  );
}

function effScale(node, partScale) {
  if (!node?.scale) return new THREE.Vector3(1, 1, 1);
  return new THREE.Vector3(
    node.scale.x * partScale.x,
    node.scale.y * partScale.y,
    node.scale.z * partScale.z
  );
}

function getLimbRadius(mesh, partScale, axis = 'x', fallback = 0.06) {
  if (!mesh) return fallback;
  const baseR = mesh.userData?.baseRadius ?? fallback;
  const localScale = axis === 'z' ? (mesh.scale?.z || 1) : (mesh.scale?.x || 1);
  const groupScale = axis === 'z' ? partScale.z : partScale.x;
  return baseR * localScale * groupScale;
}

function getLimbLength(mesh, partScale, fallback = 0.3) {
  if (!mesh) return fallback;
  const baseL = mesh.userData?.baseLength ?? fallback;
  return baseL * (mesh.scale?.y || 1) * partScale.y;
}

function getLimbWorldQuat(mesh, partScale) {
  if (!mesh?.quaternion) return new THREE.Quaternion();
  if (Math.abs(partScale.x - partScale.y) < 1e-4 && Math.abs(partScale.y - partScale.z) < 1e-4) {
    return mesh.quaternion.clone();
  }
  const baseLen = mesh.userData?.baseLength ?? 0.3;
  const halfScaled = baseLen * (mesh.scale?.y || 1) * 0.5;
  const dirLocal = new THREE.Vector3(0, halfScaled, 0).applyQuaternion(mesh.quaternion);
  const dirWorld = new THREE.Vector3(
    dirLocal.x * partScale.x,
    dirLocal.y * partScale.y,
    dirLocal.z * partScale.z
  );
  if (dirWorld.lengthSq() < 1e-8) return mesh.quaternion.clone();
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirWorld.normalize());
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

function buildHairGroup(nodes, parts, hairState) {
  const g = new THREE.Group();
  g.name = 'appearance:hair';

  // Hide legacy static hair cap/back so Phase 4 3D hair takes full control
  if (nodes.hairCap) nodes.hairCap.visible = false;
  if (nodes.hairBack) nodes.hairBack.visible = false;

  const styleId = hairState?.styleId || 'none';
  if (styleId === 'none' || !nodes.headMesh) return g;

  const headScale = getPartScaleVec(parts, 'head');
  const mat = makePbrMaterial(hairState.material, { doubleSide: true });
  const hp = effPos(nodes.headMesh, headScale);
  const hs = effScale(nodes.headMesh, headScale);
  const len = Number.isFinite(hairState.length) ? hairState.length : 1.0;

  // Crown base cap (elliptical match to head X/Y/Z)
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat
  );
  cap.name = 'hair-cap-mesh';
  cap.position.set(hp.x, hp.y + hs.y * 0.08, hp.z - hs.z * 0.02);
  cap.scale.set(hs.x * 1.06, hs.y * 1.05, hs.z * 1.07);
  cap.userData.rigBoneId = 'Head';
  cap.castShadow = true;
  g.add(cap);

  if (styleId === 'short') {
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 1.4, hs.y * 0.22 * len, hs.z * 0.5), mat);
    fringe.name = 'hair-fringe';
    fringe.position.set(hp.x, hp.y + hs.y * 0.72, hp.z + hs.z * 0.62);
    fringe.rotation.x = 0.25;
    fringe.userData.rigBoneId = 'Head';
    g.add(fringe);
  } else if (styleId === 'medium' || styleId === 'straight') {
    const backLen = (styleId === 'straight' ? 1.55 : 1.15) * len;
    const zScale = Math.max(0.45, (hs.z / Math.max(0.04, hs.x)) * 0.58);
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(hs.x * 0.96, hs.x * 0.9, hs.y * backLen, 20),
      mat
    );
    back.name = 'hair-back-volume';
    back.position.set(hp.x, hp.y - hs.y * (0.35 + 0.35 * len), hp.z - hs.z * 0.34);
    back.scale.set(1, 1, zScale);
    back.userData.rigBoneId = 'Head';
    g.add(back);

    for (const side of [-1, 1]) {
      const strand = new THREE.Mesh(
        new THREE.CylinderGeometry(hs.x * 0.24, hs.x * 0.16, hs.y * backLen * 0.9, 12),
        mat
      );
      strand.name = `hair-strand-${side < 0 ? 'left' : 'right'}`;
      strand.position.set(hp.x + side * hs.x * 0.88, hp.y - hs.y * (0.28 + 0.28 * len), hp.z + hs.z * 0.08);
      strand.scale.set(1, 1, Math.max(0.7, hs.z / Math.max(0.04, hs.x)));
      strand.userData.rigBoneId = 'Head';
      g.add(strand);
    }
  } else if (styleId === 'long') {
    const longLen = 2.0 * len;
    const zScale = Math.max(0.45, (hs.z / Math.max(0.04, hs.x)) * 0.55);
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(hs.x * 0.98, hs.x * 1.15, hs.y * longLen, 22),
      mat
    );
    back.name = 'hair-back-long';
    back.position.set(hp.x, hp.y - hs.y * (0.45 + 0.5 * len), hp.z - hs.z * 0.36);
    back.scale.set(1.05, 1, zScale);
    back.userData.rigBoneId = 'Head';
    g.add(back);

    for (const side of [-1, 1]) {
      const sideLock = new THREE.Mesh(
        new THREE.CylinderGeometry(hs.x * 0.26, hs.x * 0.2, hs.y * longLen * 0.82, 12),
        mat
      );
      sideLock.name = `hair-lock-${side < 0 ? 'left' : 'right'}`;
      sideLock.position.set(hp.x + side * hs.x * 0.9, hp.y - hs.y * (0.36 + 0.42 * len), hp.z + hs.z * 0.1);
      sideLock.scale.set(1, 1, Math.max(0.7, hs.z / Math.max(0.04, hs.x)));
      sideLock.userData.rigBoneId = 'Head';
      g.add(sideLock);
    }
  } else if (styleId === 'curly') {
    const baseScale = Math.min(1.25, 0.85 + 0.25 * len);
    const clusterGeo = new THREE.SphereGeometry(1, 12, 10);
    const puffScaleX = hs.x * 0.36 * baseScale;
    const puffScaleY = hs.y * 0.30 * baseScale;
    const puffScaleZ = hs.z * 0.35 * baseScale;
    const offsets = [
      [0, 1.05, 0], [-0.55, 0.92, 0.2], [0.55, 0.92, 0.2],
      [-0.78, 0.58, -0.1], [0.78, 0.58, -0.1], [0, 0.72, -0.78],
      [-0.55, 0.45, -0.68], [0.55, 0.45, -0.68],
      [-0.45, 0.88, 0.55], [0.45, 0.88, 0.55], [0, 0.92, 0.58]
    ];
    for (const [ox, oy, oz] of offsets) {
      const puff = new THREE.Mesh(clusterGeo, mat);
      puff.name = 'hair-curl-puff';
      puff.position.set(hp.x + ox * hs.x, hp.y + oy * hs.y, hp.z + oz * hs.z);
      puff.scale.set(puffScaleX, puffScaleY, puffScaleZ);
      puff.userData.rigBoneId = 'Head';
      g.add(puff);
    }
  }

  return g;
}

function buildFacialHairGroup(nodes, parts, appearance) {
  const g = new THREE.Group();
  g.name = 'appearance:facial-hair';
  if (!nodes.headMesh) return g;

  const headScale = getPartScaleVec(parts, 'head');
  const hs = effScale(nodes.headMesh, headScale);
  const mat = makePbrMaterial(appearance.hair?.material || { color: '#1F1B18', roughness: 0.88 });

  // Eyebrows
  const browStyle = appearance.facialHair?.eyebrows?.styleId || 'none';
  if (browStyle !== 'none' && nodes.leftEye && nodes.rightEye) {
    const thickness = browStyle === 'thick' ? 0.09 : browStyle === 'arched' ? 0.055 : 0.065;
    for (const [side, eye] of [[-1, nodes.leftEye], [1, nodes.rightEye]]) {
      const ep = effPos(eye, headScale);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.34, hs.y * thickness, hs.z * 0.09), mat);
      brow.name = `eyebrow-${side < 0 ? 'left' : 'right'}`;
      brow.position.set(ep.x, ep.y + hs.y * 0.14, ep.z + hs.z * 0.02);
      brow.rotation.z = browStyle === 'arched' ? side * -0.18 : side * -0.05;
      brow.userData.rigBoneId = 'Head';
      g.add(brow);
    }
  }

  // Mustache
  const mustacheStyle = appearance.facialHair?.mustache?.styleId || 'none';
  if (mustacheStyle !== 'none' && nodes.mouth) {
    const mp = effPos(nodes.mouth, headScale);
    if (mustacheStyle === 'classic') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.56, hs.y * 0.10, hs.z * 0.14), mat);
      m.name = 'mustache-classic';
      m.position.set(mp.x, mp.y + hs.y * 0.11, mp.z + hs.z * 0.06);
      m.userData.rigBoneId = 'Head';
      g.add(m);
    } else if (mustacheStyle === 'handlebar') {
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CylinderGeometry(hs.x * 0.04, hs.x * 0.075, hs.x * 0.36, 10), mat);
        wing.name = `mustache-wing-${side < 0 ? 'left' : 'right'}`;
        wing.position.set(mp.x + side * hs.x * 0.2, mp.y + hs.y * 0.09, mp.z + hs.z * 0.06);
        wing.rotation.z = side * 1.25;
        wing.userData.rigBoneId = 'Head';
        g.add(wing);
      }
    }
  }

  // Beard
  const beardStyle = appearance.facialHair?.beard?.styleId || 'none';
  if (beardStyle !== 'none' && nodes.jaw) {
    const jp = effPos(nodes.jaw, headScale);
    const js = effScale(nodes.jaw, headScale);
    const beardMat = beardStyle === 'stubble'
      ? makePbrMaterial({ ...(appearance.hair?.material || {}), opacity: 0.45, roughness: 0.95 })
      : mat;
    const scaleY = beardStyle === 'full' ? 1.15 : beardStyle === 'short' ? 0.85 : 0.72;
    const offsetY = beardStyle === 'full' ? -js.y * 0.42 : -js.y * 0.18;
    const beard = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), beardMat);
    beard.name = 'beard-mesh';
    beard.position.set(jp.x, jp.y + offsetY, jp.z + js.z * 0.24);
    beard.scale.set(js.x * 1.04, js.y * scaleY, js.z * 0.94);
    beard.userData.rigBoneId = 'Head';
    g.add(beard);
  }

  return g;
}

function buildClothingGroup(nodes, parts, clothing) {
  const g = new THREE.Group();
  g.name = 'appearance:clothing';
  if (!nodes.chest || !nodes.pelvis) return g;

  const torsoScale = getPartScaleVec(parts, 'torso');
  const headScale = getPartScaleVec(parts, 'head');
  const armsScale = getPartScaleVec(parts, 'arms');
  const legsScale = getPartScaleVec(parts, 'legs');

  const chestP = effPos(nodes.chest, torsoScale);
  const chestS = effScale(nodes.chest, torsoScale);
  const pelvisP = effPos(nodes.pelvis, torsoScale);
  const pelvisS = effScale(nodes.pelvis, torsoScale);
  const waistS = nodes.waist ? effScale(nodes.waist, torsoScale) : chestS;
  const waistP = nodes.waist ? effPos(nodes.waist, torsoScale) : pelvisP;

  const outfitId = clothing?.outfit?.styleId || 'none';
  const topId = outfitId !== 'none' ? 'none' : (clothing?.top?.styleId || 'none');
  const bottomId = outfitId !== 'none' ? 'none' : (clothing?.bottom?.styleId || 'none');

  // Helper for anatomically synchronized torso shell garment (accounts for chest/waist/pelvis X, Y & Z)
  const addTorsoShell = (mat, clearance = 1.08, includeSleeves = 'short', extraLength = 0) => {
    const topY = chestP.y + chestS.y * 0.92;
    const bottomY = pelvisP.y + pelvisS.y * 0.12 - extraLength;
    const h = Math.max(0.08, topY - bottomY);
    const bottomAnchorX = Math.max(waistS.x, pelvisS.x * 0.94);
    const bottomAnchorZ = Math.max(waistS.z, pelvisS.z * 0.94);
    const topRX = chestS.x * clearance;
    const botRX = bottomAnchorX * clearance * 1.02;
    const topRZ = chestS.z * clearance;
    const botRZ = bottomAnchorZ * clearance * 1.02;
    const zScale = Math.max(0.65, ((topRZ + botRZ) * 0.5) / Math.max(0.04, (topRX + botRX) * 0.5));

    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(topRX, botRX, h, 22),
      mat
    );
    torsoMesh.name = 'clothing-torso-shell';
    torsoMesh.position.set(0, (topY + bottomY) * 0.5, 0);
    torsoMesh.scale.set(1, 1, zScale);
    torsoMesh.userData.partName = 'torso';
    torsoMesh.castShadow = true;
    g.add(torsoMesh);

    if (includeSleeves !== 'none') {
      for (const side of ['left', 'right']) {
        const arm = nodes.arms?.[side];
        const upperArm = arm?.upperArm || arm?.upper;
        if (!upperArm) continue;
        const sx = getLimbRadius(upperArm, armsScale, 'x', 0.048) * (clearance + 0.05);
        const sz = getLimbRadius(upperArm, armsScale, 'z', 0.048) * (clearance + 0.05);
        const sLen = getLimbLength(upperArm, armsScale, 0.28) * (includeSleeves === 'long' ? 1.0 : 0.72);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(sx * 0.9, sx, sLen, 14), mat);
        sleeve.name = `clothing-sleeve-${side}`;
        sleeve.position.copy(effPos(upperArm, armsScale));
        sleeve.quaternion.copy(getLimbWorldQuat(upperArm, armsScale));
        sleeve.scale.set(1, 1, Math.max(0.65, sz / Math.max(0.02, sx)));
        sleeve.userData.rigBoneId = side === 'left' ? 'LeftUpperArm' : 'RightUpperArm';
        g.add(sleeve);

        if (includeSleeves === 'long' && arm.forearm) {
          const fx = getLimbRadius(arm.forearm, armsScale, 'x', 0.04) * (clearance + 0.04);
          const fz = getLimbRadius(arm.forearm, armsScale, 'z', 0.04) * (clearance + 0.04);
          const fLen = getLimbLength(arm.forearm, armsScale, 0.25) * 0.92;
          const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(fx * 0.88, fx, fLen, 14), mat);
          lowerSleeve.name = `clothing-lower-sleeve-${side}`;
          lowerSleeve.position.copy(effPos(arm.forearm, armsScale));
          lowerSleeve.quaternion.copy(getLimbWorldQuat(arm.forearm, armsScale));
          lowerSleeve.scale.set(1, 1, Math.max(0.65, fz / Math.max(0.02, fx)));
          lowerSleeve.userData.rigBoneId = side === 'left' ? 'LeftForearm' : 'RightForearm';
          g.add(lowerSleeve);
        }
      }
    }
  };

  const pelvisDepthRatio = Math.max(0.65, pelvisS.z / Math.max(0.04, pelvisS.x));

  // Full Outfit overrides separates visually
  if (outfitId !== 'none') {
    const def = getAppearanceAsset('outfit', outfitId);
    const mat = makePbrMaterial(clothing.outfit.material, { doubleSide: true });
    const c = def?.clearance || 1.1;
    if (outfitId === 'dress') {
      addTorsoShell(mat, c, 'short', 0);
      const legL = nodes.legs?.left;
      const shinLen = getLimbLength(legL?.shin, legsScale, 0.35);
      const skirtBottomY = legL?.knee
        ? effPos(legL.knee, legsScale).y - shinLen * 0.25
        : pelvisP.y - pelvisS.y * 2.5;
      const skirtTopY = waistP.y;
      const skirtH = Math.max(0.2, skirtTopY - skirtBottomY);
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(waistS.x * 1.06, pelvisS.x * 1.72, skirtH, 26),
        mat
      );
      skirt.name = 'clothing-dress-skirt';
      skirt.position.set(0, (skirtTopY + skirtBottomY) * 0.5, 0);
      skirt.scale.set(1, 1, pelvisDepthRatio);
      skirt.castShadow = true;
      g.add(skirt);
    } else if (outfitId === 'traditional') {
      addTorsoShell(mat, c, 'long', 0);
      const legL = nodes.legs?.left;
      const shinLen = getLimbLength(legL?.shin, legsScale, 0.35);
      const robeBottomY = legL?.ankle
        ? effPos(legL.ankle, legsScale).y + shinLen * 0.08
        : pelvisP.y * 0.14;
      const robeTopY = chestP.y;
      const robeH = Math.max(0.32, robeTopY - robeBottomY);
      const robe = new THREE.Mesh(
        new THREE.CylinderGeometry(chestS.x * 1.08, pelvisS.x * 1.38, robeH, 26),
        mat
      );
      robe.name = 'clothing-traditional-robe';
      robe.position.set(0, (robeTopY + robeBottomY) * 0.5, 0);
      robe.scale.set(1, 1, pelvisDepthRatio);
      robe.castShadow = true;
      g.add(robe);
    } else if (outfitId === 'sportswear') {
      addTorsoShell(mat, c, 'short', 0);
      const trimMat = makePbrMaterial({ color: '#00E5FF', roughness: 0.45, metalness: 0.2 });
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(chestS.x * (c + 0.02) * 2, Math.max(0.02, chestS.y * 0.14), chestS.z * (c + 0.02) * 2),
        trimMat
      );
      stripe.name = 'clothing-sportswear-stripe';
      stripe.position.set(0, chestP.y, 0);
      stripe.userData.partName = 'torso';
      g.add(stripe);
      for (const side of ['left', 'right']) {
        const leg = nodes.legs?.[side];
        if (!leg?.thigh) continue;
        const tLen = getLimbLength(leg.thigh, legsScale, 0.42) * 0.65;
        const tRadX = getLimbRadius(leg.thigh, legsScale, 'x', 0.075);
        const tRadZ = getLimbRadius(leg.thigh, legsScale, 'z', 0.075);
        const tp = effPos(leg.thigh, legsScale);
        const sMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(tRadX * 1.16, tRadX * 1.1, tLen, 16),
          mat
        );
        sMesh.name = `clothing-sportswear-short-${side}`;
        sMesh.position.set(tp.x, tp.y + tLen * 0.22, tp.z);
        sMesh.scale.set(1, 1, Math.max(0.65, tRadZ / Math.max(0.02, tRadX)));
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
    addTorsoShell(mat, c, isLong ? 'long' : 'short', topId === 'jacket' ? pelvisS.y * 0.42 : 0);

    if (topId === 'shirt' || topId === 'jacket') {
      const neckRX = getLimbRadius(nodes.neck, torsoScale, 'x', 0.065);
      const neckRZ = getLimbRadius(nodes.neck, torsoScale, 'z', 0.065);
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(neckRX * 1.38, Math.max(0.008, Math.min(neckRX, neckRZ) * 0.24), 10, 20),
        mat
      );
      collar.name = 'clothing-collar';
      collar.position.set(0, chestP.y + chestS.y * 0.96, 0);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(1, Math.max(0.7, neckRZ / Math.max(0.02, neckRX)), 1);
      collar.userData.rigBoneId = 'Neck';
      g.add(collar);
    }
    if (topId === 'hoodie' && nodes.headMesh) {
      const hp = effPos(nodes.headMesh, headScale);
      const hs = effScale(nodes.headMesh, headScale);
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
        mat
      );
      hood.name = 'clothing-hoodie-hood';
      hood.position.set(hp.x, hp.y - hs.y * 0.55, hp.z - hs.z * 0.45);
      hood.scale.set(hs.x * 1.16, hs.y * 1.12, hs.z * 1.18);
      hood.rotation.x = -0.65;
      hood.userData.rigBoneId = 'Head';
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
    belt.name = 'clothing-bottom-belt';
    belt.position.set(0, pelvisP.y, 0);
    belt.scale.set(1, 1, Math.max(0.65, pelvisDepthRatio * 1.06));
    belt.userData.rigBoneId = 'Pelvis';
    g.add(belt);

    for (const side of ['left', 'right']) {
      const leg = nodes.legs?.[side];
      if (!leg?.thigh) continue;
      const tLen = getLimbLength(leg.thigh, legsScale, 0.42) * (bottomId === 'sport-shorts' ? 0.62 : 1.0);
      const tRadX = getLimbRadius(leg.thigh, legsScale, 'x', 0.075);
      const tRadZ = getLimbRadius(leg.thigh, legsScale, 'z', 0.075);
      const tp = effPos(leg.thigh, legsScale);
      const tMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(tRadX * (c + 0.06), tRadX * (c + 0.02), tLen, 16),
        mat
      );
      tMesh.name = `clothing-thigh-${side}`;
      tMesh.position.set(
        tp.x,
        bottomId === 'sport-shorts' ? tp.y + tLen * 0.25 : tp.y,
        tp.z
      );
      tMesh.quaternion.copy(getLimbWorldQuat(leg.thigh, legsScale));
      tMesh.scale.set(1, 1, Math.max(0.65, tRadZ / Math.max(0.02, tRadX)));
      tMesh.userData.rigBoneId = side === 'left' ? 'LeftThigh' : 'RightThigh';
      g.add(tMesh);

      if (bottomId !== 'sport-shorts' && leg.shin) {
        const sLen = getLimbLength(leg.shin, legsScale, 0.42);
        const sRadX = getLimbRadius(leg.shin, legsScale, 'x', 0.06);
        const sRadZ = getLimbRadius(leg.shin, legsScale, 'z', 0.06);
        const sMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(sRadX * (c + 0.05), sRadX * (c + 0.01), sLen, 16),
          mat
        );
        sMesh.name = `clothing-shin-${side}`;
        sMesh.position.copy(effPos(leg.shin, legsScale));
        sMesh.quaternion.copy(getLimbWorldQuat(leg.shin, legsScale));
        sMesh.scale.set(1, 1, Math.max(0.65, sRadZ / Math.max(0.02, sRadX)));
        sMesh.userData.rigBoneId = side === 'left' ? 'LeftCalf' : 'RightCalf';
        g.add(sMesh);
      }
    }
  }

  return g;
}

function buildFootwearGroup(nodes, parts, footwear) {
  const g = new THREE.Group();
  g.name = 'appearance:footwear';
  const styleId = footwear?.styleId || 'none';
  if (styleId === 'none') return g;

  const legsScale = getPartScaleVec(parts, 'legs');
  const mat = makePbrMaterial(footwear.material);
  const soleMat = makePbrMaterial({ color: styleId === 'sneakers' ? '#E2E8F0' : '#0F172A', roughness: 0.9, metalness: 0.02 });

  for (const side of ['left', 'right']) {
    const leg = nodes.legs?.[side];
    if (!leg?.foot) continue;
    const fp = effPos(leg.foot, legsScale);
    const fs = effScale(leg.foot, legsScale);

    const shoeW = fs.x * 2.25;
    const shoeH = styleId === 'sandals' ? fs.y * 0.72 : styleId === 'boots' ? fs.y * 2.2 : fs.y * 1.45;
    const shoeL = fs.z * 2.25;

    // Main sole
    const sole = new THREE.Mesh(new THREE.BoxGeometry(shoeW * 1.04, fs.y * 0.48, shoeL * 1.04), soleMat);
    sole.name = `footwear-sole-${side}`;
    sole.position.set(fp.x, Math.max(0.015, fp.y - fs.y * 0.42), fp.z);
    sole.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
    g.add(sole);

    if (styleId === 'sandals') {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(shoeW * 1.02, fs.y * 0.25, shoeL * 0.35), mat);
      strap.name = `footwear-strap-${side}`;
      strap.position.set(fp.x, fp.y + fs.y * 0.12, fp.z + shoeL * 0.15);
      strap.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
      g.add(strap);
    } else {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(shoeW, shoeH, shoeL), mat);
      upper.name = `footwear-upper-${side}`;
      upper.position.set(fp.x, fp.y + shoeH * 0.16, fp.z);
      upper.castShadow = true;
      upper.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
      g.add(upper);

      if (styleId === 'boots' && leg.ankle) {
        const ap = effPos(leg.ankle, legsScale);
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(fs.x * 1.05, fs.x * 1.08, fs.y * 3.1, 14),
          mat
        );
        cuff.name = `footwear-cuff-${side}`;
        cuff.position.set(fp.x, fp.y + fs.y * 2.1, ap.z);
        cuff.scale.set(1, 1, Math.max(0.65, fs.z / Math.max(0.02, fs.x * 2.1)));
        cuff.userData.rigBoneId = side === 'left' ? 'LeftFoot' : 'RightFoot';
        g.add(cuff);
      }
    }
  }

  return g;
}

function buildAccessoriesGroup(nodes, parts, accessories = {}) {
  const g = new THREE.Group();
  g.name = 'appearance:accessories';

  const headScale = getPartScaleVec(parts, 'head');
  const torsoScale = getPartScaleVec(parts, 'torso');
  const armsScale = getPartScaleVec(parts, 'arms');

  const headP = nodes.headMesh ? effPos(nodes.headMesh, headScale) : null;
  const headS = nodes.headMesh ? effScale(nodes.headMesh, headScale) : null;

  // Glasses
  if (accessories.glasses?.enabled && headP && nodes.leftEye && nodes.rightEye) {
    const leftEyeP = effPos(nodes.leftEye, headScale);
    const rightEyeP = effPos(nodes.rightEye, headScale);
    const frameMat = makePbrMaterial(accessories.glasses.material);
    const lensMat = makePbrMaterial({ color: '#00E5FF', roughness: 0.12, metalness: 0.15, opacity: 0.42 });
    const z = Math.max(leftEyeP.z, rightEyeP.z) + headS.z * 0.18;
    const y = (leftEyeP.y + rightEyeP.y) * 0.5;
    for (const [idx, eyeP] of [leftEyeP, rightEyeP].entries()) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(headS.x * 0.24, Math.max(0.005, headS.x * 0.055), 10, 20), frameMat);
      rim.name = `accessory-glasses-rim-${idx}`;
      rim.position.set(eyeP.x, y, z);
      rim.userData.rigBoneId = 'Head';
      g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(headS.x * 0.23, 18), lensMat);
      lens.name = `accessory-glasses-lens-${idx}`;
      lens.position.set(eyeP.x, y, z - 0.002);
      lens.userData.rigBoneId = 'Head';
      g.add(lens);
    }
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(rightEyeP.x - leftEyeP.x) * 0.45, Math.max(0.008, headS.y * 0.065), Math.max(0.008, headS.z * 0.075)),
      frameMat
    );
    bridge.name = 'accessory-glasses-bridge';
    bridge.position.set(0, y + headS.y * 0.05, z);
    bridge.userData.rigBoneId = 'Head';
    g.add(bridge);
  }

  // Hat (elliptical Z matching)
  if (accessories.hat?.enabled && headP) {
    const mat = makePbrMaterial(accessories.hat.material);
    const zRatio = Math.max(0.7, headS.z / Math.max(0.04, headS.x));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(headS.x * 1.55, headS.x * 1.62, headS.y * 0.12, 24), mat);
    brim.name = 'accessory-hat-brim';
    brim.position.set(headP.x, headP.y + headS.y * 0.82, headP.z);
    brim.scale.set(1, 1, zRatio);
    brim.userData.rigBoneId = 'Head';
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(headS.x * 0.92, headS.x * 1.04, headS.y * 0.65, 22), mat);
    crown.name = 'accessory-hat-crown';
    crown.position.set(headP.x, headP.y + headS.y * 1.15, headP.z);
    crown.scale.set(1, 1, zRatio);
    crown.userData.rigBoneId = 'Head';
    g.add(crown);
  }

  // Cap (elliptical dome matching head width, height, and depth)
  if (accessories.cap?.enabled && headP) {
    const mat = makePbrMaterial(accessories.cap.material);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat
    );
    dome.name = 'accessory-cap-dome';
    dome.position.set(headP.x, headP.y + headS.y * 0.35, headP.z);
    dome.scale.set(headS.x * 1.08, headS.y * 0.85, headS.z * 1.08);
    dome.userData.rigBoneId = 'Head';
    g.add(dome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(headS.x * 1.25, headS.y * 0.09, headS.z * 0.95), mat);
    visor.name = 'accessory-cap-visor';
    visor.position.set(headP.x, headP.y + headS.y * 0.52, headP.z + headS.z * 0.98);
    visor.rotation.x = 0.12;
    visor.userData.rigBoneId = 'Head';
    g.add(visor);
  }

  // Necklace (proportional to neck height & elliptical radius)
  if (accessories.necklace?.enabled && nodes.neck) {
    const mat = makePbrMaterial(accessories.necklace.material);
    const np = effPos(nodes.neck, torsoScale);
    const neckRX = getLimbRadius(nodes.neck, torsoScale, 'x', 0.065);
    const neckRZ = getLimbRadius(nodes.neck, torsoScale, 'z', 0.065);
    const neckLen = getLimbLength(nodes.neck, torsoScale, 0.1);
    const neckZRatio = Math.max(0.7, neckRZ / Math.max(0.02, neckRX));
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(neckRX * 1.48, Math.max(0.006, Math.min(neckRX, neckRZ) * 0.16), 10, 24),
      mat
    );
    ring.name = 'accessory-necklace-ring';
    ring.position.set(0, np.y - neckLen * 0.28, 0.015 * torsoScale.z);
    ring.rotation.x = Math.PI * 0.42;
    ring.scale.set(1, neckZRatio, 1);
    ring.userData.rigBoneId = 'Neck';
    g.add(ring);
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(Math.max(0.014, neckRX * 0.34)), mat);
    pendant.name = 'accessory-necklace-pendant';
    pendant.position.set(0, np.y - neckLen * 0.72, neckRZ * 1.56);
    pendant.userData.rigBoneId = 'Neck';
    g.add(pendant);
  }

  // Earrings
  if (accessories.earrings?.enabled && nodes.leftEar && nodes.rightEar) {
    const mat = makePbrMaterial(accessories.earrings.material);
    const hoopRadius = headS ? Math.max(0.012, headS.x * 0.13) : 0.02;
    for (const [idx, ear] of [nodes.leftEar, nodes.rightEar].entries()) {
      const ep = effPos(ear, headScale);
      const es = effScale(ear, headScale);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(hoopRadius, Math.max(0.003, hoopRadius * 0.22), 8, 16), mat);
      hoop.name = `accessory-earring-${idx}`;
      hoop.position.set(ep.x, ep.y - es.y * 0.95, ep.z);
      hoop.rotation.y = Math.PI / 2;
      hoop.userData.rigBoneId = 'Head';
      g.add(hoop);
    }
  }

  // Watch (left wrist)
  if (accessories.watch?.enabled && nodes.arms?.left?.wrist) {
    const mat = makePbrMaterial(accessories.watch.material);
    const wp = effPos(nodes.arms.left.wrist, armsScale);
    const ws = effScale(nodes.arms.left.wrist, armsScale);
    const wr = ws.x || 0.035;
    const band = new THREE.Mesh(new THREE.TorusGeometry(wr * 1.18, Math.max(0.006, wr * 0.24), 10, 20), mat);
    band.name = 'accessory-watch-band';
    band.position.copy(wp);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, Math.max(0.7, ws.z / Math.max(0.015, wr)), 1);
    band.userData.rigBoneId = 'LeftHand';
    g.add(band);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(wr * 0.65, wr * 0.65, Math.max(0.01, wr * 0.36), 16),
      makePbrMaterial({ color: '#00E5FF', roughness: 0.15, metalness: 0.7 })
    );
    dial.name = 'accessory-watch-dial';
    dial.position.set(wp.x - wr * 1.05, wp.y, wp.z);
    dial.rotation.z = Math.PI / 2;
    dial.userData.rigBoneId = 'LeftHand';
    g.add(dial);
  }

  // Bag (right hip strap scaled proportionally to pelvis & chest X/Y/Z)
  if (accessories.bag?.enabled && nodes.pelvis && nodes.chest) {
    const mat = makePbrMaterial(accessories.bag.material);
    const pp = effPos(nodes.pelvis, torsoScale);
    const ps = effScale(nodes.pelvis, torsoScale);
    const cp = effPos(nodes.chest, torsoScale);
    const cs = effScale(nodes.chest, torsoScale);
    const bagW = Math.max(0.06, ps.x * 0.56);
    const bagH = Math.max(0.11, ps.y * 1.62);
    const bagD = Math.max(0.11, ps.z * 1.68);
    const body = new THREE.Mesh(new THREE.BoxGeometry(bagW, bagH, bagD), mat);
    body.name = 'accessory-bag-body';
    body.position.set(ps.x * 1.48, pp.y - ps.y * 0.14, 0.02 * torsoScale.z);
    body.castShadow = true;
    body.userData.rigBoneId = 'Pelvis';
    g.add(body);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(cs.x * 1.24, Math.max(0.008, cs.x * 0.048), 8, 28), mat);
    strap.name = 'accessory-bag-strap';
    strap.position.set(cs.x * 0.22, (cp.y + pp.y) * 0.52, 0.01 * torsoScale.z);
    strap.rotation.set(0.15, 0.35, -0.58);
    strap.scale.set(1, Math.max(0.7, cs.z / Math.max(0.04, cs.x)), 1);
    strap.userData.rigBoneId = 'Chest';
    g.add(strap);
  }

  return g;
}

export function applyAppearanceToHumanoid(characterRoot, rawAppearance = {}) {
  const ud = characterRoot?.userData;
  if (!ud?.nodes) return { applied: false, meshCount: 0, disposed: { geometriesDisposed: 0, materialsDisposed: 0, texturesDisposed: 0 } };

  const characterType = ud.characterType || 'male';
  const appearance = normalizeAppearance(rawAppearance, characterType);

  // 1. Apply real PBR skin material properties
  applySkinMaterialToCharacter(characterRoot, appearance.skin);

  // 2. Rebuild managed 3D appearance group cleanly (disposing previous meshes/materials/textures)
  const container = getOrCreateAppearanceGroup(characterRoot);
  const disposed = disposeGroup(container);

  const parts = ud.parts || null;
  container.add(buildHairGroup(ud.nodes, parts, appearance.hair));
  container.add(buildFacialHairGroup(ud.nodes, parts, appearance));
  container.add(buildClothingGroup(ud.nodes, parts, appearance.clothing));
  container.add(buildFootwearGroup(ud.nodes, parts, appearance.footwear));
  container.add(buildAccessoriesGroup(ud.nodes, parts, appearance.accessories));

  let meshCount = 0;
  container.traverse((obj) => {
    if (obj.isMesh) meshCount += 1;
  });

  ud.lastAppearance = appearance;
  return { applied: true, meshCount, disposed };
}

export function clearAppearanceFromHumanoid(characterRoot) {
  const container = characterRoot?.getObjectByName?.(APPEARANCE_GROUP_NAME);
  const disposed = container ? disposeGroup(container) : { geometriesDisposed: 0, materialsDisposed: 0, texturesDisposed: 0 };
  const nodes = characterRoot?.userData?.nodes;
  if (nodes?.hairCap) nodes.hairCap.visible = true;
  if (nodes?.hairBack) nodes.hairBack.visible = true;
  return disposed;
}
