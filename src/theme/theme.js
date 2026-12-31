import { createTheme } from "@mui/material/styles";

const PALETTE = {
  light: {
    primary: "#7434FF",
    primaryDark: "#5A1FD6",
    secondary: "#F8B4F9",
    background: "#EDE5FC",
    paper: "#FFFFFF",
    text: "#1B103A",
    textSecondary: "#5F5382",
    divider: "#DDD3F5",
    tableHead: "#F4EEFF",
    input: "#FFFFFF",
  },
  dark: {
    primary: "#8B5CF6",
    primaryDark: "#6D28D9",
    secondary: "#F472B6",
    background: "#12121A",
    paper: "#1E1E2E",
    text: "#F5F3FF",
    textSecondary: "#A5A1C2",
    divider: "#2D2B45",
    tableHead: "#25233B",
    input: "#25233B",
  },
};

export const BRAND_COLORS = {
  light: {
    primary: PALETTE.light.primary,
    primaryDark: PALETTE.light.primaryDark,
    sidebarBackground: "#FFFFFF",
    sidebarBorder: "#DDD3F5",
    sidebarText: "#5F5382",
    sidebarMuted: "rgba(95,83,130,0.65)",
    badge: "#7434FF",
    activeBackground: "linear-gradient(135deg,#7434FF,#A855F7)",
    logoGradient: "linear-gradient(135deg, #7434FF, #A855F7)",
    logoGlow: "0 4px 12px rgba(116,52,255,0.32)",
  },
  dark: {
    primary: PALETTE.dark.primary,
    primaryDark: PALETTE.dark.primaryDark,
    sidebarBackground: "#181726",
    sidebarBorder: "#2D2B45",
    sidebarText: "rgba(255,255,255,0.82)",
    sidebarMuted: "rgba(255,255,255,0.55)",
    badge: "#F472B6",
    activeBackground: "#8B5CF6",
    logoGradient: "linear-gradient(135deg, #7434FF, #A855F7)",
    logoGlow: "0 4px 12px rgba(116,52,255,0.32)",
  },
};

export function buildTheme(mode = "dark") {
  const isDark = mode === "dark";
  const palette = isDark ? PALETTE.dark : PALETTE.light;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: palette.primary,
        dark: palette.primaryDark,
        contrastText: "#FFFFFF",
      },
      secondary: { main: palette.secondary },
      success: { main: "#34D399" },
      error: { main: "#F87171" },
      warning: { main: "#FBBF24" },
      background: {
        default: palette.background,
        paper: palette.paper,
      },
      text: {
        primary: palette.text,
        secondary: palette.textSecondary,
      },
      divider: palette.divider,
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily: "Geist, Inter, system-ui, sans-serif",
      h1: { fontWeight: 800 },
      h2: { fontWeight: 800 },
      h3: { fontWeight: 800 },
      h4: { fontWeight: 800 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 700 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: palette.background,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 10, paddingInline: 18, fontWeight: 600 },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: `1px solid ${palette.divider}`,
            boxShadow: isDark
              ? "none"
              : "0 4px 14px rgba(116,52,255,0.08)",
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            color: palette.textSecondary,
            backgroundColor: palette.tableHead,
            borderBottom: `1px solid ${palette.divider}`,
          },
          body: {
            borderBottom: `1px solid ${palette.divider}`,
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
            backgroundColor: palette.input,
          },
        },
      },
    },
  });
}

export default buildTheme("dark");
