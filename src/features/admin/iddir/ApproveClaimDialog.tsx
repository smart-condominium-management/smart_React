import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../../../i18n';
import { ApiError, getErrorDisplayMessage, type IddirClaimItem } from '../../../shared/api';
import {
  compareMoneyStrings,
  formatMoney,
  isPositiveMoneyString,
  isValidMoneyInput,
  normalizeMoneyString,
} from '../../../shared/format';

export interface ApproveClaimDialogProps {
  open: boolean;
  claim: IddirClaimItem | null;
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: { amountApproved: string; adminNote?: string }) => void;
}

export function ApproveClaimDialog({
  open,
  claim,
  loading,
  apiError,
  onCancel,
  onSubmit,
}: ApproveClaimDialogProps) {
  const [amountApproved, setAmountApproved] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [amountValidationError, setAmountValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && claim) {
      const initialAmount = isValidMoneyInput(claim.amountRequested)
        ? normalizeMoneyString(claim.amountRequested)
        : claim.amountRequested;
      setAmountApproved(initialAmount);
      setAdminNote('');
      setAmountValidationError(null);
    }
  }, [open, claim]);

  if (!claim) {
    return null;
  }

  const isAboveRequested =
    isPositiveMoneyString(amountApproved) &&
    isValidMoneyInput(claim.amountRequested) &&
    compareMoneyStrings(amountApproved, claim.amountRequested) > 0;

  const serverAmountIssue = apiError?.details.find(
    (item) => item.field === 'amountApproved',
  )?.issue;
  const serverNoteIssue = apiError?.details.find((item) => item.field === 'adminNote')?.issue;
  const amountIssue = amountValidationError ?? serverAmountIssue ?? null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    if (!isPositiveMoneyString(amountApproved)) {
      setAmountValidationError(t('pages.iddir.amountApprovedInvalid'));
      return;
    }

    setAmountValidationError(null);
    const trimmedNote = adminNote.trim();
    onSubmit({
      amountApproved: normalizeMoneyString(amountApproved),
      ...(trimmedNote.length > 0 ? { adminNote: trimmedNote } : {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="approve-claim-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="approve-claim-dialog-title">
          {t('pages.iddir.approveClaimDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>
            {t('pages.iddir.approveClaimDialogDescription', {
              claimant: claim.claimant?.fullName ?? claim.claimantId,
              requested: formatMoney(claim.amountRequested),
            })}
          </DialogContentText>

          <Stack spacing={2}>
            <Alert severity="info" variant="outlined">
              {t('pages.iddir.approveClaimConfirmNote')}
            </Alert>

            {apiError ? (
              <Alert severity="error" variant="outlined">
                {getErrorDisplayMessage(apiError, t)}
              </Alert>
            ) : null}

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.iddir.amountApprovedField')}
              placeholder={t('pages.iddir.amountApprovedPlaceholder')}
              value={amountApproved}
              disabled={loading}
              error={Boolean(amountIssue)}
              helperText={amountIssue}
              inputProps={{ inputMode: 'decimal' }}
              onChange={(event) => {
                setAmountApproved(event.target.value);
                if (amountValidationError) {
                  setAmountValidationError(null);
                }
              }}
            />

            {isAboveRequested ? (
              <Alert severity="warning" variant="outlined">
                {t('pages.iddir.amountAboveRequestedWarning', {
                  requested: formatMoney(claim.amountRequested),
                })}
              </Alert>
            ) : null}

            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              maxRows={4}
              label={t('pages.iddir.adminNoteField')}
              placeholder={t('pages.iddir.adminNotePlaceholder')}
              value={adminNote}
              disabled={loading}
              error={Boolean(serverNoteIssue)}
              helperText={serverNoteIssue}
              onChange={(event) => setAdminNote(event.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading
              ? t('pages.iddir.approvingClaimSubmitButton')
              : t('pages.iddir.approveClaimSubmitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
