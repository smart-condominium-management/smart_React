import { Box, Typography } from "@mui/material";
import { useLanguage } from "../../context/LanguageContext";

export default function Logo({ size = 34, withWordmark = true, light = false }) {
  const { t } = useLanguage();

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: 2,
          bgcolor: "primary.main",
          color: "#16191F",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 900,
          fontSize: size * 0.55,
          lineHeight: 1,
          boxShadow: "0 2px 8px rgba(224,168,46,0.35)",
          flexShrink: 0,
        }}
      >
        {t("appName").charAt(0)}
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