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
import {
  ApiError,
  getErrorDisplayMessage,
  type AdminBlockItem,
  type AdminUnitItem,
} from '../../../shared/api';
import type { CreateUnitInput } from './blocksUnitsQuery';

export interface AddUnitDialogProps {
  open: boolean;
  blocks: readonly AdminBlockItem[];
  defaultBlockId: string | null;
  loadedBlockUnits: readonly AdminUnitItem[];
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: CreateUnitInput) => void;
}

interface FieldErrors {
  blockId?: string;
  floorNo?: string;
  unitNo?: string;
}

const MIN_UNIT_NO_LENGTH = 1;
const MAX_UNIT_NO_LENGTH = 20;

function resolveUnitErrorText(error: ApiError): string {
  if (error.status === 409 && error.code === 'UNKNOWN_ERROR') {
    return t('pages.blocksUnits.duplicateConflictError');
  }
  return getErrorDisplayMessage(error, t);
}

export function AddUnitDialog({
  open,
  blocks,
  defaultBlockId,
  loadedBlockUnits,
  loading,
  apiError,
  onCancel,
  onSubmit,
}: AddUnitDialogProps) {
  const [blockId, setBlockId] = useState('');
  const [floorNo, setFloorNo] = useState('');
  const [unitNo, setUnitNo] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (open) {
      setBlockId(defaultBlockId ?? blocks[0]?.id ?? '');
      setFloorNo('');
      setUnitNo('');
      setFieldErrors({});
    }
  }, [open, defaultBlockId, blocks]);

  const mapFieldIssue = (field: keyof FieldErrors): string | undefined => {
    if (fieldErrors[field]) {
      return fieldErrors[field];
    }
    return apiError?.details.find((item) => item.field === field)?.issue;
  };

  const trimmedUnitNo = unitNo.trim();
  const isLoadedDuplicate =
    Boolean(blockId) &&
    trimmedUnitNo.length > 0 &&
    loadedBlockUnits.some(
      (unit) =>
        unit.blockId === blockId &&
        unit.unitNo.trim().toLowerCase() === trimmedUnitNo.toLowerCase(),
    );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    const errors: FieldErrors = {};
    const trimmedFloor = floorNo.trim();

    if (!blockId) {
      errors.blockId = t('pages.blocksUnits.unitBlockRequired');
    }

    if (!/^[1-9]\d*$/.test(trimmedFloor)) {
      errors.floorNo = t('pages.blocksUnits.validationUnitFloor');
    }

    if (trimmedUnitNo.length < MIN_UNIT_NO_LENGTH || trimmedUnitNo.length > MAX_UNIT_NO_LENGTH) {
      errors.unitNo = t('pages.blocksUnits.validationUnitNumberLength');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      blockId,
      floorNo: parseInt(trimmedFloor, 10),
      unitNo: trimmedUnitNo,
    });
  };

  const blockIssue = mapFieldIssue('blockId');
  const floorIssue = mapFieldIssue('floorNo');
  const unitIssue = mapFieldIssue('unitNo');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="add-unit-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="add-unit-dialog-title">
          {t('pages.blocksUnits.addUnitDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('pages.blocksUnits.addUnitDialogSubtitle')}
          </DialogContentText>

          <Stack spacing={2}>
            {apiError ? (
              <Alert severity="error" variant="outlined">
                {resolveUnitErrorText(apiError)}
              </Alert>
            ) : null}

            <TextField
              select
              required
              fullWidth
              size="small"
              label={t('pages.blocksUnits.unitBlockField')}
              value={blockId}
              disabled={loading || blocks.length === 0}
              error={Boolean(blockIssue)}
              helperText={blockIssue}
              onChange={(event) => {
                setBlockId(event.target.value);
                if (fieldErrors.blockId) {
                  setFieldErrors((prev) => ({ ...prev, blockId: undefined }));
                }
              }}
            >
              {blocks.map((block) => (
                <MenuItem key={block.id} value={block.id}>
                  {block.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.blocksUnits.unitFloorField')}
              placeholder={t('pages.blocksUnits.unitFloorPlaceholder')}
              value={floorNo}
              disabled={loading}
              error={Boolean(floorIssue)}
              helperText={floorIssue ?? t('pages.blocksUnits.unitFloorHint')}
              inputProps={{ inputMode: 'numeric' }}
              onChange={(event) => {
                setFloorNo(event.target.value);
                if (fieldErrors.floorNo) {
                  setFieldErrors((prev) => ({ ...prev, floorNo: undefined }));
                }
              }}
            />

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.blocksUnits.unitNumberField')}
              placeholder={t('pages.blocksUnits.unitNumberPlaceholder')}
              value={unitNo}
              disabled={loading}
              error={Boolean(unitIssue)}
              helperText={
                unitIssue ??
                t('pages.blocksUnits.unitNumberCharCount', { count: trimmedUnitNo.length })
              }
              onChange={(event) => {
                setUnitNo(event.target.value);
                if (fieldErrors.unitNo) {
                  setFieldErrors((prev) => ({ ...prev, unitNo: undefined }));
                }
              }}
            />

            {isLoadedDuplicate ? (
              <Alert severity="warning" variant="outlined">
                {t('pages.blocksUnits.validationUnitDuplicate')}
              </Alert>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading
              ? t('pages.blocksUnits.addingUnitSubmitButton')
              : t('pages.blocksUnits.addUnitSubmitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
