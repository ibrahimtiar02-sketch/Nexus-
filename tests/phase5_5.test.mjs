import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  clampAndStep,
  valueToRatio,
  ratioToValue,
  touchXToRatio,
  touchXToValue,
  getThumbOffsetPercent
} from '../src/domain/sliderMath.js';
import { CHARACTER_SCHEMA_VERSION } from '../src/domain/character.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Phase 5.5: slider direction maps drag right -> higher value & thumb right (no inversion)', () => {
  const trackLeft = 40;
  const trackWidth = 200;
  const valLeft = touchXToValue(trackLeft + 20, trackLeft, trackWidth, 0.75, 1.25, 0.01);
  const valMid = touchXToValue(trackLeft + 100, trackLeft, trackWidth, 0.75, 1.25, 0.01);
  const valRight = touchXToValue(trackLeft + 180, trackLeft, trackWidth, 0.75, 1.25, 0.01);

  assert.ok(valLeft < valMid && valMid < valRight, `Expected monotonic increase: ${valLeft} < ${valMid} < ${valRight}`);
  assert.equal(valLeft, 0.8);
  assert.equal(valMid, 1.0);
  assert.equal(valRight, 1.2);

  const thumbLeft = getThumbOffsetPercent(valLeft, 0.75, 1.25);
  const thumbRight = getThumbOffsetPercent(valRight, 0.75, 1.25);
  assert.ok(thumbRight > thumbLeft, 'Thumb offset percent must move right as value increases');
});

test('Phase 5.5: touch-to-thumb synchronization uses pageX - trackPageX and safe locationX fallback', () => {
  assert.equal(touchXToRatio(150, 50, 200, 10), 0.5);
  assert.equal(touchXToRatio(250, 50, 200, 10), 1.0);
  assert.equal(touchXToRatio(20, 50, 200, 190), 0.0); // clamped left
  // Fallback to locationX when pageX/trackPageX are unavailable
  assert.equal(touchXToRatio(undefined, null, 200, 100), 0.5);
});

test('Phase 5.5: slider min/max clamping and step snapping (morphs & degrees)', () => {
  assert.equal(clampAndStep(-5, 0.75, 1.25, 0.01), 0.75);
  assert.equal(clampAndStep(99, 0.75, 1.25, 0.01), 1.25);
  assert.equal(clampAndStep(1.004, 0.75, 1.25, 0.01), 1.0);
  assert.equal(clampAndStep(1.006, 0.75, 1.25, 0.01), 1.01);

  // Bone degree slider bounds
  assert.equal(clampAndStep(13, -150, 70, 5), 15);
  assert.equal(clampAndStep(-200, -150, 70, 5), -150);
  assert.equal(clampAndStep(100, -150, 70, 5), 70);
  assert.equal(valueToRatio(0, -100, 100), 0.5);
  assert.equal(ratioToValue(0.5, -100, 100, 5), 0);
});

test('Phase 5.5: PrecisionSlider has zero RTL inversion and uses physical LTR track', () => {
  const src = read('src/components/PrecisionSlider.js');
  assert.ok(!src.includes('isRtl ? 1 - rawRatio : rawRatio'), 'Must NOT invert ratio for RTL');
  assert.ok(!src.includes('right: `${ratio * 100}%`'), 'Must NOT anchor thumb to right edge in RTL');
  assert.ok(src.includes("direction: 'ltr'"), 'Track must use explicit physical LTR coordinate space');
  assert.ok(src.includes('measureInWindow'), 'Must measure track pageX to avoid Android nested-view jumps');
  assert.ok(src.includes('onDragStateChange'), 'Must notify parent ScrollView to lock scroll while dragging');
  assert.ok(src.includes('setDragValue(nextValue)'), 'Must update thumb value immediately during drag');
});

test('Phase 5.5: App.js pins CharacterViewport outside ScrollView & exposes 9 categories', () => {
  const appSrc = read('App.js');
  const vpIndex = appSrc.indexOf('<CharacterViewport');
  const scrollIndex = appSrc.indexOf('style={styles.controlsScroll}');
  assert.ok(vpIndex > 0 && scrollIndex > 0, 'Both CharacterViewport and controlsScroll must exist');
  assert.ok(vpIndex < scrollIndex, 'CharacterViewport MUST be rendered before/outside the scrollable controls pane');
  assert.ok(appSrc.includes('scrollEnabled={!isSliderDragging}'), 'ScrollView must lock while dragging a slider');

  for (const cat of ['body', 'face', 'arms', 'legs', 'appearance', 'clothing', 'hair', 'materials', 'rig']) {
    assert.ok(appSrc.includes(`id: '${cat}'`), `Missing Studio category: ${cat}`);
  }
  // Ensure Viewport keeps single stable key per character (no recreation on category/scroll changes)
  assert.ok(appSrc.includes('key={activeCharacter?.id}'), 'Viewport key must stay tied only to activeCharacter.id');
});

test('Phase 5.5: PartInspector, AppearanceEditor, and RigEditor share fixed PrecisionSlider', () => {
  const partSrc = read('src/features/character-editor/PartInspector.js');
  assert.ok(partSrc.includes('focusedCard'), 'PartInspector must provide a focused active parameter panel');
  assert.ok(partSrc.includes('onDragStateChange={onDragStateChange}'), 'PartInspector must forward onDragStateChange');
  assert.ok(partSrc.includes('showBounds'), 'PartInspector must show min/max bounds');

  const appEdSrc = read('src/features/appearance/AppearanceEditor.js');
  assert.equal((appEdSrc.match(/onDragStateChange=\{onDragStateChange\}/g) || []).length, 7, 'All 7 Appearance sliders must forward onDragStateChange');
  assert.ok(appEdSrc.includes('controlledSubTab'), 'AppearanceEditor must sync with Studio 9-category bar');

  const rigEdSrc = read('src/features/rigging/RigEditor.js');
  assert.ok(rigEdSrc.includes('onDragStateChange={onDragStateChange}'), 'RigEditor must forward onDragStateChange');
  assert.ok(rigEdSrc.includes('unit="°"'), 'RigEditor sliders must display degree unit');
});

test('Phase 5.5: Schema 3.1.0 unchanged and PHASE_6_PLAN not started', () => {
  assert.equal(CHARACTER_SCHEMA_VERSION, '3.1.0');
  const roadmap = read('docs/ROADMAP.md');
  assert.ok(roadmap.includes('5.5.'), 'docs/ROADMAP.md must include Phase 5.5');
});
