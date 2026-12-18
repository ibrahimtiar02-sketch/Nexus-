# Export format strategy

| Format | Best use | Character rig/animation | Planned implementation |
|---|---|---|---|
| GLB | Compact runtime asset | Supported by glTF feature set | Native exporter/importer first |
| glTF | JSON + external buffers/textures | Supported | Native exporter/importer |
| FBX | DCC and game-engine interchange | Commonly used | Blender conversion worker |
| BLEND | Editable Blender project | Native Blender scene | Blender Python worker |
| OBJ | Static mesh interchange | No standard rig/animation | Static mesh exporter |
| STL | 3D printing | No rig/material animation | Static geometry exporter |
| USDZ | Apple AR workflows | Depends on USD feature support and target viewer | Dedicated USD pipeline |

## Export contract

Each exporter should accept a canonical project snapshot and return:
- output file(s)
- warnings
- errors
- conversion log
- exporter version
- capability report

Never silently drop rigging, animation, materials, or morph targets. If a target format cannot represent a feature, show a warning and require user confirmation.

## Suggested export order

1. GLB/glTF: first complete character interchange target.
2. OBJ and STL: static geometry exports.
3. FBX and BLEND: Blender-based conversion service.
4. USDZ: dedicated Apple-compatible pipeline.

A format should only be labelled supported after round-trip tests in the target applications.
