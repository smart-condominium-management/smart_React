import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import { Box, Button, Grid, Typography } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  getErrorMessageKey,
  queryKeys,
  type AdminEqubItem,
  type DrawEqubWinnerResponse,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatMoney } from '../../../shared/format';
import {
  ConfirmDialog,
  DataTable,
  NotAvailable,
  PageHeader,
  StatusChip,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { CreateEqubDialog } from './CreateEqubDialog';
import { EqubDetailPanel } from './EqubDetailPanel';
import {
  useApproveEqubMemberMutation,
  useCloseEqubMutation,
  useCreateEqubMutation,
  useDrawEqubWinnerMutation,
  useEqubJoinRequestsQuery,
  useEqubsQuery,
  type CreateEqubInput,
} from './equbQuery';

export function EqubPage() {
  const { t, translateEnum } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [selectedEqubId, setSelectedEqubId] = useState<string | null>(null);
  const [joinRequestsPage, setJoinRequestsPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<ApiError | null>(null);
  const [drawConfirmOpen, setDrawConfirmOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [approvingMemberId, setApprovingMemberId] = useState<string | null>(null);
  const [latestDrawByEqub, setLatestDrawByEqub] = useState<Record<string, DrawEqubWinnerResponse>>(
    {},
  );

  const canListEqubs = isCapabilityEnabled('equbsList');
  const canCreateEqub = isCapabilityEnabled('equbCreate');

  const equbsQuery = useEqubsQuery();
  const joinRequestsQuery = useEqubJoinRequestsQuery(selectedEqubId, joinRequestsPage);
  const createMutation = useCreateEqubMutation();
  const approveMemberMutation = useApproveEqubMemberMutation();
  const drawMutation = useDrawEqubWinnerMutation();
  const closeMutation = useCloseEqubMutation();

  const loadedEqubs = useMemo(() => equbsQuery.data?.items ?? [], [equbsQuery.data?.items]);

  const selectedEqub = useMemo(
    () => loadedEqubs.find((item) => item.id === selectedEqubId) ?? null,
    [loadedEqubs, selectedEqubId],
  );

  const columns = useMemo<readonly DataTableColumn<AdminEqubItem>[]>(
    () => [
      {
        id: 'name',
        label: t('pages.equb.columns.name'),
        render: (row) => (
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
        ),
      },
      {
        id: 'status',
        label: t('pages.equb.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('EqubStatus', row.status)} />
        ),
      },
      {
        id: 'contribution',
        label: t('pages.equb.columns.contribution'),
        noWrap: true,
        align: 'right',
        render: (row) => formatMoney(row.contributionAmount),
      },
      {
        id: 'cycleDays',
        label: t('pages.equb.columns.cycleDays'),
        noWrap: true,
        align: 'right',
        render: (row) => t('pages.equb.cycleDaysValue', { days: row.cycleDays }),
      },
      {
        id: 'members',
        label: t('pages.equb.columns.members'),
        noWrap: true,
        align: 'right',
        render: (row) =>
          t('pages.equb.membersFraction', {
            current: row.memberCount,
            max: row.maxMembers,
          }),
      },
      {
        id: 'currentRound',
        label: t('pages.equb.columns.currentRound'),
        noWrap: true,
        align: 'right',
        render: (row) =>
          t('pages.equb.roundFraction', {
            current: row.currentRound,
            max: row.maxMembers,
          }),
      },
    ],
    [t, translateEnum],
  );

  const handleCreateSubmit = async (input: CreateEqubInput) => {
    if (createMutation.isPending) {
      return;
    }
    setCreateError(null);
    try {
      const created = await createMutation.mutateAsync(input);
      setCreateOpen(false);
      setSelectedEqubId(created.id);
      setJoinRequestsPage(1);
      showToast(t('pages.equb.createSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setCreateError(apiErr);
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const handleApproveMember = async (memberId: string) => {
    if (
      !selectedEqub ||
      approveMemberMutation.isPending ||
      drawMutation.isPending ||
      closeMutation.isPending
    ) {
      return;
    }
    setApprovingMemberId(memberId);
    try {
      await approveMemberMutation.mutateAsync({
        equbId: selectedEqub.id,
        memberId,
      });
      showToast(t('pages.equb.approveMemberSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'ALREADY_PROCESSED') {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
        ]);
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    } finally {
      setApprovingMemberId(null);
    }
  };

  const handleConfirmDraw = async () => {
    if (!selectedEqub || drawMutation.isPending) {
      return;
    }
    const targetEqubId = selectedEqub.id;
    try {
      const drawResult = await drawMutation.mutateAsync(targetEqubId);
      setDrawConfirmOpen(false);
      setLatestDrawByEqub((prev) => ({ ...prev, [targetEqubId]: drawResult }));
      showToast(t('pages.equb.drawSuccess', { round: drawResult.roundNo }), 'success');
    } catch (err) {
      setDrawConfirmOpen(false);
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'ALREADY_PROCESSED') {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
        ]);
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    }
  };

  const handleConfirmEndEqub = async () => {
    if (!selectedEqub || closeMutation.isPending) {
      return;
    }
    try {
      await closeMutation.mutateAsync(selectedEqub.id);
      setEndConfirmOpen(false);
      showToast(t('pages.equb.endSuccess'), 'success');
    } catch (err) {
      setEndConfirmOpen(false);
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'ALREADY_PROCESSED') {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.equbs }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
        ]);
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    }
  };

  const createButton = (
    <Button
      variant="contained"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateEqub}
      onClick={() => {
        setCreateError(null);
        setCreateOpen(true);
      }}
    >
      {t('pages.equb.createButton')}
    </Button>
  );

  if (!canListEqubs) {
    return (
      <>
        <PageHeader
          title={t('pages.equb.title')}
          subtitle={t('pages.equb.subtitle')}
          actions={
            canCreateEqub ? (
              createButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{createButton}</NotAvailable>
            )
          }
        />
        <NotAvailable title={t('pages.equb.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const listErrorCode = equbsQuery.error instanceof ApiError ? equbsQuery.error.code : undefined;
  const joinRequestsError =
    joinRequestsQuery.error instanceof ApiError
      ? joinRequestsQuery.error
      : joinRequestsQuery.isError
        ? new ApiError('UNKNOWN_ERROR', 0)
        : null;

  return (
    <Box>
      <PageHeader
        title={t('pages.equb.title')}
        subtitle={t('pages.equb.subtitle')}
        actions={
          canCreateEqub ? (
            createButton
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{createButton}</NotAvailable>
          )
        }
      />

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={7.5}>
          <DataTable
            columns={columns}
            rows={loadedEqubs}
            getRowId={(row) => row.id}
            loading={equbsQuery.isLoading}
            errorMessage={equbsQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void equbsQuery.refetch()}
            emptyTitle={t('pages.equb.emptyTitle')}
            emptyDescription={t('pages.equb.emptyDescription')}
            onRowClick={(row) => {
              setSelectedEqubId(row.id);
              setJoinRequestsPage(1);
            }}
            selectedRowId={selectedEqub?.id ?? null}
          />
        </Grid>

        <Grid item xs={12} lg={4.5}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <EqubDetailPanel
              equb={selectedEqub}
              latestDraw={selectedEqub ? (latestDrawByEqub[selectedEqub.id] ?? null) : null}
              joinRequests={joinRequestsQuery.data?.items ?? []}
              joinRequestsLoading={joinRequestsQuery.isLoading}
              joinRequestsError={joinRequestsError}
              joinRequestsPage={joinRequestsQuery.data?.meta?.page ?? joinRequestsPage}
              joinRequestsTotalPages={joinRequestsQuery.data?.meta?.totalPages ?? 1}
              onJoinRequestsPageChange={(nextPage) => setJoinRequestsPage(nextPage)}
              onRetryJoinRequests={() => void joinRequestsQuery.refetch()}
              approvingMemberId={approvingMemberId}
              drawing={drawMutation.isPending}
              closing={closeMutation.isPending}
              onApproveMember={(memberId) => void handleApproveMember(memberId)}
              onRequestDraw={() => setDrawConfirmOpen(true)}
              onRequestEndEqub={() => setEndConfirmOpen(true)}
            />
          </Box>
        </Grid>
      </Grid>

      <CreateEqubDialog
        open={createOpen}
        loading={createMutation.isPending}
        apiError={createError}
        onCancel={() => {
          setCreateOpen(false);
          setCreateError(null);
        }}
        onSubmit={(input) => void handleCreateSubmit(input)}
      />

      <ConfirmDialog
        open={drawConfirmOpen}
        title={t('pages.equb.drawConfirmTitle', { round: selectedEqub?.currentRound ?? 1 })}
        description={t('pages.equb.drawConfirmDescription', {
          round: selectedEqub?.currentRound ?? 1,
        })}
        confirmLabel={t('pages.equb.drawConfirmAction')}
        confirmColor="primary"
        loading={drawMutation.isPending}
        onCancel={() => setDrawConfirmOpen(false)}
        onConfirm={() => void handleConfirmDraw()}
      />

      <ConfirmDialog
        open={endConfirmOpen}
        title={t('pages.equb.endConfirmTitle')}
        description={t('pages.equb.endConfirmDescription')}
        confirmLabel={t('pages.equb.endConfirmAction')}
        confirmColor="error"
        loading={closeMutation.isPending}
        onCancel={() => setEndConfirmOpen(false)}
        onConfirm={() => void handleConfirmEndEqub()}
      />
    </Box>
  );
}
