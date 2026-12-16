export const THEME_MODES = ['light', 'dark', 'system'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const THEME_STORAGE_KEY = 'bete_theme_mode';
export const SIDEBAR_WIDTH = 248;
export const DESKTOP_MIN_WIDTH_PX = 1024;

export const FONT_FAMILY =
  "'Inter', 'Noto Sans Ethiopic', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const DESIGN_TOKENS = {
  light: {
    bgDefault: '#F6F3EC',
    bgPaper: '#FFFFFF',
    bgSubtle: '#EFEAE0',
    border: '#E5DFD3',
    textPrimary: '#181715',
    textSecondary: '#5E5A52',
    goldMain: '#E0A815',
    goldHover: '#C9950E',
    // Darker gold for text & links on light backgrounds (WCAG AA >= 4.5:1 on #FFFFFF and #F6F3EC)
    goldText: '#7D5500',
    goldContrastText: '#181715',
    navActiveBg: '#FBF3DC',
    navActiveText: '#7D5500',
    focusRing: '#7D5500',
    success: '#1B6E3D',
    warning: '#9A5B00',
    error: '#B42318',
    info: '#175CD3',
  },
  dark: {
    bgDefault: '#121212',
    bgPaper: '#1B1B1B',
    bgSubtle: '#242424',
    border: '#2E2E2E',
    textPrimary: '#F4F3F0',
    textSecondary: '#A8A59E',
    goldMain: '#EAB320',
    goldHover: '#F5C43D',
    goldText: '#F0BD35',
    goldContrastText: '#181715',
    navActiveBg: '#2A2416',
    navActiveText: '#F0BD35',
    focusRing: '#F0BD35',
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',
  },
} as const;
