import { useEffect, useState } from "react";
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
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import Layout from "../../components/common/Layout";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDate } from "../../utils/format";

const TABS = [
  { value: "PENDING_REVIEW", label: "Pending Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "", label: "All" },
];

export default function PromotionsPage() {
  const { t } = useLanguage();

  const [tab, setTab] = useState("PENDING_REVIEW");
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [counts, setCounts] = useState({ pendingPromotions: 1 });

  const [reviewTarget, setReviewTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [snack, setSnack] = useState({ open: false, msg: "", severity: "success" });

  const notify = (msg, severity = "success") =>
    setSnack({ open: true, msg, severity });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const params = tab ? { status: tab } : {};
      const res = await superApi.listPromotions(params);
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setPromos(list);

      // Count pending from list if tab is All, otherwise keep previous
      if (!tab) {
        const pending = list.filter((p) => p.status === "PENDING_REVIEW").length;
        setCounts({ pendingPromotions: pending });
      }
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
          ? "Promotion approved and published."
          : "Promotion rejected."
      );
      setReviewTarget(null);
      load();
    } catch (err) {
      notify(err.message || "Review failed.", "error");
    }
  }

  async function handleMarkPaid(promo) {
    try {
      await superApi.markPromotionPaid(promo.id);
      notify("Promotion marked as paid.");
      load();
    } catch (err) {
      notify(err.message || "Could not mark as paid.", "error");
    }
  }

  return (
    <Layout
      title={t("promotions")}
      subtitle={t("tagline")}
      counts={counts}
    >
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
                  tb.value === "PENDING_REVIEW" &&
                  counts.pendingPromotions > 0
                    ? `${tb.label} (${counts.pendingPromotions})`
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
                  <TableCell>Business</TableCell>
                  <TableCell>Title (EN)</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Payment</TableCell>
                  <TableCell>Expires</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                ) : promos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No promotions in this tab.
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
                        <StatusChip status={p.status} />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="View details">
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
                              Review
                            </Button>
                          )}
                          {p.paymentStatus !== "PAID" && (
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<PaymentsOutlinedIcon />}
                              onClick={() => handleMarkPaid(p)}
                            >
                              Mark paid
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

      {/* Review Dialog */}
      <ReviewDialog
        promo={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onApprove={(id) => handleReview(id, "APPROVE")}
        onReject={(id, reason) => handleReview(id, "REJECT", reason)}
      />

      {/* Detail Dialog */}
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

function ReviewDialog({ promo, onClose, onApprove, onReject }) {
  const [reason, setReason] = useState("");
  const [showReject, setShowReject] = useState(false);

  useEffect(() => {
    if (promo) {
      setReason("");
      setShowReject(false);
    }
  }, [promo]);

  return (
    <Dialog open={Boolean(promo)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Review Promotion</DialogTitle>
      <DialogContent>
        {promo && (
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Business
              </Typography>
              <Typography variant="body1" fontWeight={700}>
                {promo.businessName}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Title (EN)
              </Typography>
              <Typography variant="body2">
                {promo.titleEn || promo.title || "—"}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Description
              </Typography>
              <Typography variant="body2">
                {promo.descriptionEn || promo.description || "—"}
              </Typography>
            </Box>
            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Category
                </Typography>
                <Typography variant="body2">{promo.category}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Price
                </Typography>
                <Typography variant="body2">
                  {formatMoney(promo.price)}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Expires
                </Typography>
                <Typography variant="body2">
                  {formatDate(promo.expiresAt)}
                </Typography>
              </Box>
            </Stack>

            {showReject && (
              <TextField
                label="Rejection reason (required)"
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
        <Button onClick={onClose}>Cancel</Button>
        {!showReject ? (
          <>
            <Button
              color="error"
              variant="outlined"
              startIcon={<CancelOutlinedIcon />}
              onClick={() => setShowReject(true)}
            >
              Reject
            </Button>
            <Button
              color="success"
              variant="contained"
              startIcon={<CheckCircleOutlineIcon />}
              onClick={() => onApprove(promo.id)}
            >
              Approve & Publish
            </Button>
          </>
        ) : (
          <Button
            color="error"
            variant="contained"
            disabled={!reason.trim()}
            onClick={() => onReject(promo.id, reason.trim())}
          >
            Confirm rejection
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

/* ---------- Detail Dialog ---------- */

function DetailDialog({ promo, onClose }) {
  return (
    <Dialog open={Boolean(promo)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Promotion Details</DialogTitle>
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
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Chip size="small" label={`Scope: ${promo.scope || "PLATFORM"}`} />
              <Chip size="small" label={`Category: ${promo.category}`} />
              <Chip size="small" label={`Price: ${formatMoney(promo.price)}`} />
            </Stack>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}