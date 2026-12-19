// Phase 5.5 — Pure Physical Slider Math (No React Native / Three.js imports)
// Enforces direct finger-to-thumb mapping in both Arabic RTL and English LTR:
// - Drag right => ratio increases => thumb moves right => value increases
// - Drag left  => ratio decreases => thumb moves left  => value decreases

export function clampAndStep(value, min, max, step = 0.01) {
  const lo = Number.isFinite(Number(min)) ? Number(min) : 0;
  const hi = Number.isFinite(Number(max)) ? Number(max) : 1;
  const st = Number.isFinite(Number(step)) && Number(step) > 0 ? Number(step) : 0.01;
  const numeric = Number.isFinite(Number(value)) ? Number(value) : lo;
  const clamped = Math.max(lo, Math.min(hi, numeric));
  const stepped = Math.round((clamped - lo) / st) * st + lo;
  const bounded = Math.max(lo, Math.min(hi, stepped));
  const decimals = st < 0.01 ? 3 : st < 1 ? 2 : 0;
  return Number(bounded.toFixed(decimals));
}

/**
 * Physical left-to-right ratio [0..1] for thumb placement. Never inverted for RTL.
 */
export function valueToRatio(value, min, max) {
  const lo = Number.isFinite(Number(min)) ? Number(min) : 0;
  const hi = Number.isFinite(Number(max)) ? Number(max) : 1;
  if (hi <= lo) return 0;
  const numeric = Number.isFinite(Number(value)) ? Number(value) : lo;
  return Math.max(0, Math.min(1, (numeric - lo) / (hi - lo)));
}

/**
 * Maps physical left-to-right ratio [0..1] directly to a clamped, stepped numeric value.
 * Identical in both RTL and LTR so thumb always follows the finger.
 */
export function ratioToValue(ratio, min, max, step = 0.01) {
  const lo = Number.isFinite(Number(min)) ? Number(min) : 0;
  const hi = Number.isFinite(Number(max)) ? Number(max) : 1;
  const r = Number.isFinite(Number(ratio)) ? Math.max(0, Math.min(1, Number(ratio))) : 0;
  return clampAndStep(lo + r * (hi - lo), lo, hi, step);
}

/**
 * Computes physical [0..1] ratio from touch coordinates using window-relative pageX
 * (avoiding Android nested-view locationX jumps) with safe fallback to locationX.
 */
export function touchXToRatio(touchPageX, trackPageX, trackWidth, fallbackLocationX = 0) {
  const width = Math.max(1, Number.isFinite(Number(trackWidth)) ? Number(trackWidth) : 1);
  const hasPageCoords = Number.isFinite(Number(touchPageX)) && Number.isFinite(Number(trackPageX));
  const localX = hasPageCoords
    ? Number(touchPageX) - Number(trackPageX)
    : (Number.isFinite(Number(fallbackLocationX)) ? Number(fallbackLocationX) : 0);
  return Math.max(0, Math.min(1, localX / width));
}

export function touchXToValue(touchPageX, trackPageX, trackWidth, min, max, step = 0.01, fallbackLocationX = 0) {
  const ratio = touchXToRatio(touchPageX, trackPageX, trackWidth, fallbackLocationX);
  return ratioToValue(ratio, min, max, step);
}

export function getThumbOffsetPercent(value, min, max) {
  return valueToRatio(value, min, max) * 100;
}
