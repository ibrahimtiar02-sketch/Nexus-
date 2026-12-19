import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import PrecisionSlider from '../../components/PrecisionSlider';
import NexusIcon from '../../components/NexusIcon';
import { BRAND_COLORS } from '../../theme/brandTheme';
import {
  SKIN_TONES,
  COLOR_SWATCHES,
  listMaterialPresets
} from '../../domain/appearanceMaterials';
import { listAppearanceAssets } from '../../domain/appearanceRegistry';
import {
  normalizeAppearance,
  updateSkinMaterial,
  updateHairAppearance,
  updateFacialHairAppearance,
  updateClothingSlot,
  updateFootwearAppearance,
  toggleAccessory,
  updateAccessoryMaterial,
  updateAppearanceMaterialTarget,
  getAppearanceMaterialTarget
} from '../../domain/appearance';

const COLORS = {
  panel: '#111824',
  panel2: '#192233',
  line: '#253147',
  text: '#F4F7FB',
  muted: '#8E9DB5',
  cyan: BRAND_COLORS.electricCyan,
  violet: BRAND_COLORS.violetAccent
};

const SUB_TABS = [
  { id: 'skin', icon: 'faceEditor' },
  { id: 'hair', icon: 'characterCreation' },
  { id: 'facialHair', icon: 'maleTemplate' },
  { id: 'clothing', icon: 'bodyEditor' },
  { id: 'footwear', icon: 'legsEditor' },
  { id: 'accessories', icon: 'settings' },
  { id: 'materials', icon: 'view3d' }
];

const MATERIAL_TARGETS = [
  'skin', 'hair', 'top', 'bottom', 'outfit', 'footwear',
  'glasses', 'watch', 'hat', 'cap', 'necklace', 'earrings', 'bag'
];

function ColorRow({ colors, activeColor, onSelect, rowDir }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.swatchRow, { flexDirection: rowDir }]}>
      {colors.map((hex) => {
        const active = activeColor?.toUpperCase() === hex.toUpperCase();
        return (
          <Pressable
            key={hex}
            onPress={() => onSelect(hex)}
            style={[
              styles.swatch,
              { backgroundColor: hex },
              active && styles.swatchActive
            ]}
          />
        );
      })}
    </ScrollView>
  );
}

function OptionGrid({ items, activeId, onSelect, language, rowDir }) {
  return (
    <View style={[styles.chipWrap, { flexDirection: rowDir }]}>
      {items.map((item) => {
        const active = item.id === activeId;
        const label = language === 'en' ? item.label.en : item.label.ar;
        return (
          <Pressable
            key={item.id}
            onPress={() => onSelect(item.id)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function AppearanceEditor({
  appearance,
  characterType = 'male',
  onUpdateAppearance,
  onResetAppearance,
  onDragStateChange,
  controlledSubTab = null,
  onChangeSubTab = null,
  strings,
  language = 'ar',
  isRtl = false
}) {
  const [internalSubTab, setInternalSubTab] = useState('skin');
  const subTab = controlledSubTab || internalSubTab;
  const setSubTab = (next) => {
    setInternalSubTab(next);
    if (typeof onChangeSubTab === 'function') onChangeSubTab(next);
  };
  const [materialTarget, setMaterialTarget] = useState('top');

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const textAlign = isRtl ? 'right' : 'left';
  const aStrings = strings.appearance;
  const current = normalizeAppearance(appearance, characterType);

  const apply = (updater) => {
    if (typeof onUpdateAppearance === 'function') {
      onUpdateAppearance(updater);
    }
  };

  const renderSkin = () => {
    const skinPresets = listMaterialPresets('skin');
    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.skinTones}</Text>
        <ColorRow
          colors={SKIN_TONES.map((t) => t.hex)}
          activeColor={current.skin.color}
          onSelect={(hex) => apply((a, t) => updateSkinMaterial(a, { color: hex }, t))}
          rowDir={rowDir}
        />

        <Text style={[styles.label, { textAlign }]}>{aStrings.presets}</Text>
        <OptionGrid
          items={skinPresets}
          activeId={current.skin.presetId}
          onSelect={(presetId) => apply((a, t) => updateSkinMaterial(a, { presetId }, t))}
          language={language}
          rowDir={rowDir}
        />

        <PrecisionSlider
          label={aStrings.roughness}
          value={current.skin.roughness}
          min={0}
          max={1}
          step={0.02}
          defaultValue={0.62}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateSkinMaterial(a, { roughness: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateSkinMaterial(a, { roughness: 0.62 }, t))}
        />
        <PrecisionSlider
          label={aStrings.metalness}
          value={current.skin.metalness}
          min={0}
          max={1}
          step={0.02}
          defaultValue={0.02}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateSkinMaterial(a, { metalness: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateSkinMaterial(a, { metalness: 0.02 }, t))}
        />
        <PrecisionSlider
          label={aStrings.specular}
          value={current.skin.specular}
          min={0}
          max={1}
          step={0.02}
          defaultValue={0.35}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateSkinMaterial(a, { specular: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateSkinMaterial(a, { specular: 0.35 }, t))}
        />
      </View>
    );
  };

  const renderHair = () => {
    const stylesList = listAppearanceAssets('hair', characterType);
    const activeStyle = stylesList.find((s) => s.id === current.hair.styleId);
    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.hairStyle}</Text>
        <OptionGrid
          items={stylesList}
          activeId={current.hair.styleId}
          onSelect={(styleId) => apply((a, t) => updateHairAppearance(a, { styleId }, t))}
          language={language}
          rowDir={rowDir}
        />

        {activeStyle?.supportsLength && (
          <PrecisionSlider
            label={aStrings.hairLength}
            value={current.hair.length}
            min={0.5}
            max={1.6}
            step={0.05}
            defaultValue={1.0}
            isRtl={isRtl}
            showBounds
            onDragStateChange={onDragStateChange}
            onChange={(v) => apply((a, t) => updateHairAppearance(a, { length: v }, t))}
            onReset={() => apply((a, t) => updateHairAppearance(a, { length: 1.0 }, t))}
          />
        )}

        <Text style={[styles.label, { textAlign }]}>{aStrings.hairColor}</Text>
        <ColorRow
          colors={COLOR_SWATCHES.hair}
          activeColor={current.hair.material.color}
          onSelect={(hex) => apply((a, t) => updateHairAppearance(a, { material: { color: hex } }, t))}
          rowDir={rowDir}
        />
      </View>
    );
  };

  const renderFacialHair = () => {
    const beards = listAppearanceAssets('beard', characterType);
    const mustaches = listAppearanceAssets('mustache', characterType);
    const eyebrows = listAppearanceAssets('eyebrows', characterType);
    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.eyebrows}</Text>
        <OptionGrid
          items={eyebrows}
          activeId={current.facialHair.eyebrows.styleId}
          onSelect={(id) => apply((a, t) => updateFacialHairAppearance(a, 'eyebrows', id, t))}
          language={language}
          rowDir={rowDir}
        />

        <Text style={[styles.label, { textAlign }]}>{aStrings.beard}</Text>
        {beards.length > 1 ? (
          <OptionGrid
            items={beards}
            activeId={current.facialHair.beard.styleId}
            onSelect={(id) => apply((a, t) => updateFacialHairAppearance(a, 'beard', id, t))}
            language={language}
            rowDir={rowDir}
          />
        ) : (
          <Text style={[styles.note, { textAlign }]}>{aStrings.notApplicable}</Text>
        )}

        <Text style={[styles.label, { textAlign }]}>{aStrings.mustache}</Text>
        {mustaches.length > 1 ? (
          <OptionGrid
            items={mustaches}
            activeId={current.facialHair.mustache.styleId}
            onSelect={(id) => apply((a, t) => updateFacialHairAppearance(a, 'mustache', id, t))}
            language={language}
            rowDir={rowDir}
          />
        ) : (
          <Text style={[styles.note, { textAlign }]}>{aStrings.notApplicable}</Text>
        )}
      </View>
    );
  };

  const renderClothing = () => {
    const tops = listAppearanceAssets('top', characterType);
    const bottoms = listAppearanceAssets('bottom', characterType);
    const outfits = listAppearanceAssets('outfit', characterType);
    const hasOutfit = current.clothing.outfit.styleId !== 'none';

    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.outfit}</Text>
        <OptionGrid
          items={outfits}
          activeId={current.clothing.outfit.styleId}
          onSelect={(styleId) => apply((a, t) => updateClothingSlot(a, 'outfit', { styleId }, t))}
          language={language}
          rowDir={rowDir}
        />
        {hasOutfit && (
          <>
            <Text style={[styles.note, { textAlign }]}>{aStrings.outfitActiveNote}</Text>
            <ColorRow
              colors={COLOR_SWATCHES.garment}
              activeColor={current.clothing.outfit.material.color}
              onSelect={(color) => apply((a, t) => updateClothingSlot(a, 'outfit', { material: { color } }, t))}
              rowDir={rowDir}
            />
          </>
        )}

        <Text style={[styles.label, { textAlign }]}>{aStrings.top}</Text>
        <OptionGrid
          items={tops}
          activeId={current.clothing.top.styleId}
          onSelect={(styleId) => apply((a, t) => updateClothingSlot(a, 'top', { styleId }, t))}
          language={language}
          rowDir={rowDir}
        />
        {!hasOutfit && current.clothing.top.styleId !== 'none' && (
          <ColorRow
            colors={COLOR_SWATCHES.garment}
            activeColor={current.clothing.top.material.color}
            onSelect={(color) => apply((a, t) => updateClothingSlot(a, 'top', { material: { color } }, t))}
            rowDir={rowDir}
          />
        )}

        <Text style={[styles.label, { textAlign }]}>{aStrings.bottom}</Text>
        <OptionGrid
          items={bottoms}
          activeId={current.clothing.bottom.styleId}
          onSelect={(styleId) => apply((a, t) => updateClothingSlot(a, 'bottom', { styleId }, t))}
          language={language}
          rowDir={rowDir}
        />
        {!hasOutfit && current.clothing.bottom.styleId !== 'none' && (
          <ColorRow
            colors={COLOR_SWATCHES.garment}
            activeColor={current.clothing.bottom.material.color}
            onSelect={(color) => apply((a, t) => updateClothingSlot(a, 'bottom', { material: { color } }, t))}
            rowDir={rowDir}
          />
        )}
      </View>
    );
  };

  const renderFootwear = () => {
    const items = listAppearanceAssets('footwear', characterType);
    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.footwearStyle}</Text>
        <OptionGrid
          items={items}
          activeId={current.footwear.styleId}
          onSelect={(styleId) => apply((a, t) => updateFootwearAppearance(a, { styleId }, t))}
          language={language}
          rowDir={rowDir}
        />
        {current.footwear.styleId !== 'none' && (
          <>
            <Text style={[styles.label, { textAlign }]}>{aStrings.color}</Text>
            <ColorRow
              colors={COLOR_SWATCHES.footwear}
              activeColor={current.footwear.material.color}
              onSelect={(color) => apply((a, t) => updateFootwearAppearance(a, { material: { color } }, t))}
              rowDir={rowDir}
            />
          </>
        )}
      </View>
    );
  };

  const renderAccessories = () => {
    const items = listAppearanceAssets('accessory', characterType);
    return (
      <View style={styles.section}>
        {items.map((item) => {
          const state = current.accessories[item.id];
          const label = language === 'en' ? item.label.en : item.label.ar;
          return (
            <View key={item.id} style={styles.accessoryCard}>
              <View style={[styles.accessoryRow, { flexDirection: rowDir }]}>
                <Text style={styles.accessoryTitle}>{label}</Text>
                <Pressable
                  onPress={() => apply((a, t) => toggleAccessory(a, item.id, !state.enabled, t))}
                  style={[styles.toggleBtn, state.enabled && styles.toggleBtnOn]}
                >
                  <Text style={[styles.toggleText, state.enabled && styles.toggleTextOn]}>
                    {state.enabled ? aStrings.enabled : aStrings.disabled}
                  </Text>
                </Pressable>
              </View>
              {state.enabled && (
                <ColorRow
                  colors={COLOR_SWATCHES.accessory}
                  activeColor={state.material.color}
                  onSelect={(color) => apply((a, t) => updateAccessoryMaterial(a, item.id, { color }, t))}
                  rowDir={rowDir}
                />
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const renderMaterials = () => {
    const targetMat = getAppearanceMaterialTarget(current, materialTarget, characterType);
    const presets = listMaterialPresets();
    return (
      <View style={styles.section}>
        <Text style={[styles.label, { textAlign }]}>{aStrings.materialTarget}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.swatchRow, { flexDirection: rowDir }]}>
          {MATERIAL_TARGETS.map((tid) => {
            const active = tid === materialTarget;
            return (
              <Pressable
                key={tid}
                onPress={() => setMaterialTarget(tid)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {aStrings.targets[tid] || tid}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.label, { textAlign }]}>{aStrings.presets}</Text>
        <OptionGrid
          items={presets}
          activeId={targetMat.presetId}
          onSelect={(presetId) => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { presetId }, t))}
          language={language}
          rowDir={rowDir}
        />

        <Text style={[styles.label, { textAlign }]}>{aStrings.color}</Text>
        <ColorRow
          colors={COLOR_SWATCHES.garment}
          activeColor={targetMat.color}
          onSelect={(color) => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { color }, t))}
          rowDir={rowDir}
        />

        <PrecisionSlider
          label={aStrings.roughness}
          value={targetMat.roughness}
          min={0}
          max={1}
          step={0.02}
          defaultValue={0.72}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { roughness: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { roughness: 0.72 }, t))}
        />
        <PrecisionSlider
          label={aStrings.metalness}
          value={targetMat.metalness}
          min={0}
          max={1}
          step={0.02}
          defaultValue={0.04}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { metalness: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { metalness: 0.04 }, t))}
        />
        <PrecisionSlider
          label={aStrings.opacity}
          value={targetMat.opacity}
          min={0.15}
          max={1}
          step={0.05}
          defaultValue={1}
          isRtl={isRtl}
          showBounds
          onDragStateChange={onDragStateChange}
          onChange={(v) => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { opacity: v, presetId: null }, t))}
          onReset={() => apply((a, t) => updateAppearanceMaterialTarget(a, materialTarget, { opacity: 1 }, t))}
        />
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <Text style={styles.title}>{aStrings.title}</Text>
        <Pressable onPress={onResetAppearance} style={styles.resetBtn}>
          <View style={[styles.resetInner, { flexDirection: rowDir }]}>
            <NexusIcon name="reset" size={13} />
            <Text style={styles.resetText}>{aStrings.resetAppearance}</Text>
          </View>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.subTabBar, { flexDirection: rowDir }]}>
        {SUB_TABS.map((t) => {
          const active = t.id === subTab;
          return (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={[styles.subTab, active && styles.subTabActive]}
            >
              <View style={[styles.subTabInner, { flexDirection: rowDir }]}>
                <NexusIcon name={t.icon} size={13} />
                <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                  {aStrings.tabs[t.id]}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {subTab === 'skin' && renderSkin()}
      {subTab === 'hair' && renderHair()}
      {subTab === 'facialHair' && renderFacialHair()}
      {subTab === 'clothing' && renderClothing()}
      {subTab === 'footwear' && renderFootwear()}
      {subTab === 'accessories' && renderAccessories()}
      {subTab === 'materials' && renderMaterials()}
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
    gap: 12
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  title: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800'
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
  subTabBar: {
    gap: 6,
    paddingVertical: 2
  },
  subTab: {
    backgroundColor: COLORS.panel2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  subTabActive: {
    borderColor: COLORS.cyan,
    backgroundColor: '#0D2230'
  },
  subTabInner: {
    alignItems: 'center',
    gap: 5
  },
  subTabText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  subTabTextActive: {
    color: COLORS.cyan
  },
  section: {
    gap: 10
  },
  label: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4
  },
  note: {
    color: '#F2B66D',
    fontSize: 11,
    lineHeight: 16
  },
  swatchRow: {
    gap: 8,
    paddingVertical: 4
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#253147'
  },
  swatchActive: {
    borderColor: COLORS.cyan,
    transform: [{ scale: 1.1 }]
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
    paddingHorizontal: 11,
    paddingVertical: 7
  },
  chipActive: {
    borderColor: COLORS.violet,
    backgroundColor: '#1E1B3A'
  },
  chipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  chipTextActive: {
    color: COLORS.text
  },
  accessoryCard: {
    backgroundColor: COLORS.panel2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 10,
    gap: 8
  },
  accessoryRow: {
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  accessoryTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700'
  },
  toggleBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.line
  },
  toggleBtnOn: {
    backgroundColor: '#0D2230',
    borderColor: COLORS.cyan
  },
  toggleText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  toggleTextOn: {
    color: COLORS.cyan
  }
});
