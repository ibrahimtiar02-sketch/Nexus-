import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { View, StyleSheet, Text, Pressable, PanResponder } from 'react-native';
import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import * as THREE from 'three';
import {
  createHumanoid,
  highlightBodyPart,
  disposeObjectTree
} from '../engine/createHumanoid';
import { synchronizeCharacter } from '../engine/characterSyncEngine';
import {
  buildCharacterRig,
  applyRigPose,
  disposeCharacterRig
} from '../engine/riggingEngine';
import {
  buildGlbCharacter,
  applyGlbAppearance,
  applyRightHandOpenClosePose,
  disposeGlbCharacterTree,
  disposeGlbAssetCache
} from '../engine/glbCharacterLoader';
import {
  bindGlbCharacterRig,
  applyGlbRigPose,
  disposeGlbCharacterRig
} from '../engine/glbRiggingAdapter';
import {
  createCameraState,
  orbitCamera,
  panCamera,
  zoomCamera,
  setCameraPreset,
  resetCamera,
  stepCamera
} from '../engine/cameraController';
import {
  createStudioScene,
  applyCameraValues,
  resizeStudioCamera,
  STUDIO_BACKGROUND_HEX
} from '../engine/sceneManager';

function getTouchDistance(touches) {
  if (!touches || touches.length < 2) return null;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

const CharacterViewport = forwardRef(function CharacterViewport(
  {
    adjustments = {},
    morphs = {},
    appearance = {},
    rig = null,
    isRigActive = false,
    templateId = 'adult-male-v1',
    selectedPart = 'torso',
    interactionMode = 'orbit',
    onSelectPart,
    onSelectBone,
    onCameraPresetChange,
    strings,
    isRtl = false,
    height = 380
  },
  ref
) {
  const [contextKey, setContextKey] = useState(0);
  const [viewportError, setViewportError] = useState(null);
  const [contextLost, setContextLost] = useState(false);

  // Phase 5.9: Real GLB preview state (defaults to real GLB; falls back gracefully on error)
  const [useGlbMode, setUseGlbMode] = useState(true);
  const [glbStatus, setGlbStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'fallback'
  const [glbErrorMsg, setGlbErrorMsg] = useState(null);
  const [glbShowTongue, setGlbShowTongue] = useState(false);
  const [handCloseAmount, setHandCloseAmount] = useState(0); // 0 = Open, 1 = Close

  const cameraStateRef = useRef(createCameraState('default'));
  const lastReportedPresetRef = useRef('default');
  const cameraRef = useRef(null);
  const sceneRef = useRef(null);
  const characterRef = useRef(null);
  const glbCharacterRef = useRef(null);
  const cleanupSessionRef = useRef(null);
  const pendingSyncFrameRef = useRef(null);
  const glbLoadTokenRef = useRef(0);
  const layoutSizeRef = useRef({ width: 1, height: 1 });

  const adjustmentsRef = useRef(adjustments);
  adjustmentsRef.current = adjustments;
  const templateIdRef = useRef(templateId);
  templateIdRef.current = templateId;
  const morphsRef = useRef(morphs);
  morphsRef.current = morphs;
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const rigRef = useRef(rig);
  rigRef.current = rig;
  const isRigActiveRef = useRef(isRigActive);
  isRigActiveRef.current = isRigActive;
  const onSelectBoneRef = useRef(onSelectBone);
  onSelectBoneRef.current = onSelectBone;
  const selectedPartRef = useRef(selectedPart);
  selectedPartRef.current = selectedPart;
  const modeRef = useRef(interactionMode);
  modeRef.current = interactionMode;
  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;
  const onCameraPresetChangeRef = useRef(onCameraPresetChange);
  onCameraPresetChangeRef.current = onCameraPresetChange;
  const useGlbModeRef = useRef(useGlbMode);
  useGlbModeRef.current = useGlbMode;
  const glbShowTongueRef = useRef(glbShowTongue);
  glbShowTongueRef.current = glbShowTongue;
  const handCloseAmountRef = useRef(handCloseAmount);
  handCloseAmountRef.current = handCloseAmount;

  const gestureRef = useRef({
    lastDx: 0,
    lastDy: 0,
    lastPinchDistance: null,
    wasPinching: false,
    movedDistance: 0,
    startLocationX: 0,
    startLocationY: 0
  });

  const syncReportedPreset = useCallback((nextPreset) => {
    if (lastReportedPresetRef.current !== nextPreset) {
      lastReportedPresetRef.current = nextPreset;
      if (typeof onCameraPresetChangeRef.current === 'function') {
        onCameraPresetChangeRef.current(nextPreset);
      }
    }
  }, []);

  const pickPartAtLocation = useCallback((locX, locY) => {
    const camera = cameraRef.current;
    const activeTarget = glbCharacterRef.current?.visible
      ? glbCharacterRef.current
      : characterRef.current;
    const { width, height: viewHeight } = layoutSizeRef.current;
    if (!camera || !activeTarget || width <= 0 || viewHeight <= 0) return;

    try {
      camera.updateMatrixWorld(true);
      activeTarget.updateMatrixWorld(true);
      const ndc = new THREE.Vector2(
        (locX / width) * 2 - 1,
        -(locY / viewHeight) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      if (
        characterRef.current?.visible &&
        rigRef.current?.showSkeleton &&
        characterRef.current.userData?.rigData?.jointMeshes
      ) {
        const boneTargets = Object.values(characterRef.current.userData.rigData.jointMeshes).filter((m) => m.visible);
        const boneHits = raycaster.intersectObjects(boneTargets, false);
        if (boneHits.length > 0) {
          const boneId = boneHits[0].object?.userData?.boneId;
          if (boneId && typeof onSelectBoneRef.current === 'function') {
            onSelectBoneRef.current(boneId);
            return;
          }
        }
      }
      const targets = [];
      activeTarget.traverse((object) => {
        if (object.isMesh && object.visible && object.userData?.selectable) {
          targets.push(object);
        }
      });
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const partName = hits[0].object?.userData?.partName;
        if (partName && typeof onSelectPartRef.current === 'function') {
          onSelectPartRef.current(partName);
        }
      }
    } catch {
      // Ignore raycast errors on edge-case touch events
    }
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        const touches = event.nativeEvent.touches || [];
        gestureRef.current.lastDx = 0;
        gestureRef.current.lastDy = 0;
        gestureRef.current.movedDistance = 0;
        gestureRef.current.wasPinching = touches.length >= 2;
        gestureRef.current.startLocationX = event.nativeEvent.locationX ?? 0;
        gestureRef.current.startLocationY = event.nativeEvent.locationY ?? 0;
        gestureRef.current.lastPinchDistance = getTouchDistance(touches);
      },
      onPanResponderMove: (event, gesture) => {
        const touches = event.nativeEvent.touches || [];
        const activeTouches = Math.max(touches.length, gesture.numberActiveTouches || 0);

        if (activeTouches >= 2 && touches.length >= 2) {
          const distance = getTouchDistance(touches);
          if (distance !== null && gestureRef.current.lastPinchDistance !== null) {
            const pinchDelta = gestureRef.current.lastPinchDistance - distance;
            cameraStateRef.current = zoomCamera(cameraStateRef.current, pinchDelta * 0.015);
          }
          gestureRef.current.lastPinchDistance = distance;
          gestureRef.current.wasPinching = true;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          gestureRef.current.movedDistance += 20;
          return;
        }

        if (gestureRef.current.wasPinching) {
          gestureRef.current.wasPinching = false;
          gestureRef.current.lastPinchDistance = null;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          return;
        }

        gestureRef.current.lastPinchDistance = null;
        const deltaX = gesture.dx - gestureRef.current.lastDx;
        const deltaY = gesture.dy - gestureRef.current.lastDy;
        gestureRef.current.lastDx = gesture.dx;
        gestureRef.current.lastDy = gesture.dy;
        const moved = Math.abs(deltaX) + Math.abs(deltaY);
        gestureRef.current.movedDistance += moved;

        if (moved < 0.01) return;

        if (modeRef.current === 'pan') {
          cameraStateRef.current = panCamera(cameraStateRef.current, deltaX, deltaY);
        } else {
          cameraStateRef.current = orbitCamera(
            cameraStateRef.current,
            -deltaX * 0.0085,
            -deltaY * 0.0065
          );
        }
        syncReportedPreset(cameraStateRef.current.activePreset);
      },
      onPanResponderRelease: () => {
        if (gestureRef.current.movedDistance < 8 && !gestureRef.current.wasPinching) {
          pickPartAtLocation(
            gestureRef.current.startLocationX,
            gestureRef.current.startLocationY
          );
        }
        gestureRef.current.lastPinchDistance = null;
        gestureRef.current.wasPinching = false;
      },
      onPanResponderTerminate: () => {
        gestureRef.current.lastPinchDistance = null;
        gestureRef.current.wasPinching = false;
      }
    })
  ).current;

  const disposeActiveSession = useCallback(() => {
    glbLoadTokenRef.current += 1;
    if (pendingSyncFrameRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(pendingSyncFrameRef.current);
      pendingSyncFrameRef.current = null;
    }
    if (typeof cleanupSessionRef.current === 'function') {
      cleanupSessionRef.current();
      cleanupSessionRef.current = null;
    }
  }, []);

  const scheduleCharacterSync = useCallback(() => {
    if (pendingSyncFrameRef.current !== null) return;
    const runSync = () => {
      pendingSyncFrameRef.current = null;
      const ch = characterRef.current;
      if (ch) {
        synchronizeCharacter(ch, {
          morphs: morphsRef.current,
          adjustments: adjustmentsRef.current,
          appearance: appearanceRef.current,
          rig: rigRef.current,
          isRigActive: isRigActiveRef.current
        });
      }
      if (glbCharacterRef.current) {
        applyGlbAppearance(glbCharacterRef.current, appearanceRef.current);
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      pendingSyncFrameRef.current = requestAnimationFrame(runSync);
    } else {
      runSync();
    }
  }, []);

  const loadGlbForActiveTemplate = useCallback(async (targetTemplateId, includeTongue) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const loadToken = ++glbLoadTokenRef.current;

    if (!useGlbModeRef.current) {
      if (glbCharacterRef.current) glbCharacterRef.current.visible = false;
      if (characterRef.current) characterRef.current.visible = true;
      setGlbStatus('idle');
      return;
    }

    setGlbStatus('loading');
    setGlbErrorMsg(null);
    try {
      const result = await buildGlbCharacter(targetTemplateId, {
        appearance: appearanceRef.current,
        showTongue: includeTongue,
        showEyes: false, // 16.87 MB high-texture asset stays lazy on mobile to avoid OOM
        handCloseAmount: handCloseAmountRef.current
      });
      if (loadToken !== glbLoadTokenRef.current || !sceneRef.current) {
        disposeGlbCharacterTree(result.root);
        return;
      }

      if (glbCharacterRef.current) {
        disposeGlbCharacterRig(glbCharacterRef.current);
        sceneRef.current.remove(glbCharacterRef.current);
        disposeGlbCharacterTree(glbCharacterRef.current);
      }

      glbCharacterRef.current = result.root;
      sceneRef.current.add(result.root);

      const showRigOverlay = Boolean(isRigActiveRef.current || rigRef.current?.showSkeleton);
      if (showRigOverlay) {
        bindGlbCharacterRig(result.root, result.root.userData?.targetHeight);
        applyGlbRigPose(result.root, rigRef.current);
      }
      result.root.visible = true;
      if (characterRef.current) {
        characterRef.current.visible = false;
      }
      setGlbStatus('ready');
    } catch (err) {
      if (loadToken !== glbLoadTokenRef.current) return;
      if (characterRef.current) characterRef.current.visible = true;
      setGlbErrorMsg(err?.message || 'GLB load failed');
      setGlbStatus('fallback');
    }
  }, []);

  const rebuildScene = useCallback(() => {
    disposeActiveSession();
    setViewportError(null);
    setContextLost(false);
    setContextKey((k) => k + 1);
  }, [disposeActiveSession]);

  useImperativeHandle(ref, () => ({
    setPreset: (presetName) => {
      cameraStateRef.current = setCameraPreset(cameraStateRef.current, presetName);
      syncReportedPreset(cameraStateRef.current.activePreset);
    },
    zoom: (deltaRadius) => {
      cameraStateRef.current = zoomCamera(cameraStateRef.current, deltaRadius);
    },
    resetCamera: () => {
      cameraStateRef.current = resetCamera(cameraStateRef.current);
      syncReportedPreset(cameraStateRef.current.activePreset);
    },
    retryContext: rebuildScene
  }), [syncReportedPreset, rebuildScene]);

  const onContextCreate = useCallback((gl) => {
    disposeActiveSession();

    let animationFrameId = null;
    let isDisposed = false;
    let renderer = null;
    let character = null;
    let environmentRoot = null;
    let scene = null;

    try {
      const width = gl.drawingBufferWidth || 1;
      const heightPx = gl.drawingBufferHeight || 1;

      renderer = new Renderer({ gl, antialias: true });
      renderer.setSize(width, heightPx);
      renderer.setClearColor(STUDIO_BACKGROUND_HEX, 1);

      const studio = createStudioScene({
        width,
        height: heightPx,
        initialCameraValues: cameraStateRef.current.current
      });
      scene = studio.scene;
      sceneRef.current = scene;
      environmentRoot = studio.environmentRoot;
      cameraRef.current = studio.camera;
      resizeStudioCamera(studio.camera, width, heightPx);

      // Keep procedural mannequin mounted as immediate fallback & 23-bone rig overlay
      character = createHumanoid(adjustmentsRef.current, { templateId: templateIdRef.current }, morphsRef.current);
      scene.add(character);
      characterRef.current = character;
      synchronizeCharacter(character, {
        morphs: morphsRef.current,
        adjustments: adjustmentsRef.current,
        appearance: appearanceRef.current,
        rig: rigRef.current,
        isRigActive: isRigActiveRef.current,
        forceAppearance: true
      });
      highlightBodyPart(character, selectedPartRef.current);

      const handleContextLost = (event) => {
        if (isDisposed) return;
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        if (isDisposed) return;
        setContextLost(false);
        setViewportError(null);
      };

      const canvas = gl.canvas;
      if (canvas && typeof canvas.addEventListener === 'function') {
        canvas.addEventListener('webglcontextlost', handleContextLost, false);
        canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
      }

      const renderLoop = () => {
        if (isDisposed) return;
        animationFrameId = requestAnimationFrame(renderLoop);
        try {
          if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
            setContextLost(true);
            return;
          }
          cameraStateRef.current = stepCamera(cameraStateRef.current, 0.2);
          applyCameraValues(cameraRef.current, cameraStateRef.current.current);
          renderer.render(scene, cameraRef.current);
          gl.endFrameEXP();
        } catch (renderError) {
          setViewportError(renderError?.message || 'Render loop error');
          if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
          }
        }
      };

      setViewportError(null);
      setContextLost(false);
      renderLoop();

      // Immediately kick off Phase 5.9 real GLB load without blocking first frame
      if (useGlbModeRef.current) {
        loadGlbForActiveTemplate(templateIdRef.current, glbShowTongueRef.current);
      }

      cleanupSessionRef.current = () => {
        if (isDisposed) return;
        isDisposed = true;
        glbLoadTokenRef.current += 1;
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
        if (canvas && typeof canvas.removeEventListener === 'function') {
          canvas.removeEventListener('webglcontextlost', handleContextLost, false);
          canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
        }
        if (glbCharacterRef.current) {
          disposeGlbCharacterRig(glbCharacterRef.current);
          disposeGlbCharacterTree(glbCharacterRef.current);
          glbCharacterRef.current = null;
        }
        if (character) {
          disposeCharacterRig(character);
          disposeObjectTree(character);
        }
        if (environmentRoot) disposeObjectTree(environmentRoot);
        if (scene) {
          while (scene.children.length > 0) {
            scene.remove(scene.children[0]);
          }
        }
        if (renderer && typeof renderer.dispose === 'function') {
          renderer.dispose();
        }
        cameraRef.current = null;
        sceneRef.current = null;
        characterRef.current = null;
      };
    } catch (initError) {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      if (character) disposeObjectTree(character);
      if (environmentRoot) disposeObjectTree(environmentRoot);
      if (renderer && typeof renderer.dispose === 'function') renderer.dispose();
      cameraRef.current = null;
      characterRef.current = null;
      setViewportError(initError?.message || 'Failed to initialize WebGL scene');
    }
  }, [disposeActiveSession, loadGlbForActiveTemplate]);

  useEffect(() => {
    return () => {
      disposeActiveSession();
      disposeGlbAssetCache();
    };
  }, [disposeActiveSession]);

  // Template switch: keep camera intact, swap procedural + GLB cleanly
  useEffect(() => {
    const scene = sceneRef.current;
    const currentChar = characterRef.current;
    if (!scene || !currentChar) return;
    if (currentChar.userData?.templateId !== templateId) {
      disposeCharacterRig(currentChar);
      scene.remove(currentChar);
      disposeObjectTree(currentChar);
      const nextChar = createHumanoid(adjustmentsRef.current, { templateId }, morphsRef.current);
      scene.add(nextChar);
      characterRef.current = nextChar;
      synchronizeCharacter(nextChar, {
        morphs: morphsRef.current,
        adjustments: adjustmentsRef.current,
        appearance: appearanceRef.current,
        rig: rigRef.current,
        isRigActive: isRigActiveRef.current,
        forceAppearance: true
      });
      highlightBodyPart(nextChar, selectedPartRef.current);
    }
    if (useGlbMode) {
      loadGlbForActiveTemplate(templateId, glbShowTongue);
    } else if (glbCharacterRef.current) {
      glbCharacterRef.current.visible = false;
      if (characterRef.current) characterRef.current.visible = true;
    }
  }, [templateId, useGlbMode, glbShowTongue, loadGlbForActiveTemplate]);

  // Live right-hand Open/Close pose control (no Phase 6C runtime)
  useEffect(() => {
    if (glbCharacterRef.current) {
      applyRightHandOpenClosePose(glbCharacterRef.current, handCloseAmount);
    }
  }, [handCloseAmount]);

  useEffect(() => {
    if (!characterRef.current && !glbCharacterRef.current) return;
    scheduleCharacterSync();
  }, [morphs, scheduleCharacterSync]);

  useEffect(() => {
    if (!characterRef.current && !glbCharacterRef.current) return;
    scheduleCharacterSync();
  }, [appearance, scheduleCharacterSync]);

  // Phase 5.9 Remediation: Keep REAL GLB visible when Skeleton/Rig tab opens!
  // Bind 23-bone THREE.Skeleton directly to GLB SkinnedMesh instead of reverting to old mannequin.
  useEffect(() => {
    const ch = characterRef.current;
    const glb = glbCharacterRef.current;
    const showRigOverlay = Boolean(isRigActive || rig?.showSkeleton);
    const glbActive = Boolean(useGlbMode && glbStatus === 'ready' && glb);

    if (glbActive) {
      if (showRigOverlay) {
        bindGlbCharacterRig(glb, glb.userData?.targetHeight);
        applyGlbRigPose(glb, rig);
      } else if (glb.userData?.glbRigData) {
        disposeGlbCharacterRig(glb);
      }
      glb.visible = true;
      if (ch) ch.visible = false;
      return;
    }

    if (glb) glb.visible = false;
    if (ch) {
      if (showRigOverlay) {
        if (!ch.userData?.rigData) {
          buildCharacterRig(ch);
        }
        applyRigPose(ch, rig);
      } else if (ch.userData?.rigData) {
        disposeCharacterRig(ch);
      }
      ch.visible = !useGlbMode || glbStatus === 'fallback';
    }
  }, [rig, isRigActive, useGlbMode, glbStatus]);

  useEffect(() => {
    if (!characterRef.current) return;
    scheduleCharacterSync();
  }, [adjustments, scheduleCharacterSync]);

  useEffect(() => {
    if (!characterRef.current) return;
    highlightBodyPart(characterRef.current, selectedPart);
  }, [selectedPart]);

  const hintText = interactionMode === 'pan'
    ? (strings?.hintPan || 'Drag to pan camera · Pinch to zoom')
    : (strings?.hintOrbit || 'Drag to orbit · Pinch to zoom · Tap to select part');

  const modeBadgeLabel = useGlbMode
    ? glbStatus === 'loading'
      ? (isRtl ? 'جاري تحميل GLB…' : 'Loading GLB…')
      : glbStatus === 'ready'
        ? ((isRigActive || rig?.showSkeleton)
          ? (isRtl ? 'GLB + 23 عظمة' : 'GLB + 23 Bones')
          : (isRtl ? 'GLB واقعي' : 'Real GLB'))
        : glbStatus === 'fallback'
          ? (isRtl ? 'احتياطي إجرائي' : 'Procedural Fallback')
          : (isRtl ? 'GLB' : 'GLB')
    : (isRtl ? 'إجرائي' : 'Procedural');

  return (
    <View style={[styles.container, { height }]}>
      <View
        collapsable={false}
        style={styles.glWrapper}
        onLayout={(event) => {
          const { width, height: h } = event.nativeEvent.layout;
          layoutSizeRef.current = { width, height: h };
          if (cameraRef.current) {
            resizeStudioCamera(cameraRef.current, width, h);
          }
        }}
        {...panResponder.panHandlers}
      >
        <GLView
          key={contextKey}
          style={styles.gl}
          onContextCreate={onContextCreate}
        />
      </View>

      <View pointerEvents="none" style={[styles.badge, isRtl ? styles.badgeRight : styles.badgeLeft]}>
        <Text style={styles.badgeTitle}>{strings?.title || '3D VIEWPORT'}</Text>
        <Text style={styles.badgeHint}>{hintText}</Text>
      </View>

      {/* Phase 5.9: Compact GLB Preview & Rigged Hand Controls */}
      <View style={[styles.glbBar, isRtl ? styles.glbBarLeft : styles.glbBarRight]}>
        <Pressable
          onPress={() => setUseGlbMode((v) => !v)}
          style={[styles.glbChip, glbStatus === 'ready' && useGlbMode && styles.glbChipActive]}
        >
          <Text style={styles.glbChipText}>{modeBadgeLabel}</Text>
        </Pressable>

        {useGlbMode && glbStatus === 'ready' && (
          <>
            <Pressable
              onPress={() => setHandCloseAmount((v) => (v < 0.5 ? 1 : 0))}
              style={[styles.glbChip, handCloseAmount >= 0.5 && styles.glbChipActive]}
            >
              <Text style={styles.glbChipText}>
                {handCloseAmount >= 0.5
                  ? (isRtl ? 'يد: مغلقة' : 'Hand: Close')
                  : (isRtl ? 'يد: مفتوحة' : 'Hand: Open')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setGlbShowTongue((v) => !v)}
              style={[styles.glbChip, glbShowTongue && styles.glbChipActive]}
            >
              <Text style={styles.glbChipText}>
                {isRtl ? 'اللسان' : 'Tongue'}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      {glbStatus === 'fallback' && glbErrorMsg && (
        <View pointerEvents="none" style={styles.fallbackNote}>
          <Text style={styles.fallbackNoteText} numberOfLines={2}>
            {isRtl ? `تعذّر تحميل GLB: ${glbErrorMsg}` : `GLB load error: ${glbErrorMsg}`}
          </Text>
        </View>
      )}

      {(viewportError || contextLost) && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorTitle}>
            {contextLost
              ? (strings?.contextLost || 'WebGL context lost')
              : (strings?.errorTitle || 'WebGL Error')}
          </Text>
          <Text style={styles.errorBody}>
            {viewportError || strings?.errorBody || 'Scene needs to be rebuilt.'}
          </Text>
          <Pressable onPress={rebuildScene} style={styles.retryButton}>
            <Text style={styles.retryText}>{strings?.retry || 'Rebuild Scene'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
});

export default CharacterViewport;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#0D131E',
    overflow: 'hidden'
  },
  glWrapper: {
    flex: 1
  },
  gl: {
    flex: 1
  },
  badge: {
    position: 'absolute',
    top: 10,
    backgroundColor: '#090D14CC',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#253147AA',
    maxWidth: '64%'
  },
  badgeLeft: { left: 10, alignItems: 'flex-start' },
  badgeRight: { right: 10, alignItems: 'flex-end' },
  badgeTitle: {
    color: '#A9C0FF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1
  },
  badgeHint: {
    color: '#96A3B5',
    fontSize: 9,
    marginTop: 2
  },
  glbBar: {
    position: 'absolute',
    top: 10,
    gap: 5,
    maxWidth: '34%'
  },
  glbBarLeft: { left: 10, alignItems: 'flex-start' },
  glbBarRight: { right: 10, alignItems: 'flex-end' },
  glbChip: {
    backgroundColor: '#0F172ACC',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#334155CC'
  },
  glbChipActive: {
    backgroundColor: '#1E3A8ACC',
    borderColor: '#60A5FA'
  },
  glbChipText: {
    color: '#E2E8F0',
    fontSize: 9,
    fontWeight: '800'
  },
  fallbackNote: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    right: 10,
    backgroundColor: '#7F1D1DCC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  fallbackNoteText: {
    color: '#FEE2E2',
    fontSize: 9,
    textAlign: 'center'
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#090D14EE',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8
  },
  errorTitle: {
    color: '#F4F7FB',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center'
  },
  errorBody: {
    color: '#96A3B5',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18
  },
  retryButton: {
    marginTop: 6,
    backgroundColor: '#6C8DFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800'
  }
});
