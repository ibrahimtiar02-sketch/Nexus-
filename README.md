# NEXUS CHARACTER ENGINE

A modular, mobile-first 3D character creation and animation platform.
This repository is a runnable Expo starter, not a finished Blender/Unity-class editor.

## Current starter features

- Expo React Native application shell.
- Three.js scene rendered through `expo-gl` and `expo-three`.
- Procedural low-poly humanoid mannequin preview.
- Multiple character records in local application state.
- Character naming and selection.
- Animation workspace UI with clip selection and frame navigation.
- Project manifest export to JSON using Expo FileSystem + Sharing.
- Modular source layout intended for incremental expansion.
- No AI services or AI dependencies.

## Requirements

- Node.js LTS
- npm
- Expo Go or an Android/iOS development build
- For native GL dependencies, use the Expo-compatible package versions.

## Run

```bash
npm install
npx expo install --check
npx expo start
```

Scan the QR code with Expo Go, or press `a` for Android / `i` for iOS when the relevant toolchain is installed.

If your installed Expo SDK differs from the pinned starter SDK, create a fresh app using `npx create-expo-app@latest` and install compatible native packages with `npx expo install expo-gl expo-file-system expo-sharing expo-status-bar`, then install `three` and `expo-three` and copy the source folders.

## Important scope boundaries

This starter is intentionally honest about what is and is not implemented:

- The mannequin is a procedural preview mesh, not a production-ready topology.
- The animation timeline is a UI prototype; it does not yet deform the mesh.
- There is no full skeleton/skin-weight system yet.
- The JSON manifest export is real, but it is not a GLB/FBX/BLEND export.
- FBX and BLEND export should be implemented through a Blender-based conversion worker.
- USDZ export requires a dedicated Apple-compatible USD pipeline and validation.
- "Unlimited characters" means no artificial fixed character-count limit in the product design; practical limits depend on device memory, storage, and project size.

## Repository structure

```text
nexus-character-engine/
├── App.js
├── app.json
├── package.json
├── babel.config.js
├── src/
│   ├── components/
│   │   └── CharacterViewport.js
│   ├── domain/
│   │   └── character.js
│   ├── engine/
│   │   └── createHumanoid.js
│   ├── features/
│   │   ├── character-editor/
│   │   ├── rigging/
│   │   ├── animation/
│   │   ├── materials/
│   │   └── export/
│   ├── services/
│   └── state/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── ROADMAP.md
│   └── EXPORT_FORMATS.md
└── .gitignore
```

The empty feature directories are reserved for the next implementation stages.

## GitHub initialization

```bash
git init
git add .
git commit -m "chore: initialize NEXUS Character Engine"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/nexus-character-engine.git
git push -u origin main
```

## Engineering principles

1. Keep the domain model independent from UI components.
2. Keep mesh data, rig data, animation clips, and materials in separate modules.
3. Use versioned project manifests and migrations.
4. Treat export as adapters over a canonical internal scene representation.
5. Never keep large binary mesh data in React component state.
6. Use background workers for expensive conversion, baking, and validation.
7. Add automated tests for import/export round trips before declaring a format supported.

## License

Choose a license before public release. Do not assume third-party models, textures, or animation clips are redistributable.
