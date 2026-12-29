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

const MAX_REASON_LENGTH = 500;
const OTHER_VALUE = 'OTHER';

const PRESET_OPTIONS = [
  { value: 'blurryId', labelKey: 'pages.residents.rejectPresets.blurryId' },
  { value: 'nameMismatch', labelKey: 'pages.residents.rejectPresets.nameMismatch' },
  { value: 'wrongUnit', labelKey: 'pages.residents.rejectPresets.wrongUnit' },
  { value: 'duplicateAccount', labelKey: 'pages.residents.rejectPresets.duplicateAccount' },
] as const;

export interface RejectResidentDialogProps {
  open: boolean;
  residentName: string;
  loading: boolean;
  apiError: ApiError | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function RejectResidentDialog({
  open,
  residentName,
  loading,
  apiError,
  onConfirm,
  onCancel,
}: RejectResidentDialogProps) {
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
      setValidationErrorKey('pages.residents.rejectReasonRequired');
      return;
    }

    if (resolvedReason.length > MAX_REASON_LENGTH) {
      setValidationErrorKey('pages.residents.rejectReasonTooLong');
      return;
    }

    setValidationErrorKey(null);
    onConfirm(resolvedReason);
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="reject-resident-dialog-title"
      aria-describedby="reject-resident-dialog-description"
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="reject-resident-dialog-title">
          {t('pages.residents.rejectDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <DialogContentText id="reject-resident-dialog-description">
              {t('pages.residents.rejectDialogDescription', { name: residentName })}
            </DialogContentText>

            {apiError ? (
              <Alert severity="error" role="alert">
                {getErrorDisplayMessage(apiError, t)}
              </Alert>
            ) : null}

            <TextField
              select
              name="rejectPreset"
              label={t('pages.residents.rejectPresetLabel')}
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
              <MenuItem value={OTHER_VALUE}>{t('pages.residents.rejectReasonOther')}</MenuItem>
            </TextField>

            {isOther ? (
              <TextField
                name="reason"
                label={t('pages.residents.rejectReasonCustomLabel')}
                placeholder={t('pages.residents.rejectReasonCustomPlaceholder')}
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setValidationErrorKey(null);
                }}
                error={Boolean(validationErrorKey) || hasApiReasonFieldError}
                helperText={
                  validationErrorKey
                    ? t(validationErrorKey)
                    : t('pages.residents.rejectReasonCharCount', {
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
            {t('pages.residents.rejectConfirmButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
