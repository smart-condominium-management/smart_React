import type { PaletteMode } from '@mui/material';
import { createTheme, type Theme } from '@mui/material/styles';
import { DESIGN_TOKENS, FONT_FAMILY } from './tokens';

export function createAppTheme(mode: PaletteMode): Theme {
  const tokens = mode === 'dark' ? DESIGN_TOKENS.dark : DESIGN_TOKENS.light;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokens.goldMain,
        dark: tokens.goldHover,
        contrastText: tokens.goldContrastText,
      },
      secondary: {
        main: tokens.goldText,
      },
      background: {
        default: tokens.bgDefault,
        paper: tokens.bgPaper,
      },
      text: {
        primary: tokens.textPrimary,
        secondary: tokens.textSecondary,
      },
      divider: tokens.border,
      success: {
        main: tokens.success,
      },
      warning: {
        main: tokens.warning,
      },
      error: {
        main: tokens.error,
      },
      info: {
        main: tokens.info,
      },
    },
    typography: {
      fontFamily: FONT_FAMILY,
      h5: {
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      h6: {
        fontWeight: 600,
      },
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: tokens.bgDefault,
            color: tokens.textPrimary,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
          outlined: {
            borderColor: tokens.border,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 8,
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
            },
          },
          textPrimary: {
            color: tokens.goldText,
          },
          outlinedPrimary: {
            color: tokens.goldText,
            borderColor: tokens.goldText,
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiLink: {
        styleOverrides: {
          root: {
            color: tokens.goldText,
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
              borderRadius: 2,
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            '&.Mui-selected': {
              color: tokens.goldText,
            },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            backgroundColor: tokens.goldText,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          outlinedPrimary: {
            color: tokens.goldText,
            borderColor: tokens.goldText,
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            '&.Mui-focused': {
              color: tokens.goldText,
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: tokens.goldText,
            },
          },
        },
      },
    },
  });
}
