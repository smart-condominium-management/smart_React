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
  InputAdornment,
  IconButton,
  Fade,
  keyframes,
} from "@mui/material";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeModeContext";
import { useLanguage } from "../../context/LanguageContext";
import { LANGUAGES } from "../../utils/i18n";
import Logo from "../../components/common/Logo";

// Slow horizontal marquee: right -> left, single line
const slideRightToLeft = keyframes`
  0%   { transform: translateX(100%); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 1; }
  100% { transform: translateX(-100%); opacity: 0; }
`;

export default function LoginPage() {
  const { login } = useAuth();
  const { mode, toggle } = useThemeMode();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/super/dashboard";

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        overflow: "hidden",
        backgroundImage:
          mode === "dark"
            ? "radial-gradient(circle at 20% 20%, rgba(139,92,246,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(244,114,182,0.18), transparent 55%)"
            : "radial-gradient(circle at 20% 20%, rgba(116,52,255,0.18), transparent 55%), radial-gradient(circle at 80% 80%, rgba(248,180,249,0.25), transparent 55%)",
      }}
    >
      {/* Top-right controls: Language + Theme */}
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ position: "absolute", top: 16, right: 16, zIndex: 2 }}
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
                color: lang === l.code ? "#FFFFFF" : "text.secondary",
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

      {/* Infinite horizontal welcome marquee — single sentence, slow */}
      <Box
        sx={{
          position: "absolute",
          top: { xs: 56, md: 36 },
          left: 0,
          right: 0,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 1,
        }}
      >
        <Typography
          variant="h5"
          sx={{
            fontWeight: 800,
            whiteSpace: "nowrap",
            display: "inline-block",
            color: "primary.main",
            animation: `${slideRightToLeft} 26s linear infinite`,
            letterSpacing: 0.5,
            opacity: 0.85,
          }}
        >
          {t("welcomeTitle")} — {t("welcomeSubtitle")}
        </Typography>
      </Box>

      <Fade in timeout={500}>
        <Card
          sx={{
            width: 430,
            bgcolor: "background.paper",
            borderRadius: "24px",
            boxShadow: "0 12px 40px rgba(116,52,255,0.25)",
            backdropFilter: "blur(8px)",
            position: "relative",
            zIndex: 2,
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
              <Logo size={52} />
              <Typography variant="h5" fontWeight={800}>
                {t("welcomeTitle")}
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center">
                {t("welcomeSubtitle")}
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
                  placeholder="+2519XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  fullWidth
                  autoComplete="tel"
                />
                <TextField
                  label={t("password")}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  fullWidth
                  autoComplete="current-password"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword((s) => !s)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? (
                            <VisibilityOffOutlinedIcon fontSize="small" />
                          ) : (
                            <VisibilityOutlinedIcon fontSize="small" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={submitting}
                  sx={{
                    background: "linear-gradient(135deg,#7434FF,#A855F7)",
                    color: "#FFFFFF",
                    "&:hover": {
                      background: "linear-gradient(135deg,#5A1FD6,#7434FF)",
                    },
                  }}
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
      </Fade>
    </Box>
  );
}