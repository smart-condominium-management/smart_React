import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../../../i18n';
import { ApiError, getErrorDisplayMessage } from '../../../shared/api';

const MAX_REASON_LENGTH = 200;
const OTHER_VALUE = 'OTHER';

const PRESET_OPTIONS = [
  { value: 'unreadableReceipt', labelKey: 'pages.payments.rejectPresets.unreadableReceipt' },
  { value: 'amountMismatch', labelKey: 'pages.payments.rejectPresets.amountMismatch' },
  { value: 'invalidReference', labelKey: 'pages.payments.rejectPresets.invalidReference' },
  { value: 'duplicateSubmission', labelKey: 'pages.payments.rejectPresets.duplicateSubmission' },
] as const;

export interface RejectPaymentDialogProps {
  open: boolean;
  residentName: string;
  referenceNumber: string;
  amountDisplay: string;
  loading: boolean;
  apiError: ApiError | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function RejectPaymentDialog({
  open,
  residentName,
  referenceNumber,
  amountDisplay,
  loading,
  apiError,
  onConfirm,
  onCancel,
}: RejectPaymentDialogProps) {
  const [selectedPreset, setSelectedPreset] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [validationErrorKey, setValidationErrorKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedPreset('');
      setCustomReason('');
      setValidationErrorKey(null);
    }
  }, [open]);

  const isOther = selectedPreset === OTHER_VALUE;
  const presetMatch = PRESET_OPTIONS.find((item) => item.value === selectedPreset);
  const resolvedReason = isOther ? customReason.trim() : presetMatch ? t(presetMatch.labelKey) : '';

  const hasApiReasonFieldError = Boolean(
    apiError?.details.some((detail) => detail.field === 'reason'),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    if (!resolvedReason) {
      setValidationErrorKey('pages.payments.rejectReasonRequired');
      return;
    }

    if (resolvedReason.length > MAX_REASON_LENGTH) {
      setValidationErrorKey('pages.payments.rejectReasonTooLong');
      return;
    }

    setValidationErrorKey(null);
    onConfirm(resolvedReason);
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="reject-payment-dialog-title"
      aria-describedby="reject-payment-dialog-description"
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="reject-payment-dialog-title">
          {t('pages.payments.rejectDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <DialogContentText id="reject-payment-dialog-description">
              {t('pages.payments.rejectDialogDescription', {
                reference: referenceNumber,
                amount: amountDisplay,
                resident: residentName,
              })}
            </DialogContentText>

            {apiError ? (
              <Alert severity="error" role="alert">
                {getErrorDisplayMessage(apiError, t)}
              </Alert>
            ) : null}

            <TextField
              select
              name="rejectPreset"
              label={t('pages.payments.rejectPresetLabel')}
              value={selectedPreset}
              onChange={(e) => {
                setSelectedPreset(e.target.value);
                setValidationErrorKey(null);
              }}
              error={(!isOther && Boolean(validationErrorKey)) || hasApiReasonFieldError}
              helperText={!isOther && validationErrorKey ? t(validationErrorKey) : undefined}
              disabled={loading}
              fullWidth
            >
              {PRESET_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </MenuItem>
              ))}
              <MenuItem value={OTHER_VALUE}>{t('pages.payments.rejectReasonOther')}</MenuItem>
            </TextField>

            {isOther ? (
              <TextField
                name="reason"
                label={t('pages.payments.rejectReasonCustomLabel')}
                placeholder={t('pages.payments.rejectReasonCustomPlaceholder')}
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setValidationErrorKey(null);
                }}
                error={Boolean(validationErrorKey) || hasApiReasonFieldError}
                helperText={
                  validationErrorKey
                    ? t(validationErrorKey)
                    : t('pages.payments.rejectReasonCharCount', {
                        count: customReason.trim().length,
                      })
                }
                multiline
                minRows={3}
                inputProps={{ maxLength: MAX_REASON_LENGTH }}
                disabled={loading}
                fullWidth
              />
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="error"
            disabled={loading || !resolvedReason || resolvedReason.length > MAX_REASON_LENGTH}
          >
            {t('pages.payments.rejectConfirmButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
