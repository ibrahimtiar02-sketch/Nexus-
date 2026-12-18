# Phase 2 — إنشاء وتخصيص شخصيات الرجال والنساء والأطفال

Status: **Implemented (Pending real Android/iOS device verification)** — Aligned with item 2 of `docs/ROADMAP.md`.

## Implemented in Phase 2
- **Extensible Character Template Registry (`src/domain/characterTemplates.js`)**:
  - Three distinct anatomical templates: `adult-male-v1` (Male), `adult-female-v1` (Female), and `child-v1` (Child).
  - Full separation between template data (labels, descriptions, stats, palette, parametric geometry) and 3D mesh building.
  - Supports adding new templates via `registerCharacterTemplate(...)` without rebuilding the engine.
- **Upgraded Character Domain Model (`src/domain/character.js`)**:
  - Schema bumped to `2.0.0` storing `characterType`, `templateId`, `templateVersion`, `name`, `adjustments`, and `model` metadata.
  - `createCharacterFromTemplate(templateId, name, options)` factory with Arabic/English default names.
  - Full backward compatibility with Phase 1 (`1.0.0`) characters via `normalizeCharacter(...)` and `isLegacyPhase1Character(...)` without losing adjustments.
- **Template-Driven 3D Humanoid Engine (`src/engine/createHumanoid.js`)**:
  - `createHumanoid(adjustments, templateOrOptions)` generates genuinely distinct 3D geometry per template (stature, shoulder width, waist taper, pelvis width, head-to-body ratio, hair cap/volume, limb lengths and radii).
  - Preserves Scene Graph compatibility (`parts: { head, torso, arms, legs }`, isolated materials, `userData.selectable`/`partName`, `disposeObjectTree`).
  - Added `getHumanoidSummary(characterRoot)`.
- **Live Template Hot-Swapping (`src/components/CharacterViewport.js`)**:
  - Accepts `templateId` prop (defaults to `adult-male-v1`).
  - Cleanly disposes the previous mesh and mounts the new template mesh inside the existing WebGL context when switching templates.
- **Character Creation Screen (`src/features/character-editor/CharacterCreationScreen.js`)**:
  - Character type selector (`Male` / `Female` / `Child`).
  - Available templates list with height, head-to-body ratio, and version metadata.
  - Interactive 3D template preview with Orbit/Pan/Zoom/Reset controls.
  - Character name input, Create button (opens directly in Studio), and Back button.
  - Bilingual Arabic (RTL) and English (LTR) support (`src/i18n/translations.js`).
- **Studio & Characters Integration (`App.js`)**:
  - Shows character type badge and template ID/version in Studio and Characters tabs.
  - Preserves isolated per-character adjustments, camera controls, body part selection, and JSON manifest export (`schemaVersion: 2.0.0`, `phase: phase-2`).

## Explicitly Deferred (Out of Phase 2 Scope)
- Detailed face sculpting, muscle/advanced limb editing, clothing systems, advanced hair systems, rigging, IK/FK, animation, facial animation, and 3D mesh export.

## Verification Notes
- Unit tests verified in Node.js (`tests/phase1.test.mjs` and `tests/phase2.test.mjs`).
- Physical Android/iOS rendering and touch gesture verification remain pending on real hardware.
