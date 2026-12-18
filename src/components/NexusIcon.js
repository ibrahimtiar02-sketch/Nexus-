import React from 'react';
import { SvgXml } from 'react-native-svg';

// Generated verbatim from assets/icons/*.svg so all 13 vector icons render cleanly
// in both Expo Go and Android Standalone Release APK with zero Metro plugin overhead.
export const NEXUS_ICON_XML = Object.freeze({
  characterCreation: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="9.5" cy="7.5" r="3.5"/>
  <path d="M3 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5"/>
  <path d="M18.5 7.5v6M15.5 10.5h6" stroke="#7C5CFF"/>
</svg>`,
  maleTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="5.5" r="2.5"/>
  <path d="M7.5 10.5h9l-1 5.5h-7z"/>
  <path d="M9.5 16l-.5 5M14.5 16l.5 5"/>
</svg>`,
  femaleTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#7C5CFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="5.5" r="2.5"/>
  <path d="M8.5 10.5h7l1.5 5.5h-10z"/>
  <path d="M10 16l-.5 5M14 16l.5 5"/>
</svg>`,
  childTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E6ECF5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="8" r="3.2"/>
  <path d="M8.5 14h7l-.8 4h-5.4z"/>
  <path d="M10 18v3M14 18v3"/>
</svg>`,
  bodyEditor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="4.5" r="2"/>
  <path d="M7 9.5h10l-1.2 6H8.2z"/>
  <path d="M9.5 15.5l-.5 5.5M14.5 15.5l.5 5.5"/>
  <path d="M4 12.5h2M18 12.5h2" stroke="#7C5CFF"/>
</svg>`,
  faceEditor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="12" cy="12" rx="6.5" ry="8"/>
  <circle cx="9.5" cy="10.5" r="0.8" fill="#E6ECF5"/>
  <circle cx="14.5" cy="10.5" r="0.8" fill="#E6ECF5"/>
  <path d="M12 11v3l-1 .5"/>
  <path d="M9.5 16.5c1.5 1 3.5 1 5 0" stroke="#7C5CFF"/>
</svg>`,
  armsEditor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="6.5" cy="7.5" r="2.2"/>
  <path d="M8.2 9l4.8 4.5 5.5-2"/>
  <circle cx="13" cy="13.5" r="1.4" stroke="#7C5CFF"/>
  <circle cx="19" cy="11.2" r="1.8"/>
</svg>`,
  legsEditor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M8 4.5h8"/>
  <path d="M9.5 4.5L8 12l.8 7.5H11"/>
  <path d="M14.5 4.5L16 12l-.8 7.5H13"/>
  <circle cx="8" cy="12" r="1.2" stroke="#7C5CFF"/>
  <circle cx="16" cy="12" r="1.2" stroke="#7C5CFF"/>
</svg>`,
  view3d: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3"/>
  <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke="#7C5CFF"/>
</svg>`,
  camera: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E6ECF5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/>
  <circle cx="12" cy="13.5" r="3.2" stroke="#00E5FF"/>
</svg>`,
  settings: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E6ECF5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="3" stroke="#00E5FF"/>
  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-2.12 2.12-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21h-3v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06-2.12-2.12.06-.06A1.65 1.65 0 0 0 7.19 15a1.65 1.65 0 0 0-1.51-1H5v-3h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06 2.12-2.12.06.06A1.65 1.65 0 0 0 9.21 6.4a1.65 1.65 0 0 0 1-1.51V4h3v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06 2.12 2.12-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H20v3h-.09a1.65 1.65 0 0 0-1.51 1z"/>
</svg>`,
  save: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#00E5FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M5 4h11l3 3v13H5z"/>
  <path d="M8 4v5h7V4M8 20v-6h8v6" stroke="#E6ECF5"/>
</svg>`,
  reset: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#7C5CFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/>
  <path d="M4 4v4.7h4.7"/>
</svg>`
});

export function getNexusIconNames() {
  return Object.keys(NEXUS_ICON_XML);
}

export default function NexusIcon({ name, size = 18 }) {
  const xml = NEXUS_ICON_XML[name];
  if (!xml) return null;
  return <SvgXml xml={xml} width={size} height={size} />;
}
