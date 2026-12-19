import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Skeleton,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import Layout from "../../components/common/Layout";
import StatCard from "../../components/common/StatCard";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function DashboardPage() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [condosTotalResidents, setCondosTotalResidents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [dashRes, condosRes] = await Promise.all([
        superApi.dashboard(),
        superApi.listCondos({ page: 1, limit: 100 }),
      ]);
      setData(dashRes.data || {});

      const condos = Array.isArray(condosRes.data)
        ? condosRes.data
        : condosRes.data?.data || [];

      const total = condos.reduce(
        (sum, c) =>
          sum +
          Number(c._count?.users ?? c.residentsCount ?? c.residentCount ?? 0),
        0
      );
      setCondosTotalResidents(total);
    } catch (err) {
      setError(err.message || t("errorLoading"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const condosCount =
    data?.condosCount ?? data?.condominiums ?? data?.condos ?? 0;

  const residentsCount =
    condosTotalResidents !== null
      ? condosTotalResidents
      : data?.residentsCount ?? data?.totalResidents ?? data?.residents ?? 0;

  const pendingCount =
    data?.pendingCount ??
    data?.openPayments ??
    data?.pendingPayments ??
    data?.pending ??
    0;

  const revenue =
    data?.platformRevenue ?? data?.revenue ?? data?.totalRevenue ?? "0.00";

  const openClaims =
    data?.openClaims ?? data?.claims ?? data?.iddirClaims ?? null;

  return (
    <Layout
      title={t("dashboard")}
      subtitle={t("tagline")}
      counts={{
        pendingPayments: data?.pendingPayments ?? pendingCount,
        pendingPromotions: data?.pendingPromotions ?? 0,
      }}
    >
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
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={load}>
              {t("retry")}
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* 4 top stat cards spanning evenly */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" },
          gap: 2,
        }}
      >
        <StatCard label={t("condosCount")} value={condosCount} loading={loading} />
        <StatCard
          label={t("residentsCount")}
          value={Number(residentsCount).toLocaleString()}
          loading={loading}
        />
        <StatCard label={t("pendingCount")} value={pendingCount} loading={loading} />
        <StatCard
          label={t("platformRevenuePromotions")}
          value={
            typeof revenue === "string" && revenue.includes("ETB")
              ? revenue
              : formatMoney(revenue)
          }
          loading={loading}
        />
      </Box>

      {/* Open claims card */}
      <Card sx={{ mt: 2.5, borderRadius: 2.5 }}>
        <CardContent sx={{ py: 2.2, px: 2.5 }}>
          <Typography variant="body2" fontWeight={700} sx={{ mb: 0.6 }}>
            {t("openClaims")}
          </Typography>
          {loading ? (
            <Skeleton variant="text" width={60} />
          ) : openClaims === null || openClaims === undefined ? (
            <Typography variant="body2" color="text.secondary">
              —
            </Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {openClaims}
            </Typography>
          )}
        </CardContent>
      </Card>
    </Layout>
  );
}