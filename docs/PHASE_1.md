# Phase 1 — بناء محرر الشخصيات ثلاثي الأبعاد (Closed)

Status: **Closed (ready for Phase 2)** — Aligned with item 1 of `docs/ROADMAP.md`.

Implemented in Phase 1:
- Modular Three.js studio scene (`src/engine/sceneManager.js`) with 3-point lighting, floor disc, focus ring, and studio grid.
- Spherical orbit camera controller (`src/engine/cameraController.js`) with smooth damping, Orbit/Pan modes, pinch-to-zoom, +/- zoom, reset camera, and Front / Side / Back presets.
- Hierarchical Scene Graph in `src/engine/createHumanoid.js` with isolated materials per body group (`head`, `torso`, `arms`, `legs`) so part selection highlighting never bleeds across groups.
- Raycast tap-to-select body parts inside the 3D viewport plus dedicated body part chips and live inspector (`src/features/character-editor/PartInspector.js`).
- Per-character body proportions stored in `src/domain/character.js` and included in JSON manifest exports.
- WebGL error & context-loss handling with scene rebuild button (`CharacterViewport.js` + `ViewportErrorBoundary.js`).
- Complete Three.js memory cleanup (`disposeObjectTree`) on unmount or context rebuild.
- Bilingual UI supporting Arabic (RTL) and English (LTR) with instant runtime switching (`src/i18n/translations.js`).
- Node.js ES module configuration fixed (`"type": "module"` in `package.json` and `babel.config.js` renamed to `babel.config.cjs` to preserve CommonJS compatibility for Babel/Expo).
- Honest scope boundaries: no fake buttons for rigging, IK/FK, sculpting, real animation, or FBX/BLEND export.

Not yet tested on physical hardware:
- Android/iOS touch gestures, `expo-gl` WebGL context loss recovery, and Expo Go rendering still require verification on real devices (tracked under item 9 of `docs/ROADMAP.md`).
