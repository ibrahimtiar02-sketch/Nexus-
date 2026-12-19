import React, { useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  StatusBar as RNStatusBar,
  useWindowDimensions
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import CharacterViewport from './src/components/CharacterViewport';
import ViewportErrorBoundary from './src/components/ViewportErrorBoundary';
import EditorToolbar from './src/features/character-editor/EditorToolbar';
import PartInspector from './src/features/character-editor/PartInspector';
import CharacterCreationScreen from './src/features/character-editor/CharacterCreationScreen';
import AppearanceEditor from './src/features/appearance/AppearanceEditor';
import RigEditor from './src/features/rigging/RigEditor';
import {
  BODY_PART_IDS,
  CHARACTER_SCHEMA_VERSION,
  createCharacter,
  createCharacterFromTemplate,
  normalizeCharacter,
  hasAnyCustomEdits,
  updateCharacterAdjustment,
  resetCharacterPartAdjustment,
  resetCharacterAdjustments,
  updateCharacterMorph,
  resetCharacterMorphParam,
  resetCharacterMorphGroup,
  resetCharacterMorphs,
  updateCharacterAppearance,
  resetCharacterAppearance,
  updateCharacterRig,
  resetCharacterRig
} from './src/domain/character';
import {
  PART_TO_MORPH_GROUP,
  MORPH_GROUP_TO_PART
} from './src/domain/morphParameters';
import { getStrings, isRTL } from './src/i18n/translations';
import { BRAND_COLORS } from './src/theme/brandTheme';
import brandLogo from './assets/branding/logo-transparent.png';
import NexusIcon from './src/components/NexusIcon';

const CHARACTER_ICON_MAP = {
  male: 'maleTemplate',
  female: 'femaleTemplate',
  child: 'childTemplate'
};

const COLORS = {
  bg: BRAND_COLORS.deepSpaceNavy,
  panel: '#111824',
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  accent: BRAND_COLORS.violetAccent,
  green: '#43C59E',
  orange: '#F2B66D',
  danger: '#E06C75'
};

const TAB_KEYS = ['studio', 'characters', 'animation', 'export'];
const ANDROID_TOP_INSET = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 36) : 0;

function ActionButton({ title, onPress, secondary = false, disabled = false, iconName = null, rowDir = 'row' }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.actionButton,
        secondary && styles.secondaryButton,
        disabled && { opacity: 0.4 }
      ]}
    >
      <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        {iconName && <NexusIcon name={iconName} size={15} />}
        <Text style={[styles.actionText, secondary && { color: COLORS.text }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

export default function App() {
  const { height: windowHeight } = useWindowDimensions();
  const viewportHeight = Math.max(210, Math.min(310, Math.round(windowHeight * 0.34)));

  const [language, setLanguage] = useState('ar');
  const strings = useMemo(() => getStrings(language), [language]);
  const rtl = isRTL(language);
  const rowDir = rtl ? 'row-reverse' : 'row';
  const textAlign = rtl ? 'right' : 'left';

  const [tab, setTab] = useState('studio');
  const [showCreator, setShowCreator] = useState(false);
  const [characters, setCharacters] = useState(() => [
    normalizeCharacter(createCharacter('Character 001', { id: 'char-1', templateId: 'adult-male-v1', characterType: 'male' }))
  ]);
  const [activeId, setActiveId] = useState('char-1');
  const [projectName, setProjectName] = useState('My Game Project');
  const [selectedPart, setSelectedPart] = useState('torso');
  const [activeMorphGroup, setActiveMorphGroup] = useState('body');
  const [studioMode, setStudioMode] = useState('anatomy');
  const [studioCategory, setStudioCategory] = useState('body');
  const [appearanceSubTab, setAppearanceSubTab] = useState('skin');
  const [isSliderDragging, setIsSliderDragging] = useState(false);
  const [interactionMode, setInteractionMode] = useState('orbit');
  const [activePreset, setActivePreset] = useState('default');
  const viewportRef = useRef(null);

  const activeCharacter = useMemo(
    () => characters.find((item) => item.id === activeId) || characters[0],
    [characters, activeId]
  );

  const openCreator = () => {
    setShowCreator(true);
  };

  const handleCreateCharacter = ({ templateId, characterType, name }) => {
    const item = createCharacterFromTemplate(templateId, name, {
      characterType,
      language,
      existingIds: characters.map((c) => c.id)
    });
    setCharacters((current) => [...current, item]);
    setActiveId(item.id);
    setSelectedPart('torso');
    setActiveMorphGroup('body');
    setActivePreset('default');
    setShowCreator(false);
    setTab('studio');
  };

  const deleteCharacter = (id) => {
    if (characters.length <= 1) {
      Alert.alert(strings.characters.minOneTitle, strings.characters.minOneBody);
      return;
    }
    const nextList = characters.filter((item) => item.id !== id);
    setCharacters(nextList);
    if (activeId === id) {
      setActiveId(nextList[0].id);
    }
  };

  const renameActive = (name) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? { ...item, name, updatedAt: new Date().toISOString() } : item
    ));
  };

  const handleAdjustDimension = (part, dimension, delta) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? updateCharacterAdjustment(item, part, dimension, delta) : item
    ));
  };

  const handleResetPart = (part) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterPartAdjustment(item, part) : item
    ));
  };

  const handleSelectBodyPart = (part) => {
    setSelectedPart(part);
    const mappedGroup = PART_TO_MORPH_GROUP[part];
    if (mappedGroup) setActiveMorphGroup(mappedGroup);
  };

  const handleChangeMorphGroup = (group) => {
    setActiveMorphGroup(group);
    const mappedPart = MORPH_GROUP_TO_PART[group];
    if (mappedPart) setSelectedPart(mappedPart);
  };

  const handleChangeMorph = (group, key, value) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? updateCharacterMorph(item, group, key, value) : item
    ));
  };

  const handleResetMorphParam = (group, key) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterMorphParam(item, group, key) : item
    ));
  };

  const handleResetMorphGroup = (group) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterMorphGroup(item, group) : item
    ));
  };

  const handleResetAll = () => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterMorphs(resetCharacterAdjustments(item)) : item
    ));
  };

  const handleUpdateAppearance = (updater) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? updateCharacterAppearance(item, updater) : item
    ));
  };

  const handleResetAppearance = () => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterAppearance(item) : item
    ));
  };

  const handleUpdateRig = (updater) => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? updateCharacterRig(item, updater) : item
    ));
  };

  const handleResetRig = () => {
    setCharacters((current) => current.map((item) =>
      item.id === activeId ? resetCharacterRig(item) : item
    ));
  };

  const handleSelectBone = (boneId) => {
    handleUpdateRig((r) => ({ ...r, selectedBone: boneId }));
  };

  const handleSelectPreset = (preset) => {
    setActivePreset(preset);
    viewportRef.current?.setPreset(preset);
  };

  const handleResetCamera = () => {
    setActivePreset('default');
    viewportRef.current?.resetCamera();
  };

  const exportProjectManifest = async () => {
    try {
      const manifest = {
        schemaVersion: CHARACTER_SCHEMA_VERSION,
        application: 'NEXUS CHARACTER ENGINE',
        phase: 'phase-5',
        projectName,
        exportedAt: new Date().toISOString(),
        characters,
        note: 'Project manifest only (includes characterType, templateId, templateVersion, body/face/limb morphs, and part adjustments). Not a 3D mesh export.'
      };
      const fileUri = `${FileSystem.documentDirectory}nexus-project-manifest.json`;
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(manifest, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: strings.export.shareDialogTitle
        });
      } else {
        Alert.alert(strings.export.exportDoneTitle, fileUri);
      }
    } catch (error) {
      Alert.alert(strings.export.exportFailTitle, error?.message || 'Unknown error');
    }
  };

  const STUDIO_CATEGORIES = useMemo(() => ([
    { id: 'body', icon: 'bodyEditor', label: strings.editing.groups.body },
    { id: 'face', icon: 'faceEditor', label: strings.editing.groups.face },
    { id: 'arms', icon: 'armsEditor', label: strings.editing.groups.arms },
    { id: 'legs', icon: 'legsEditor', label: strings.editing.groups.legs },
    { id: 'appearance', icon: 'faceEditor', label: strings.appearance.tabs.skin },
    { id: 'clothing', icon: 'bodyEditor', label: strings.appearance.tabs.clothing },
    { id: 'hair', icon: 'characterCreation', label: strings.appearance.tabs.hair },
    { id: 'materials', icon: 'view3d', label: strings.appearance.tabs.materials },
    { id: 'rig', icon: 'settings', label: strings.rig.modeRig }
  ]), [strings]);

  const handleSelectStudioCategory = (catId) => {
    setStudioCategory(catId);
    if (['body', 'face', 'arms', 'legs'].includes(catId)) {
      setStudioMode('anatomy');
      handleChangeMorphGroup(catId);
    } else if (catId === 'appearance') {
      setStudioMode('appearance');
      setAppearanceSubTab('skin');
    } else if (catId === 'clothing') {
      setStudioMode('appearance');
      setAppearanceSubTab('clothing');
    } else if (catId === 'hair') {
      setStudioMode('appearance');
      setAppearanceSubTab('hair');
    } else if (catId === 'materials') {
      setStudioMode('appearance');
      setAppearanceSubTab('materials');
    } else if (catId === 'rig') {
      setStudioMode('rig');
    }
  };

  const renderStudio = () => (
    <View style={styles.studioSplit}>
      {/* PINNED 3D VIEWPORT — stays visible at all times while scrolling adjustments */}
      <View style={styles.pinnedViewportWrap}>
        <View style={styles.viewportCard}>
          <ViewportErrorBoundary
            strings={strings.viewport}
            onRetry={() => viewportRef.current?.retryContext()}
          >
            <CharacterViewport
              ref={viewportRef}
              key={activeCharacter?.id}
              templateId={activeCharacter?.templateId || 'adult-male-v1'}
              adjustments={activeCharacter?.adjustments || {}}
              morphs={activeCharacter?.morphs || {}}
              appearance={activeCharacter?.appearance || {}}
              rig={activeCharacter?.rig || null}
              isRigActive={studioMode === 'rig'}
              selectedPart={selectedPart}
              interactionMode={interactionMode}
              onSelectPart={handleSelectBodyPart}
              onSelectBone={handleSelectBone}
              onCameraPresetChange={setActivePreset}
              strings={strings.viewport}
              isRtl={rtl}
              height={viewportHeight}
            />
          </ViewportErrorBoundary>
          <EditorToolbar
            interactionMode={interactionMode}
            activePreset={activePreset}
            onChangeMode={setInteractionMode}
            onSelectPreset={handleSelectPreset}
            onZoomIn={() => viewportRef.current?.zoom(-0.6)}
            onZoomOut={() => viewportRef.current?.zoom(0.6)}
            onResetCamera={handleResetCamera}
            strings={strings}
            isRtl={rtl}
          />
        </View>

        {/* 9 Organized Studio Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.categoryBar, { flexDirection: rowDir }]}
        >
          {STUDIO_CATEGORIES.map((cat) => {
            const active = studioCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleSelectStudioCategory(cat.id)}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
              >
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
                  <NexusIcon name={cat.icon} size={13} />
                  <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                    {cat.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* INDEPENDENT SCROLLABLE CONTROLS PANE */}
      <ScrollView
        style={styles.controlsScroll}
        contentContainerStyle={styles.controlsContent}
        scrollEnabled={!isSliderDragging}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        {studioMode === 'anatomy' ? (
          <PartInspector
            character={activeCharacter}
            activeGroup={activeMorphGroup}
            onChangeGroup={(grp) => {
              setStudioCategory(grp);
              handleChangeMorphGroup(grp);
            }}
            onChangeMorph={handleChangeMorph}
            onResetParam={handleResetMorphParam}
            onResetGroup={handleResetMorphGroup}
            onResetAll={handleResetAll}
            onDragStateChange={setIsSliderDragging}
            strings={strings}
            isRtl={rtl}
          />
        ) : studioMode === 'appearance' ? (
          <AppearanceEditor
            appearance={activeCharacter?.appearance}
            characterType={activeCharacter?.characterType || 'male'}
            controlledSubTab={appearanceSubTab}
            onChangeSubTab={(sub) => {
              setAppearanceSubTab(sub);
              if (sub === 'skin') setStudioCategory('appearance');
              else if (sub === 'clothing' || sub === 'footwear' || sub === 'accessories') setStudioCategory('clothing');
              else if (sub === 'hair' || sub === 'facialHair') setStudioCategory('hair');
              else if (sub === 'materials') setStudioCategory('materials');
            }}
            onUpdateAppearance={handleUpdateAppearance}
            onResetAppearance={handleResetAppearance}
            onDragStateChange={setIsSliderDragging}
            strings={strings}
            language={language}
            isRtl={rtl}
          />
        ) : (
          <RigEditor
            rig={activeCharacter?.rig}
            onUpdateRig={handleUpdateRig}
            onResetRig={handleResetRig}
            onDragStateChange={setIsSliderDragging}
            strings={strings}
            language={language}
            isRtl={rtl}
          />
        )}

        <View style={styles.panel}>
          <Text style={[styles.label, { textAlign }]}>{strings.studio.activeCharacter}</Text>
          <TextInput
            value={activeCharacter?.name || ''}
            onChangeText={renameActive}
            placeholder={strings.studio.namePlaceholder}
            placeholderTextColor={COLORS.muted}
            style={[styles.textInput, { textAlign }]}
          />
          <View style={[styles.row, { flexDirection: rowDir }]}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{characters.length}</Text>
              <Text style={styles.mutedSmall}>{strings.studio.statsCharacters}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{BODY_PART_IDS.length}</Text>
              <Text style={styles.mutedSmall}>{strings.studio.statsParts}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: COLORS.green, fontSize: 13 }]}>
                {strings.studio.ready}
              </Text>
              <Text style={styles.mutedSmall}>{strings.studio.statsStatus}</Text>
            </View>
          </View>
          <Text style={[styles.mutedSmall, { textAlign }]}>
            {strings.characterTypes[activeCharacter?.characterType] || activeCharacter?.characterType} · {activeCharacter?.templateId} (v{activeCharacter?.templateVersion})
          </Text>
          <ActionButton title={strings.studio.addCharacter} onPress={openCreator} iconName="characterCreation" rowDir={rowDir} />
        </View>
      </ScrollView>
    </View>
  );

  const renderCharacters = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.sectionTitleRow, { flexDirection: rowDir }]}>
        <Text style={styles.sectionTitle}>{strings.characters.title}</Text>
        <Text style={styles.pill}>{characters.length} {strings.characters.totalSuffix}</Text>
      </View>
      <Text style={[styles.description, { textAlign }]}>{strings.characters.subtitle}</Text>
      <ActionButton title={strings.characters.create} onPress={openCreator} iconName="characterCreation" rowDir={rowDir} />
      {characters.map((item) => {
        const isActive = item.id === activeId;
        const modified = hasAnyCustomEdits(item);
        return (
          <View
            key={item.id}
            style={[styles.characterRow, isActive && styles.selectedRow, { flexDirection: rowDir }]}
          >
            <Pressable
              onPress={() => { setActiveId(item.id); setTab('studio'); }}
              style={[styles.characterMain, { flexDirection: rowDir }]}
            >
              <View style={styles.avatar}>
                <NexusIcon name={CHARACTER_ICON_MAP[item.characterType] || 'maleTemplate'} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.characterName, { textAlign }]}>{item.name}</Text>
                <Text style={[styles.mutedSmall, { textAlign }]}>
                  {strings.characterTypes[item.characterType] || item.characterType} · {item.templateId} · {modified ? strings.characters.customBadge : strings.characters.defaultBadge}
                </Text>
              </View>
              <Text style={styles.chevron}>
                {isActive ? strings.characters.active : strings.characters.open}
              </Text>
            </Pressable>
            {characters.length > 1 && (
              <Pressable
                onPress={() => deleteCharacter(item.id)}
                style={styles.deleteButton}
              >
                <Text style={styles.deleteText}>{strings.characters.delete}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );

  const renderAnimation = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.sectionTitleRow, { flexDirection: rowDir }]}>
        <Text style={styles.sectionTitle}>{strings.animation.title}</Text>
        <Text style={styles.roadmapPill}>{strings.animation.roadmapBadge}</Text>
      </View>
      <View style={styles.notice}>
        <Text style={[styles.description, { textAlign, color: '#E4C9A1' }]}>
          {strings.animation.body}
        </Text>
      </View>
      <View style={styles.panel}>
        <Text style={[styles.sectionSubtitle, { textAlign }]}>{strings.animation.upcomingTitle}</Text>
        {strings.animation.items.map((label) => (
          <View key={label} style={[styles.moduleRow, { flexDirection: rowDir }]}>
            <Text style={[styles.moduleName, { textAlign, flex: 1 }]}>{label}</Text>
            <Text style={styles.planned}>{strings.export.plannedTag}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderExport = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.sectionTitle, { textAlign }]}>{strings.export.title}</Text>
      <View style={styles.panel}>
        <Text style={[styles.label, { textAlign }]}>{strings.export.projectName}</Text>
        <TextInput
          value={projectName}
          onChangeText={setProjectName}
          placeholder={strings.export.projectPlaceholder}
          placeholderTextColor={COLORS.muted}
          style={[styles.textInput, { textAlign }]}
        />
        <ActionButton title={strings.export.jsonButton} onPress={exportProjectManifest} iconName="save" rowDir={rowDir} />
        <Text style={[styles.description, { textAlign }]}>{strings.export.jsonNote}</Text>
      </View>
      <View style={styles.panel}>
        <Text style={[styles.sectionSubtitle, { textAlign }]}>{strings.export.plannedTitle}</Text>
        {Object.entries(strings.export.formats).map(([key, note]) => (
          <View key={key} style={[styles.moduleRow, { flexDirection: rowDir }]}>
            <Text style={[styles.moduleName, { textAlign, flex: 1 }]}>{note}</Text>
            <Text style={styles.planned}>{strings.export.plannedTag}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor={BRAND_COLORS.deepSpaceNavy} translucent={false} />
      <View style={[styles.header, { flexDirection: rowDir }]}>
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 9 }}>
          <Image source={brandLogo} style={styles.brandLogo} resizeMode="contain" />
          <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start' }}>
            <Text style={styles.brand}>NEXUS</Text>
            <Text style={[styles.brandSub, { color: BRAND_COLORS.electricCyan }]}>{strings.brandSub}</Text>
          </View>
        </View>
        <View style={[styles.headerActions, { flexDirection: rowDir }]}>
          <Pressable
            onPress={() => setLanguage((lang) => (lang === 'ar' ? 'en' : 'ar'))}
            style={styles.langButton}
          >
            <Text style={styles.langText}>{strings.languageToggle}</Text>
          </Pressable>
          <View style={styles.online}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>{strings.phaseBadge}</Text>
          </View>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {showCreator ? (
          <CharacterCreationScreen
            language={language}
            strings={strings}
            isRtl={rtl}
            onCreateCharacter={handleCreateCharacter}
            onCancel={() => setShowCreator(false)}
          />
        ) : (
          <>
            {tab === 'studio' && renderStudio()}
            {tab === 'characters' && renderCharacters()}
            {tab === 'animation' && renderAnimation()}
            {tab === 'export' && renderExport()}
          </>
        )}
      </View>

      {!showCreator && (
        <View style={[styles.tabBar, { flexDirection: rowDir }]}>
          {TAB_KEYS.map((key) => {
            const active = tab === key;
            return (
              <Pressable key={key} onPress={() => setTab(key)} style={styles.tab}>
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 4 }}>
                  {key === 'studio' && <NexusIcon name="view3d" size={13} />}
                  {key === 'characters' && <NexusIcon name="characterCreation" size={13} />}
                  {key === 'animation' && <NexusIcon name="camera" size={13} />}
                  {key === 'export' && <NexusIcon name="save" size={13} />}
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {strings.tabs[key]}
                  </Text>
                </View>
                {active && <View style={styles.tabIndicator} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  modeSwitch: {
    backgroundColor: COLORS.panel,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 4,
    gap: 6
  },
  modeButton: {
    flex: 1,
    borderRadius: 9,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modeButtonActive: {
    backgroundColor: '#1E1B3A',
    borderWidth: 1,
    borderColor: BRAND_COLORS.electricCyan
  },
  modeButtonText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '700'
  },
  studioSplit: {
    flex: 1
  },
  pinnedViewportWrap: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line
  },
  categoryBar: {
    gap: 6,
    paddingVertical: 2
  },
  categoryChip: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  categoryChipActive: {
    backgroundColor: '#1B2742',
    borderColor: COLORS.accent
  },
  categoryChipText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700'
  },
  categoryChipTextActive: {
    color: COLORS.text
  },
  controlsScroll: {
    flex: 1
  },
  controlsContent: {
    padding: 12,
    gap: 12,
    paddingBottom: 26
  },
  modeButtonTextActive: {
    color: BRAND_COLORS.electricCyan,
    fontWeight: '800'
  },
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? ANDROID_TOP_INSET + 10 : 8,
    paddingBottom: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#172031'
  },
  brandLogo: { width: 34, height: 34, borderRadius: 8 },
  brand: { color: COLORS.text, fontSize: 21, fontWeight: '900', letterSpacing: 2.5 },
  brandSub: { color: COLORS.accent, fontSize: 9, fontWeight: '800', letterSpacing: 1.5, marginTop: 1 },
  headerActions: { alignItems: 'center', gap: 8 },
  langButton: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8
  },
  langText: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  online: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#122620',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E4639'
  },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.green },
  onlineText: { color: COLORS.green, fontSize: 9, fontWeight: '800' },
  content: { padding: 12, paddingBottom: 28, gap: 12 },
  sectionTitleRow: { justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  sectionSubtitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  pill: {
    color: COLORS.accent,
    backgroundColor: '#1B2742',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    fontSize: 10,
    fontWeight: '800'
  },
  roadmapPill: {
    color: COLORS.orange,
    backgroundColor: '#2B2114',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    fontSize: 10,
    fontWeight: '800'
  },
  viewportCard: {
    backgroundColor: '#0D131E',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.line
  },
  panel: {
    backgroundColor: COLORS.panel,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 10
  },
  label: { color: COLORS.muted, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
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
  row: { gap: 8, alignItems: 'center' },
  statBox: { flex: 1, padding: 10, backgroundColor: COLORS.bg, borderRadius: 10, alignItems: 'center' },
  statValue: { color: COLORS.text, fontSize: 17, fontWeight: '900', marginBottom: 2 },
  mutedSmall: { color: COLORS.muted, fontSize: 10 },
  actionButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryButton: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line
  },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  description: { color: COLORS.muted, fontSize: 12, lineHeight: 19 },
  characterRow: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 13,
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 8
  },
  characterMain: {
    flex: 1,
    alignItems: 'center',
    gap: 10
  },
  selectedRow: { borderColor: COLORS.accent, backgroundColor: '#162038' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#233356',
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: { color: '#B8C8FF', fontWeight: '900', fontSize: 11 },
  characterName: { color: COLORS.text, fontWeight: '800', fontSize: 13 },
  chevron: { color: COLORS.accent, fontSize: 10, fontWeight: '900' },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#2A181D',
    borderWidth: 1,
    borderColor: '#522933'
  },
  deleteText: { color: COLORS.danger, fontSize: 11, fontWeight: '700' },
  moduleRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2A3D',
    gap: 10
  },
  moduleName: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  planned: { color: COLORS.orange, fontSize: 9, fontWeight: '900' },
  notice: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#5B452A',
    backgroundColor: '#211B14',
    padding: 13
  },
  tabBar: {
    backgroundColor: COLORS.panel,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingBottom: Platform.OS === 'android' ? 20 : 8,
    paddingTop: 8
  },
  tab: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 4 },
  tabText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  tabTextActive: { color: COLORS.text },
  tabIndicator: { width: 20, height: 3, borderRadius: 3, backgroundColor: COLORS.accent }
});
