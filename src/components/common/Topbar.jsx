import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Box,
  IconButton,
  Avatar,
  Typography,
  Menu,
  MenuItem,
  Button,
  Tooltip,
  Badge,
  Divider,
  keyframes,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import CircleIcon from "@mui/icons-material/Circle";
import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeModeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useNotifications } from "../../context/NotificationContext";
import { LANGUAGES } from "../../utils/i18n";

// Slow horizontal marquee: right -> left, single sentence
const welcomeMarquee = keyframes`
  0%   { transform: translateX(100%); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 1; }
  100% { transform: translateX(-100%); opacity: 0; }
`;

export default function Topbar({ title, subtitle, onMenu }) {
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const { lang, setLang, t } = useLanguage();
  const { notifications, unreadCount, markAllRead } = useNotifications();

  const [anchor, setAnchor] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);

  const initials = (user?.fullName || "A")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const welcomeText = `${t("welcomeTitle")}, ${user?.fullName || "Admin"}! — ${t("welcomeSubtitle")}`;

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Toolbar sx={{ gap: 1.5, py: 0.5, position: "relative", overflow: "hidden" }}>
        {onMenu && (
          <IconButton edge="start" onClick={onMenu} size="small">
            <MenuIcon />
          </IconButton>
        )}

        {/* Title + subtitle */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>

        {/* Slow animated welcome message — single sentence */}
        <Box
          sx={{
            display: { xs: "none", md: "block" },
            width: 340,
            overflow: "hidden",
            position: "relative",
            height: 24,
            pointerEvents: "none",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              position: "absolute",
              whiteSpace: "nowrap",
              fontWeight: 700,
              color: "primary.main",
              animation: `${welcomeMarquee} 18s linear infinite`,
            }}
          >
            {welcomeText}
          </Typography>
        </Box>

        {/* Language pills */}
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

        {/* Online pill */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            alignItems: "center",
            gap: 0.8,
            px: 1.1,
            py: 0.4,
            borderRadius: 3,
            bgcolor: "rgba(63, 182, 139, 0.14)",
            color: "#3FB68B",
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: "#3FB68B",
              boxShadow: "0 0 0 0 rgba(63,182,139,0.6)",
              animation: "pulseOnline 1.8s infinite",
              "@keyframes pulseOnline": {
                "0%": { boxShadow: "0 0 0 0 rgba(63,182,139,0.55)" },
                "70%": { boxShadow: "0 0 0 8px rgba(63,182,139,0)" },
                "100%": { boxShadow: "0 0 0 0 rgba(63,182,139,0)" },
              },
            }}
          />
          {t("online")}
        </Box>

        <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
          <IconButton onClick={toggle} size="small">
            {mode === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
          </IconButton>
        </Tooltip>

        {/* Platform Activity Bell */}
        <Tooltip title="Platform activity">
          <IconButton
            size="small"
            onClick={(e) => {
              setNotifAnchor(e.currentTarget);
              markAllRead();
            }}
          >
            <Badge
              color="error"
              badgeContent={unreadCount}
              max={9}
              sx={{ "& .MuiBadge-badge": { fontWeight: 700 } }}
            >
              <NotificationsNoneOutlinedIcon />
            </Badge>
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={notifAnchor}
          open={Boolean(notifAnchor)}
          onClose={() => setNotifAnchor(null)}
          PaperProps={{ sx: { width: 340, maxHeight: 380 } }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Platform Activity
            </Typography>
          </Box>
          <Divider />
          {notifications.length === 0 ? (
            <MenuItem disabled sx={{ py: 2 }}>
              <Typography variant="body2" color="text.secondary">
                No activity yet
              </Typography>
            </MenuItem>
          ) : (
            notifications.slice(0, 12).map((n) => (
              <MenuItem key={n.id} sx={{ alignItems: "flex-start", py: 1.2 }}>
                <CircleIcon
                  sx={{
                    fontSize: 10,
                    color: n.read ? "text.disabled" : "primary.main",
                    mr: 1,
                    mt: 0.7,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>
                    {n.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", whiteSpace: "normal" }}
                  >
                    {n.message}
                  </Typography>
                </Box>
              </MenuItem>
            ))
          )}
        </Menu>

        <Box
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ display: "flex", alignItems: "center", gap: 1, cursor: "pointer" }}
        >
          <Avatar
            sx={{
              bgcolor: "primary.main",
              color: "#16191F",
              fontWeight: 800,
              width: 34,
              height: 34,
            }}
          >
            {initials}
          </Avatar>
          <Box sx={{ display: { xs: "none", lg: "block" } }}>
            <Typography variant="body2" fontWeight={700} lineHeight={1.1}>
              {user?.fullName || "Admin"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("superAdmin")}
            </Typography>
          </Box>
        </Box>

        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
        >
          <MenuItem
            onClick={() => {
              setAnchor(null);
              logout();
            }}
          >
            <LogoutOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
            {t("signOut")}
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}