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
import { ApiError, getErrorDisplayMessage, type AdminBlockItem } from '../../../shared/api';
import type { CreateBlockInput } from './blocksUnitsQuery';

export interface AddBlockDialogProps {
  open: boolean;
  existingBlocks: readonly AdminBlockItem[];
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: CreateBlockInput) => void;
}

interface FieldErrors {
  name?: string;
  floors?: string;
}

const MIN_NAME_LENGTH = 1;
const MAX_NAME_LENGTH = 50;

function resolveBlockErrorText(error: ApiError): string {
  if (error.status === 409 && error.code === 'UNKNOWN_ERROR') {
    return t('pages.blocksUnits.duplicateConflictError');
  }
  return getErrorDisplayMessage(error, t);
}

export function AddBlockDialog({
  open,
  existingBlocks,
  loading,
  apiError,
  onCancel,
  onSubmit,
}: AddBlockDialogProps) {
  const [name, setName] = useState('');
  const [floors, setFloors] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (open) {
      setName('');
      setFloors('');
      setFieldErrors({});
    }
  }, [open]);

  const mapFieldIssue = (field: keyof FieldErrors): string | undefined => {
    if (fieldErrors[field]) {
      return fieldErrors[field];
    }
    return apiError?.details.find((item) => item.field === field)?.issue;
  };

  const trimmedName = name.trim();
  const isLoadedDuplicate =
    trimmedName.length > 0 &&
    existingBlocks.some((block) => block.name.trim().toLowerCase() === trimmedName.toLowerCase());

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    const errors: FieldErrors = {};
    const trimmedFloors = floors.trim();

    if (trimmedName.length < MIN_NAME_LENGTH || trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = t('pages.blocksUnits.validationBlockNameLength');
    }

    if (trimmedFloors.length > 0 && !/^[1-9]\d*$/.test(trimmedFloors)) {
      errors.floors = t('pages.blocksUnits.validationBlockFloors');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      name: trimmedName,
      ...(trimmedFloors.length > 0 ? { floors: parseInt(trimmedFloors, 10) } : {}),
    });
  };

  const nameIssue = mapFieldIssue('name');
  const floorsIssue = mapFieldIssue('floors');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="add-block-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="add-block-dialog-title">
          {t('pages.blocksUnits.addBlockDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('pages.blocksUnits.addBlockDialogSubtitle')}
          </DialogContentText>

          <Stack spacing={2}>
            {apiError ? (
              <Alert severity="error" variant="outlined">
                {resolveBlockErrorText(apiError)}
              </Alert>
            ) : null}

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.blocksUnits.blockNameField')}
              placeholder={t('pages.blocksUnits.blockNamePlaceholder')}
              value={name}
              disabled={loading}
              error={Boolean(nameIssue)}
              helperText={
                nameIssue ??
                t('pages.blocksUnits.blockNameCharCount', { count: trimmedName.length })
              }
              onChange={(event) => {
                setName(event.target.value);
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
            />

            {isLoadedDuplicate ? (
              <Alert severity="warning" variant="outlined">
                {t('pages.blocksUnits.validationBlockDuplicate')}
              </Alert>
            ) : null}

            <TextField
              fullWidth
              size="small"
              label={t('pages.blocksUnits.blockFloorsField')}
              placeholder={t('pages.blocksUnits.blockFloorsPlaceholder')}
              value={floors}
              disabled={loading}
              error={Boolean(floorsIssue)}
              helperText={floorsIssue ?? t('pages.blocksUnits.blockFloorsHint')}
              inputProps={{ inputMode: 'numeric' }}
              onChange={(event) => {
                setFloors(event.target.value);
                if (fieldErrors.floors) {
                  setFieldErrors((prev) => ({ ...prev, floors: undefined }));
                }
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading
              ? t('pages.blocksUnits.addingBlockSubmitButton')
              : t('pages.blocksUnits.addBlockSubmitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
