import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import PrecisionSlider from '../../components/PrecisionSlider';
import NexusIcon from '../../components/NexusIcon';
import {
  MORPH_GROUPS,
  getMorphGroupKeys,
  getMorphParamSpec,
  getMorphValue,
  hasCustomMorphs
} from '../../domain/morphParameters';
import { hasAnyCustomEdits } from '../../domain/character';

const GROUP_ICON_MAP = {
  body: 'bodyEditor',
  face: 'faceEditor',
  arms: 'armsEditor',
  legs: 'legsEditor'
};

const COLORS = {
  bg: '#090D14',
  panel: '#111824',
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  accent: '#6C8DFF',
  accentBg: '#1B2742',
  danger: '#E06C75',
  modified: '#43C59E'
};

export default function PartInspector({
  character,
  activeGroup = 'body',
  onChangeGroup,
  onChangeMorph,
  onResetParam,
  onResetGroup,
  onResetAll,
  onDragStateChange,
  strings,
  isRtl = false
}) {
  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const characterType = character?.characterType || 'male';
  const keys = getMorphGroupKeys(activeGroup);
  const groupModified = hasCustomMorphs(character?.morphs, activeGroup, characterType);
  const anyModified = hasAnyCustomEdits(character);

  const [selectedKey, setSelectedKey] = useState(keys[0] || null);

  useEffect(() => {
    if (!keys.includes(selectedKey)) {
      setSelectedKey(keys[0] || null);
    }
  }, [activeGroup]);

  const focusedSpec = selectedKey ? getMorphParamSpec(activeGroup, selectedKey, characterType) : null;
  const focusedValue = focusedSpec
    ? getMorphValue(character?.morphs, activeGroup, selectedKey, characterType)
    : 1;
  const focusedLabel = selectedKey ? (strings.editing.params[activeGroup]?.[selectedKey] || selectedKey) : '';

  return (
    <View style={styles.panel}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
          <NexusIcon name="settings" size={16} />
          <Text style={[styles.title, { textAlign }]}>
            {strings.editing.groups[activeGroup] || strings.editing.title}
          </Text>
        </View>
        <Text style={styles.badge}>
          {keys.length} {strings.editing.controlsSuffix}
        </Text>
      </View>

      {/* Focused active parameter panel: name, current value, bounds, slider, -, +, reset */}
      {focusedSpec && (
        <View style={styles.focusedCard}>
          <PrecisionSlider
            key={`focused.${activeGroup}.${selectedKey}`}
            label={focusedLabel}
            value={focusedValue}
            min={focusedSpec.min}
            max={focusedSpec.max}
            step={focusedSpec.step}
            defaultValue={focusedSpec.default}
            unit="x"
            showBounds
            isRtl={isRtl}
            onDragStateChange={onDragStateChange}
            onChange={(nextValue) => onChangeMorph?.(activeGroup, selectedKey, nextValue)}
            onReset={() => onResetParam?.(activeGroup, selectedKey)}
          />
        </View>
      )}

      {/* Clean selectable list of all parameters in the active section */}
      <View style={styles.paramList}>
        {keys.map((key) => {
          const spec = getMorphParamSpec(activeGroup, key, characterType);
          if (!spec) return null;
          const val = getMorphValue(character?.morphs, activeGroup, key, characterType);
          const isSelected = key === selectedKey;
          const isModified = Number(val.toFixed(2)) !== Number(spec.default.toFixed(2));
          const label = strings.editing.params[activeGroup]?.[key] || key;

          return (
            <Pressable
              key={`${activeGroup}.${key}`}
              onPress={() => setSelectedKey(key)}
              style={[
                styles.paramRow,
                { flexDirection: rowDir },
                isSelected && styles.paramRowActive
              ]}
            >
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6, flex: 1 }}>
                {isModified && <View style={styles.modifiedDot} />}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.paramLabel,
                    { textAlign },
                    isSelected && styles.paramLabelActive
                  ]}
                >
                  {label}
                </Text>
              </View>
              <Text style={[styles.paramValue, isModified && styles.paramValueModified]}>
                {val.toFixed(2)}x
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Reset Section / Reset All */}
      <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
        <Pressable
          onPress={() => onResetGroup?.(activeGroup)}
          disabled={!groupModified}
          style={[styles.resetBtn, !groupModified && styles.resetDisabled]}
        >
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
            <NexusIcon name="reset" size={13} />
            <Text style={styles.resetBtnText}>{strings.editing.resetSection}</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => onResetAll?.()}
          disabled={!anyModified}
          style={[styles.resetBtn, styles.resetAllBtn, !anyModified && styles.resetDisabled]}
        >
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
            <NexusIcon name="reset" size={13} />
            <Text style={[styles.resetBtnText, anyModified && { color: COLORS.danger }]}>
              {strings.editing.resetAll}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.panel,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 10
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  title: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  badge: {
    color: COLORS.accent,
    backgroundColor: COLORS.accentBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: '800'
  },
  focusedCard: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.accent
  },
  paramList: {
    gap: 6
  },
  paramRow: {
    backgroundColor: COLORS.panel2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  paramRowActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accent
  },
  paramLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1
  },
  paramLabelActive: {
    fontWeight: '800'
  },
  paramValue: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums']
  },
  paramValueModified: {
    color: COLORS.modified
  },
  modifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.modified
  },
  actionsRow: {
    gap: 8
  },
  resetBtn: {
    flex: 1,
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center'
  },
  resetAllBtn: {
    borderColor: '#4A2B33'
  },
  resetDisabled: {
    opacity: 0.4
  },
  resetBtnText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800'
  }
});
