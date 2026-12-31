import { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
  Snackbar,
  Chip,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  IconButton,
  Tooltip,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircle";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import Layout from "../../components/common/Layout";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDate } from "../../utils/format";

function isPubliclyVisible(p) {
  const approved = (p.status || "").toUpperCase() === "APPROVED";
  const paid = (p.paymentStatus || "").toUpperCase() === "PAID";
  const notExpired = p.expiresAt ? new Date(p.expiresAt) > new Date() : true;
  return approved && paid && notExpired;
}

export default function PromotionsPage() {
  const { t } = useLanguage();

  const TABS = [
    { value: "PENDING_REVIEW", label: t("pendingReview") },
    { value: "APPROVED", label: t("approved") },
    { value: "REJECTED", label: t("rejected") },
    { value: "", label: t("all") },
  ];

  const [tab, setTab] = useState("PENDING_REVIEW");
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingCount, setPendingCount] = useState(0);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [snack, setSnack] = useState({ open: false, msg: "", severity: "success" });

  const notify = (msg, severity = "success") =>
    setSnack({ open: true, msg, severity });

  const extractList = (res) =>
    Array.isArray(res.data) ? res.data : res.data?.data || [];

  const refreshPendingCount = useCallback(async () => {
    try {
      const res = await superApi.listPromotions({
        page: 1,
        limit: 100,
        status: "PENDING_REVIEW",
      });
      setPendingCount(extractList(res).length);
    } catch {
      // ignore
    }
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const params = { page: 1, limit: 100 };
      if (tab) params.status = tab;
      const res = await superApi.listPromotions(params);
      setPromos(extractList(res));
      refreshPendingCount();
    } catch (err) {
      setError(err.message || "Could not load promotions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function handleReview(id, decision, rejectionReason) {
    try {
      await superApi.reviewPromotion(id, {
        decision,
        ...(rejectionReason ? { rejectionReason } : {}),
      });
      notify(
        decision === "APPROVE"
          ? t("promotionApprovedMsg")
          : t("promotionRejectedMsg")
      );
      setReviewTarget(null);
      await load();
      window.dispatchEvent(new CustomEvent("platform-activity:refresh"));
    } catch (err) {
      notify(err.message || t("reviewFailed"), "error");
    }
  }

  async function handleMarkPaid(promo) {
    const id = promo.id || promo;
    try {
      await superApi.markPromotionPaid(id);
      notify(t("promotionMarkedPaidMsg"));
      await load();
      window.dispatchEvent(new CustomEvent("platform-activity:refresh"));
    } catch (err) {
      notify(err.message || t("couldNotMarkPaid"), "error");
    }
  }

  async function handleApproveAndMarkPaid(promo) {
    try {
      await superApi.reviewPromotion(promo.id, { decision: "APPROVE" });
      await superApi.markPromotionPaid(promo.id);
      notify("Promotion approved, marked paid, and now public.");
      setReviewTarget(null);
      await load();
      window.dispatchEvent(new CustomEvent("platform-activity:refresh"));
    } catch (err) {
      notify(err.message || "Approve & mark paid failed.", "error");
    }
  }

  const columns = [
    t("business"),
    t("titleEn"),
    t("category"),
    t("price"),
    t("payment"),
    t("expires"),
    t("status"),
    t("actions"),
  ];

  return (
    <Layout title={t("promotions")} subtitle={t("tagline")}>
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}
          >
            {TABS.map((tb) => (
              <Tab
                key={tb.value}
                value={tb.value}
                label={
                  tb.value === "PENDING_REVIEW" && pendingCount > 0
                    ? `${tb.label} (${pendingCount})`
                    : tb.label
                }
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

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
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                ) : promos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        {t("noPromotionsTab")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  promos.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {p.businessName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {p.contactPerson || p.contactPhone || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography variant="body2" noWrap>
                          {p.titleEn || p.title || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={p.category || "OTHER"} />
                      </TableCell>
                      <TableCell>{formatMoney(p.price)}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={p.paymentStatus || "UNPAID"}
                          color={
                            p.paymentStatus === "PAID" ? "success" : "warning"
                          }
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell>{formatDate(p.expiresAt)}</TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5}>
                          <StatusChip status={p.status} />
                          {isPubliclyVisible(p) && (
                            <Chip
                              size="small"
                              label="PUBLIC"
                              color="success"
                              sx={{
                                fontWeight: 700,
                                bgcolor: "success.main",
                                color: "#FFFFFF",
                              }}
                            />
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title={t("viewDetails")}>
                            <IconButton
                              size="small"
                              onClick={() => setDetailTarget(p)}
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {p.status === "PENDING_REVIEW" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => setReviewTarget(p)}
                            >
                              {t("review")}
                            </Button>
                          )}
                          {p.paymentStatus !== "PAID" && (
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<PaymentsOutlinedIcon />}
                              onClick={() => handleMarkPaid(p)}
                            >
                              {t("markPaid")}
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <ReviewDialog
        promo={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onApprove={(id) => handleReview(id, "APPROVE")}
        onReject={(id, reason) => handleReview(id, "REJECT", reason)}
        onApproveAndMarkPaid={(p) => handleApproveAndMarkPaid(p)}
      />

      <DetailDialog
        promo={detailTarget}
        onClose={() => setDetailTarget(null)}
      />

      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack({ ...snack, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snack.severity}
          onClose={() => setSnack({ ...snack, open: false })}
          variant="filled"
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </Layout>
  );
}

/* ---------- Review Dialog ---------- */

function ReviewDialog({ promo, onClose, onApprove, onReject, onApproveAndMarkPaid }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (promo) {
      setReason("");
      setShowReject(false);
      setBusy(false);
    }
  }, [promo]);

  return (
    <Dialog open={Boolean(promo)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t("reviewPromotion")}</DialogTitle>
      <DialogContent>
        {promo && (
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("business")}
              </Typography>
              <Typography variant="body1" fontWeight={700}>
                {promo.businessName}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("titleEn")}
              </Typography>
              <Typography variant="body2">
                {promo.titleEn || promo.title || "—"}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t("description")}
              </Typography>
              <Typography variant="body2">
                {promo.descriptionEn || promo.description || "—"}
              </Typography>
            </Box>
            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  {t("category")}
                </Typography>
                <Typography variant="body2">{promo.category}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  {t("price")}
                </Typography>
                <Typography variant="body2">
                  {formatMoney(promo.price)}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  {t("expires")}
                </Typography>
                <Typography variant="body2">
                  {formatDate(promo.expiresAt)}
                </Typography>
              </Box>
            </Stack>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Payment status
              </Typography>
              <Typography variant="body2">
                {promo.paymentStatus || "UNPAID"}
              </Typography>
            </Box>

            {showReject && (
              <TextField
                label={t("rejectionReason")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                multiline
                minRows={2}
                fullWidth
                autoFocus
              />
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>{t("cancel")}</Button>
        {!showReject ? (
          <>
            <Button
              color="error"
              variant="outlined"
              startIcon={<CancelOutlinedIcon />}
              onClick={() => setShowReject(true)}
            >
              {t("reject")}
            </Button>
            <Button
              color="success"
              variant="contained"
              startIcon={<CheckCircleOutlineIcon />}
              disabled={busy}
              onClick={() => onApprove(promo.id)}
            >
              {t("approveAndPublish")}
            </Button>
            <Button
              color="primary"
              variant="contained"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onApproveAndMarkPaid(promo);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Approve & Mark Paid
            </Button>
          </>
        ) : (
          <Button
            color="error"
            variant="contained"
            disabled={!reason.trim()}
            onClick={() => onReject(promo.id, reason.trim())}
          >
            {t("confirmRejection")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

/* ---------- Detail Dialog ---------- */

function DetailDialog({ promo, onClose }) {
  const { t } = useLanguage();

  return (
    <Dialog open={Boolean(promo)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t("promotionDetails")}</DialogTitle>
      <DialogContent>
        {promo && (
          <Stack spacing={1.2} sx={{ mt: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              {promo.businessName}
            </Typography>
            <Typography variant="body2">
              <strong>EN:</strong> {promo.titleEn || "—"}
            </Typography>
            {promo.titleAm && (
              <Typography variant="body2">
                <strong>አማ:</strong> {promo.titleAm}
              </Typography>
            )}
            {promo.titleOm && (
              <Typography variant="body2">
                <strong>OM:</strong> {promo.titleOm}
              </Typography>
            )}
            <Typography variant="body2" sx={{ mt: 1 }}>
              {promo.descriptionEn || promo.description || "—"}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }} flexWrap="wrap">
              <Chip
                size="small"
                label={`${t("scope")}: ${promo.scope || "PLATFORM"}`}
              />
              <Chip
                size="small"
                label={`${t("category")}: ${promo.category}`}
              />
              <Chip
                size="small"
                label={`${t("price")}: ${formatMoney(promo.price)}`}
              />
              <Chip
                size="small"
                label={`Payment: ${promo.paymentStatus || "UNPAID"}`}
                color={promo.paymentStatus === "PAID" ? "success" : "warning"}
              />
            </Stack>

            <Typography variant="body2" sx={{ mt: 1 }}>
              <strong>Public visibility:</strong>{" "}
              {isPubliclyVisible(promo)
                ? "Visible on public page"
                : "Hidden (needs APPROVED + PAID + not expired)"}
            </Typography>

            <Box
              sx={{
                mt: 2,
                p: 2,
                borderRadius: 2,
                bgcolor: "action.hover",
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Public preview (what visitors see):
              </Typography>
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{ mt: 0.5 }}
              >
                {promo.businessName}
              </Typography>
              <Typography variant="body2">
                {promo.titleEn || promo.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {promo.descriptionEn || promo.description}
              </Typography>
              <Chip size="small" label={promo.category} sx={{ mt: 1 }} />
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t("close")}</Button>
      </DialogActions>
    </Dialog>
  );
}