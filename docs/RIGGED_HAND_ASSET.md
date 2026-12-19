# Rigged Hand Asset Registration — `rigged-hand-right-v1`

- **Asset ID:** `rigged-hand-right-v1`
- **Source:** `rigged_hand.zip`
- **Creator:** Elena FF (`https://sketchfab.com/elenaferfor`)
- **Platform:** Sketchfab (`https://sketchfab.com/3d-models/rigged-hand-eae97cc2a742413cb5338ab942b12c1e`)
- **License:** **CC BY-SA 4.0** (see `assets/models/rigged-hand-right-v1/ATTRIBUTION.md` and `license.txt`)
- **Architecture:** Independent 69-joint right-hand sub-rig attached to `RightHand` wrist anchor — **NOT merged** into the core 23-bone skeleton.
- **Phase 6C:** **NOT STARTED** (`Open/Close` animation clip is exposed independently without starting an `AnimationMixer` or runtime loop).

## Verified Asset Contents
- `1` Mesh (`16,330` vertices, `28,994` triangles)
- Attributes: `JOINTS_0`, `NORMAL`, `POSITION`, `TEXCOORD_0..2`, `WEIGHTS_0`
- `1` Material (`lambert1` with `KHR_materials_specular`) + `3` textures (`lambert1_baseColor.jpeg`, `lambert1_metallicRoughness.png`, `lambert1_specularf0.png`)
- `1` Skin with **`69` joints** (`_rootJoint`, `pulse.R_01`, `hand.R_02`, and full thumb/index/middle/ring/pinky hierarchy)
- `1` Animation: **`Open/Close`** (`61` channels, `61` samplers)

## Files Added
- `assets/models/rigged-hand-right-v1/` (unmodified original contents + `ATTRIBUTION.md`)
- `src/domain/riggedHandAsset.js`
- `src/engine/riggedHandLoader.js`
- `tests/rigged_hand.test.mjs`
- `docs/RIGGED_HAND_ASSET.md`

## Limitations & Remaining Work
- Live WebGL playback of the `Open/Close` animation, visual finger-deformation inspection, and wrist seam alignment on `adult-male-v1`, `adult-female-v1`, and `child-v1` were **not** executed in this offline Node.js sandbox (no `node_modules`, `Android SDK`, `Gradle`, or physical device).
- Because the asset is licensed under **CC BY-SA 4.0**, attribution must be preserved and any modified versions of the hand asset must share the same CC BY-SA 4.0 license.
