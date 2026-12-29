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
import { formatPhone, isPositiveMoneyString, normalizeMoneyString } from '../../../shared/format';
import { useActiveResidentsForLeaderQuery, type CreateIddirInput } from './iddirQuery';

export interface CreateIddirDialogProps {
  open: boolean;
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: CreateIddirInput) => void;
}

interface FormFieldErrors {
  name?: string;
  description?: string;
  monthlyContribution?: string;
  leaderId?: string;
}

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;

export function CreateIddirDialog({
  open,
  loading,
  apiError,
  onCancel,
  onSubmit,
}: CreateIddirDialogProps) {
  const residentsQuery = useActiveResidentsForLeaderQuery(open);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [leaderId, setLeaderId] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setMonthlyContribution('');
      setLeaderId('');
      setFieldErrors({});
    }
  }, [open]);

  const mapServerFieldIssue = (field: keyof FormFieldErrors): string | undefined => {
    if (fieldErrors[field]) {
      return fieldErrors[field];
    }
    const detail = apiError?.details.find((item) => item.field === field);
    return detail?.issue;
  };

  const clearFieldError = (field: keyof FormFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    const errors: FormFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedAmount = monthlyContribution.trim();
    const trimmedDesc = description.trim();

    if (trimmedName.length < MIN_NAME_LENGTH || trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = t('pages.iddir.validationNameLength');
    }

    if (!isPositiveMoneyString(trimmedAmount)) {
      errors.monthlyContribution = t('pages.iddir.validationContribution');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      name: trimmedName,
      ...(trimmedDesc.length > 0 ? { description: trimmedDesc } : {}),
      monthlyContribution: normalizeMoneyString(trimmedAmount),
      ...(leaderId ? { leaderId } : {}),
    });
  };

  const activeResidents = residentsQuery.data ?? [];
  const nameIssue = mapServerFieldIssue('name');
  const descriptionIssue = mapServerFieldIssue('description');
  const contributionIssue = mapServerFieldIssue('monthlyContribution');
  const leaderIssue = mapServerFieldIssue('leaderId');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="create-iddir-dialog-title"
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="create-iddir-dialog-title">
          {t('pages.iddir.createDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('pages.iddir.createDialogSubtitle')}
          </DialogContentText>

          <Stack spacing={2}>
            {apiError ? (
              <Alert severity="error" variant="outlined">
                {getErrorDisplayMessage(apiError, t)}
              </Alert>
            ) : null}

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.iddir.nameField')}
              placeholder={t('pages.iddir.namePlaceholder')}
              value={name}
              disabled={loading}
              error={Boolean(nameIssue)}
              helperText={
                nameIssue ?? t('pages.iddir.nameCharCount', { count: name.trim().length })
              }
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError('name');
              }}
            />

            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              maxRows={4}
              label={t('pages.iddir.descriptionField')}
              placeholder={t('pages.iddir.descriptionPlaceholder')}
              value={description}
              disabled={loading}
              error={Boolean(descriptionIssue)}
              helperText={descriptionIssue}
              onChange={(event) => {
                setDescription(event.target.value);
                clearFieldError('description');
              }}
            />

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.iddir.monthlyContributionField')}
              placeholder={t('pages.iddir.monthlyContributionPlaceholder')}
              value={monthlyContribution}
              disabled={loading}
              error={Boolean(contributionIssue)}
              helperText={contributionIssue ?? t('pages.iddir.monthlyContributionHint')}
              inputProps={{ inputMode: 'decimal' }}
              onChange={(event) => {
                setMonthlyContribution(event.target.value);
                clearFieldError('monthlyContribution');
              }}
            />

            <TextField
              select
              fullWidth
              size="small"
              label={t('pages.iddir.leaderField')}
              value={leaderId}
              disabled={loading || residentsQuery.isLoading}
              error={Boolean(leaderIssue)}
              helperText={leaderIssue}
              onChange={(event) => {
                setLeaderId(event.target.value);
                clearFieldError('leaderId');
              }}
            >
              <MenuItem value="">{t('pages.iddir.leaderNoneOption')}</MenuItem>
              {activeResidents.map((resident) => (
                <MenuItem key={resident.id} value={resident.id}>
                  {`${resident.fullName} (${formatPhone(resident.phoneNumber)})`}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? t('pages.iddir.creatingSubmitButton') : t('pages.iddir.createSubmitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
