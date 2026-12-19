import { useEffect, useState } from "react";
import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";

export default function AnnouncementsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.listAnnouncements({ page: 1, limit: 20 });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRows(list);
    } catch (err) {
      setError(err.message || t("couldNotLoadAnnouncements"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <Layout title={t("announcements")} subtitle={t("tagline")}>
      <MonitorTable
        columns={[
          t("title"),
          t("type"),
          t("pinned"),
          t("languages"),
          t("published"),
        ]}
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        endpointHint="GET /api/v1/announcements"
        renderRow={(a) => (
          <TableRow key={a.id} hover>
            <TableCell>
              <Typography variant="body2" fontWeight={600}>
                {a.title || a.titleEn || "—"}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {a.body || a.bodyEn || ""}
              </Typography>
            </TableCell>
            <TableCell>
              <Chip
                size="small"
                label={t(String(a.type || "GENERAL").toLowerCase())}
              />
            </TableCell>
            <TableCell>{a.isPinned ? t("yes") : t("no")}</TableCell>
            <TableCell>
              {(a.availableLanguages || ["EN"]).join(", ")}
            </TableCell>
            <TableCell>{formatDateTime(a.publishedAt || a.createdAt)}</TableCell>
          </TableRow>
        )}
      />
    </Layout>
  );
}