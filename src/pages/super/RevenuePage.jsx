import { useEffect, useState } from "react";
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
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await superApi.revenue();
      setData(res.data || {});
    } catch (err) {
      setError(err.message || "Could not load revenue data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Flexible field mapping (backend may return total / revenue / totalRevenue)
  const total =
    data?.totalRevenue ??
    data?.total ??
    data?.revenue ??
    data?.amount ??
    "0.00";

  const transactions =
    data?.transactions ??
    data?.items ??
    data?.payments ??
    data?.breakdown ??
    [];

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
                {t("platformRevenue")}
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
                  {typeof total === "string" && total.includes("ETB")
                    ? total
                    : formatMoney(total)}
                </Typography>
              )}
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Optional breakdown table */}
      {!loading && Array.isArray(transactions) && transactions.length > 0 && (
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              Revenue breakdown
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Business / Source</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell align="right">Amount</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transactions.map((tx, i) => (
                    <TableRow key={tx.id || i} hover>
                      <TableCell>
                        {tx.businessName || tx.source || tx.title || "—"}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={tx.type || tx.category || "PROMOTION"}
                        />
                      </TableCell>
                      <TableCell>
                        {tx.createdAt || tx.paidAt
                          ? formatDateTime(tx.createdAt || tx.paidAt)
                          : "—"}
                      </TableCell>
                      <TableCell align="right">
                        {formatMoney(tx.amount || tx.price || "0.00")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
    </Layout>
  );
}