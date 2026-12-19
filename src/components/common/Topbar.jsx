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
      <Toolbar sx={{ gap: 1.5, py: 0.5 }}>
        {/* Hamburger — only shows on mobile because Layout passes onMenu then */}
        {onMenu && (
          <IconButton edge="start" onClick={onMenu} size="small">
            <MenuIcon />
          </IconButton>
        )}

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
            gap: 0.6,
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
              width: 7,
              height: 7,
              borderRadius: "50%",
              bgcolor: "#3FB68B",
            }}
          />
          {t("online")}
        </Box>

        <Tooltip title={mode === "dark" ? t("lightMode") : t("darkMode")}>
          <IconButton onClick={toggle} size="small">
            {mode === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
          </IconButton>
        </Tooltip>

        {/* Platform Activity Bell */}
        <Tooltip title={t("platformActivity")}>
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
              {t("platformActivity")}
            </Typography>
          </Box>
          <Divider />
          {notifications.length === 0 ? (
            <MenuItem disabled sx={{ py: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {t("noActivityYet")}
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
              {user?.fullName || t("admin")}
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