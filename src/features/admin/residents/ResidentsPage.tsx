import ClearIcon from '@mui/icons-material/Clear';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { useLanguage } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  getErrorMessageKey,
  queryKeys,
  type AdminResidentItem,
  type ResetResidentPasswordResponse,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { ROLES, type Role, type UserStatus } from '../../../shared/enums';
import { formatDateTime, formatPhone } from '../../../shared/format';
import {
  ConfirmDialog,
  DataTable,
  NotAvailable,
  PageHeader,
  StatusChip,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { RejectResidentDialog } from './RejectResidentDialog';
import { ResidentDetailPanel } from './ResidentDetailPanel';
import {
  ACTIVE_STATUS,
  formatResidentUnit,
  PENDING_ACTIVATION_STATUS,
  SUSPENDED_STATUS,
  usePendingResidentsTabCount,
  useResetResidentPasswordMutation,
  useResidentsQuery,
  useSuspendResidentMutation,
  useVerifyResidentMutation,
} from './residentsQuery';

const RESIDENT_ROLE: Role = ROLES[0];

const EMPTY_MESSAGE_KEYS: Record<UserStatus, { titleKey: string; descriptionKey: string }> = {
  PENDING_ACTIVATION: {
    titleKey: 'pages.residents.emptyPendingTitle',
    descriptionKey: 'pages.residents.emptyPendingDescription',
  },
  ACTIVE: {
    titleKey: 'pages.residents.emptyActiveTitle',
    descriptionKey: 'pages.residents.emptyActiveDescription',
  },
  SUSPENDED: {
    titleKey: 'pages.residents.emptySuspendedTitle',
    descriptionKey: 'pages.residents.emptySuspendedDescription',
  },
};

export function ResidentsPage() {
  const { t, translateEnum } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [statusTab, setStatusTab] = useState<UserStatus>(PENDING_ACTIVATION_STATUS);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<AdminResidentItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminResidentItem | null>(null);
  const [rejectError, setRejectError] = useState<ApiError | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminResidentItem | null>(null);
  const [resetConfirmTarget, setResetConfirmTarget] = useState<AdminResidentItem | null>(null);
  const [tempPasswordResult, setTempPasswordResult] =
    useState<ResetResidentPasswordResponse | null>(null);
  const [copiedTempPassword, setCopiedTempPassword] = useState(false);

  const canListResidents = isCapabilityEnabled('residentsList');
  const residentsQuery = useResidentsQuery(statusTab, page);
  const pendingCountQuery = usePendingResidentsTabCount();
  const verifyMutation = useVerifyResidentMutation();
  const suspendMutation = useSuspendResidentMutation();
  const resetPasswordMutation = useResetResidentPasswordMutation();

  const clearTempPasswordResult = () => {
    setTempPasswordResult(null);
    setCopiedTempPassword(false);
  };

  useEffect(() => {
    return () => {
      setTempPasswordResult(null);
    };
  }, []);

  // Only show count on Pending tab, strictly from meta.total (Active/Suspended meta.total includes non-residents).
  const pendingTotal =
    statusTab === PENDING_ACTIVATION_STATUS
      ? (residentsQuery.data?.meta?.total ?? pendingCountQuery.data)
      : pendingCountQuery.data;

  const residentRows = useMemo(() => {
    const rawItems = residentsQuery.data?.items ?? [];
    return rawItems.filter((item) => item.roles.includes(RESIDENT_ROLE));
  }, [residentsQuery.data?.items]);

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return residentRows;
    }
    return residentRows.filter((row) => {
      const nameMatch = row.fullName.toLowerCase().includes(query);
      const rawPhoneMatch = row.phoneNumber.toLowerCase().includes(query);
      const formattedPhoneMatch = formatPhone(row.phoneNumber).toLowerCase().includes(query);
      const unitMatch = formatResidentUnit(row.unit).toLowerCase().includes(query);
      return nameMatch || rawPhoneMatch || formattedPhoneMatch || unitMatch;
    });
  }, [residentRows, searchTerm]);

  const selectedResident = useMemo(
    () => residentRows.find((item) => item.id === selectedResidentId) ?? null,
    [residentRows, selectedResidentId],
  );

  const columns = useMemo<readonly DataTableColumn<AdminResidentItem>[]>(
    () => [
      {
        id: 'name',
        label: t('pages.residents.columns.name'),
        render: (row) => (
          <Typography variant="body2" fontWeight={600}>
            {row.fullName}
          </Typography>
        ),
      },
      {
        id: 'phone',
        label: t('pages.residents.columns.phone'),
        noWrap: true,
        render: (row) => formatPhone(row.phoneNumber),
      },
      {
        id: 'unit',
        label: t('pages.residents.columns.unit'),
        noWrap: true,
        render: (row) => formatResidentUnit(row.unit),
      },
      {
        id: 'status',
        label: t('pages.residents.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('UserStatus', row.status)} />
        ),
      },
      {
        id: 'joined',
        label: t('pages.residents.columns.joined'),
        noWrap: true,
        render: (row) => formatDateTime(row.createdAt),
      },
    ],
    [t, translateEnum],
  );

  const handleTabChange = (_event: SyntheticEvent, nextStatus: UserStatus) => {
    setStatusTab(nextStatus);
    setPage(1);
    setSelectedResidentId(null);
    setSuspendTarget(null);
    setResetConfirmTarget(null);
    clearTempPasswordResult();
  };

  const handleMutationFailure = async (err: unknown, mode: 'verify' | 'reject') => {
    const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
    if (apiErr.code === 'INVALID_STATE') {
      setVerifyTarget(null);
      setRejectTarget(null);
      setRejectError(null);
      setSelectedResidentId(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.residents }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
      showToast(getErrorDisplayMessage(apiErr, t), 'warning');
      return;
    }

    if (mode === 'reject') {
      setRejectError(apiErr);
    } else {
      setVerifyTarget(null);
      if (apiErr.code === 'NOT_FOUND') {
        setSelectedResidentId(null);
        await queryClient.invalidateQueries({ queryKey: queryKeys.residents });
      }
    }
    showToast(getErrorDisplayMessage(apiErr, t), 'error');
  };

  const handleConfirmVerify = async () => {
    if (!verifyTarget) {
      return;
    }
    try {
      await verifyMutation.mutateAsync({
        residentId: verifyTarget.id,
        decision: 'VERIFY',
      });
      setVerifyTarget(null);
      setSelectedResidentId(null);
      showToast(t('pages.residents.verifySuccess'), 'success');
    } catch (err) {
      await handleMutationFailure(err, 'verify');
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTarget) {
      return;
    }
    setRejectError(null);
    try {
      await verifyMutation.mutateAsync({
        residentId: rejectTarget.id,
        decision: 'REJECT',
        reason,
      });
      setRejectTarget(null);
      setSelectedResidentId(null);
      showToast(t('pages.residents.rejectSuccess'), 'success');
    } catch (err) {
      await handleMutationFailure(err, 'reject');
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspendTarget || suspendMutation.isPending) {
      return;
    }
    try {
      await suspendMutation.mutateAsync(suspendTarget.id);
      setSuspendTarget(null);
      setSelectedResidentId(null);
      showToast(t('pages.residents.suspendSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setSuspendTarget(null);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'NOT_FOUND') {
        setSelectedResidentId(null);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.residents }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
        ]);
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!resetConfirmTarget || resetPasswordMutation.isPending) {
      return;
    }
    try {
      const result = await resetPasswordMutation.mutateAsync(resetConfirmTarget.id);
      setResetConfirmTarget(null);
      setCopiedTempPassword(false);
      setTempPasswordResult(result);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setResetConfirmTarget(null);
      if (apiErr.code === 'NOT_FOUND' || apiErr.code === 'INVALID_STATE') {
        setSelectedResidentId(null);
        await queryClient.invalidateQueries({ queryKey: queryKeys.residents });
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    }
  };

  const handleCopyTempPassword = async () => {
    if (!tempPasswordResult) {
      return;
    }
    try {
      await navigator.clipboard.writeText(tempPasswordResult.tempPassword);
      setCopiedTempPassword(true);
    } catch {
      // Clipboard API unavailable in restricted contexts; value remains selectable on screen.
    }
  };

  if (!canListResidents) {
    return (
      <>
        <PageHeader title={t('pages.residents.title')} subtitle={t('pages.residents.subtitle')} />
        <NotAvailable title={t('pages.residents.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const isSearchFilteringEmpty = searchTerm.trim().length > 0 && residentRows.length > 0;
  const emptyMeta = isSearchFilteringEmpty
    ? {
        titleKey: 'pages.residents.emptySearchTitle',
        descriptionKey: 'pages.residents.emptySearchDescription',
      }
    : EMPTY_MESSAGE_KEYS[statusTab];

  const listErrorCode =
    residentsQuery.error instanceof ApiError ? residentsQuery.error.code : undefined;

  return (
    <Box>
      <PageHeader title={t('pages.residents.title')} subtitle={t('pages.residents.subtitle')} />

      <Paper variant="outlined" sx={{ mb: 2.5, borderRadius: 2 }}>
        <Tabs
          value={statusTab}
          onChange={handleTabChange}
          aria-label={t('pages.residents.tabsAriaLabel')}
          sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab
            value={PENDING_ACTIVATION_STATUS}
            label={
              pendingTotal !== undefined
                ? t('pages.residents.tabs.pendingWithCount', { count: pendingTotal })
                : t('pages.residents.tabs.pending')
            }
          />
          <Tab value={ACTIVE_STATUS} label={t('pages.residents.tabs.active')} />
          <Tab value={SUSPENDED_STATUS} label={t('pages.residents.tabs.suspended')} />
        </Tabs>

        <Box sx={{ p: 2 }}>
          <Stack spacing={0.75}>
            <TextField
              size="small"
              label={t('pages.residents.searchLabel')}
              placeholder={t('pages.residents.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: searchTerm ? (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={t('common.clearSearch')}
                      onClick={() => setSearchTerm('')}
                      edge="end"
                      size="small"
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />
            <Typography variant="caption" color="text.secondary">
              {t('pages.residents.searchHint')}
            </Typography>
          </Stack>
        </Box>
      </Paper>

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <DataTable
            columns={columns}
            rows={filteredRows}
            getRowId={(row) => row.id}
            loading={residentsQuery.isLoading}
            errorMessage={residentsQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void residentsQuery.refetch()}
            emptyTitle={t(emptyMeta.titleKey)}
            emptyDescription={t(emptyMeta.descriptionKey)}
            onRowClick={(row) => setSelectedResidentId(row.id)}
            selectedRowId={selectedResident?.id ?? null}
            page={residentsQuery.data?.meta?.page ?? page}
            totalPages={residentsQuery.data?.meta?.totalPages ?? 1}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setSelectedResidentId(null);
              clearTempPasswordResult();
            }}
          />
        </Grid>

        <Grid item xs={12} lg={4}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <ResidentDetailPanel
              resident={selectedResident}
              mutating={
                verifyMutation.isPending ||
                suspendMutation.isPending ||
                resetPasswordMutation.isPending
              }
              onRequestVerify={(resident) => setVerifyTarget(resident)}
              onRequestReject={(resident) => {
                setRejectError(null);
                setRejectTarget(resident);
              }}
              onRequestSuspend={(resident) => setSuspendTarget(resident)}
              onRequestResetPassword={(resident) => setResetConfirmTarget(resident)}
            />
          </Box>
        </Grid>
      </Grid>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        title={t('pages.residents.verifyConfirmTitle')}
        description={
          verifyTarget
            ? t('pages.residents.verifyConfirmDescription', {
                name: verifyTarget.fullName,
                unit: formatResidentUnit(verifyTarget.unit),
              })
            : ''
        }
        confirmLabel={t('pages.residents.verifyButton')}
        confirmColor="primary"
        loading={verifyMutation.isPending}
        onCancel={() => setVerifyTarget(null)}
        onConfirm={() => void handleConfirmVerify()}
      />

      <RejectResidentDialog
        open={Boolean(rejectTarget)}
        residentName={rejectTarget?.fullName ?? ''}
        loading={verifyMutation.isPending}
        apiError={rejectError}
        onCancel={() => {
          setRejectTarget(null);
          setRejectError(null);
        }}
        onConfirm={(reason) => void handleConfirmReject(reason)}
      />

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title={t('pages.residents.suspendConfirmTitle')}
        description={
          suspendTarget
            ? t('pages.residents.suspendConfirmDescription', {
                name: suspendTarget.fullName,
              })
            : ''
        }
        confirmLabel={
          suspendMutation.isPending
            ? t('pages.residents.suspendSubmitting')
            : t('pages.residents.suspendButton')
        }
        confirmColor="error"
        loading={suspendMutation.isPending}
        onCancel={() => {
          if (!suspendMutation.isPending) {
            setSuspendTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmSuspend()}
      />

      <ConfirmDialog
        open={Boolean(resetConfirmTarget)}
        title={t('pages.residents.resetPasswordConfirmTitle')}
        description={
          resetConfirmTarget
            ? t('pages.residents.resetPasswordConfirmDescription', {
                name: resetConfirmTarget.fullName,
              })
            : ''
        }
        confirmLabel={
          resetPasswordMutation.isPending
            ? t('pages.residents.resetPasswordSubmitting')
            : t('pages.residents.resetPasswordButton')
        }
        confirmColor="primary"
        loading={resetPasswordMutation.isPending}
        onCancel={() => {
          if (!resetPasswordMutation.isPending) {
            setResetConfirmTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmResetPassword()}
      />

      <Dialog
        open={Boolean(tempPasswordResult)}
        onClose={clearTempPasswordResult}
        maxWidth="xs"
        fullWidth
        aria-labelledby="temp-password-dialog-title"
      >
        <DialogTitle id="temp-password-dialog-title" fontWeight={700}>
          {t('pages.residents.tempPasswordDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Alert severity="warning">{t('pages.residents.tempPasswordWarning')}</Alert>
            {tempPasswordResult ? (
              <>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {t('pages.residents.tempPasswordResidentLabel')}
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {tempPasswordResult.fullName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {formatPhone(tempPasswordResult.phoneNumber)}
                  </Typography>
                </Box>
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ mb: 0.5 }}
                  >
                    {t('pages.residents.tempPasswordLabel')}
                  </Typography>
                  <Paper
                    variant="outlined"
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Typography
                      component="code"
                      data-testid="temp-password-value"
                      sx={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fontSize: '1rem',
                        userSelect: 'all',
                      }}
                    >
                      {tempPasswordResult.tempPassword}
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ContentCopyOutlinedIcon fontSize="small" />}
                      onClick={() => void handleCopyTempPassword()}
                    >
                      {copiedTempPassword
                        ? t('pages.residents.copiedButton')
                        : t('pages.residents.copyButton')}
                    </Button>
                  </Paper>
                </Box>
              </>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" onClick={clearTempPasswordResult}>
            {t('pages.residents.tempPasswordDoneButton')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
