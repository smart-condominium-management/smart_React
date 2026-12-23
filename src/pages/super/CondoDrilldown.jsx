import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Typography,
  Chip,
  Pagination,
  CircularProgress,
  Alert,
  Stack,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import RefreshIcon from "@mui/icons-material/Refresh";
import Layout from "../../components/common/Layout";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";

const CONDO_PAGE_LIMIT = 6;

export default function CondoDrilldown({
  titleKey,
  section,
  columns,
  fetchForCondo,
  renderRow,
  summaryFields,
}) {
  const { t } = useLanguage();
  const [condos, setCondos] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [loadingCondos, setLoadingCondos] = useState(true);
  const [condoError, setCondoError] = useState("");

  const [selected, setSelected] = useState(null);
  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [rowError, setRowError] = useState("");
  const [summary, setSummary] = useState(null);

  async function loadCondos(p = page) {
    setLoadingCondos(true);
    setCondoError("");
    try {
      const res = await superApi.listCondos({ page: p, limit: CONDO_PAGE_LIMIT });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      const m = res.data?.meta || {
        totalPages: Math.max(1, Math.ceil(list.length / CONDO_PAGE_LIMIT)),
      };
      setCondos(list);
      setMeta(m);
    } catch (err) {
      setCondoError(err.message || "Could not load condominiums.");
    } finally {
      setLoadingCondos(false);
    }
  }

  useEffect(() => {
    loadCondos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  async function openCondo(condo) {
    setSelected(condo);
    setRows([]);
    setSummary(null);
    setRowError("");
    setLoadingRows(true);
    try {
      // Prefer the new /super/condos/:id/summary route
      let summaryData = null;
      try {
        const summaryRes = await superApi.getCondoSummary(condo.id);
        summaryData = summaryRes.data;
      } catch {
        summaryData = null;
      }

      const res = await fetchForCondo(condo.id);
      const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
      setRows(list);
      setSummary(summaryData || computeFallbackSummary(list, condo, section));
    } catch (err) {
      setRowError(
        err.status === 403 || err.status === 404
          ? "This per-condominium list endpoint is not yet exposed on the backend for Super Admin."
          : err.message || "Could not load data."
      );
    } finally {
      setLoadingRows(false);
    }
  }

  if (selected) {
    return (
      <Layout title={t(titleKey)} subtitle={`${selected.name} · ${selected.code}`}>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2 }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => setSelected(null)}
          >
            {t("all")} · {t("condos")}
          </Button>
          <Button
            variant="text"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => openCondo(selected)}
          >
            {t("refresh")}
          </Button>
        </Box>

        {summary && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)", md: "repeat(4, 1fr)" },
              gap: 2,
              mb: 2.5,
            }}
          >
            {summaryFields.map((f) => (
              <Card key={f.key} sx={{ borderRadius: 2.5 }}>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    {f.label}
                  </Typography>
                  <Typography
                    sx={{ fontSize: 24, fontWeight: 800, color: "primary.main" }}
                  >
                    {f.format
                      ? f.format(resolveField(summary, f.key) ?? 0)
                      : resolveField(summary, f.key) ?? 0}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}

        {rowError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {rowError}
          </Alert>
        )}

        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              {selected.name} — {t(titleKey)}
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {columns.map((c) => (
                      <TableCell key={c}>{c}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingRows ? (
                    <TableRow>
                      <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                        <CircularProgress size={24} />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          {t("noCondosFound")}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((r, i) => renderRow(r, i))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout title={t(titleKey)} subtitle={t("tagline")}>
      {condoError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {condoError}
        </Alert>
      )}

      {loadingCondos ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" },
            gap: 2,
          }}
        >
          {condos.map((c) => (
            <Card key={c.id} sx={{ borderRadius: 2.5 }}>
              <CardActionArea onClick={() => openCondo(c)}>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body1" fontWeight={700} noWrap>
                        {c.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {c.code} · {c.subCity || "—"}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={c.status}
                      color={c.status === "ACTIVE" ? "success" : "error"}
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>
                  <Divider sx={{ my: 1.5 }} />
                  <Stack direction="row" spacing={2}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t("residents")}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {c._count?.users ?? c.residentsCount ?? c.residentCount ?? 0}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t("status")}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {c.status}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}

      {meta.totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
          <Pagination
            page={page}
            count={meta.totalPages}
            onChange={(_, v) => setPage(v)}
            color="primary"
          />
        </Box>
      )}
    </Layout>
  );
}

function resolveField(summary, key) {
  if (!summary) return undefined;
  // Try exact key first (from backend summary shape), then camelCase/nested fallbacks
  const map = {
    totalResidents: summary.residents ?? summary.residentsCount ?? summary.totalResidents,
    active: summary.activeResidents ?? summary.active ?? summary.residentsActive,
    pending: summary.pendingResidents ?? summary.pending ?? summary.residentsPending,
    suspended: summary.suspendedResidents ?? summary.suspended,
    totalPayments: summary.payments ?? summary.paymentsCount ?? summary.totalPayments,
    pendingPayments: summary.pendingPayments ?? summary.paymentsPending,
    totalAmount: summary.totalPaymentsAmount ?? summary.paymentTotal ?? summary.totalAmount,
  };
  return map[key] ?? summary[key];
}

function computeFallbackSummary(list, condo, section) {
  const base = {
    totalResidents: condo._count?.users ?? condo.residentsCount ?? 0,
    active: 0,
    pending: 0,
    suspended: 0,
    totalPayments: 0,
    pendingPayments: 0,
    totalAmount: "0.00",
  };
  if (section === "residents") {
    base.active = list.filter((r) => r.status === "ACTIVE").length;
    base.pending = list.filter((r) => r.status === "PENDING_ACTIVATION").length;
    base.suspended = list.filter((r) => r.status === "SUSPENDED").length;
    base.totalResidents = list.length || base.totalResidents;
  } else if (section === "payments") {
    base.totalPayments = list.length;
    base.pendingPayments = list.filter((p) => p.status === "PENDING").length;
    const sum = list.reduce((a, p) => a + Number(p.amount || 0), 0);
    base.totalAmount = sum.toFixed(2);
  }
  return base;
}