import { Chip } from "@mui/material";
import { useLanguage } from "../../context/LanguageContext";

const COLORS = {
  ACTIVE: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  APPROVED: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  PAID: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  PENDING_REVIEW: { bg: "rgba(224, 168, 46, 0.16)", color: "#E0A82E", dot: "#E0A82E" },
  PENDING: { bg: "rgba(224, 168, 46, 0.16)", color: "#E0A82E", dot: "#E0A82E" },
  SUSPENDED: { bg: "rgba(240, 92, 92, 0.16)", color: "#F05C5C", dot: "#F05C5C" },
  REJECTED: { bg: "rgba(240, 92, 92, 0.16)", color: "#F05C5C", dot: "#F05C5C" },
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
    bg: "rgba(150,150,150,0.16)",
    color: "#9AA4B2",
    dot: "#9AA4B2",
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