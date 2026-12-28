import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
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
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useLanguage } from '../../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  queryKeys,
  type AdminResidentItem,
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
  useResidentsQuery,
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

  const canListResidents = isCapabilityEnabled('residentsList');
  const residentsQuery = useResidentsQuery(statusTab, page);
  const pendingCountQuery = usePendingResidentsTabCount();
  const verifyMutation = useVerifyResidentMutation();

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
      showToast(t('errors.INVALID_STATE'), 'warning');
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
    showToast(t(getErrorMessageKey(apiErr.code)), 'error');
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
            }}
          />
        </Grid>

        <Grid item xs={12} lg={4}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <ResidentDetailPanel
              resident={selectedResident}
              mutating={verifyMutation.isPending}
              onRequestVerify={(resident) => setVerifyTarget(resident)}
              onRequestReject={(resident) => {
                setRejectError(null);
                setRejectTarget(resident);
              }}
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
    </Box>
  );
}
