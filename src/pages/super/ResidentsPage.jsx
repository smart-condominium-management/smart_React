import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { api } from "../../api/axios";
import { useLanguage } from "../../context/LanguageContext";

export default function ResidentsPage() {
  const { t } = useLanguage();

  const fetchForCondo = (condoId) =>
    api.get("/admin/residents", { params: { condoId, page: 1, limit: 100 } });

  return (
    <CondoDrilldown
      titleKey="residents"
      section="residents"
      columns={[t("name"), t("phoneNumber"), t("status"), t("subCity")]}
      fetchForCondo={fetchForCondo}
      summaryFields={[
        { key: "totalResidents", label: "Total residents" },
        { key: "active", label: t("active") },
        { key: "pending", label: t("pending") },
        { key: "suspended", label: t("suspended") },
      ]}
      renderRow={(r) => (
        <TableRow key={r.id} hover>
          <TableCell>
            <Typography variant="body2" fontWeight={600}>
              {r.fullName || r.name || "—"}
            </Typography>
          </TableCell>
          <TableCell>{r.phoneNumber || "—"}</TableCell>
          <TableCell>
            <StatusChip status={r.status} />
          </TableCell>
          <TableCell>{r.unit?.label || r.unitLabel || "—"}</TableCell>
        </TableRow>
      )}
    />
  );
}