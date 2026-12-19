import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";

export default function ResidentsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listResidents({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadResidents"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <Layout title={t("residents")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[t("name"), t("phone"), t("unit"), t("status")]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/admin/residents"
        renderRow={(r) => (
          <TableRow key={r.id} hover>
            <TableCell>
              <Typography variant="body2" fontWeight={600}>
                {r.fullName || r.name || "—"}
              </Typography>
            </TableCell>
            <TableCell>{r.phoneNumber || "—"}</TableCell>
            <TableCell>{r.unit?.label || r.unitLabel || "—"}</TableCell>
            <TableCell><StatusChip status={r.status} /></TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}