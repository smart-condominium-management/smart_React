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
  type AdminIddirItem,
  type GenerateDuesResponse,
  type IddirClaimItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatMoney } from '../../../shared/format';
import {
  DataTable,
  NotAvailable,
  PageHeader,
  StatusChip,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { ApproveClaimDialog } from './ApproveClaimDialog';
import { CreateIddirDialog } from './CreateIddirDialog';
import { GenerateDuesDialog } from './GenerateDuesDialog';
import { IddirDetailPanel } from './IddirDetailPanel';
import {
  useApproveIddirClaimMutation,
  useApproveIddirMemberMutation,
  useCreateIddirMutation,
  useGenerateDuesMutation,
  useIddirClaimsQuery,
  useIddirJoinRequestsQuery,
  useIddirsQuery,
  type CreateIddirInput,
  type IddirClaimsTab,
} from './iddirQuery';

export function IddirPage() {
  const { t, translateEnum } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [selectedIddirId, setSelectedIddirId] = useState<string | null>(null);
  const [joinRequestsPage, setJoinRequestsPage] = useState(1);
  const [claimsTab, setClaimsTab] = useState<IddirClaimsTab>('SUBMITTED');
  const [claimsPage, setClaimsPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<ApiError | null>(null);

  const [duesOpen, setDuesOpen] = useState(false);
  const [duesError, setDuesError] = useState<ApiError | null>(null);
  const [duesResult, setDuesResult] = useState<GenerateDuesResponse | null>(null);

  const [approveClaimTarget, setApproveClaimTarget] = useState<IddirClaimItem | null>(null);
  const [approveClaimError, setApproveClaimError] = useState<ApiError | null>(null);

  const [approvingMemberId, setApprovingMemberId] = useState<string | null>(null);

  const canListIddirs = isCapabilityEnabled('iddirsList');
  const canCreateIddir = isCapabilityEnabled('iddirCreate');

  const iddirsQuery = useIddirsQuery();
  const joinRequestsQuery = useIddirJoinRequestsQuery(selectedIddirId, joinRequestsPage);
  const claimsQuery = useIddirClaimsQuery(selectedIddirId, claimsPage);

  const createMutation = useCreateIddirMutation();
  const approveMemberMutation = useApproveIddirMemberMutation();
  const generateDuesMutation = useGenerateDuesMutation();
  const approveClaimMutation = useApproveIddirClaimMutation();

  const loadedIddirs = useMemo(() => iddirsQuery.data?.items ?? [], [iddirsQuery.data?.items]);

  const selectedIddir = useMemo(
    () => loadedIddirs.find((item) => item.id === selectedIddirId) ?? null,
    [loadedIddirs, selectedIddirId],
  );

  const columns = useMemo<readonly DataTableColumn<AdminIddirItem>[]>(
    () => [
      {
        id: 'name',
        label: t('pages.iddir.columns.name'),
        render: (row) => (
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
        ),
      },
      {
        id: 'status',
        label: t('pages.iddir.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('IddirStatus', row.status)} />
        ),
      },
      {
        id: 'monthlyDue',
        label: t('pages.iddir.columns.monthlyDue'),
        noWrap: true,
        align: 'right',
        render: (row) => formatMoney(row.monthlyContribution),
      },
      {
        id: 'members',
        label: t('pages.iddir.columns.members'),
        noWrap: true,
        align: 'right',
        render: (row) => String(row._count.members),
      },
      {
        id: 'startedAt',
        label: t('pages.iddir.columns.startedAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.startedAt ?? row.createdAt),
      },
    ],
    [t, translateEnum],
  );

  const handleCreateSubmit = async (input: CreateIddirInput) => {
    if (createMutation.isPending) {
      return;
    }
    setCreateError(null);
    try {
      const created = await createMutation.mutateAsync(input);
      setCreateOpen(false);
      setSelectedIddirId(created.id);
      setJoinRequestsPage(1);
      setClaimsPage(1);
      showToast(t('pages.iddir.createSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setCreateError(apiErr);
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const handleApproveMember = async (memberId: string) => {
    if (
      !selectedIddir ||
      approveMemberMutation.isPending ||
      generateDuesMutation.isPending ||
      approveClaimMutation.isPending
    ) {
      return;
    }
    setApprovingMemberId(memberId);
    try {
      await approveMemberMutation.mutateAsync({
        iddirId: selectedIddir.id,
        memberId,
      });
      showToast(t('pages.iddir.approveMemberSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'ALREADY_PROCESSED') {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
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

  const handleConfirmGenerateDues = async (period: string) => {
    if (!selectedIddir || generateDuesMutation.isPending) {
      return;
    }
    setDuesError(null);
    try {
      const res = await generateDuesMutation.mutateAsync({
        iddirId: selectedIddir.id,
        period,
      });
      setDuesResult(res);
      showToast(t('pages.iddir.duesSuccessToast'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setDuesError(apiErr);
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const handleConfirmApproveClaim = async (input: {
    amountApproved: string;
    adminNote?: string;
  }) => {
    if (!selectedIddir || !approveClaimTarget || approveClaimMutation.isPending) {
      return;
    }
    setApproveClaimError(null);
    try {
      await approveClaimMutation.mutateAsync({
        iddirId: selectedIddir.id,
        claimId: approveClaimTarget.id,
        amountApproved: input.amountApproved,
        adminNote: input.adminNote,
      });
      setApproveClaimTarget(null);
      showToast(t('pages.iddir.approveClaimSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'ALREADY_PROCESSED') {
        setApproveClaimTarget(null);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.iddir }),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
        ]);
        showToast(getErrorDisplayMessage(apiErr, t), 'warning');
        return;
      }
      setApproveClaimError(apiErr);
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const createButton = (
    <Button
      variant="contained"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateIddir}
      onClick={() => {
        setCreateError(null);
        setCreateOpen(true);
      }}
    >
      {t('pages.iddir.createButton')}
    </Button>
  );

  if (!canListIddirs) {
    return (
      <>
        <PageHeader
          title={t('pages.iddir.title')}
          subtitle={t('pages.iddir.subtitle')}
          actions={
            canCreateIddir ? (
              createButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{createButton}</NotAvailable>
            )
          }
        />
        <NotAvailable title={t('pages.iddir.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const listErrorCode = iddirsQuery.error instanceof ApiError ? iddirsQuery.error.code : undefined;
  const joinRequestsError =
    joinRequestsQuery.error instanceof ApiError
      ? joinRequestsQuery.error
      : joinRequestsQuery.isError
        ? new ApiError('UNKNOWN_ERROR', 0)
        : null;
  const claimsError =
    claimsQuery.error instanceof ApiError
      ? claimsQuery.error
      : claimsQuery.isError
        ? new ApiError('UNKNOWN_ERROR', 0)
        : null;

  return (
    <Box>
      <PageHeader
        title={t('pages.iddir.title')}
        subtitle={t('pages.iddir.subtitle')}
        actions={
          canCreateIddir ? (
            createButton
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{createButton}</NotAvailable>
          )
        }
      />

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={7}>
          <DataTable
            columns={columns}
            rows={loadedIddirs}
            getRowId={(row) => row.id}
            loading={iddirsQuery.isLoading}
            errorMessage={iddirsQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void iddirsQuery.refetch()}
            emptyTitle={t('pages.iddir.emptyTitle')}
            emptyDescription={t('pages.iddir.emptyDescription')}
            onRowClick={(row) => {
              setSelectedIddirId(row.id);
              setJoinRequestsPage(1);
              setClaimsPage(1);
            }}
            selectedRowId={selectedIddir?.id ?? null}
          />
        </Grid>

        <Grid item xs={12} lg={5}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <IddirDetailPanel
              iddir={selectedIddir}
              joinRequests={joinRequestsQuery.data?.items ?? []}
              joinRequestsLoading={joinRequestsQuery.isLoading}
              joinRequestsError={joinRequestsError}
              joinRequestsPage={joinRequestsQuery.data?.meta?.page ?? joinRequestsPage}
              joinRequestsTotalPages={joinRequestsQuery.data?.meta?.totalPages ?? 1}
              onJoinRequestsPageChange={(nextPage) => setJoinRequestsPage(nextPage)}
              onRetryJoinRequests={() => void joinRequestsQuery.refetch()}
              claimsTab={claimsTab}
              onClaimsTabChange={(nextTab) => {
                setClaimsTab(nextTab);
                setClaimsPage(1);
              }}
              claims={claimsQuery.data?.items ?? []}
              claimsLoading={claimsQuery.isLoading}
              claimsError={claimsError}
              claimsPage={claimsQuery.data?.meta?.page ?? claimsPage}
              claimsTotalPages={claimsQuery.data?.meta?.totalPages ?? 1}
              onClaimsPageChange={(nextPage) => setClaimsPage(nextPage)}
              onRetryClaims={() => void claimsQuery.refetch()}
              approvingMemberId={approvingMemberId}
              mutatingClaim={approveClaimMutation.isPending}
              onApproveMember={(memberId) => void handleApproveMember(memberId)}
              onOpenGenerateDues={() => {
                setDuesError(null);
                setDuesResult(null);
                setDuesOpen(true);
              }}
              onRequestApproveClaim={(claim) => {
                setApproveClaimError(null);
                setApproveClaimTarget(claim);
              }}
            />
          </Box>
        </Grid>
      </Grid>

      <CreateIddirDialog
        open={createOpen}
        loading={createMutation.isPending}
        apiError={createError}
        onCancel={() => {
          setCreateOpen(false);
          setCreateError(null);
        }}
        onSubmit={(input) => void handleCreateSubmit(input)}
      />

      <GenerateDuesDialog
        open={duesOpen}
        iddir={selectedIddir}
        loading={generateDuesMutation.isPending}
        apiError={duesError}
        result={duesResult}
        onCancel={() => {
          setDuesOpen(false);
          setDuesError(null);
          setDuesResult(null);
        }}
        onConfirm={(period) => void handleConfirmGenerateDues(period)}
      />

      <ApproveClaimDialog
        open={Boolean(approveClaimTarget)}
        claim={approveClaimTarget}
        loading={approveClaimMutation.isPending}
        apiError={approveClaimError}
        onCancel={() => {
          setApproveClaimTarget(null);
          setApproveClaimError(null);
        }}
        onSubmit={(input) => void handleConfirmApproveClaim(input)}
      />
    </Box>
  );
}
