import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  Button,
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
  getErrorDisplayMessage,
  getErrorMessageKey,
  queryKeys,
  type AdminPaymentItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type { PaymentStatus } from '../../../shared/enums';
import { formatMoney } from '../../../shared/format';
import { ConfirmDialog, DataTable, NotAvailable, PageHeader, useToast } from '../../../shared/ui';
import { CashPaymentDialog } from './CashPaymentDialog';
import { createPaymentColumns } from './paymentColumns';
import { PaymentDetailPanel, type ApprovedPaymentSummary } from './PaymentDetailPanel';
import { RejectPaymentDialog } from './RejectPaymentDialog';
import {
  APPROVED_PAYMENT_STATUS,
  PENDING_PAYMENT_STATUS,
  REJECTED_PAYMENT_STATUS,
  useApprovePaymentMutation,
  usePaymentsQuery,
  usePendingPaymentsTabCount,
  useRejectPaymentMutation,
} from './paymentsQuery';

const EMPTY_MESSAGE_KEYS: Record<PaymentStatus, { titleKey: string; descriptionKey: string }> = {
  PENDING: {
    titleKey: 'pages.payments.emptyPendingTitle',
    descriptionKey: 'pages.payments.emptyPendingDescription',
  },
  APPROVED: {
    titleKey: 'pages.payments.emptyApprovedTitle',
    descriptionKey: 'pages.payments.emptyApprovedDescription',
  },
  REJECTED: {
    titleKey: 'pages.payments.emptyRejectedTitle',
    descriptionKey: 'pages.payments.emptyRejectedDescription',
  },
};

export function PaymentsPage() {
  const { t, translateEnum } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [statusTab, setStatusTab] = useState<PaymentStatus>(PENDING_PAYMENT_STATUS);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [approvedSummary, setApprovedSummary] = useState<ApprovedPaymentSummary | null>(null);

  const [approveTarget, setApproveTarget] = useState<AdminPaymentItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminPaymentItem | null>(null);
  const [rejectError, setRejectError] = useState<ApiError | null>(null);
  const [cashOpen, setCashOpen] = useState(false);

  const canListPayments = isCapabilityEnabled('paymentsList');
  const canCashPayment = isCapabilityEnabled('paymentsCash');

  const paymentsQuery = usePaymentsQuery(statusTab, page);
  const pendingCountQuery = usePendingPaymentsTabCount();
  const approveMutation = useApprovePaymentMutation();
  const rejectMutation = useRejectPaymentMutation();

  const pendingTotal =
    statusTab === PENDING_PAYMENT_STATUS
      ? (paymentsQuery.data?.meta?.total ?? pendingCountQuery.data)
      : pendingCountQuery.data;

  const loadedRows = useMemo(() => paymentsQuery.data?.items ?? [], [paymentsQuery.data?.items]);

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return loadedRows;
    }
    return loadedRows.filter((row) => {
      const residentMatch = (row.payer?.fullName ?? '').toLowerCase().includes(query);
      const refMatch = row.referenceNumber.toLowerCase().includes(query);
      return residentMatch || refMatch;
    });
  }, [loadedRows, searchTerm]);

  const selectedPayment = useMemo(
    () => loadedRows.find((item) => item.id === selectedPaymentId) ?? null,
    [loadedRows, selectedPaymentId],
  );

  const columns = useMemo(() => createPaymentColumns(t, translateEnum), [t, translateEnum]);

  const handleTabChange = (_event: SyntheticEvent, nextStatus: PaymentStatus) => {
    setStatusTab(nextStatus);
    setPage(1);
    setSelectedPaymentId(null);
    setApprovedSummary(null);
  };

  const handleMutationError = async (err: unknown, mode: 'approve' | 'reject') => {
    const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);

    if (apiErr.code === 'INVALID_STATE') {
      setApproveTarget(null);
      setRejectTarget(null);
      setRejectError(null);
      setSelectedPaymentId(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
      showToast(getErrorDisplayMessage(apiErr, t), 'warning');
      return;
    }

    if (mode === 'reject') {
      setRejectError(apiErr);
    } else {
      setApproveTarget(null);
      if (apiErr.code === 'NOT_FOUND') {
        setSelectedPaymentId(null);
        await queryClient.invalidateQueries({ queryKey: queryKeys.payments });
      }
    }
    showToast(getErrorDisplayMessage(apiErr, t), 'error');
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget || approveMutation.isPending) {
      return;
    }
    const target = approveTarget;
    try {
      const response = await approveMutation.mutateAsync(target.id);
      setApproveTarget(null);
      setSelectedPaymentId(null);
      setApprovedSummary({
        residentName: target.payer?.fullName ?? '—',
        referenceNumber: target.referenceNumber,
        response,
      });
      showToast(t('pages.payments.approveSuccess'), 'success');
    } catch (err) {
      await handleMutationError(err, 'approve');
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTarget || rejectMutation.isPending) {
      return;
    }
    setRejectError(null);
    try {
      await rejectMutation.mutateAsync({
        paymentId: rejectTarget.id,
        reason,
      });
      setRejectTarget(null);
      setSelectedPaymentId(null);
      showToast(t('pages.payments.rejectSuccess'), 'success');
    } catch (err) {
      await handleMutationError(err, 'reject');
    }
  };

  const cashButton = (
    <Button
      variant="contained"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCashPayment}
      onClick={() => setCashOpen(true)}
    >
      {t('pages.payments.cashButton')}
    </Button>
  );

  if (!canListPayments) {
    return (
      <>
        <PageHeader
          title={t('pages.payments.title')}
          subtitle={t('pages.payments.subtitle')}
          actions={
            canCashPayment ? (
              cashButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{cashButton}</NotAvailable>
            )
          }
        />
        <NotAvailable title={t('pages.payments.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const isSearchFilteringEmpty = searchTerm.trim().length > 0 && loadedRows.length > 0;
  const emptyMeta = isSearchFilteringEmpty
    ? {
        titleKey: 'pages.payments.emptySearchTitle',
        descriptionKey: 'pages.payments.emptySearchDescription',
      }
    : EMPTY_MESSAGE_KEYS[statusTab];

  const listErrorCode =
    paymentsQuery.error instanceof ApiError ? paymentsQuery.error.code : undefined;

  return (
    <Box>
      <PageHeader
        title={t('pages.payments.title')}
        subtitle={t('pages.payments.subtitle')}
        actions={
          canCashPayment ? (
            cashButton
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{cashButton}</NotAvailable>
          )
        }
      />

      <Paper variant="outlined" sx={{ mb: 2.5, borderRadius: 2 }}>
        <Tabs
          value={statusTab}
          onChange={handleTabChange}
          aria-label={t('pages.payments.tabsAriaLabel')}
          sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab
            value={PENDING_PAYMENT_STATUS}
            label={
              pendingTotal !== undefined
                ? t('pages.payments.tabs.pendingWithCount', { count: pendingTotal })
                : t('pages.payments.tabs.pending')
            }
          />
          <Tab value={APPROVED_PAYMENT_STATUS} label={t('pages.payments.tabs.approved')} />
          <Tab value={REJECTED_PAYMENT_STATUS} label={t('pages.payments.tabs.rejected')} />
        </Tabs>

        <Box sx={{ p: 2 }}>
          <Stack spacing={0.75}>
            <TextField
              size="small"
              label={t('pages.payments.searchLabel')}
              placeholder={t('pages.payments.searchPlaceholder')}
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
              {t('pages.payments.searchHint')}
            </Typography>
          </Stack>
        </Box>
      </Paper>

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={8.5}>
          <DataTable
            columns={columns}
            rows={filteredRows}
            getRowId={(row) => row.id}
            loading={paymentsQuery.isLoading}
            errorMessage={paymentsQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void paymentsQuery.refetch()}
            emptyTitle={t(emptyMeta.titleKey)}
            emptyDescription={t(emptyMeta.descriptionKey)}
            onRowClick={(row) => {
              setSelectedPaymentId(row.id);
              setApprovedSummary(null);
            }}
            selectedRowId={selectedPayment?.id ?? null}
            page={paymentsQuery.data?.meta?.page ?? page}
            totalPages={paymentsQuery.data?.meta?.totalPages ?? 1}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setSelectedPaymentId(null);
              setApprovedSummary(null);
            }}
          />
        </Grid>

        <Grid item xs={12} lg={3.5}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <PaymentDetailPanel
              payment={selectedPayment}
              approvedSummary={approvedSummary}
              mutating={approveMutation.isPending || rejectMutation.isPending}
              onDismissSummary={() => setApprovedSummary(null)}
              onRequestApprove={(payment) => setApproveTarget(payment)}
              onRequestReject={(payment) => {
                setRejectError(null);
                setRejectTarget(payment);
              }}
            />
          </Box>
        </Grid>
      </Grid>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title={t('pages.payments.approveConfirmTitle')}
        description={
          approveTarget
            ? t('pages.payments.approveConfirmDescription', {
                amount: formatMoney(approveTarget.amount),
                resident: approveTarget.payer?.fullName ?? '—',
                reference: approveTarget.referenceNumber,
              })
            : ''
        }
        confirmLabel={t('pages.payments.approveButton')}
        confirmColor="primary"
        loading={approveMutation.isPending}
        onCancel={() => setApproveTarget(null)}
        onConfirm={() => void handleConfirmApprove()}
      />

      <RejectPaymentDialog
        open={Boolean(rejectTarget)}
        residentName={rejectTarget?.payer?.fullName ?? '—'}
        referenceNumber={rejectTarget?.referenceNumber ?? ''}
        amountDisplay={formatMoney(rejectTarget?.amount)}
        loading={rejectMutation.isPending}
        apiError={rejectError}
        onCancel={() => {
          setRejectTarget(null);
          setRejectError(null);
        }}
        onConfirm={(reason) => void handleConfirmReject(reason)}
      />

      <CashPaymentDialog open={cashOpen} onClose={() => setCashOpen(false)} />
    </Box>
  );
}
