import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { t, translateEnum } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  getErrorMessageKey,
  type CashPaymentResponse,
} from '../../../shared/api';
import {
  formatMoney,
  formatPhone,
  isPositiveMoneyString,
  normalizeMoneyString,
} from '../../../shared/format';
import { ErrorState, LoadingState, StatusChip, useToast } from '../../../shared/ui';
import { useActiveResidentsForCashQuery, useCashPaymentMutation } from './paymentsQuery';

export interface CashPaymentDialogProps {
  open: boolean;
  onClose: () => void;
}

type CashStep = 'form' | 'confirm' | 'result';

export function CashPaymentDialog({ open, onClose }: CashPaymentDialogProps) {
  const { showToast } = useToast();
  const residentsQuery = useActiveResidentsForCashQuery(open);
  const cashMutation = useCashPaymentMutation();

  const [step, setStep] = useState<CashStep>('form');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [userErrorKey, setUserErrorKey] = useState<string | null>(null);
  const [amountErrorKey, setAmountErrorKey] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [highlightedFields, setHighlightedFields] = useState<Set<string>>(new Set());
  const [cashResult, setCashResult] = useState<CashPaymentResponse | null>(null);

  useEffect(() => {
    if (open) {
      setStep('form');
      setSelectedUserId('');
      setAmountInput('');
      setUserErrorKey(null);
      setAmountErrorKey(null);
      setApiError(null);
      setHighlightedFields(new Set());
      setCashResult(null);
    }
  }, [open]);

  const activeResidents = residentsQuery.data ?? [];
  const selectedResident = activeResidents.find((r) => r.id === selectedUserId) ?? null;
  const residentsLoadErrorCode =
    residentsQuery.error instanceof ApiError ? residentsQuery.error.code : undefined;

  const handleReviewSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUserErrorKey(null);
    setAmountErrorKey(null);
    setApiError(null);
    setHighlightedFields(new Set());

    let invalid = false;
    if (!selectedUserId) {
      setUserErrorKey('pages.payments.cashResidentRequired');
      invalid = true;
    }
    if (!isPositiveMoneyString(amountInput)) {
      setAmountErrorKey('pages.payments.cashAmountInvalid');
      invalid = true;
    }
    if (invalid) {
      return;
    }
    setStep('confirm');
  };

  const handleConfirmRecord = async () => {
    if (cashMutation.isPending) {
      return;
    }
    setApiError(null);
    setHighlightedFields(new Set());

    const normalizedAmount = normalizeMoneyString(amountInput);

    try {
      const created = await cashMutation.mutateAsync({
        userId: selectedUserId,
        amount: normalizedAmount,
      });
      setCashResult(created);
      setStep('result');
      showToast(t('pages.payments.cashSuccessToast'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setApiError(apiErr);
      if (apiErr.details.length > 0) {
        setHighlightedFields(new Set(apiErr.details.map((d) => d.field)));
      }
      setStep('form');
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const normalizedDisplayAmount = isPositiveMoneyString(amountInput)
    ? formatMoney(normalizeMoneyString(amountInput))
    : '—';

  return (
    <Dialog
      open={open}
      onClose={cashMutation.isPending ? undefined : onClose}
      aria-labelledby="cash-payment-dialog-title"
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle id="cash-payment-dialog-title">
        {step === 'result'
          ? t('pages.payments.cashResultTitle')
          : t('pages.payments.cashDialogTitle')}
      </DialogTitle>

      {step === 'form' ? (
        <form onSubmit={handleReviewSubmit} noValidate>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <DialogContentText>{t('pages.payments.cashDialogDescription')}</DialogContentText>

              {apiError ? (
                <Alert severity="error" role="alert">
                  {getErrorDisplayMessage(apiError, t)}
                </Alert>
              ) : null}

              {residentsQuery.isLoading ? (
                <LoadingState />
              ) : residentsQuery.isError ? (
                <ErrorState
                  message={t(getErrorMessageKey(residentsLoadErrorCode))}
                  onRetry={() => void residentsQuery.refetch()}
                />
              ) : activeResidents.length === 0 ? (
                <Alert severity="info">{t('pages.payments.cashNoActiveResidents')}</Alert>
              ) : (
                <>
                  <TextField
                    select
                    name="userId"
                    label={t('pages.payments.cashResidentLabel')}
                    value={selectedUserId}
                    onChange={(e) => {
                      setSelectedUserId(e.target.value);
                      setUserErrorKey(null);
                    }}
                    error={Boolean(userErrorKey) || highlightedFields.has('userId')}
                    helperText={userErrorKey ? t(userErrorKey) : undefined}
                    disabled={cashMutation.isPending}
                    fullWidth
                  >
                    {activeResidents.map((resident) => (
                      <MenuItem key={resident.id} value={resident.id}>
                        {resident.unit
                          ? `${resident.fullName} · ${resident.unit.unitNo} (${formatPhone(resident.phoneNumber)})`
                          : `${resident.fullName} (${formatPhone(resident.phoneNumber)})`}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    name="amount"
                    label={t('pages.payments.cashAmountLabel')}
                    placeholder={t('pages.payments.cashAmountPlaceholder')}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setAmountErrorKey(null);
                    }}
                    error={Boolean(amountErrorKey) || highlightedFields.has('amount')}
                    helperText={
                      amountErrorKey ? t(amountErrorKey) : t('pages.payments.cashAmountHint')
                    }
                    inputProps={{ inputMode: 'decimal' }}
                    disabled={cashMutation.isPending}
                    fullWidth
                  />
                </>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onClose} disabled={cashMutation.isPending}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                cashMutation.isPending ||
                residentsQuery.isLoading ||
                residentsQuery.isError ||
                activeResidents.length === 0
              }
            >
              {t('pages.payments.cashContinueButton')}
            </Button>
          </DialogActions>
        </form>
      ) : null}

      {step === 'confirm' ? (
        <>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Alert severity="info">
                {t('pages.payments.cashConfirmBanner', {
                  amount: normalizedDisplayAmount,
                  resident: selectedResident?.fullName ?? '—',
                })}
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setStep('form')} disabled={cashMutation.isPending}>
              {t('pages.payments.cashBackButton')}
            </Button>
            <Button
              variant="contained"
              onClick={() => void handleConfirmRecord()}
              disabled={cashMutation.isPending}
              startIcon={
                cashMutation.isPending ? <CircularProgress size={16} color="inherit" /> : undefined
              }
            >
              {t('pages.payments.cashConfirmSubmitButton')}
            </Button>
          </DialogActions>
        </>
      ) : null}

      {step === 'result' && cashResult ? (
        <>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Stack spacing={1.25}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {t('pages.payments.referenceLabel')}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {cashResult.referenceNumber}
                      </Typography>
                    </Box>
                    <StatusChip
                      status={cashResult.status}
                      label={translateEnum('PaymentStatus', cashResult.status)}
                    />
                  </Stack>
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {t('pages.payments.amountLabel')}
                    </Typography>
                    <Typography variant="body1" fontWeight={700}>
                      {formatMoney(cashResult.amount)}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>

              <Divider />

              <Stack spacing={1.25}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {t('pages.payments.appliedToTitle')}
                </Typography>
                {!cashResult.allocations || cashResult.allocations.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    {t('pages.payments.noAllocationsNote')}
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {cashResult.allocations.map((alloc) => (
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
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button variant="contained" onClick={onClose}>
              {t('common.close')}
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
