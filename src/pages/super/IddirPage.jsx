import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function IddirPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listIddirs({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadIddirs"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <Layout title={t("iddir")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[
          t("name"),
          t("monthlyContribution"),
          t("members"),
          t("claims"),
          t("status"),
        ]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/iddirs"
        renderRow={(i) => (
          <TableRow key={i.id} hover>
            <TableCell>
              <Typography variant="body2" fontWeight={600}>
                {i.name || "—"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {i.description || ""}
              </Typography>
            </TableCell>
            <TableCell>{formatMoney(i.monthlyContribution)}</TableCell>
            <TableCell>
              <Chip size="small" label={i.memberCount ?? i._count?.members ?? 0} />
            </TableCell>
            <TableCell>
              <Chip size="small" label={i.claimCount ?? i._count?.claims ?? 0} />
            </TableCell>
            <TableCell><StatusChip status={i.status} /></TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}