import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography, Chip, Stack } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";

export default function ReportsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listReports({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadReports"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <Layout title={t("reports")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[
          t("title"),
          t("category"),
          t("priority"),
          t("aiTriage"),
          t("status"),
          t("created"),
        ]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/admin/reports"
        renderRow={(r) => (
          <TableRow key={r.id} hover>
            <TableCell>
              <Typography variant="body2" fontWeight={600}>
                {r.title || "—"}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {r.description || ""}
              </Typography>
            </TableCell>
            <TableCell>{r.category || "—"}</TableCell>
            <TableCell>
              <Chip
                size="small"
                label={
                  r.priority
                    ? t(String(r.priority).toLowerCase())
                    : "—"
                }
              />
            </TableCell>
            <TableCell>
              <Stack spacing={0.3}>
                <Typography variant="caption" fontWeight={700}>
                  {r.aiCategory || "—"} · {r.aiPriority || "—"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {r.aiStatus || "—"}
                  {r.aiConfidence != null &&
                    ` (${Math.round(Number(r.aiConfidence) * 100)}%)`}
                </Typography>
              </Stack>
            </TableCell>
            <TableCell><StatusChip status={r.status} /></TableCell>
            <TableCell>{formatDateTime(r.createdAt)}</TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}