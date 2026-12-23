import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { api } from "../../api/axios";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";

export default function ReportsPage() {
  const { t } = useLanguage();

  const fetchForCondo = (condoId) =>
    api.get("/admin/reports", { params: { condoId, page: 1, limit: 100 } });

  return (
    <CondoDrilldown
      titleKey="reports"
      section="reports"
      columns={["Title", "Category", "Priority", t("status"), "Created"]}
      fetchForCondo={fetchForCondo}
      summaryFields={[{ key: "totalResidents", label: "Total reports" }]}
      renderRow={(r) => (
        <TableRow key={r.id} hover>
          <TableCell>
            <Typography variant="body2" fontWeight={600}>
              {r.title || "—"}
            </Typography>
          </TableCell>
          <TableCell>{r.category || "—"}</TableCell>
          <TableCell>
            <Chip size="small" label={r.priority || "—"} />
          </TableCell>
          <TableCell>
            <StatusChip status={r.status} />
          </TableCell>
          <TableCell>{formatDateTime(r.createdAt)}</TableCell>
        </TableRow>
      )}
    />
  );
}