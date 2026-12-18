import * as THREE from 'three';
import { getCameraPosition } from './cameraController';

export const STUDIO_BACKGROUND_HEX = 0x0D131E;

export function createStudioScene({ width = 1, height = 1, initialCameraValues } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STUDIO_BACKGROUND_HEX);

  const aspect = height > 0 ? width / height : 1;
  const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 100);
  if (initialCameraValues) {
    applyCameraValues(camera, initialCameraValues);
  } else {
    camera.position.set(3.2, 2.5, 5.2);
    camera.lookAt(0, 1.05, 0);
  }

  // Three-point studio lighting rig
  const lightingRoot = new THREE.Group();
  lightingRoot.name = 'NEXUS_STUDIO_LIGHTS';

  const hemiLight = new THREE.HemisphereLight(0xDCE8FF, 0x263144, 1.85);
  lightingRoot.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xFFFFFF, 2.35);
  keyLight.position.set(3.2, 5.4, 4.2);
  lightingRoot.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9AB8FF, 0.7);
  fillLight.position.set(-4.0, 2.4, 2.2);
  lightingRoot.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x6C8DFF, 1.15);
  rimLight.position.set(-2.2, 3.6, -4.5);
  lightingRoot.add(rimLight);

  scene.add(lightingRoot);

  // Studio environment floor & grid
  const environmentRoot = new THREE.Group();
  environmentRoot.name = 'NEXUS_STUDIO_ENVIRONMENT';

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 64),
    new THREE.MeshStandardMaterial({
      color: 0x151E2D,
      roughness: 0.95,
      metalness: 0.05
    })
  );
  floor.name = 'studio-floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  environmentRoot.add(floor);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.09, 64),
    new THREE.MeshBasicMaterial({
      color: 0x354B74,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    })
  );
  ring.name = 'studio-ring';
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.015;
  environmentRoot.add(ring);

  const grid = new THREE.GridHelper(6, 24, 0x2F4262, 0x1E2B40);
  grid.name = 'studio-grid';
  grid.position.y = -0.01;
  environmentRoot.add(grid);

  scene.add(environmentRoot);

  return {
    scene,
    camera,
    lightingRoot,
    environmentRoot
  };
}

export function applyCameraValues(camera, cameraValues) {
  if (!camera || !cameraValues) return;
  const pose = getCameraPosition(cameraValues);
  camera.position.set(pose.x, pose.y, pose.z);
  camera.lookAt(pose.targetX, pose.targetY, pose.targetZ);
}

export function resizeStudioCamera(camera, width, height) {
  if (!camera || width <= 0 || height <= 0) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
