import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  TextField,
  Typography,
  Alert,
  Link,
} from "@mui/material";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeModeContext";
import { useLanguage } from "../../context/LanguageContext";
import { LANGUAGES } from "../../utils/i18n";
import Logo from "../../components/common/Logo";

export default function LoginPage() {
  const { login } = useAuth();
  const { mode, toggle } = useThemeMode();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/super/dashboard";

  const [phone, setPhone] = useState("+251911000001");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowHint, setSlowHint] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    setSlowHint(false);

    const timer = setTimeout(() => setSlowHint(true), 5000);

    try {
      await login(phone.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      clearTimeout(timer);
      setSlowHint(false);
      setSubmitting(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        p: 2,
        position: "relative",
      }}
    >
      {/* Top-right controls: Language + Theme */}
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ position: "absolute", top: 16, right: 16 }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.4,
            bgcolor: "action.hover",
            p: 0.4,
            borderRadius: 2,
          }}
        >
          {LANGUAGES.map((l) => (
            <Button
              key={l.code}
              size="small"
              onClick={() => setLang(l.code)}
              sx={{
                minWidth: 34,
                px: 1,
                py: 0.3,
                fontSize: 12,
                fontWeight: 700,
                color: lang === l.code ? "#16191F" : "text.secondary",
                bgcolor: lang === l.code ? "primary.main" : "transparent",
                "&:hover": {
                  bgcolor: lang === l.code ? "primary.dark" : "action.selected",
                },
              }}
            >
              {l.label}
            </Button>
          ))}
        </Box>

        <Button
          onClick={toggle}
          size="small"
          variant="text"
          sx={{ minWidth: 36, color: "text.secondary" }}
        >
          {mode === "dark" ? (
            <LightModeOutlinedIcon fontSize="small" />
          ) : (
            <DarkModeOutlinedIcon fontSize="small" />
          )}
        </Button>
      </Stack>

      <Card sx={{ width: 420, borderRadius: 3, boxShadow: 8 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
            <Logo size={48} />
            <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
              {t("appName")}
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              {t("adminSignIn")} · {t("tagline")}
            </Typography>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {slowHint && !error && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Server is waking up (Render free tier). This can take up to a minute.
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label={t("phoneNumber")}
                placeholder="+251 900 000 001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label={t("password")}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={submitting}
                startIcon={
                  submitting ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : null
                }
              >
                {submitting ? t("loading") : t("login")}
              </Button>
              <Link
                component="button"
                type="button"
                variant="caption"
                underline="hover"
                sx={{ alignSelf: "center", color: "text.secondary" }}
              >
                {t("forgotPassword")}
              </Link>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}