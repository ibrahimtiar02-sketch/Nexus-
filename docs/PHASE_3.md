# Phase 3 — التخصيص التشريحي المتقدم (Parametric Character Editor)

Status: **Implemented (Schema 3.1.0, Pending physical Android/iOS verification)** — Aligned with item 3 of `docs/ROADMAP.md`.

## Implemented in Phase 3
- **44 Real Parametric Controls (`src/domain/morphParameters.js`)**:
  - **Body (11):** `bodyHeight`, `overallBodyWidth`, `shoulderWidth`, `chestWidth`, `chestDepth`, `waistWidth`, `waistDepth`, `hipWidth`, `pelvisWidth`, `neckThickness`, `bodyProportions`.
  - **Face (16):** `headWidth`, `headHeight`, `headDepth`, `faceWidth`, `jawWidth`, `chinLength`, `cheekWidth`, `eyeSize`, `eyeSpacing`, `eyePosition`, `noseWidth`, `noseLength`, `mouthWidth`, `mouthPosition`, `earSize`, `earPosition`.
  - **Arms (8):** `shoulderSize`, `upperArmLength`, `upperArmThickness`, `forearmLength`, `forearmThickness`, `wristSize`, `handSize`, `armPosition`.
  - **Legs (9):** `thighLength`, `thighThickness`, `kneePosition`, `shinLength`, `shinThickness`, `ankleSize`, `footLength`, `footWidth`, `legPosition`.
- **Per-Template Anatomical Bounds**:
  - Dedicated safe min/max ranges for `male`, `female`, and `child` (e.g., tighter adult extremes on `child`).
- **Real 3D Parametric Anatomy (`src/engine/createHumanoid.js`)**:
  - Added dedicated 3D meshes for `jaw`, `chin`, `leftCheek`, `rightCheek`, `nose`, `mouth`, `leftEar`, `rightEar`, `wrist`, `knee`, and `ankle`.
  - `applyCharacterMorphs` updates existing Three.js mesh nodes in place without rebuilding the WebGL context, keeping feet grounded near `y = 0` and limbs continuously attached.
- **Redesigned `PartInspector.js` & `PrecisionSlider.js`**:
  - 4 sections (`Body`, `Face`, `Arms`, `Legs`) synced bidirectionally with 3D raycast part selection.
  - Dependency-free touch slider + fine `−`/`+` step buttons + **per-parameter Reset (`↺`)** + **Reset Section** + **Reset All**.
  - Full Arabic (RTL) and English (LTR) support (`src/i18n/translations.js`).
- **Lossless Schema Migration (`src/domain/character.js`)**:
  - Schema `3.1.0` migrates Phase 1 (`1.0.0`), Phase 2 (`2.0.0`), and Phase 3.0 (`3.0.0` alias mapping) cleanly without losing edits.
- **Production Android Build Compatibility Preserved**:
  - `eas.json`, `metro.config.cjs`, and `.github/workflows/build-apk.yml` (Release APK + AAB + `index.android.bundle` check) remain completely intact.

## Out of Scope (Deferred to Later Phases)
- Advanced materials/clothing/hair, Rigging/Skeleton/IK/FK, Animation, Facial Animation, and GLB/FBX export.

## Verification Notes
- All Node.js unit tests pass (`phase1`, `phase2`, `phase3`: 28/28).
- Physical Android/iOS rendering and `three` runtime execution inside Expo GL remain pending real-device testing.
