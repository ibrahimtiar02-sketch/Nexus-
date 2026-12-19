import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, PanResponder } from 'react-native';
import {
  clampAndStep,
  computeSteppedSliderValue,
  valueToRatio,
  touchXToValue
} from '../domain/sliderMath.js';

const COLORS = {
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  accent: '#6C8DFF',
  track: '#1D273B',
  modified: '#43C59E'
};

function formatDisplayValue(val, step, unit) {
  const num = Number.isFinite(Number(val)) ? Number(val) : 0;
  const formatted = step >= 1 ? String(Math.round(num)) : num.toFixed(2);
  return unit ? `${formatted}${unit}` : formatted;
}

export default function PrecisionSlider({
  label,
  value = 1.0,
  min = 0.75,
  max = 1.25,
  step = 0.01,
  defaultValue = 1.0,
  unit = '',
  showBounds = false,
  onChange,
  onReset,
  onDragStateChange,
  isRtl = false
}) {
  const trackRef = useRef(null);
  const trackPageXRef = useRef(null);
  const trackWidthRef = useRef(1);
  const [dragValue, setDragValue] = useState(null);
  const isDraggingRef = useRef(false);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onDragStateChangeRef = useRef(onDragStateChange);
  onDragStateChangeRef.current = onDragStateChange;

  const boundsRef = useRef({ min, max, step });
  boundsRef.current = { min, max, step };

  const activeValue = dragValue !== null ? dragValue : value;
  const ratio = valueToRatio(activeValue, min, max);
  const isModified = Number(Number(activeValue).toFixed(2)) !== Number(Number(defaultValue).toFixed(2));
  const rowDir = isRtl ? 'row-reverse' : 'row';

  const measureTrack = () => {
    if (trackRef.current && typeof trackRef.current.measureInWindow === 'function') {
      trackRef.current.measureInWindow((x, _y, w) => {
        if (Number.isFinite(x)) trackPageXRef.current = x;
        if (Number.isFinite(w) && w > 0) trackWidthRef.current = w;
      });
    }
  };

  const emitFromEvent = (nativeEvent) => {
    const { min: lo, max: hi, step: st } = boundsRef.current;
    const width = trackWidthRef.current;
    const nextValue = touchXToValue(
      nativeEvent?.pageX,
      trackPageXRef.current,
      width,
      lo,
      hi,
      st,
      nativeEvent?.locationX
    );
    setDragValue(nextValue);
    if (typeof onChangeRef.current === 'function') {
      onChangeRef.current(nextValue);
    }
  };

  const endDrag = () => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setDragValue(null);
      if (typeof onDragStateChangeRef.current === 'function') {
        onDragStateChangeRef.current(false);
      }
    }
  };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: (event) => {
      isDraggingRef.current = true;
      if (typeof onDragStateChangeRef.current === 'function') {
        onDragStateChangeRef.current(true);
      }
      const ev = event.nativeEvent;
      if (trackRef.current && typeof trackRef.current.measureInWindow === 'function') {
        trackRef.current.measureInWindow((x, _y, w) => {
          if (Number.isFinite(x)) trackPageXRef.current = x;
          if (Number.isFinite(w) && w > 0) trackWidthRef.current = w;
          emitFromEvent(ev);
        });
      } else {
        emitFromEvent(ev);
      }
    },
    onPanResponderMove: (event) => {
      emitFromEvent(event.nativeEvent);
    },
    onPanResponderRelease: endDrag,
    onPanResponderTerminate: endDrag
  }), []);

  const handleStep = (direction) => {
    const nextValue = computeSteppedSliderValue(activeValue, direction, min, max, step);
    if (isDraggingRef.current) {
      setDragValue(nextValue);
    }
    if (typeof onChangeRef.current === 'function') {
      onChangeRef.current(nextValue);
    }
  };

  const handleReset = () => {
    setDragValue(null);
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      if (typeof onDragStateChangeRef.current === 'function') {
        onDragStateChangeRef.current(false);
      }
    }
    if (typeof onReset === 'function') {
      onReset();
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.labelRow, { flexDirection: rowDir }]}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <View style={[styles.metaRight, { flexDirection: rowDir }]}>
          <Text style={[styles.valueText, isModified && styles.valueModified]}>
            {formatDisplayValue(activeValue, step, unit)}
          </Text>
          {typeof onReset === 'function' && (
            <Pressable
              onPress={handleReset}
              disabled={!isModified}
              style={[styles.resetMiniBtn, !isModified && styles.resetMiniDisabled]}
            >
              <Text style={styles.resetMiniText}>↺</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Physical LTR coordinate space: drag RIGHT always moves thumb RIGHT & increases value */}
      <View style={styles.controlRowLtr}>
        <Pressable
          onPress={() => handleStep(-1)}
          disabled={activeValue <= min}
          style={[styles.stepBtn, activeValue <= min && styles.stepDisabled]}
        >
          <Text style={styles.stepText}>−</Text>
        </Pressable>

        <View
          ref={trackRef}
          collapsable={false}
          style={styles.trackWrap}
          onLayout={(event) => {
            const w = event.nativeEvent.layout.width;
            if (w > 0) trackWidthRef.current = w;
            measureTrack();
          }}
          {...panResponder.panHandlers}
        >
          <View pointerEvents="none" style={styles.track}>
            <View
              style={[
                styles.fill,
                { left: 0, width: `${ratio * 100}%` }
              ]}
            />
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              isModified && styles.thumbModified,
              { left: `${ratio * 100}%`, marginLeft: -10 }
            ]}
          />
        </View>

        <Pressable
          onPress={() => handleStep(1)}
          disabled={activeValue >= max}
          style={[styles.stepBtn, activeValue >= max && styles.stepDisabled]}
        >
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>

      {showBounds && (
        <View style={styles.boundsRowLtr}>
          <Text style={styles.boundText}>{formatDisplayValue(min, step, unit)}</Text>
          <Text style={styles.boundText}>{formatDisplayValue(max, step, unit)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  labelRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  metaRight: {
    alignItems: 'center',
    gap: 6
  },
  label: { color: COLORS.text, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  valueText: { color: COLORS.muted, fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueModified: { color: COLORS.modified },
  resetMiniBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center'
  },
  resetMiniDisabled: { opacity: 0.25 },
  resetMiniText: { color: COLORS.text, fontSize: 12, fontWeight: '800', lineHeight: 14 },
  controlRowLtr: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    gap: 8
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepDisabled: { opacity: 0.35 },
  stepText: { color: COLORS.text, fontSize: 16, fontWeight: '800', lineHeight: 18 },
  trackWrap: {
    flex: 1,
    height: 30,
    justifyContent: 'center',
    direction: 'ltr'
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.track,
    overflow: 'hidden'
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: COLORS.accent,
    borderRadius: 3
  },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.text,
    borderWidth: 2,
    borderColor: COLORS.accent
  },
  thumbModified: {
    borderColor: COLORS.modified
  },
  boundsRowLtr: {
    flexDirection: 'row',
    direction: 'ltr',
    justifyContent: 'space-between',
    paddingHorizontal: 38
  },
  boundText: {
    color: COLORS.muted,
    fontSize: 9,
    fontVariant: ['tabular-nums']
  }
});
