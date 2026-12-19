import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Alert,
  Skeleton,
  Stack,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import Layout from "../../components/common/Layout";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function RevenuePage() {
  const { t } = useLanguage();
  const [revData, setRevData] = useState(null);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [revRes, promoRes] = await Promise.all([
        superApi.revenue(),
        superApi.listPromotions({ page: 1, limit: 100, status: "APPROVED" }),
      ]);
      setRevData(revRes.data || {});
      const list = Array.isArray(promoRes.data)
        ? promoRes.data
        : promoRes.data?.data || [];
      setPromos(list);
    } catch (err) {
      setError(err.message || t("errorLoading"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const paidPromotions = useMemo(
    () => promos.filter((p) => (p.paymentStatus || "").toUpperCase() === "PAID"),
    [promos]
  );

  const computedTotal = useMemo(() => {
    const sum = paidPromotions.reduce(
      (acc, p) => acc + Number(p.price || p.amount || 0),
      0
    );
    return sum.toFixed(2);
  }, [paidPromotions]);

  const total =
    revData?.promotionRevenue ??
    revData?.totalPromotionRevenue ??
    revData?.totalRevenue ??
    revData?.revenue ??
    computedTotal;

  const paidCount = revData?.paidPromotions ?? paidPromotions.length ?? 0;
  const residentTotal = revData?.totalResidentPayments ?? null;
  const residentCount = revData?.residentPaymentCount ?? null;

  return (
    <Layout title={t("revenue")} subtitle={t("tagline")}>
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

      {/* Hero total card */}
      <Card sx={{ borderRadius: 2.5, mb: 2.5 }}>
        <CardContent sx={{ py: 3, px: 3 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2.5,
                bgcolor: "rgba(224,168,46,0.16)",
                color: "primary.main",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AccountBalanceWalletOutlinedIcon fontSize="large" />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("platformRevenuePromotions")}
              </Typography>
              {loading ? (
                <Skeleton variant="text" width={180} height={44} />
              ) : (
                <Typography
                  sx={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: "primary.main",
                    lineHeight: 1.1,
                  }}
                >
                  {formatMoney(total)}
                </Typography>
              )}
            </Box>

            <Box sx={{ ml: "auto", textAlign: "right" }}>
              <Typography variant="caption" color="text.secondary">
                {t("paidPromotions")}
              </Typography>
              <Typography
                sx={{ fontSize: 22, fontWeight: 800, color: "text.primary" }}
              >
                {paidCount}
              </Typography>
            </Box>
          </Stack>

          {residentTotal !== null && (
            <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
              <Typography variant="caption" color="text.secondary">
                {t("residentPaymentsNote")}:{" "}
                <strong>{formatMoney(residentTotal)}</strong>
                {residentCount !== null &&
                  ` · ${residentCount} ${t("payments")}`}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Paid promotions breakdown */}
      {!loading && paidPromotions.length > 0 && (
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              {t("paidPromotionsBreakdown")}
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t("business")}</TableCell>
                    <TableCell>{t("promotions")}</TableCell>
                    <TableCell>{t("category")}</TableCell>
                    <TableCell>{t("expires")}</TableCell>
                    <TableCell align="right">{t("amount")}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paidPromotions.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {p.businessName || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell>{p.titleEn || p.title || "—"}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={
                            p.category
                              ? t(String(p.category).toLowerCase())
                              : "—"
                          }
                        />
                      </TableCell>
                      <TableCell>{formatDateTime(p.expiresAt)}</TableCell>
                      <TableCell align="right">
                        {formatMoney(p.price || p.amount || "0.00")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
        {t("revenueInfoNote")}
      </Alert>
    </Layout>
  );
}