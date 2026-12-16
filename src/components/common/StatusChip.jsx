import { Chip } from "@mui/material";

const COLORS = {
  ACTIVE: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  APPROVED: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  PAID: { bg: "rgba(63, 182, 139, 0.16)", color: "#3FB68B", dot: "#3FB68B" },
  PENDING_REVIEW: { bg: "rgba(224, 168, 46, 0.16)", color: "#E0A82E", dot: "#E0A82E" },
  PENDING: { bg: "rgba(224, 168, 46, 0.16)", color: "#E0A82E", dot: "#E0A82E" },
  SUSPENDED: { bg: "rgba(240, 92, 92, 0.16)", color: "#F05C5C", dot: "#F05C5C" },
  REJECTED: { bg: "rgba(240, 92, 92, 0.16)", color: "#F05C5C", dot: "#F05C5C" },
};

export default function StatusChip({ status }) {
  const s = String(status || "").toUpperCase();
  const c = COLORS[s] || {
    bg: "rgba(150,150,150,0.16)",
    color: "#9AA4B2",
    dot: "#9AA4B2",
  };
  return (
    <Chip
      size="small"
      label={s.replace("_", " ")}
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