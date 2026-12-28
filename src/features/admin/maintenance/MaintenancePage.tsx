import { Box, Chip, Grid, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useLanguage } from '../../../i18n';
import { useAuth } from '../../auth/useAuth';
import { ApiError, getErrorMessageKey, type AdminReportItem } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type { ReportPriority, ReportStatus } from '../../../shared/enums';
import { formatDateTime } from '../../../shared/format';
import {
  ConfirmDialog,
  DataTable,
  NotAvailable,
  PageHeader,
  StatusChip,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { MaintenanceDetailPanel } from './MaintenanceDetailPanel';
import {
  formatAiConfidence,
  resolveReportCategoryDisplay,
  useAssignReportMutation,
  useReportDetailQuery,
  useReportsQuery,
  useUpdateReportMutation,
  type ReportStatusTab,
} from './maintenanceQuery';

const REPORT_TABS: ReadonlyArray<{ value: ReportStatusTab; labelKey: string }> = [
  { value: 'ALL', labelKey: 'pages.maintenance.tabs.all' },
  { value: 'REPORTED', labelKey: 'pages.maintenance.tabs.reported' },
  { value: 'ASSIGNED', labelKey: 'pages.maintenance.tabs.assigned' },
  { value: 'IN_PROGRESS', labelKey: 'pages.maintenance.tabs.inProgress' },
  { value: 'RESOLVED', labelKey: 'pages.maintenance.tabs.resolved' },
];

export function MaintenancePage() {
  const { t, translateEnum } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [statusTab, setStatusTab] = useState<ReportStatusTab>('ALL');
  const [page, setPage] = useState(1);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<ApiError | null>(null);
  const [assignConfirmOpen, setAssignConfirmOpen] = useState(false);

  const canListReports = isCapabilityEnabled('reportsList');
  const reportsQuery = useReportsQuery(statusTab, page);
  const detailQuery = useReportDetailQuery(selectedReportId);
  const updateMutation = useUpdateReportMutation();
  const assignMutation = useAssignReportMutation();

  const loadedRows = useMemo(() => reportsQuery.data?.items ?? [], [reportsQuery.data?.items]);

  const selectedReport = useMemo(
    () => loadedRows.find((item) => item.id === selectedReportId) ?? null,
    [loadedRows, selectedReportId],
  );

  const columns = useMemo<readonly DataTableColumn<AdminReportItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.maintenance.columns.title'),
        render: (row) => (
          <Typography variant="body2" fontWeight={600}>
            {row.title}
          </Typography>
        ),
      },
      {
        id: 'reporter',
        label: t('pages.maintenance.columns.reporter'),
        render: (row) => row.reporter?.fullName ?? '—',
      },
      {
        id: 'category',
        label: t('pages.maintenance.columns.category'),
        render: (row) => {
          const { categoryLabel, underReviewLabel } = resolveReportCategoryDisplay(row);
          return underReviewLabel ? (
            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
              <Typography variant="body2">{categoryLabel}</Typography>
              <Chip label={underReviewLabel} size="small" color="warning" variant="outlined" />
            </Stack>
          ) : (
            categoryLabel
          );
        },
      },
      {
        id: 'priority',
        label: t('pages.maintenance.columns.priority'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.priority} label={translateEnum('ReportPriority', row.priority)} />
        ),
      },
      {
        id: 'status',
        label: t('pages.maintenance.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('ReportStatus', row.status)} />
        ),
      },
      {
        id: 'confidence',
        label: t('pages.maintenance.columns.confidence'),
        noWrap: true,
        align: 'right',
        render: (row) => formatAiConfidence(row.aiConfidence),
      },
      {
        id: 'createdAt',
        label: t('pages.maintenance.columns.createdAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.createdAt),
      },
    ],
    [t, translateEnum],
  );

  const handleTabChange = (_event: SyntheticEvent, nextTab: ReportStatusTab) => {
    setStatusTab(nextTab);
    setPage(1);
    setSelectedReportId(null);
    setMutationError(null);
    setAssignConfirmOpen(false);
  };

  const handleSaveUpdate = async (input: {
    status: ReportStatus;
    priority: ReportPriority;
    resolutionNotes?: string;
  }) => {
    const active = detailQuery.data ?? selectedReport;
    if (!active || updateMutation.isPending || assignMutation.isPending) {
      return;
    }
    setMutationError(null);
    try {
      await updateMutation.mutateAsync({
        reportId: active.id,
        status: input.status,
        priority: input.priority,
        resolutionNotes: input.resolutionNotes,
        currentAssignedToId: active.assignedToId,
      });
      showToast(t('pages.maintenance.updateSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setMutationError(apiErr);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    }
  };

  const runAssignToMe = async () => {
    const active = detailQuery.data ?? selectedReport;
    if (!active || !user?.id || updateMutation.isPending || assignMutation.isPending) {
      return;
    }
    setMutationError(null);
    try {
      await assignMutation.mutateAsync({
        reportId: active.id,
        assignedToId: user.id,
      });
      setAssignConfirmOpen(false);
      showToast(t('pages.maintenance.assignSuccess'), 'success');
    } catch (err) {
      setAssignConfirmOpen(false);
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setMutationError(apiErr);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    }
  };

  const handleRequestAssignToMe = () => {
    const active = detailQuery.data ?? selectedReport;
    if (!active) {
      return;
    }
    if (active.status === 'REPORTED') {
      void runAssignToMe();
    } else {
      setAssignConfirmOpen(true);
    }
  };

  if (!canListReports) {
    return (
      <>
        <PageHeader
          title={t('pages.maintenance.title')}
          subtitle={t('pages.maintenance.subtitle')}
        />
        <NotAvailable title={t('pages.maintenance.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const listErrorCode =
    reportsQuery.error instanceof ApiError ? reportsQuery.error.code : undefined;
  const detailError =
    detailQuery.error instanceof ApiError
      ? detailQuery.error
      : detailQuery.isError
        ? new ApiError('UNKNOWN_ERROR', 0)
        : null;

  const isMutating = updateMutation.isPending || assignMutation.isPending;

  return (
    <Box>
      <PageHeader title={t('pages.maintenance.title')} subtitle={t('pages.maintenance.subtitle')} />

      <Paper variant="outlined" sx={{ mb: 2.5, borderRadius: 2 }}>
        <Tabs
          value={statusTab}
          onChange={handleTabChange}
          aria-label={t('pages.maintenance.tabsAriaLabel')}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          {REPORT_TABS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={t(tab.labelKey)} />
          ))}
        </Tabs>
      </Paper>

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={8.5}>
          <DataTable
            columns={columns}
            rows={loadedRows}
            getRowId={(row) => row.id}
            loading={reportsQuery.isLoading}
            errorMessage={reportsQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void reportsQuery.refetch()}
            emptyTitle={
              statusTab === 'ALL'
                ? t('pages.maintenance.emptyAllTitle')
                : t('pages.maintenance.emptyFilteredTitle')
            }
            emptyDescription={
              statusTab === 'ALL'
                ? t('pages.maintenance.emptyAllDescription')
                : t('pages.maintenance.emptyFilteredDescription')
            }
            onRowClick={(row) => {
              setSelectedReportId(row.id);
              setMutationError(null);
            }}
            selectedRowId={selectedReport?.id ?? null}
            page={reportsQuery.data?.meta?.page ?? page}
            totalPages={reportsQuery.data?.meta?.totalPages ?? 1}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setSelectedReportId(null);
              setMutationError(null);
            }}
          />
        </Grid>

        <Grid item xs={12} lg={3.5}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <MaintenanceDetailPanel
              report={selectedReport}
              detail={detailQuery.data}
              detailLoading={detailQuery.isLoading}
              detailError={detailError}
              onRetryDetail={() => void detailQuery.refetch()}
              currentUserId={user?.id}
              mutating={isMutating}
              updating={updateMutation.isPending}
              assigning={assignMutation.isPending}
              mutationError={mutationError}
              onSave={(input) => void handleSaveUpdate(input)}
              onRequestAssignToMe={handleRequestAssignToMe}
            />
          </Box>
        </Grid>
      </Grid>

      <ConfirmDialog
        open={assignConfirmOpen}
        title={t('pages.maintenance.assignConfirmTitle')}
        description={t('pages.maintenance.assignConfirmDescription')}
        confirmLabel={t('pages.maintenance.assignConfirmAction')}
        confirmColor="primary"
        loading={assignMutation.isPending}
        onCancel={() => setAssignConfirmOpen(false)}
        onConfirm={() => void runAssignToMe()}
      />
    </Box>
  );
}
