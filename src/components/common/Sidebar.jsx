import { NavLink, useLocation } from "react-router-dom";
import {
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Typography,
  Divider,
} from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import ApartmentOutlinedIcon from "@mui/icons-material/ApartmentOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import Logo from "./Logo";
import { BRAND_COLORS } from "../../theme/theme";
import { useLanguage } from "../../context/LanguageContext";

export default function Sidebar({ counts = {}, subtitle, onNavigate }) {
  const location = useLocation();
  const { t } = useLanguage();

  const NAV = [
    { to: "/super/dashboard", label: t("dashboard"), icon: <DashboardOutlinedIcon /> },
    { to: "/super/condos", label: t("condos"), icon: <ApartmentOutlinedIcon /> },
    { to: "/super/residents", label: t("residents"), icon: <PeopleAltOutlinedIcon /> },
    { to: "/super/payments", label: t("payments"), icon: <PaymentsOutlinedIcon />, badgeKey: "pendingPayments" },
    { to: "/super/equb", label: t("equb"), icon: <SavingsOutlinedIcon /> },
    { to: "/super/iddir", label: t("iddir"), icon: <ShieldOutlinedIcon /> },
    { to: "/super/announcements", label: t("announcements"), icon: <CampaignOutlinedIcon /> },
    { to: "/super/community", label: t("community"), icon: <ForumOutlinedIcon /> },
    { to: "/super/reports", label: t("reports"), icon: <BuildOutlinedIcon /> },
    { to: "/super/promotions", label: t("promotions"), icon: <LocalOfferOutlinedIcon />, badgeKey: "pendingPromotions" },
    { to: "/super/revenue", label: t("revenue"), icon: <AccountBalanceWalletOutlinedIcon /> },
    { to: "/super/audit-log", label: t("auditLog"), icon: <ReceiptLongOutlinedIcon /> },
  ];

  return (
    <Box
      sx={{
        width: 260,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: BRAND_COLORS.charcoal,
        color: BRAND_COLORS.textLight,
        borderRight: `1px solid ${BRAND_COLORS.borderDark}`,
        flexShrink: 0,
        overflowY: "auto",
      }}
    >
      <Box sx={{ p: 2.2, pb: 1.5 }}>
        <Logo light />
        <Typography
          variant="caption"
          sx={{ mt: 1.2, display: "block", color: "rgba(255,255,255,0.55)" }}
        >
          {subtitle || t("platform")} · {t("superAdmin")}
        </Typography>
      </Box>

      <Divider sx={{ borderColor: BRAND_COLORS.borderDark }} />

      <List sx={{ px: 1.1, py: 1.2, flex: 1 }}>
        {NAV.map((item) => {
          const active = location.pathname.startsWith(item.to);
          const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;

          return (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              onClick={onNavigate}
              sx={{
                borderRadius: 2,
                mb: 0.4,
                py: 0.9,
                color: active ? "#16191F" : "rgba(255,255,255,0.82)",
                bgcolor: active ? "primary.main" : "transparent",
                "&:hover": {
                  bgcolor: active ? "primary.dark" : "rgba(255,255,255,0.06)",
                },
                "& .MuiListItemIcon-root": {
                  color: active ? "#16191F" : "rgba(255,255,255,0.72)",
                  minWidth: 34,
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 13.5, fontWeight: 600 }}
              />
              {badgeCount > 0 && (
                <Badge
                  badgeContent={badgeCount}
                  sx={{
                    "& .MuiBadge-badge": {
                      bgcolor: active ? BRAND_COLORS.charcoal : BRAND_COLORS.gold,
                      color: active ? BRAND_COLORS.gold : BRAND_COLORS.charcoal,
                      fontWeight: 700,
                    },
                  }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>

      <Box sx={{ p: 2 }}>
        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.45)" }}>
          {t("appName")} · {t("productDescriptorVersion")}
        </Typography>
      </Box>
    </Box>
  );
}