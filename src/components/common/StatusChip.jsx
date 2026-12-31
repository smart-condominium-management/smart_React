import { Chip } from "@mui/material";
import { useLanguage } from "../../context/LanguageContext";

const COLORS = {
  ACTIVE: { bg: "rgba(52,211,153,0.16)", color: "#34D399", dot: "#34D399" },
  APPROVED: { bg: "rgba(52,211,153,0.16)", color: "#34D399", dot: "#34D399" },
  PAID: { bg: "rgba(52,211,153,0.16)", color: "#34D399", dot: "#34D399" },
  PENDING_REVIEW: { bg: "rgba(251,191,36,0.16)", color: "#FBBF24", dot: "#FBBF24" },
  PENDING: { bg: "rgba(251,191,36,0.16)", color: "#FBBF24", dot: "#FBBF24" },
  SUSPENDED: { bg: "rgba(248,113,113,0.16)", color: "#F87171", dot: "#F87171" },
  REJECTED: { bg: "rgba(248,113,113,0.16)", color: "#F87171", dot: "#F87171" },
};

const STATUS_KEYS = {
  ACTIVE: "active",
  APPROVED: "approved",
  PAID: "paid",
  PENDING: "pending",
  PENDING_REVIEW: "pendingReview",
  SUSPENDED: "suspended",
  REJECTED: "rejected",
  UNPAID: "unpaid",
  IN_PROGRESS: "inProgress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  OPEN: "open",
  CLOSED: "closed",
  RESOLVED: "resolved",
  DRAFT: "draft",
  PUBLISHED: "publishedStatus",
  LOST: "lost",
  FOUND: "found",
};

export default function StatusChip({ status }) {
  const { t } = useLanguage();
  const s = String(status || "").trim().toUpperCase();
  const c = COLORS[s] || {
    bg: "action.hover",
    color: "text.secondary",
    dot: "text.secondary",
  };
  const label = STATUS_KEYS[s]
    ? t(STATUS_KEYS[s])
    : s.replace(/_/g, " ") || "—";
  return (
    <Chip
      size="small"
      label={label}
      sx={{
        bgcolor: c.bg,
        color: c.color,
        fontWeight: 700,
        fontSize: 11,
        "& .MuiChip-label": { px: 1.2 },
      }}
    />
  );
}