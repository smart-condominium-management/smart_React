import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function EqubPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listEqubs({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadEqubs"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <Layout title={t("equb")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[
          t("name"),
          t("contribution"),
          t("cycleDays"),
          t("members"),
          t("status"),
        ]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/equbs"
        renderRow={(e) => (
          <TableRow key={e.id} hover>
            <TableCell>
              <Typography variant="body2" fontWeight={600}>
                {e.nameEn || e.name || "—"}
              </Typography>
            </TableCell>
            <TableCell>{formatMoney(e.contributionAmount)}</TableCell>
            <TableCell>{e.cycleDays ?? "—"}</TableCell>
            <TableCell>
              <Chip
                size="small"
                label={`${e.memberCount ?? e._count?.members ?? 0} / ${e.maxMembers ?? "—"}`}
              />
            </TableCell>
            <TableCell>
              <StatusChip status={e.status} />
            </TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}