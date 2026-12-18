import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {
  BODY_PART_IDS,
  DIMENSION_IDS,
  DIMENSION_MIN,
  DIMENSION_MAX,
  DIMENSION_STEP,
  getPartDimensions
} from '../../domain/character';

export default function PartInspector({
  character,
  selectedPart,
  onSelectPart,
  onAdjustDimension,
  onResetPart,
  onResetAll,
  strings,
  isRtl = false
}) {
  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const partValues = getPartDimensions(character, selectedPart);
  const range = DIMENSION_MAX - DIMENSION_MIN;

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { textAlign }]}>
          {strings.studio.bodyParts}
        </Text>
        <View style={[styles.chipRow, { flexDirection: rowDir }]}>
          {BODY_PART_IDS.map((part) => {
            const active = selectedPart === part;
            return (
              <Pressable
                key={part}
                onPress={() => onSelectPart?.(part)}
                style={[styles.chip, active && styles.activeChip]}
              >
                <Text style={[styles.chipText, active && styles.activeChipText]}>
                  {strings.parts[part]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.section}>
        <View style={[styles.headerRow, { flexDirection: rowDir }]}>
          <Text style={[styles.panelTitle, { textAlign }]}>
            {strings.studio.inspector}
          </Text>
          <View style={styles.selectedBadge}>
            <Text style={styles.selectedBadgeText}>
              {strings.parts[selectedPart]}
            </Text>
          </View>
        </View>

        {DIMENSION_IDS.map((dimension) => {
          const value = partValues[dimension];
          const percent = Math.max(0, Math.min(100, ((value - DIMENSION_MIN) / range) * 100));
          return (
            <View key={dimension} style={styles.dimensionBlock}>
              <View style={[styles.dimensionRow, { flexDirection: rowDir }]}>
                <View style={styles.dimensionMeta}>
                  <Text style={[styles.dimensionName, { textAlign }]}>
                    {strings.dimensions[dimension]}
                  </Text>
                  <Text style={[styles.dimensionValue, { textAlign }]}>
                    {value.toFixed(2)}×
                  </Text>
                </View>

                <View style={[styles.stepper, { flexDirection: rowDir }]}>
                  <Pressable
                    onPress={() => onAdjustDimension?.(selectedPart, dimension, -DIMENSION_STEP)}
                    disabled={value <= DIMENSION_MIN}
                    style={[styles.stepButton, value <= DIMENSION_MIN && styles.disabled]}
                  >
                    <Text style={styles.stepText}>−</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onAdjustDimension?.(selectedPart, dimension, DIMENSION_STEP)}
                    disabled={value >= DIMENSION_MAX}
                    style={[styles.stepButton, value >= DIMENSION_MAX && styles.disabled]}
                  >
                    <Text style={styles.stepText}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.track}>
                <View style={[styles.fill, { width: `${percent}%` }]} />
              </View>
            </View>
          );
        })}

        <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
          <Pressable onPress={() => onResetPart?.(selectedPart)} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{strings.studio.resetPart}</Text>
          </Pressable>
          <Pressable onPress={onResetAll} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{strings.studio.resetAll}</Text>
          </Pressable>
        </View>

        <Text style={[styles.note, { textAlign }]}>
          {strings.studio.prototypeNote}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111824',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#253147',
    padding: 14,
    gap: 14
  },
  section: {
    gap: 10
  },
  sectionLabel: {
    color: '#8E9DB5',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },
  chipRow: {
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#0D131E',
    borderWidth: 1,
    borderColor: '#253147',
    alignItems: 'center'
  },
  activeChip: {
    backgroundColor: '#6C8DFF',
    borderColor: '#6C8DFF'
  },
  chipText: {
    color: '#A5B4C9',
    fontSize: 12,
    fontWeight: '700'
  },
  activeChipText: {
    color: '#FFFFFF'
  },
  divider: {
    height: 1,
    backgroundColor: '#1E2A3D'
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  panelTitle: {
    color: '#F4F7FB',
    fontSize: 15,
    fontWeight: '800',
    flex: 1
  },
  selectedBadge: {
    backgroundColor: '#1B2A4D',
    borderWidth: 1,
    borderColor: '#3A589C',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20
  },
  selectedBadgeText: {
    color: '#AEC5FF',
    fontSize: 11,
    fontWeight: '800'
  },
  dimensionBlock: {
    gap: 6
  },
  dimensionRow: {
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  dimensionMeta: {
    flex: 1,
    gap: 2
  },
  dimensionName: {
    color: '#E6EDF7',
    fontSize: 13,
    fontWeight: '700'
  },
  dimensionValue: {
    color: '#8E9DB5',
    fontSize: 11,
    fontWeight: '600'
  },
  stepper: {
    gap: 8
  },
  stepButton: {
    width: 40,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#192233',
    borderWidth: 1,
    borderColor: '#2E3F5C',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700'
  },
  disabled: {
    opacity: 0.35
  },
  track: {
    height: 4,
    width: '100%',
    borderRadius: 2,
    backgroundColor: '#0D131E',
    overflow: 'hidden'
  },
  fill: {
    height: '100%',
    backgroundColor: '#6C8DFF',
    borderRadius: 2
  },
  actionsRow: {
    gap: 8,
    marginTop: 4
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#192233',
    borderWidth: 1,
    borderColor: '#2C3B55',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center'
  },
  secondaryButtonText: {
    color: '#E6EDF7',
    fontSize: 12,
    fontWeight: '700'
  },
  note: {
    color: '#7F8FA8',
    fontSize: 10,
    lineHeight: 16
  }
});
