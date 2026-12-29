import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { t, translateEnum } from '../../../i18n';
import { ApiError, getErrorDisplayMessage } from '../../../shared/api';
import { LANGUAGES, type Language } from '../../../shared/enums';
import { isPositiveMoneyString, normalizeMoneyString } from '../../../shared/format';
import type { CreateEqubInput } from './equbQuery';

export interface CreateEqubDialogProps {
  open: boolean;
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: CreateEqubInput) => void;
}

interface FormFieldErrors {
  name?: string;
  description?: string;
  originalLang?: string;
  contributionAmount?: string;
  cycleDays?: string;
  maxMembers?: string;
}

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;
const MIN_MEMBERS = 2;

export function CreateEqubDialog({
  open,
  loading,
  apiError,
  onCancel,
  onSubmit,
}: CreateEqubDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [originalLang, setOriginalLang] = useState<Language>('EN');
  const [contributionAmount, setContributionAmount] = useState('');
  const [cycleDays, setCycleDays] = useState('');
  const [maxMembers, setMaxMembers] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setOriginalLang('EN');
      setContributionAmount('');
      setCycleDays('');
      setMaxMembers('');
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

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    const errors: FormFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedAmount = contributionAmount.trim();
    const trimmedCycle = cycleDays.trim();
    const trimmedMax = maxMembers.trim();
    const trimmedDesc = description.trim();

    if (trimmedName.length < MIN_NAME_LENGTH || trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = t('pages.equb.validationNameLength');
    }

    if (!isPositiveMoneyString(trimmedAmount)) {
      errors.contributionAmount = t('pages.equb.validationContribution');
    }

    if (!/^[1-9]\d*$/.test(trimmedCycle)) {
      errors.cycleDays = t('pages.equb.validationCycleDays');
    }

    if (!/^[1-9]\d*$/.test(trimmedMax) || parseInt(trimmedMax, 10) < MIN_MEMBERS) {
      errors.maxMembers = t('pages.equb.validationMaxMembers');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      name: trimmedName,
      ...(trimmedDesc.length > 0 ? { description: trimmedDesc } : {}),
      originalLang,
      contributionAmount: normalizeMoneyString(trimmedAmount),
      cycleDays: parseInt(trimmedCycle, 10),
      maxMembers: parseInt(trimmedMax, 10),
    });
  };

  const nameIssue = mapServerFieldIssue('name');
  const descriptionIssue = mapServerFieldIssue('description');
  const langIssue = mapServerFieldIssue('originalLang');
  const contributionIssue = mapServerFieldIssue('contributionAmount');
  const cycleIssue = mapServerFieldIssue('cycleDays');
  const maxMembersIssue = mapServerFieldIssue('maxMembers');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="create-equb-dialog-title"
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleFormSubmit} noValidate>
        <DialogTitle id="create-equb-dialog-title">{t('pages.equb.createDialogTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('pages.equb.createDialogSubtitle')}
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
              label={t('pages.equb.nameField')}
              placeholder={t('pages.equb.namePlaceholder')}
              value={name}
              disabled={loading}
              error={Boolean(nameIssue)}
              helperText={nameIssue ?? t('pages.equb.nameCharCount', { count: name.trim().length })}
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
              label={t('pages.equb.descriptionField')}
              placeholder={t('pages.equb.descriptionPlaceholder')}
              value={description}
              disabled={loading}
              error={Boolean(descriptionIssue)}
              helperText={descriptionIssue}
              onChange={(event) => {
                setDescription(event.target.value);
                clearFieldError('description');
              }}
            />

            <FormControl size="small" fullWidth error={Boolean(langIssue)} disabled={loading}>
              <InputLabel id="create-equb-lang-label">
                {t('pages.equb.originalLangField')}
              </InputLabel>
              <Select
                labelId="create-equb-lang-label"
                label={t('pages.equb.originalLangField')}
                value={originalLang}
                onChange={(event) => {
                  setOriginalLang(event.target.value as Language);
                  clearFieldError('originalLang');
                }}
              >
                {LANGUAGES.map((lang) => (
                  <MenuItem key={lang} value={lang}>
                    {translateEnum('Language', lang)}
                  </MenuItem>
                ))}
              </Select>
              {langIssue ? <FormHelperText>{langIssue}</FormHelperText> : null}
            </FormControl>

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.equb.contributionField')}
              placeholder={t('pages.equb.contributionPlaceholder')}
              value={contributionAmount}
              disabled={loading}
              error={Boolean(contributionIssue)}
              helperText={contributionIssue ?? t('pages.equb.contributionHint')}
              inputProps={{ inputMode: 'decimal' }}
              onChange={(event) => {
                setContributionAmount(event.target.value);
                clearFieldError('contributionAmount');
              }}
            />

            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  size="small"
                  label={t('pages.equb.cycleDaysField')}
                  placeholder={t('pages.equb.cycleDaysPlaceholder')}
                  value={cycleDays}
                  disabled={loading}
                  error={Boolean(cycleIssue)}
                  helperText={cycleIssue}
                  inputProps={{ inputMode: 'numeric' }}
                  onChange={(event) => {
                    setCycleDays(event.target.value);
                    clearFieldError('cycleDays');
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  size="small"
                  label={t('pages.equb.maxMembersField')}
                  placeholder={t('pages.equb.maxMembersPlaceholder')}
                  value={maxMembers}
                  disabled={loading}
                  error={Boolean(maxMembersIssue)}
                  helperText={maxMembersIssue}
                  inputProps={{ inputMode: 'numeric' }}
                  onChange={(event) => {
                    setMaxMembers(event.target.value);
                    clearFieldError('maxMembers');
                  }}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? t('pages.equb.creatingSubmitButton') : t('pages.equb.createSubmitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
