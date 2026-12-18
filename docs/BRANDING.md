# NEXUS CHARACTER ENGINE — Brand Identity & Visual Assets

## Brand Palette
- Deep Space Navy: `#090D14`
- Graphite Black: `#10131B`
- Electric Cyan: `#00E5FF`
- Violet Accent: `#7C5CFF`
- Silver Highlights: `#E6ECF5`

## Branding PNG Assets (`assets/branding/`)
- `app-icon.png` — 1024×1024 RGB main app icon
- `adaptive-icon.png` — 1024×1024 RGBA Android adaptive foreground (safe zone centered)
- `adaptive-background.png` — 1024×1024 RGB Android adaptive background gradient
- `monochrome-icon.png` — 1024×1024 RGBA Android themed monochrome silhouette
- `splash.png` — 1080×1920 RGB full splash screen
- `logo.png` — 512×512 RGB emblem on dark background
- `logo-transparent.png` — 512×512 RGBA transparent header logo mark (used in `App.js`)

## Internal Vector Icons (`assets/icons/`)
13 cohesive 24×24 SVG icons:
- `character-creation.svg`, `male-template.svg`, `female-template.svg`, `child-template.svg`
- `body-editor.svg`, `face-editor.svg`, `arms-editor.svg`, `legs-editor.svg`
- `view-3d.svg`, `camera.svg`, `settings.svg`, `save.svg`, `reset.svg`

## Integration Points
- `app.json` — wired `icon`, `splash`, `ios.icon`, and `android.adaptiveIcon` (`foregroundImage`, `backgroundImage`, `monochromeImage`).
- `App.js` — renders `assets/branding/logo-transparent.png` in the header and uses unified `BRAND_COLORS`.
- `src/theme/brandTheme.js` — central brand color tokens.
- `src/assets/assetManifest.js` — central asset manifest.
