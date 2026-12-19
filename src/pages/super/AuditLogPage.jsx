import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
  Chip,
  CircularProgress,
  Pagination,
  Stack,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import Layout from "../../components/common/Layout";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime, truncate } from "../../utils/format";

const LIMIT = 20;

const ACTION_COLORS = {
  PAYMENT_APPROVED: "success",
  RESIDENT_VERIFIED: "info",
  ANNOUNCEMENT_PUBLISHED: "primary",
  PROMOTION_APPROVED: "success",
  PROMOTION_REJECTED: "error",
  CONDO_CREATED: "primary",
};

const ACTION_LABELS = {
  PAYMENT_APPROVED: "auditPaymentApproved",
  RESIDENT_VERIFIED: "auditResidentVerified",
  ANNOUNCEMENT_PUBLISHED: "auditAnnouncementPublished",
  PROMOTION_APPROVED: "auditPromotionApproved",
  PROMOTION_REJECTED: "auditPromotionRejected",
  CONDO_CREATED: "auditCondoCreated",
};

export default function AuditLogPage() {
  const { t } = useLanguage();

  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: LIMIT, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.auditLog({ page, limit: LIMIT });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      const m = res.data?.meta || {
        page,
        limit: LIMIT,
        total: list.length,
        totalPages: Math.max(1, Math.ceil(list.length / LIMIT)),
      };
      setLogs(list);
      setMeta(m);
    } catch (err) {
      setError(err.message || t("couldNotLoadAudit"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <Layout title={t("auditLog")} subtitle={t("tagline")}>
      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
        <Button
          onClick={load}
          startIcon={<RefreshIcon />}
          variant="outlined"
          size="small"
        >
          {t("refresh")}
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t("timeAddis")}</TableCell>
                  <TableCell>{t("action")}</TableCell>
                  <TableCell>{t("actor")}</TableCell>
                  <TableCell>{t("condo")}</TableCell>
                  <TableCell>{t("entity")}</TableCell>
                  <TableCell>{t("details")}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        {t("noAuditEntries")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id} hover>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatDateTime(log.createdAt || log.timestamp)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={
                            ACTION_LABELS[log.action]
                              ? t(ACTION_LABELS[log.action])
                              : String(log.action || "").replace(/_/g, " ")
                          }
                          color={ACTION_COLORS[log.action] || "default"}
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell>
                        {log.actor?.fullName ||
                          log.actorName ||
                          log.actorId ||
                          "—"}
                      </TableCell>
                      <TableCell>
                        {log.condo?.name || log.condoName || "—"}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Typography variant="caption" color="text.secondary">
                            {log.entityType || "—"}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontFamily: "monospace" }}
                          >
                            {truncate(log.entityId || "", 12)}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography variant="caption" color="text.secondary">
                          {log.metadata
                            ? truncate(JSON.stringify(log.metadata), 60)
                            : "—"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {meta.totalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
              <Pagination
                page={meta.page}
                count={meta.totalPages}
                onChange={(_, v) => setPage(v)}
                color="primary"
              />
            </Box>
          )}
        </CardContent>
      </Card>
    </Layout>
  );
}