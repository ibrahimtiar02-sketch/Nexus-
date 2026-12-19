# Oral Anatomy Asset Integration — `oral-tongue-v1` (`tongue.glb`)

**Status:** Static asset inspected, copied unmodified, registered, placement-calibrated across all 3 templates, and loader/disposal module implemented.  
**Animated:** **NO** (`tongue.glb` has `0` skins and `0` animations; no animation is implemented or claimed).  
**Core Compatibility:** `CHARACTER_SCHEMA_VERSION = '3.1.0'`, `ANIMATION_SCHEMA_VERSION = '1.0.0'`, 44 anatomy parameters, 23 skeleton bones (unchanged), 10 motion presets, **Phase 6C: NOT STARTED**.

---

## 1. Verified GLB Inspection Results

Every value below was read directly from the uploaded glTF v2 binary files (no estimates or assumptions):

| Asset ID | Filename | Size (bytes) | Meshes | Vertices | Triangles | Materials | Textures/Images | Skins | Animations |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `oral-tongue-v1` | `tongue.glb` | 6,347,424 | 2 | 99,634 | 196,608 | 1 | 0 / 0 | 0 | 0 |
| `facial-head-base-v1` | `human_head_base_mesh.glb` | 139,788 | 2 | 2,975 | 3,442 | 2 | 0 / 0 | 0 | 0 |
| `oral-teeth-gum-v1` | `human_teeth_and_gum.glb` | 7,967,304 | 1 | 4,813 | 9,018 | 1 | 3 / 3 | 0 | 0 |
| `facial-eyes-v1` | `eye_glb.glb` | 16,867,148 | 4 | 1,059 | 1,944 | 4 | 15 / 15 | 0 | 0 |
| `facial-ears-v1` | `ears.glb` | 21,704 | 1 | 368 | 527 | 1 | 1 / 1 | 0 | 0 |

### `tongue.glb` Detailed Findings
- **SHA-256 (unmodified copy in `assets/models/tongue.glb`):** `4fa7d5564534ca5c87c14643cc0dca3022a2d7e2043571d097024354040a5383`
- **Mesh split:** `Object_0` (65,532 verts / 129,732 tris) + `Object_1` (34,102 verts / 66,876 tris) due to glTF 16-bit index limit.
- **Vertex attributes:** `POSITION`, `NORMAL`, **`COLOR_0` (vertex colors)** — **no `TEXCOORD_0` (UV0)**, no morph targets, no `JOINTS_0`/`WEIGHTS_0`.
- **Material:** 1 material (`Scene_-_Root`, `metallic = 0.0`, `roughness = 0.6`, no `baseColorFactor`, no embedded textures). Loader explicitly enforces `vertexColors = true` so original shading is preserved.
- **Raw Bounding Box:** Min `[-36.66523, -73.1237, -2.18492]`, Max `[36.65125, 20.95976, 29.93694]` (`73.31647 × 94.08347 × 32.12187` mm-scale units).
- **Pivot Offset (BBox Center vs `[0,0,0]`):** `[-0.00699, -26.08197, 13.87601]` (not centered at origin).
- **Root Node Transform:** `Node[0] 'Sketchfab_model'` applies a `-90°` X-axis rotation matrix, mapping `(x, y, z) -> (x, z, -y)` so world-space dimensions are **width X = `73.32`**, **thickness Y = `32.12`**, **length Z = `94.08`**.
- **Rig / Animation:** **Static** (`0` skins, `0` animations).

---

## 2. Integration Approach

- **Files added:**
  - `assets/models/tongue.glb` (exact unmodified binary copy)
  - `src/domain/oralAnatomy.js` (pure JS registry, verified inspection metadata, template-specific mouth placement profiles, optional sub-rig design spec)
  - `src/engine/oralAssetLoader.js` (cached `GLTFLoader` wrapper, `vertexColors = true` preservation, Head bone / head group attachment, independent visibility toggle, safe ref-counted cache disposal)
  - `tests/oral_tongue.test.mjs` (7 tests verifying binary integrity, metadata, registry, template placement, 23-bone protection, loader/Metro config, and schema preservation)
  - `docs/ORAL_TONGUE_INTEGRATION.md`
- **Files modified:**
  - `metro.config.cjs` (added `'glb'` and `'gltf'` to `resolver.assetExts`)
- **Template-specific placement (`TONGUE_TEMPLATE_PROFILES`):**
  - Distinct proportions for `adult-male-v1`, `adult-female-v1`, and `child-v1`, anchored behind the mouth opening (`mouthReferenceZ`) and scaling dynamically with effective head morphs/adjustments.
- **Independent Sub-Rig Evaluation (`TONGUE_SUBRIG_SPEC`):**
  - Designed as a **separate 3-bone optional facial sub-rig** (`TongueRoot → TongueMid → TongueTip`, parented to `Head`) so the core **23-bone skeleton** is never modified.
  - Status: **`implemented: false`, `animated: false`**.

---

## 3. Compatibility Limitations & Remaining Work

1. **High polygon count for mobile Android:** `tongue.glb` has **196,608 triangles / 99,634 vertices** (6.05 MiB). It should be **decimated/retopologized** (e.g., to 1k–4k triangles with baked textures) before enabling it by default on low/mid-tier Android devices or skinning it for real-time animation.
2. **Visual alignment on Android WebGL:** A successful glTF parse and mathematical bounding-box check do not substitute for visual inspection inside `human_head_base_mesh.glb` + `human_teeth_and_gum.glb` on a live WebGL renderer. Fine-tune `TONGUE_TEMPLATE_PROFILES` offsets once visually inspected with an open mouth/jaw rig.
3. **Offline sandbox note:** Node.js tests ran locally without `node_modules`, `Android SDK`, `Gradle`, or a physical Android device. No APK build or live WebGL rendering test was performed here.
