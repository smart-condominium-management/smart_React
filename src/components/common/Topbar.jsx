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
  Chip,
  Tooltip,
} from "@mui/material";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeModeContext";
import { BRAND_COLORS } from "../../theme/theme";

export default function Topbar({ title }) {
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const [anchor, setAnchor] = useState(null);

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
      <Toolbar sx={{ gap: 2 }}>
        <Typography variant="h6" sx={{ flex: 1, fontWeight: 700 }}>
          {title}
        </Typography>

        <Chip
          label="EN"
          size="small"
          sx={{
            bgcolor: BRAND_COLORS.charcoal3,
            color: "rgba(255,255,255,0.85)",
            fontWeight: 700,
            display: { xs: "none", sm: "inline-flex" },
          }}
        />

        <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
          <IconButton onClick={toggle} size="small">
            {mode === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
          </IconButton>
        </Tooltip>

        <IconButton size="small">
          <NotificationsNoneOutlinedIcon />
        </IconButton>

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
          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <Typography variant="body2" fontWeight={700} lineHeight={1.1}>
              {user?.fullName || "Admin"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {(user?.roles || []).join(", ")}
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
            Sign out
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}