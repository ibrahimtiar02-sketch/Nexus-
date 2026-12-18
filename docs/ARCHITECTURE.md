# Architecture

## High-level layers

```text
Expo Mobile UI
    |
    +-- Project / Character / Animation screens
    |
Application services
    |
    +-- Character repository
    +-- Asset library
    +-- Animation editor controller
    +-- Export job coordinator
    |
Domain model
    |
    +-- Character
    +-- Mesh
    +-- Skeleton / Bone
    +-- Skin weights
    +-- AnimationClip / Track / Keyframe
    +-- Material / Texture
    |
3D runtime
    |
    +-- Three.js viewport
    +-- Scene graph
    +-- Gizmos / selection / camera controls
    |
Persistence and conversion
    |
    +-- Local project storage
    +-- Optional cloud sync
    +-- Blender conversion worker
```

## Canonical internal scene model

Do not make FBX or BLEND the internal source of truth. Maintain a versioned scene model:

- Project: metadata, settings, character IDs, asset references.
- Character: transform, mesh references, skeleton reference, material slots.
- Mesh: vertices, indices, normals, UV sets, material groups.
- Skeleton: named bones, parent indices, bind transforms.
- Skin: joint indices and weights per vertex.
- Animation: named clips, tracks, interpolation modes, keyframes.
- Materials: PBR properties and texture references.

Use GLTF/GLB as the first interchange target because it supports meshes, materials, skinning, and animation. Keep a conversion layer for formats with different capabilities.

## Suggested service boundaries

- `CharacterService`: create, duplicate, rename, archive characters.
- `MeshService`: topology edits, normals, UVs, mesh validation.
- `RigService`: skeleton creation, bone parenting, skin binding, weight painting.
- `AnimationService`: clips, tracks, keyframes, interpolation, retargeting.
- `MaterialService`: PBR materials and texture slots.
- `ExportService`: validate, convert, package, and report warnings.
- `ProjectStorage`: save/load versioned project bundles.

## Mobile performance

- Avoid rendering every character in a project simultaneously.
- Use instancing for repeated preview objects.
- Load textures on demand and release unused GPU resources.
- Use LODs and compressed textures for mobile previews.
- Keep expensive mesh operations off the UI thread where possible.
- Provide a low-memory mode and project-size warnings.
