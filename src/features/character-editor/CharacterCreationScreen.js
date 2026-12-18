import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions
} from 'react-native';
import CharacterViewport from '../../components/CharacterViewport';
import ViewportErrorBoundary from '../../components/ViewportErrorBoundary';
import EditorToolbar from './EditorToolbar';
import NexusIcon from '../../components/NexusIcon';

const TYPE_ICON_MAP = {
  male: 'maleTemplate',
  female: 'femaleTemplate',
  child: 'childTemplate'
};
import {
  getCharacterTypes,
  listCharacterTemplates,
  getDefaultTemplateForType
} from '../../domain/characterTemplates';

const COLORS = {
  bg: '#090D14',
  panel: '#111824',
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  accent: '#6C8DFF',
  accentBg: '#1B2742',
  green: '#43C59E'
};

export default function CharacterCreationScreen({
  language = 'ar',
  strings,
  isRtl = false,
  onCreateCharacter,
  onCancel
}) {
  const { height: windowHeight } = useWindowDimensions();
  const previewHeight = Math.max(280, Math.min(360, Math.round(windowHeight * 0.38)));

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const characterTypes = useMemo(() => getCharacterTypes(), []);

  const [selectedType, setSelectedType] = useState('male');
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    () => getDefaultTemplateForType('male').id
  );
  const [characterName, setCharacterName] = useState('');
  const [interactionMode, setInteractionMode] = useState('orbit');
  const [activePreset, setActivePreset] = useState('default');
  const previewViewportRef = useRef(null);

  const availableTemplates = useMemo(
    () => listCharacterTemplates(selectedType),
    [selectedType]
  );

  const activeTemplate = useMemo(
    () => availableTemplates.find((tpl) => tpl.id === selectedTemplateId)
      || getDefaultTemplateForType(selectedType),
    [availableTemplates, selectedTemplateId, selectedType]
  );

  const handleSelectType = (type) => {
    setSelectedType(type);
    const nextDefault = getDefaultTemplateForType(type);
    setSelectedTemplateId(nextDefault.id);
    setActivePreset('default');
    previewViewportRef.current?.resetCamera();
  };

  const handleSelectPreset = (preset) => {
    setActivePreset(preset);
    previewViewportRef.current?.setPreset(preset);
  };

  const handleResetCamera = () => {
    setActivePreset('default');
    previewViewportRef.current?.resetCamera();
  };

  const handleCreate = () => {
    if (typeof onCreateCharacter !== 'function') return;
    onCreateCharacter({
      templateId: activeTemplate.id,
      characterType: activeTemplate.type,
      name: characterName.trim()
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 7 }}>
            <NexusIcon name="characterCreation" size={18} />
            <Text style={[styles.title, { textAlign }]}>{strings.creation.title}</Text>
          </View>
          <Text style={[styles.subtitle, { textAlign }]}>{strings.creation.subtitle}</Text>
        </View>
        <Pressable onPress={onCancel} style={styles.cancelButton}>
          <Text style={styles.cancelText}>{strings.creation.cancelButton}</Text>
        </Pressable>
      </View>

      {/* 1. Character type selector */}
      <View style={styles.panel}>
        <Text style={[styles.stepLabel, { textAlign }]}>{strings.creation.stepType}</Text>
        <View style={[styles.typeRow, { flexDirection: rowDir }]}>
          {characterTypes.map((type) => {
            const active = selectedType === type;
            return (
              <Pressable
                key={type}
                onPress={() => handleSelectType(type)}
                style={[styles.typeChip, active && styles.typeChipActive]}
              >
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
                  <NexusIcon name={TYPE_ICON_MAP[type] || 'maleTemplate'} size={15} />
                  <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                    {strings.characterTypes[type] || type}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 2. Available templates */}
      <View style={styles.panel}>
        <Text style={[styles.stepLabel, { textAlign }]}>{strings.creation.stepTemplates}</Text>
        {availableTemplates.map((template) => {
          const isSelected = template.id === activeTemplate.id;
          const label = language === 'en' ? template.labels.en : template.labels.ar;
          const desc = language === 'en' ? template.descriptions.en : template.descriptions.ar;
          return (
            <Pressable
              key={template.id}
              onPress={() => setSelectedTemplateId(template.id)}
              style={[
                styles.templateCard,
                isSelected && styles.templateCardSelected
              ]}
            >
              <View style={[styles.templateTopRow, { flexDirection: rowDir }]}>
                <Text style={[styles.templateName, { textAlign }]}>{label}</Text>
                {isSelected && (
                  <Text style={styles.selectedTag}>{strings.creation.templateSelected}</Text>
                )}
              </View>
              <Text style={[styles.templateDesc, { textAlign }]}>{desc}</Text>
              <View style={[styles.metaRow, { flexDirection: rowDir }]}>
                <Text style={styles.metaChip}>
                  {strings.creation.heightLabel}: {template.stats.heightMeters}{strings.creation.metersUnit}
                </Text>
                <Text style={styles.metaChip}>
                  {strings.creation.ratioLabel}: 1:{template.stats.headToBodyRatio}
                </Text>
                <Text style={styles.metaChip}>
                  {strings.creation.versionLabel}: {template.version}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* 3. Live 3D template preview */}
      <View style={styles.viewportCard}>
        <View style={[styles.previewHeader, { flexDirection: rowDir }]}>
          <Text style={styles.stepLabel}>{strings.creation.stepPreview}</Text>
          <Text style={styles.previewBadge}>
            {language === 'en' ? activeTemplate.labels.en : activeTemplate.labels.ar}
          </Text>
        </View>
        <ViewportErrorBoundary
          strings={strings.viewport}
          onRetry={() => previewViewportRef.current?.retryContext()}
        >
          <CharacterViewport
            ref={previewViewportRef}
            templateId={activeTemplate.id}
            adjustments={{}}
            selectedPart={null}
            interactionMode={interactionMode}
            onCameraPresetChange={setActivePreset}
            strings={strings.viewport}
            isRtl={isRtl}
            height={previewHeight}
          />
        </ViewportErrorBoundary>
        <EditorToolbar
          interactionMode={interactionMode}
          activePreset={activePreset}
          onChangeMode={setInteractionMode}
          onSelectPreset={handleSelectPreset}
          onZoomIn={() => previewViewportRef.current?.zoom(-0.6)}
          onZoomOut={() => previewViewportRef.current?.zoom(0.6)}
          onResetCamera={handleResetCamera}
          strings={strings}
          isRtl={isRtl}
        />
      </View>

      {/* 4. Name input + Create */}
      <View style={styles.panel}>
        <Text style={[styles.stepLabel, { textAlign }]}>{strings.creation.stepName}</Text>
        <TextInput
          value={characterName}
          onChangeText={setCharacterName}
          placeholder={strings.creation.namePlaceholder}
          placeholderTextColor={COLORS.muted}
          style={[styles.textInput, { textAlign }]}
        />
        <Text style={[styles.note, { textAlign }]}>{strings.creation.missingNameNote}</Text>
        <Pressable onPress={handleCreate} style={styles.createButton}>
          <Text style={styles.createButtonText}>{strings.creation.createButton}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 28, gap: 12 },
  headerRow: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  subtitle: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 2 },
  cancelButton: {
    backgroundColor: COLORS.panel2,
    borderColor: COLORS.line,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  cancelText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  panel: {
    backgroundColor: COLORS.panel,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 10
  },
  stepLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  typeRow: { gap: 8 },
  typeChip: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center'
  },
  typeChipActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accent
  },
  typeChipText: { color: COLORS.muted, fontSize: 13, fontWeight: '800' },
  typeChipTextActive: { color: COLORS.text },
  templateCard: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    padding: 12,
    gap: 6
  },
  templateCardSelected: {
    borderColor: COLORS.accent,
    backgroundColor: '#131E33'
  },
  templateTopRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  templateName: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  selectedTag: {
    color: COLORS.green,
    backgroundColor: '#122620',
    borderWidth: 1,
    borderColor: '#1E4639',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: '800'
  },
  templateDesc: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  metaRow: { flexWrap: 'wrap', gap: 6, marginTop: 2 },
  metaChip: {
    color: '#B8C8FF',
    backgroundColor: '#1B253A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: '700'
  },
  viewportCard: {
    backgroundColor: '#0D131E',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.line
  },
  previewHeader: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1A2438'
  },
  previewBadge: { color: COLORS.accent, fontSize: 11, fontWeight: '800' },
  textInput: {
    color: COLORS.text,
    backgroundColor: COLORS.bg,
    borderColor: COLORS.line,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14
  },
  note: { color: COLORS.muted, fontSize: 11 },
  createButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  createButtonText: { color: '#fff', fontWeight: '800', fontSize: 13 }
});
