import { TableRow, TableCell, Typography } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { api } from "../../api/axios";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function PaymentsPage() {
  const { t } = useLanguage();

  const fetchForCondo = (condoId) =>
    api.get("/admin/payments", { params: { condoId, page: 1, limit: 100 } });

  return (
    <CondoDrilldown
      titleKey="payments"
      section="payments"
      columns={["Resident", "Reference", t("amount"), t("status"), "Date"]}
      fetchForCondo={fetchForCondo}
      summaryFields={[
        { key: "totalPayments", label: "Total payments" },
        { key: "pendingPayments", label: "Pending" },
        { key: "totalAmount", label: "Total amount", format: formatMoney },
      ]}
      renderRow={(p) => (
        <TableRow key={p.id} hover>
          <TableCell>
            <Typography variant="body2" fontWeight={600}>
              {p.user?.fullName || p.residentName || "—"}
            </Typography>
          </TableCell>
          <TableCell sx={{ fontFamily: "monospace" }}>
            {p.referenceNumber || "—"}
          </TableCell>
          <TableCell>{formatMoney(p.amount)}</TableCell>
          <TableCell>
            <StatusChip status={p.status} />
          </TableCell>
          <TableCell>{formatDateTime(p.createdAt)}</TableCell>
        </TableRow>
      )}
    />
  );
}