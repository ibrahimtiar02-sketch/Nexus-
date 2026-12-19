import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import PrecisionSlider from '../../components/PrecisionSlider';
import NexusIcon from '../../components/NexusIcon';
import { BRAND_COLORS } from '../../theme/brandTheme';
import {
  BONE_GROUPS,
  getBonesByGroup,
  getBoneDefinition,
  getBoneChildren,
  getBoneLabel
} from '../../domain/rigging/skeletonDefinition';
import {
  RAD_TO_DEG,
  DEG_TO_RAD,
  getJointLimits,
  normalizeRigState,
  setBoneRotation,
  resetBoneRotation,
  resetAllBoneRotations
} from '../../domain/rigging/jointConstraints';
import { listPosePresets, applyPosePreset } from '../../domain/rigging/posePresets';

const COLORS = {
  panel: '#111824',
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  cyan: BRAND_COLORS.electricCyan,
  violet: BRAND_COLORS.violetAccent
};

export default function RigEditor({
  rig,
  onUpdateRig,
  onResetRig,
  onDragStateChange,
  strings,
  language = 'ar',
  isRtl = false
}) {
  const [activeGroup, setActiveGroup] = useState('leftArm');

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const rStrings = strings.rig;
  const current = normalizeRigState(rig);
  const selectedId = current.selectedBone || 'Pelvis';
  const selectedDef = getBoneDefinition(selectedId);
  const childrenIds = getBoneChildren(selectedId);
  const currentRot = current.rotations[selectedId] || { x: 0, y: 0, z: 0 };
  const limits = getJointLimits(selectedId);
  const poses = listPosePresets();
  const groupBones = getBonesByGroup(activeGroup);

  const apply = (updater) => {
    if (typeof onUpdateRig === 'function') {
      onUpdateRig(updater);
    }
  };

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <Text style={styles.title}>{rStrings.title}</Text>
        <View style={[styles.headerActions, { flexDirection: rowDir }]}>
          <Pressable
            onPress={() => apply((r) => ({ ...r, showSkeleton: !r.showSkeleton }))}
            style={[styles.toggleBtn, current.showSkeleton && styles.toggleBtnOn]}
          >
            <Text style={[styles.toggleText, current.showSkeleton && styles.toggleTextOn]}>
              {current.showSkeleton ? rStrings.hideSkeleton : rStrings.showSkeleton}
            </Text>
          </Pressable>
          <Pressable onPress={onResetRig} style={styles.resetBtn}>
            <View style={[styles.resetInner, { flexDirection: rowDir }]}>
              <NexusIcon name="reset" size={13} />
              <Text style={styles.resetText}>{rStrings.bindPose}</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <Text style={[styles.label, { textAlign }]}>{rStrings.posePresets}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.rowScroll, { flexDirection: rowDir }]}>
        {poses.map((pose) => {
          const active = current.activePose === pose.id;
          return (
            <Pressable
              key={pose.id}
              onPress={() => apply((r) => applyPosePreset(r, pose.id))}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {language === 'en' ? pose.label.en : pose.label.ar}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.label, { textAlign }]}>{rStrings.boneGroups}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.rowScroll, { flexDirection: rowDir }]}>
        {BONE_GROUPS.map((group) => {
          const active = activeGroup === group;
          return (
            <Pressable
              key={group}
              onPress={() => setActiveGroup(group)}
              style={[styles.subTab, active && styles.subTabActive]}
            >
              <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                {rStrings.groups[group] || group}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.chipWrap, { flexDirection: rowDir }]}>
        {groupBones.map((bone) => {
          const active = bone.id === selectedId;
          return (
            <Pressable
              key={bone.id}
              onPress={() => apply((r) => ({ ...r, selectedBone: bone.id }))}
              style={[styles.chip, active && styles.boneChipActive]}
            >
              <Text style={[styles.chipText, active && styles.boneChipTextActive]}>
                {language === 'en' ? bone.label.en : bone.label.ar}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.infoBox}>
        <View style={[styles.infoHeader, { flexDirection: rowDir }]}>
          <Text style={styles.infoTitle}>
            {rStrings.selectedBone}: {getBoneLabel(selectedId, language)}
          </Text>
          <Pressable
            onPress={() => apply((r) => resetBoneRotation(r, selectedId))}
            style={styles.miniReset}
          >
            <Text style={styles.miniResetText}>{rStrings.resetBone}</Text>
          </Pressable>
        </View>
        <Text style={[styles.infoMeta, { textAlign }]}>
          {rStrings.parentLabel}: {selectedDef?.parent ? getBoneLabel(selectedDef.parent, language) : rStrings.noneLabel}
          {' · '}
          {rStrings.childrenLabel}: {childrenIds.length > 0 ? childrenIds.map((c) => getBoneLabel(c, language)).join('، ') : rStrings.noneLabel}
        </Text>
      </View>

      {['x', 'y', 'z'].map((axis) => {
        const minDeg = Math.round(limits[axis][0] * RAD_TO_DEG);
        const maxDeg = Math.round(limits[axis][1] * RAD_TO_DEG);
        const valDeg = Math.round((currentRot[axis] || 0) * RAD_TO_DEG);
        return (
          <PrecisionSlider
            key={`${selectedId}-${axis}`}
            label={`${rStrings.rotationAxis[axis]} (°)`}
            value={valDeg}
            min={minDeg}
            max={maxDeg}
            step={5}
            defaultValue={0}
            unit="°"
            showBounds
            isRtl={isRtl}
            onDragStateChange={onDragStateChange}
            onChange={(deg) => apply((r) => setBoneRotation(r, selectedId, axis, deg * DEG_TO_RAD))}
            onReset={() => apply((r) => setBoneRotation(r, selectedId, axis, 0))}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.panel,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 11
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap'
  },
  headerActions: {
    alignItems: 'center',
    gap: 6
  },
  title: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800'
  },
  toggleBtn: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  toggleBtnOn: {
    borderColor: COLORS.cyan,
    backgroundColor: '#0D2230'
  },
  toggleText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700'
  },
  toggleTextOn: {
    color: COLORS.cyan
  },
  resetBtn: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  resetInner: {
    alignItems: 'center',
    gap: 5
  },
  resetText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700'
  },
  label: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2
  },
  rowScroll: {
    gap: 6,
    paddingVertical: 2
  },
  subTab: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  subTabActive: {
    borderColor: COLORS.violet,
    backgroundColor: '#1E1B3A'
  },
  subTabText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  subTabTextActive: {
    color: COLORS.text
  },
  chipWrap: {
    flexWrap: 'wrap',
    gap: 6
  },
  chip: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  chipActive: {
    borderColor: COLORS.violet,
    backgroundColor: '#1E1B3A'
  },
  boneChipActive: {
    borderColor: COLORS.cyan,
    backgroundColor: '#0D2230'
  },
  chipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  chipTextActive: {
    color: COLORS.text
  },
  boneChipTextActive: {
    color: COLORS.cyan
  },
  infoBox: {
    backgroundColor: COLORS.panel2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 10,
    gap: 6
  },
  infoHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  infoTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800'
  },
  infoMeta: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16
  },
  miniReset: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  miniResetText: {
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: '700'
  }
});
