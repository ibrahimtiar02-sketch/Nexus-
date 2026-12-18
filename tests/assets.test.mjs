import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const EXPECTED_ICONS = [
  ['characterCreation', 'character-creation.svg'],
  ['maleTemplate', 'male-template.svg'],
  ['femaleTemplate', 'female-template.svg'],
  ['childTemplate', 'child-template.svg'],
  ['bodyEditor', 'body-editor.svg'],
  ['faceEditor', 'face-editor.svg'],
  ['armsEditor', 'arms-editor.svg'],
  ['legsEditor', 'legs-editor.svg'],
  ['view3d', 'view-3d.svg'],
  ['camera', 'camera.svg'],
  ['settings', 'settings.svg'],
  ['save', 'save.svg'],
  ['reset', 'reset.svg']
];

test('all 13 SVG icon files exist and match NexusIcon.js entries', () => {
  const nexusIconSrc = fs.readFileSync('src/components/NexusIcon.js', 'utf8');
  for (const [key, filename] of EXPECTED_ICONS) {
    const filePath = path.join('assets', 'icons', filename);
    assert.equal(fs.existsSync(filePath), true, `Missing ${filePath}`);
    const svgXml = fs.readFileSync(filePath, 'utf8').trim();
    assert.equal(nexusIconSrc.includes(`${key}: \`${svgXml}\``), true, `NexusIcon.js out of sync for ${key}`);
  }
});

test('all app.json branding image paths exist locally and splash plugin is configured', () => {
  const cfg = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
  const requiredFiles = [
    cfg.icon,
    cfg.splash.image,
    cfg.ios.icon,
    cfg.android.adaptiveIcon.foregroundImage,
    cfg.android.adaptiveIcon.backgroundImage,
    cfg.android.adaptiveIcon.monochromeImage
  ];
  for (const f of requiredFiles) {
    assert.equal(fs.existsSync(f), true, `Missing branding file: ${f}`);
  }
  assert.equal(cfg.androidStatusBar.backgroundColor, '#090D14');
  assert.equal(cfg.androidStatusBar.translucent, false);
  const splashPlugin = cfg.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen');
  assert.ok(splashPlugin, 'expo-splash-screen plugin missing');
  assert.equal(splashPlugin[1].backgroundColor, '#090D14');
});

test('package.json pins Expo SDK 54 compatible react-native-svg and expo-splash-screen', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(pkg.dependencies['react-native-svg'], '15.12.1');
  assert.equal(pkg.dependencies['expo-splash-screen'], '~31.0.11');
});

test('all 13 icons are actually referenced across UI files', () => {
  const uiSources = [
    fs.readFileSync('App.js', 'utf8'),
    fs.readFileSync('src/features/character-editor/PartInspector.js', 'utf8'),
    fs.readFileSync('src/features/character-editor/CharacterCreationScreen.js', 'utf8'),
    fs.readFileSync('src/features/character-editor/EditorToolbar.js', 'utf8')
  ].join('\n');
  for (const [key] of EXPECTED_ICONS) {
    assert.equal(uiSources.includes(key), true, `Icon ${key} not referenced in UI`);
  }
});

test('GitHub Actions Release workflow refuses Debug keystore fallback', () => {
  const yml = fs.readFileSync('.github/workflows/build-apk.yml', 'utf8');
  assert.equal(yml.includes('Refusing to fall back to a Debug keystore'), true);
  assert.equal(yml.includes('CN=Android Debug'), true);
  assert.equal(yml.includes('assets/index.android.bundle'), true);
});

console.log(`\nALL ${passed} ASSET & RELEASE INTEGRATION TESTS PASSED`);
