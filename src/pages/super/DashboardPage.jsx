import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Skeleton,
  Fade,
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
  const [condosCount, setCondosCount] = useState(0);
  const [condosTotalResidents, setCondosTotalResidents] = useState(0);
  const [revenueValue, setRevenueValue] = useState("0.00");
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [dashRes, condosRes, revRes, promosRes] = await Promise.all([
        superApi.dashboard().catch(() => ({ data: {} })),
        superApi.listCondos({ page: 1, limit: 100 }).catch(() => ({ data: {} })),
        superApi.revenue().catch(() => ({ data: {} })),
        superApi
          .listPromotions({ page: 1, limit: 100, status: "APPROVED" })
          .catch(() => ({ data: [] })),
      ]);

      const dash = dashRes.data || {};
      setData(dash);

      // --- Condominiums count ---
      const condosList = Array.isArray(condosRes.data)
        ? condosRes.data
        : condosRes.data?.data || [];
      const metaTotal = condosRes.data?.meta?.total;
      const computedCondos =
        typeof metaTotal === "number" && metaTotal > 0
          ? metaTotal
          : condosList.length;
      setCondosCount(
        computedCondos ||
          dash.condosCount ||
          dash.condominiums ||
          dash.condos ||
          0
      );

      // --- Residents count ---
      const totalResidents = condosList.reduce(
        (sum, c) =>
          sum +
          Number(c._count?.users ?? c.residentsCount ?? c.residentCount ?? 0),
        0
      );
      setCondosTotalResidents(
        totalResidents ||
          dash.residentsCount ||
          dash.totalResidents ||
          dash.residents ||
          0
      );

      // --- Pending payments count ---
      setPendingCount(
        dash.pendingPayments ??
          dash.openPayments ??
          dash.pendingCount ??
          dash.pending ??
          0
      );

      // --- Platform Revenue (paid promotions only) ---
      const promos = Array.isArray(promosRes.data)
        ? promosRes.data
        : promosRes.data?.data || [];
      const paidPromos = promos.filter(
        (p) => (p.paymentStatus || "").toUpperCase() === "PAID"
      );
      const computedRevenue = paidPromos.reduce(
        (acc, p) => acc + Number(p.price || p.amount || 0),
        0
      );

      const revData = revRes.data || {};
      const backendRev =
        revData.promotionRevenue ??
        revData.platformRevenue ??
        revData.totalPromotionRevenue ??
        revData.totalRevenue ??
        revData.revenue;

      const finalRev =
        backendRev !== undefined && Number(backendRev) > 0
          ? backendRev
          : computedRevenue;
      setRevenueValue(finalRev);
    } catch (err) {
      setError(err.message || t("errorLoading"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const openClaims =
    data?.openClaims ?? data?.claims ?? data?.iddirClaims ?? null;

  return (
    <Layout
      title={t("dashboard")}
      subtitle={t("tagline")}
      counts={{
        pendingPayments: pendingCount,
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

      <Fade in timeout={400}>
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
            value={Number(condosTotalResidents).toLocaleString()}
            loading={loading}
          />
          <StatCard label={t("pendingCount")} value={pendingCount} loading={loading} />
          <StatCard
            label={t("platformRevenuePromotions")}
            value={formatMoney(revenueValue)}
            loading={loading}
          />
        </Box>
      </Fade>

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