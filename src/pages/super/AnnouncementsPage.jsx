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
  Snackbar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  TextField,
  MenuItem,
  Chip,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import Layout from "../../components/common/Layout";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";

const TYPES = ["GENERAL", "EMERGENCY", "MOURNING", "CELEBRATION", "MAINTENANCE"];

export default function AnnouncementsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [condos, setCondos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snack, setSnack] = useState({ open: false, msg: "", severity: "success" });

  const notify = (msg, severity = "success") =>
    setSnack({ open: true, msg, severity });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [annRes, condoRes] = await Promise.all([
        superApi.listSuperAnnouncements({ page: 1, limit: 100 }).catch(() =>
          superApi.listAnnouncements({ page: 1, limit: 100 })
        ),
        superApi.listCondos({ page: 1, limit: 100 }).catch(() => ({ data: [] })),
      ]);

      const list = Array.isArray(annRes.data)
        ? annRes.data
        : annRes.data?.data || [];
      setItems(list);

      const clist = Array.isArray(condoRes.data)
        ? condoRes.data
        : condoRes.data?.data || [];
      setCondos(clist);
    } catch (err) {
      setError(err.message || "Could not load announcements.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await superApi.deleteSuperAnnouncement(deleteTarget.id);
      notify("Announcement deleted.");
      setDeleteTarget(null);
      load();
    } catch (err) {
      notify(err.message || "Delete failed.", "error");
    }
  }

  return (
    <Layout title={t("announcements")} subtitle={t("tagline")}>
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="subtitle2" fontWeight={700}>
              {t("announcements")}
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              New announcement
            </Button>
          </Box>

          <Alert severity="info" sx={{ mb: 2 }}>
            Prototype note: platform-wide announcements are stored under the
            first active condominium (Phase 2 will add a dedicated platform
            announcements table). To target a specific condominium, select it in
            the form.
          </Alert>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Scope</TableCell>
                  <TableCell>Pinned</TableCell>
                  <TableCell>Published</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={24} />
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No announcements yet.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((a) => (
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
                        <Chip size="small" label={a.type || "GENERAL"} />
                      </TableCell>
                      <TableCell>
                        {a.condoId ? (
                          <Chip
                            size="small"
                            label={a.condo?.name || "Condo"}
                            color="info"
                          />
                        ) : (
                          <Chip size="small" label="All system" color="primary" />
                        )}
                      </TableCell>
                      <TableCell>{a.isPinned ? "Yes" : "No"}</TableCell>
                      <TableCell>
                        {formatDateTime(a.publishedAt || a.createdAt)}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setEditing(a);
                                setFormOpen(true);
                              }}
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setDeleteTarget(a)}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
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

      <AnnouncementFormDialog
        open={formOpen}
        editing={editing}
        condos={condos}
        onClose={() => setFormOpen(false)}
        onSaved={(msg) => {
          setFormOpen(false);
          notify(msg || "Saved.");
          load();
        }}
        onError={(msg) => notify(msg, "error")}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete announcement</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.title || deleteTarget?.titleEn}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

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

function AnnouncementFormDialog({ open, editing, condos, onClose, onSaved, onError }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    title: "",
    body: "",
    type: "GENERAL",
    originalLang: "EN",
    isPinned: false,
    condoId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title || editing.titleEn || "",
        body: editing.body || editing.bodyEn || "",
        type: editing.type || "GENERAL",
        originalLang: editing.originalLang || "EN",
        isPinned: !!editing.isPinned,
        condoId: editing.condoId || "",
      });
    } else {
      setForm({
        title: "",
        body: "",
        type: "GENERAL",
        originalLang: "EN",
        isPinned: false,
        condoId: "",
      });
    }
  }, [editing, open]);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        type: form.type,
        originalLang: form.originalLang,
        isPinned: form.isPinned,
        ...(form.condoId ? { condoId: form.condoId } : {}),
      };
      if (editing) {
        await superApi.updateSuperAnnouncement(editing.id, payload);
        onSaved("Announcement updated.");
      } else {
        await superApi.createSuperAnnouncement(payload);
        onSaved("Announcement created.");
      }
    } catch (err) {
      onError(err.message || "Could not save announcement.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {editing ? "Edit announcement" : "New announcement"}
      </DialogTitle>
      <DialogContent>
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
          <Stack spacing={2}>
            <TextField
              label={t("titleEn")}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              required
              fullWidth
            />
            <TextField
              label={t("description")}
              value={form.body}
              onChange={(e) => set("body", e.target.value)}
              required
              multiline
              minRows={3}
              fullWidth
            />
            <Stack direction="row" spacing={2}>
              <TextField
                select
                label="Type"
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
                fullWidth
              >
                {TYPES.map((tp) => (
                  <MenuItem key={tp} value={tp}>
                    {tp}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Language"
                value={form.originalLang}
                onChange={(e) => set("originalLang", e.target.value)}
                fullWidth
              >
                <MenuItem value="EN">EN</MenuItem>
                <MenuItem value="AM">አማ</MenuItem>
                <MenuItem value="OM">OM</MenuItem>
              </TextField>
            </Stack>
            <TextField
              select
              label="Target"
              value={form.condoId}
              onChange={(e) => set("condoId", e.target.value)}
              fullWidth
              helperText="Leave 'Platform-wide' to store under first active condo (prototype)"
            >
              <MenuItem value="">Platform-wide (first active condo)</MenuItem>
              {condos.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Pinned"
              value={form.isPinned ? "yes" : "no"}
              onChange={(e) => set("isPinned", e.target.value === "yes")}
              fullWidth
            >
              <MenuItem value="no">No</MenuItem>
              <MenuItem value="yes">Yes</MenuItem>
            </TextField>
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
              <Button onClick={onClose} disabled={submitting}>
                {t("cancel")}
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? t("loading") : "Save"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
}