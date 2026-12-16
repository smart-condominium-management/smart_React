import { createTheme } from "@mui/material/styles";

// Bete brand tokens (from the UI drafts)
const BRAND = {
  gold: "#E0A82E",
  goldHover: "#C8941F",
  goldSoft: "rgba(224, 168, 46, 0.16)",
  charcoal: "#16191F",
  charcoal2: "#1E222A",
  charcoal3: "#262B35",
  borderDark: "#2C323D",
  textLight: "#F2F4F8",
  textMutedDark: "#9AA4B2",
  offWhite: "#F7F8FA",
  borderLight: "#E3E7EE",
  textDark: "#16191F",
  danger: "#F05C5C",
  success: "#3FB68B",
  warning: "#E0A82E",
};

export function buildTheme(mode = "dark") {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: BRAND.gold,
        dark: BRAND.goldHover,
        contrastText: "#16191F",
      },
      secondary: {
        main: BRAND.success,
      },
      error: { main: BRAND.danger },
      warning: { main: BRAND.warning },
      background: isDark
        ? { default: BRAND.charcoal, paper: BRAND.charcoal2 }
        : { default: BRAND.offWhite, paper: "#FFFFFF" },
      text: isDark
        ? { primary: BRAND.textLight, secondary: BRAND.textMutedDark }
        : { primary: BRAND.textDark, secondary: "#5A6675" },
      divider: isDark ? BRAND.borderDark : BRAND.borderLight,
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily:
        'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: isDark ? BRAND.charcoal : BRAND.offWhite,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 8, paddingInline: 18, fontWeight: 600 },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: `1px solid ${isDark ? BRAND.borderDark : BRAND.borderLight}`,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            color: isDark ? BRAND.textMutedDark : "#5A6675",
            backgroundColor: isDark ? BRAND.charcoal3 : "#F0F3F7",
            borderBottom: `1px solid ${isDark ? BRAND.borderDark : BRAND.borderLight}`,
          },
          body: {
            borderBottom: `1px solid ${isDark ? BRAND.borderDark : BRAND.borderLight}`,
          },
        },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 600 } },
      },
      MuiTextField: {
        defaultProps: { size: "small" },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? BRAND.charcoal3 : "#FFFFFF",
          },
        },
      },
    },
  });
}

export const BRAND_COLORS = BRAND;
export default buildTheme("dark");