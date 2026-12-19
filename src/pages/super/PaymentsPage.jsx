import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function PaymentsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listPayments({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadPayments"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <Layout title={t("payments")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[
          t("resident"),
          t("reference"),
          t("amount"),
          t("method"),
          t("status"),
          t("date"),
        ]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/admin/payments"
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
            <TableCell>{p.method || "—"}</TableCell>
            <TableCell>
              <StatusChip status={p.status} />
            </TableCell>
            <TableCell>{formatDateTime(p.createdAt)}</TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}