import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import PrecisionSlider from '../../components/PrecisionSlider';
import NexusIcon from '../../components/NexusIcon';

const GROUP_ICON_MAP = {
  body: 'bodyEditor',
  face: 'faceEditor',
  arms: 'armsEditor',
  legs: 'legsEditor'
};
import {
  MORPH_GROUPS,
  getMorphGroupKeys,
  getMorphParamSpec,
  getMorphValue,
  hasCustomMorphs
} from '../../domain/morphParameters';
import { hasAnyCustomEdits } from '../../domain/character';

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
  strings,
  isRtl = false
}) {
  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const characterType = character?.characterType || 'male';
  const keys = getMorphGroupKeys(activeGroup);
  const groupModified = hasCustomMorphs(character?.morphs, activeGroup, characterType);
  const anyModified = hasAnyCustomEdits(character);

  return (
    <View style={styles.panel}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
          <NexusIcon name="settings" size={16} />
          <Text style={[styles.title, { textAlign }]}>{strings.editing.title}</Text>
        </View>
        <Text style={styles.badge}>
          {keys.length} {strings.editing.controlsSuffix}
        </Text>
      </View>

      {/* 4 Parametric Sections: Body, Face, Arms, Legs */}
      <View style={[styles.tabRow, { flexDirection: rowDir }]}>
        {MORPH_GROUPS.map((group) => {
          const active = group === activeGroup;
          const modified = hasCustomMorphs(character?.morphs, group, characterType);
          return (
            <Pressable
              key={group}
              onPress={() => onChangeGroup?.(group)}
              style={[styles.groupTab, active && styles.groupTabActive]}
            >
              <NexusIcon name={GROUP_ICON_MAP[group]} size={14} />
              <Text style={[styles.groupTabText, active && styles.groupTabTextActive]}>
                {strings.editing.groups[group]}
              </Text>
              {modified && <View style={styles.modifiedDot} />}
            </Pressable>
          );
        })}
      </View>

      {/* Real-time parametric sliders with per-parameter reset & template-safe bounds */}
      <View style={styles.sliderList}>
        {keys.map((key) => {
          const spec = getMorphParamSpec(activeGroup, key, characterType);
          if (!spec) return null;
          return (
            <PrecisionSlider
              key={`${activeGroup}.${key}`}
              label={strings.editing.params[activeGroup]?.[key] || key}
              value={getMorphValue(character?.morphs, activeGroup, key, characterType)}
              min={spec.min}
              max={spec.max}
              step={spec.step}
              defaultValue={spec.default}
              isRtl={isRtl}
              onChange={(nextValue) => onChangeMorph?.(activeGroup, key, nextValue)}
              onReset={() => onResetParam?.(activeGroup, key)}
            />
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
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 12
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
  tabRow: {
    gap: 6
  },
  groupTab: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4
  },
  groupTabActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accent
  },
  groupTabText: { color: COLORS.muted, fontSize: 11, fontWeight: '800' },
  groupTabTextActive: { color: COLORS.text },
  modifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.modified
  },
  sliderList: {
    gap: 10,
    paddingVertical: 2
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
