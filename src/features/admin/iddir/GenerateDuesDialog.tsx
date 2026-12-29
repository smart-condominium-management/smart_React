import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  type AdminIddirItem,
  type GenerateDuesResponse,
} from '../../../shared/api';
import { formatMoney } from '../../../shared/format';

export interface GenerateDuesDialogProps {
  open: boolean;
  iddir: AdminIddirItem | null;
  loading: boolean;
  apiError: ApiError | null;
  result: GenerateDuesResponse | null;
  onCancel: () => void;
  onConfirm: (period: string) => void;
}

const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export function GenerateDuesDialog({
  open,
  iddir,
  loading,
  apiError,
  result,
  onCancel,
  onConfirm,
}: GenerateDuesDialogProps) {
  const [period, setPeriod] = useState('');
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPeriod('');
      setStep('form');
      setValidationError(null);
    }
  }, [open]);

  if (!iddir) {
    return null;
  }

  const handleReviewSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = period.trim();
    if (!PERIOD_REGEX.test(trimmed)) {
      setValidationError(t('pages.iddir.duesPeriodInvalid'));
      return;
    }
    setValidationError(null);
    setStep('confirm');
  };

  if (result) {
    return (
      <Dialog
        open={open}
        onClose={onCancel}
        aria-labelledby="generate-dues-dialog-title"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="generate-dues-dialog-title">
          {t('pages.iddir.duesDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5}>
            <Alert severity="success" variant="outlined">
              {result.message}
            </Alert>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('pages.iddir.duesResultBatchLabel')}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {result.batchId}
              </Typography>
            </Paper>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" onClick={onCancel}>
            {t('common.close')}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="generate-dues-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      {step === 'form' ? (
        <form onSubmit={handleReviewSubmit} noValidate>
          <DialogTitle id="generate-dues-dialog-title">
            {t('pages.iddir.duesDialogTitle')}
          </DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              {t('pages.iddir.duesDialogSubtitle', {
                name: iddir.name,
                amount: formatMoney(iddir.monthlyContribution),
              })}
            </DialogContentText>
            <Stack spacing={2}>
              <Alert severity="warning" variant="outlined">
                {t('pages.iddir.duesNonIdempotentWarning')}
              </Alert>
              <TextField
                required
                fullWidth
                size="small"
                label={t('pages.iddir.duesPeriodField')}
                placeholder={t('pages.iddir.duesPeriodPlaceholder')}
                value={period}
                error={Boolean(validationError)}
                helperText={validationError ?? t('pages.iddir.duesPeriodHint')}
                onChange={(event) => {
                  setPeriod(event.target.value);
                  if (validationError) {
                    setValidationError(null);
                  }
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onCancel}>{t('common.cancel')}</Button>
            <Button type="submit" variant="contained">
              {t('pages.iddir.duesReviewButton')}
            </Button>
          </DialogActions>
        </form>
      ) : (
        <>
          <DialogTitle id="generate-dues-dialog-title">
            {t('pages.iddir.duesDialogTitle')}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={1.5}>
              {apiError ? (
                <Alert severity="error" variant="outlined">
                  {getErrorDisplayMessage(apiError, t)}
                </Alert>
              ) : null}
              <DialogContentText>
                {t('pages.iddir.duesConfirmBanner', { period: period.trim() })}
              </DialogContentText>
              <Alert severity="warning" variant="outlined">
                {t('pages.iddir.duesNonIdempotentWarning')}
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setStep('form')} disabled={loading}>
              {t('common.cancel')}
            </Button>
            <Button variant="contained" disabled={loading} onClick={() => onConfirm(period.trim())}>
              {loading ? t('pages.iddir.duesSubmittingButton') : t('pages.iddir.duesConfirmButton')}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
