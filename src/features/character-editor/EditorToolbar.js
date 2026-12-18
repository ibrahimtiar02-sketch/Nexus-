import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import NexusIcon from '../../components/NexusIcon';

export default function EditorToolbar({
  interactionMode = 'orbit',
  activePreset = 'default',
  onChangeMode,
  onSelectPreset,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  strings,
  isRtl = false
}) {
  const rowDir = isRtl ? 'row-reverse' : 'row';

  return (
    <View style={styles.container}>
      <View style={[styles.row, { flexDirection: rowDir }]}>
        <View style={[styles.group, { flexDirection: rowDir }]}>
          {[
            ['orbit', strings.camera.orbit],
            ['pan', strings.camera.pan]
          ].map(([mode, label]) => {
            const active = interactionMode === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => onChangeMode?.(mode)}
                style={[styles.button, styles.iconLabelRow, { flexDirection: rowDir }, active && styles.activeButton]}
              >
                {mode === 'orbit' && <NexusIcon name="camera" size={13} />}
                <Text style={[styles.buttonText, active && styles.activeText]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.group, { flexDirection: rowDir }]}>
          <Pressable
            onPress={onZoomOut}
            accessibilityLabel={strings.camera.zoomOut}
            style={styles.iconButton}
          >
            <Text style={styles.iconText}>−</Text>
          </Pressable>
          <Pressable
            onPress={onZoomIn}
            accessibilityLabel={strings.camera.zoomIn}
            style={styles.iconButton}
          >
            <Text style={styles.iconText}>+</Text>
          </Pressable>
          <Pressable onPress={onResetCamera} style={[styles.button, styles.iconLabelRow, { flexDirection: rowDir }]}>
            <NexusIcon name="reset" size={13} />
            <Text style={styles.buttonText}>{strings.camera.reset}</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.presetRow, { flexDirection: rowDir }]}>
        {[
          ['front', strings.camera.front],
          ['side', strings.camera.side],
          ['back', strings.camera.back]
        ].map(([preset, label]) => {
          const active = activePreset === preset;
          return (
            <Pressable
              key={preset}
              onPress={() => onSelectPreset?.(preset)}
              style={[styles.presetButton, active && styles.presetActive]}
            >
              <Text style={[styles.presetText, active && styles.activeText]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
        {activePreset === 'custom' && (
          <View style={styles.customBadge}>
            <Text style={styles.customBadgeText}>{strings.camera.custom}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111824',
    borderTopWidth: 1,
    borderTopColor: '#253147',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8
  },
  row: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  group: {
    alignItems: 'center',
    gap: 6
  },
  iconLabelRow: { alignItems: 'center', gap: 5 },
  button: {
    backgroundColor: '#192233',
    borderWidth: 1,
    borderColor: '#2C3B55',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8
  },
  activeButton: {
    backgroundColor: '#6C8DFF',
    borderColor: '#6C8DFF'
  },
  buttonText: {
    color: '#CBD6E6',
    fontSize: 11,
    fontWeight: '700'
  },
  activeText: {
    color: '#FFFFFF'
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#192233',
    borderWidth: 1,
    borderColor: '#2C3B55',
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 19
  },
  presetRow: {
    gap: 6
  },
  presetButton: {
    flex: 1,
    backgroundColor: '#0D131E',
    borderWidth: 1,
    borderColor: '#253147',
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center'
  },
  presetActive: {
    borderColor: '#6C8DFF',
    backgroundColor: '#1C2A4B'
  },
  customBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#1E2A40',
    borderWidth: 1,
    borderColor: '#4B6AB5',
    alignItems: 'center',
    justifyContent: 'center'
  },
  customBadgeText: {
    color: '#A9C0FF',
    fontSize: 10,
    fontWeight: '800'
  },
  presetText: {
    color: '#9FB0C8',
    fontSize: 11,
    fontWeight: '700'
  }
});
