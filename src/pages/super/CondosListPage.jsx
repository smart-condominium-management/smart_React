import { useEffect, useMemo, useState } from "react";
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
  TextField,
  MenuItem,
  Typography,
  Alert,
  Snackbar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Chip,
  Tooltip,
  InputAdornment,
  Pagination,
  CircularProgress,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import Layout from "../../components/common/Layout";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";

const LIMIT = 10;

export default function CondosListPage() {
  const { t } = useLanguage();

  const [condos, setCondos] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: LIMIT, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createdCondo, setCreatedCondo] = useState(null);

  // Assign admin modal
  const [assignTarget, setAssignTarget] = useState(null);

  // Snackbar
  const [snack, setSnack] = useState({ open: false, msg: "", severity: "success" });

  const notify = (msg, severity = "success") =>
    setSnack({ open: true, msg, severity });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: LIMIT };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;

      const res = await superApi.listCondos(params);
      // Handle either { data: [...], meta: {...} } or plain array
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      const m = res.data?.meta || {
        page,
        limit: LIMIT,
        total: list.length,
        totalPages: 1,
      };
      setCondos(list);
      setMeta(m);
    } catch (err) {
      setError(err.message || "Could not load condominiums.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  // Debounced search
  useEffect(() => {
    const id = setTimeout(() => {
      setPage(1);
      load();
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function handleToggleStatus(condo) {
    const next = condo.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await superApi.setCondoStatus(condo.id, next);
      notify(`Condominium set to ${next}.`);
      load();
    } catch (err) {
      notify(err.message || "Status update failed.", "error");
    }
  }

  function copyCode(code) {
    navigator.clipboard?.writeText(code);
    notify(`Code ${code} copied.`);
  }

  const columns = useMemo(
    () => ["Name", "Code", "Sub-city", "Residents", "Status", "Actions"],
    []
  );

  return (
    <Layout
      title={t("condos")}
      subtitle={t("tagline")}
      counts={{}}
    >
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1.5,
              alignItems: "center",
              mb: 2,
            }}
          >
            <TextField
              placeholder="Search by name or code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ flex: 1, minWidth: 240 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              sx={{ width: 170 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="ACTIVE">Active</MenuItem>
              <MenuItem value="SUSPENDED">Suspended</MenuItem>
            </TextField>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateOpen(true)}
            >
              New Condominium
            </Button>
          </Box>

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
                ) : condos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No condominiums found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  condos.map((c) => (
                    <TableRow key={c.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {c.name}
                        </Typography>
                        {c.address && (
                          <Typography variant="caption" color="text.secondary">
                            {c.address}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Chip
                            size="small"
                            label={c.code}
                            sx={{
                              fontFamily: "monospace",
                              fontWeight: 700,
                              bgcolor: "action.hover",
                            }}
                          />
                          <Tooltip title="Copy code">
                            <IconButton
                              size="small"
                              onClick={() => copyCode(c.code)}
                            >
                              <ContentCopyIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                      <TableCell>{c.subCity || "—"}</TableCell>
                      <TableCell>
                        {c._count?.users ?? c.residentsCount ?? c.residentCount ?? "—"}
                      </TableCell>
                      <TableCell>
                        <StatusChip status={c.status} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<PersonAddAlt1Icon />}
                            onClick={() => setAssignTarget(c)}
                          >
                            Admin
                          </Button>
                          <Button
                            size="small"
                            color={
                              c.status === "ACTIVE" ? "error" : "success"
                            }
                            variant="text"
                            onClick={() => handleToggleStatus(c)}
                          >
                            {c.status === "ACTIVE" ? "Suspend" : "Activate"}
                          </Button>
                        </Stack>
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

      {/* Create modal */}
      <CreateCondoDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(c) => {
          setCreateOpen(false);
          setCreatedCondo(c);
          load();
        }}
      />

      {/* Generated code banner */}
      <Dialog
        open={Boolean(createdCondo)}
        onClose={() => setCreatedCondo(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Condominium registered</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            Share this code with the committee so residents can register:
          </Typography>
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: "action.hover",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography
              variant="h6"
              sx={{ fontFamily: "monospace", fontWeight: 800 }}
            >
              {createdCondo?.code}
            </Typography>
            <IconButton onClick={() => copyCode(createdCondo?.code)}>
              <ContentCopyIcon />
            </IconButton>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreatedCondo(null)}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* Assign admin modal */}
      <AssignAdminDialog
        condo={assignTarget}
        onClose={() => setAssignTarget(null)}
        onAssigned={(msg) => {
          setAssignTarget(null);
          notify(msg || "Admin assigned.");
          load();
        }}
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

/* ---------- Create Condominium Modal ---------- */

function CreateCondoDialog({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: "",
    city: "Addis Ababa",
    subCity: "",
    woreda: "",
    kebele: "",
    address: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        city: form.city.trim(),
        subCity: form.subCity.trim(),
        woreda: form.woreda.trim(),
        kebele: form.kebele.trim(),
        address: form.address.trim(),
        treasury: {
          bankName: form.bankName.trim(),
          accountNumber: form.accountNumber.trim(),
          accountName: form.accountName.trim(),
        },
      };
      const res = await superApi.createCondo(payload);
      const created = res.data?.condo || res.data;
      onCreated(created);
    } catch (err) {
      setError(err.message || "Could not create condominium.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Register Condominium</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
          <Stack spacing={2}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
              fullWidth
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="City"
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="Sub-city"
                value={form.subCity}
                onChange={(e) => set("subCity", e.target.value)}
                required
                fullWidth
              />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Woreda"
                value={form.woreda}
                onChange={(e) => set("woreda", e.target.value)}
                fullWidth
              />
              <TextField
                label="Kebele"
                value={form.kebele}
                onChange={(e) => set("kebele", e.target.value)}
                fullWidth
              />
            </Stack>
            <TextField
              label="Address"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              fullWidth
            />

            <Typography variant="subtitle2" sx={{ pt: 1 }}>
              Treasury account
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Bank name"
                value={form.bankName}
                onChange={(e) => set("bankName", e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="Account number"
                value={form.accountNumber}
                onChange={(e) => set("accountNumber", e.target.value)}
                required
                fullWidth
              />
            </Stack>
            <TextField
              label="Account name"
              value={form.accountName}
              onChange={(e) => set("accountName", e.target.value)}
              required
              fullWidth
            />

            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, pt: 1 }}>
              <Button onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? "Creating…" : "Register"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Assign Admin Modal ---------- */

function AssignAdminDialog({ condo, onClose, onAssigned }) {
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (condo) {
      setPhone("");
      setFullName("");
      setError("");
    }
  }, [condo]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await superApi.assignAdmin(condo.id, {
        phoneNumber: phone.trim(),
        fullName: fullName.trim() || undefined,
      });
      onAssigned(`Admin assigned to ${condo.name}.`);
    } catch (err) {
      setError(err.message || "Could not assign admin.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(condo)} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Assign Condo Admin</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          For <strong>{condo?.name}</strong> ({condo?.code})
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Admin phone number"
              placeholder="+251911000010"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Full name (optional for new user)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              fullWidth
            />
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
              <Button onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? "Assigning…" : "Assign"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
}