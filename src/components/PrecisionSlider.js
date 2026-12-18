import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, PanResponder } from 'react-native';

const COLORS = {
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  accent: '#6C8DFF',
  track: '#1D273B',
  modified: '#43C59E'
};

function clampAndStep(value, min, max, step) {
  const numeric = Number.isFinite(Number(value)) ? Number(value) : min;
  const clamped = Math.max(min, Math.min(max, numeric));
  const stepped = Math.round((clamped - min) / step) * step + min;
  return Number(Math.max(min, Math.min(max, stepped)).toFixed(2));
}

export default function PrecisionSlider({
  label,
  value = 1.0,
  min = 0.75,
  max = 1.25,
  step = 0.01,
  defaultValue = 1.0,
  onChange,
  onReset,
  isRtl = false
}) {
  const [trackWidth, setTrackWidth] = useState(1);
  const trackWidthRef = useRef(1);
  trackWidthRef.current = Math.max(1, trackWidth);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const boundsRef = useRef({ min, max, step });
  boundsRef.current = { min, max, step };

  const ratio = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  const isModified = Number(value.toFixed(2)) !== Number(defaultValue.toFixed(2));
  const rowDir = isRtl ? 'row-reverse' : 'row';

  const emitFromLocationX = (locX) => {
    const { min: lo, max: hi, step: st } = boundsRef.current;
    const width = trackWidthRef.current;
    const rawRatio = Math.max(0, Math.min(1, locX / width));
    const effectiveRatio = isRtl ? 1 - rawRatio : rawRatio;
    const nextValue = clampAndStep(lo + effectiveRatio * (hi - lo), lo, hi, st);
    if (typeof onChangeRef.current === 'function') {
      onChangeRef.current(nextValue);
    }
  };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (event) => {
      emitFromLocationX(event.nativeEvent.locationX);
    },
    onPanResponderMove: (event) => {
      emitFromLocationX(event.nativeEvent.locationX);
    }
  }), [isRtl]);

  const handleStep = (direction) => {
    const nextValue = clampAndStep(value + direction * step, min, max, step);
    if (typeof onChange === 'function') {
      onChange(nextValue);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.labelRow, { flexDirection: rowDir }]}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.metaRight, { flexDirection: rowDir }]}>
          <Text style={[styles.valueText, isModified && styles.valueModified]}>
            {Number(value).toFixed(2)}
          </Text>
          {typeof onReset === 'function' && (
            <Pressable
              onPress={onReset}
              disabled={!isModified}
              style={[styles.resetMiniBtn, !isModified && styles.resetMiniDisabled]}
            >
              <Text style={styles.resetMiniText}>↺</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={[styles.controlRow, { flexDirection: rowDir }]}>
        <Pressable
          onPress={() => handleStep(-1)}
          disabled={value <= min}
          style={[styles.stepBtn, value <= min && styles.stepDisabled]}
        >
          <Text style={styles.stepText}>−</Text>
        </Pressable>

        <View
          style={styles.trackWrap}
          onLayout={(event) => {
            const w = event.nativeEvent.layout.width;
            if (w > 0) setTrackWidth(w);
          }}
          {...panResponder.panHandlers}
        >
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                isRtl ? { right: 0, width: `${ratio * 100}%` } : { left: 0, width: `${ratio * 100}%` }
              ]}
            />
          </View>
          <View
            style={[
              styles.thumb,
              isModified && styles.thumbModified,
              isRtl
                ? { right: `${ratio * 100}%`, marginRight: -9 }
                : { left: `${ratio * 100}%`, marginLeft: -9 }
            ]}
          />
        </View>

        <Pressable
          onPress={() => handleStep(1)}
          disabled={value >= max}
          style={[styles.stepBtn, value >= max && styles.stepDisabled]}
        >
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  labelRow: {
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  metaRight: {
    alignItems: 'center',
    gap: 6
  },
  label: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  valueText: { color: COLORS.muted, fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueModified: { color: COLORS.modified },
  resetMiniBtn: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center'
  },
  resetMiniDisabled: { opacity: 0.25 },
  resetMiniText: { color: COLORS.text, fontSize: 12, fontWeight: '800', lineHeight: 14 },
  controlRow: {
    alignItems: 'center',
    gap: 8
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepDisabled: { opacity: 0.35 },
  stepText: { color: COLORS.text, fontSize: 15, fontWeight: '800', lineHeight: 17 },
  trackWrap: {
    flex: 1,
    height: 26,
    justifyContent: 'center'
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
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.text,
    borderWidth: 2,
    borderColor: COLORS.accent
  },
  thumbModified: {
    borderColor: COLORS.modified
  }
});
