import { Box, Typography } from "@mui/material";
import { useLanguage } from "../../context/LanguageContext";
import { BRAND_COLORS } from "../../theme/theme";

export default function Logo({ size = 34, withWordmark = true, light = false }) {
  const { t } = useLanguage();

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: "12px",
          background: BRAND_COLORS.light.logoGradient,
          color: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 900,
          fontSize: size * 0.55,
          lineHeight: 1,
          boxShadow: BRAND_COLORS.light.logoGlow,
          flexShrink: 0,
        }}
      >
        B
      </Box>
      {withWordmark && (
        <Typography
          sx={{
            fontWeight: 800,
            fontSize: size * 0.55,
            letterSpacing: 0.2,
            color: light ? "#FFFFFF" : "text.primary",
          }}
        >
          {t("appName")}
        </Typography>
      )}
    </Box>
  );
}