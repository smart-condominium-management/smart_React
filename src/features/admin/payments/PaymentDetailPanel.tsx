import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Alert, Box, Button, Divider, Paper, Stack, Typography } from '@mui/material';
import { t, translateEnum } from '../../../i18n';
import type { AdminPaymentItem, ApprovePaymentResponse } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatMoney } from '../../../shared/format';
import { EmptyState, NotAvailable, ProtectedImage, StatusChip } from '../../../shared/ui';
import { PENDING_PAYMENT_STATUS, REJECTED_PAYMENT_STATUS } from './paymentsQuery';

export interface ApprovedPaymentSummary {
  residentName: string;
  referenceNumber: string;
  response: ApprovePaymentResponse;
}

export interface PaymentDetailPanelProps {
  payment: AdminPaymentItem | null;
  approvedSummary: ApprovedPaymentSummary | null;
  mutating: boolean;
  onDismissSummary: () => void;
  onRequestApprove: (payment: AdminPaymentItem) => void;
  onRequestReject: (payment: AdminPaymentItem) => void;
}

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500}>
        {value}
      </Typography>
    </Box>
  );
}

export function PaymentDetailPanel({
  payment,
  approvedSummary,
  mutating,
  onDismissSummary,
  onRequestApprove,
  onRequestReject,
}: PaymentDetailPanelProps) {
  if (!payment && approvedSummary) {
    const { residentName, referenceNumber, response } = approvedSummary;
    return (
      <Paper
        variant="outlined"
        sx={{ p: 3, borderRadius: 2 }}
        aria-label={t('pages.payments.appliedToTitle')}
      >
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1} alignItems="center">
              <CheckCircleOutlineIcon color="success" fontSize="small" />
              <Typography variant="h6" fontWeight={700}>
                {t('pages.payments.appliedToTitle')}
              </Typography>
            </Stack>
            <StatusChip
              status={response.status}
              label={translateEnum('PaymentStatus', response.status)}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            {t('pages.payments.appliedToSubtitle', {
              reference: referenceNumber,
              resident: residentName,
            })}
          </Typography>

          <Divider />

          {response.allocations.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('pages.payments.noAllocationsNote')}
            </Typography>
          ) : (
            <Stack spacing={1.25}>
              {response.allocations.map((alloc) => (
                <Paper
                  key={alloc.chargeId}
                  variant="outlined"
                  sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'background.default' }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={1}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {t('pages.payments.chargeIdLabel')}
                      </Typography>
                      <Typography variant="body2" fontWeight={500} noWrap>
                        {alloc.chargeId}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {t('pages.payments.allocatedAmountLabel')}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {formatMoney(alloc.amount)}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.payments.remainingBalanceLabel')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {formatMoney(response.remainingBalance)}
            </Typography>
          </Box>

          <Button variant="outlined" size="small" onClick={onDismissSummary}>
            {t('pages.payments.dismissSummary')}
          </Button>
        </Stack>
      </Paper>
    );
  }

  if (!payment) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.payments.selectPromptTitle')}
          description={t('pages.payments.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const isPending = payment.status === PENDING_PAYMENT_STATUS;
  const isRejected = payment.status === REJECTED_PAYMENT_STATUS;
  const canApprove = isCapabilityEnabled('paymentsApprove');
  const canReject = isCapabilityEnabled('paymentsReject');
  const residentName = payment.payer?.fullName ?? '—';

  const approveButton = (
    <Button
      variant="contained"
      color="primary"
      disabled={mutating || !canApprove}
      onClick={() => onRequestApprove(payment)}
      fullWidth
    >
      {t('pages.payments.approveButton')}
    </Button>
  );

  const rejectButton = (
    <Button
      variant="outlined"
      color="error"
      disabled={mutating || !canReject}
      onClick={() => onRequestReject(payment)}
      fullWidth
    >
      {t('pages.payments.rejectButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.payments.detailTitle')}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.payments.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700} noWrap>
              {residentName}
            </Typography>
          </Box>
          <StatusChip
            status={payment.status}
            label={translateEnum('PaymentStatus', payment.status)}
          />
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <DetailRow
            label={t('pages.payments.unitLabel')}
            value={payment.payer?.unit?.unitNo ?? '—'}
          />
          <DetailRow label={t('pages.payments.referenceLabel')} value={payment.referenceNumber} />
          <DetailRow label={t('pages.payments.amountLabel')} value={formatMoney(payment.amount)} />
          <DetailRow
            label={t('pages.payments.methodLabel')}
            value={translateEnum('PaymentMethod', payment.method)}
          />
          <DetailRow
            label={t('pages.payments.submittedLabel')}
            value={formatDateTime(payment.createdAt)}
          />
          {payment.approvedAt ? (
            <DetailRow
              label={t('pages.payments.reviewedLabel')}
              value={formatDateTime(payment.approvedAt)}
            />
          ) : null}
        </Stack>

        {isRejected && payment.rejectionReason ? (
          <Alert severity="error" variant="outlined">
            <Typography variant="caption" fontWeight={700} display="block">
              {t('pages.payments.rejectionReasonLabel')}
            </Typography>
            <Typography variant="body2">{payment.rejectionReason}</Typography>
          </Alert>
        ) : null}

        <Divider />

        <Stack spacing={1}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.payments.receiptTitle')}
          </Typography>
          {payment.receiptUrl ? (
            <ProtectedImage
              src={payment.receiptUrl}
              alt={t('pages.payments.receiptAlt')}
              height={200}
            />
          ) : (
            <Box
              sx={{
                borderRadius: 2,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'action.hover',
                py: 3,
                px: 2,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.75,
                color: 'text.secondary',
              }}
            >
              <ReceiptLongOutlinedIcon fontSize="small" />
              <Typography variant="caption">{t('pages.payments.noReceiptAttached')}</Typography>
            </Box>
          )}
        </Stack>

        {isPending ? (
          <>
            <Divider />
            <Stack direction="row" spacing={1.5}>
              {canApprove ? (
                approveButton
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>{approveButton}</NotAvailable>
              )}
              {canReject ? (
                rejectButton
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>{rejectButton}</NotAvailable>
              )}
            </Stack>
          </>
        ) : null}
      </Stack>
    </Paper>
  );
}
