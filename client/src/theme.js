// Full role-based palettes (from user's 4 color palette images). Login page unchanged.
export const ROLE_THEMES = {
  // Palette 1: Grays + purple (#2A2A2A, #222121, #FAFCFC, #4C01D8, #E5E4E3)
  distributor: {
    bg: '#222121',
    bgCard: '#2A2A2A',
    border: '#3a3a3a',
    text: '#FAFCFC',
    textMuted: '#E5E4E3',
    accent: '#4C01D8',
    accentHover: '#5c11e8',
    accentText: '#FAFCFC',
    accentLight: 'rgba(76, 1, 216, 0.25)',
    accentRing: 'rgba(76, 1, 216, 0.5)',
    inputBg: '#2A2A2A',
    name: 'Distributor',
  },
  // Palette: Stormy morning — black bg, no white; tuned for contrast and hierarchy
  regulatory_admin: {
    bg: '#000000',
    bgCard: '#1a2332',
    border: '#3d5a73',
    text: '#e6edf3',
    textMuted: '#94a3b8',
    accent: '#88BDF2',
    accentHover: '#99c9f7',
    accentText: '#0f172a',
    accentLight: 'rgba(136, 189, 242, 0.15)',
    accentRing: 'rgba(136, 189, 242, 0.5)',
    inputBg: '#1a2332',
    name: 'Regulatory Admin',
  },
  // Palette 3: Warm burgundy/brown (#0A090B, #40111C, #F2F4F3, #A0927D, #5E503F)
  retailer: {
    bg: '#0A090B',
    bgCard: '#40111C',
    border: '#5E503F',
    text: '#F2F4F3',
    textMuted: '#A0927D',
    accent: '#A0927D',
    accentHover: '#b8a890',
    accentText: '#0A090B',
    accentLight: 'rgba(160, 146, 125, 0.3)',
    accentRing: 'rgba(160, 146, 125, 0.5)',
    inputBg: '#2a1a1f',
    name: 'Retailer',
  },
  // Palette 4: Dark + lime/yellow (#040B11, #2D322C, #CEEC56, #F3F3F2, #EBC61D)
  manufacturer: {
    bg: '#040B11',
    bgCard: '#2D322C',
    border: '#3d4237',
    text: '#F3F3F2',
    textMuted: '#9a9d8a',
    accent: '#CEEC56',
    accentHover: '#daf06a',
    accentText: '#040B11',
    accentLight: 'rgba(206, 236, 86, 0.2)',
    accentRing: 'rgba(54, 55, 49, 0.5)',
    inputBg: '#1a1f1a',
    name: 'Manufacturer',
  },
};

export function getTheme(role) {
  return ROLE_THEMES[role] || ROLE_THEMES.regulatory_admin;
}
