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
import { LANGUAGES, ROOM_MODELS, type Language, type RoomModel } from '../../../shared/enums';
import { isPositiveMoneyString, normalizeMoneyString } from '../../../shared/format';
import { isValidEthiopianPhone, normalizeEthiopianPhone } from '../../auth/phone';
import type { CreateRoomInput } from './communityQuery';

export interface AddRoomDialogProps {
  open: boolean;
  loading: boolean;
  apiError: ApiError | null;
  onCancel: () => void;
  onSubmit: (input: CreateRoomInput) => void;
}

interface FieldErrors {
  model?: string;
  price?: string;
  originalLang?: string;
  title?: string;
  description?: string;
  blockName?: string;
  floorNo?: string;
  contactPhone?: string;
}

const MIN_TITLE_LEN = 2;
const MAX_TITLE_LEN = 100;
const MAX_DESC_LEN = 1000;

export function AddRoomDialog({ open, loading, apiError, onCancel, onSubmit }: AddRoomDialogProps) {
  const [model, setModel] = useState<RoomModel>('STUDIO');
  const [price, setPrice] = useState('');
  const [originalLang, setOriginalLang] = useState<Language>('EN');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [blockName, setBlockName] = useState('');
  const [floorNo, setFloorNo] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (open) {
      setModel('STUDIO');
      setPrice('');
      setOriginalLang('EN');
      setTitle('');
      setDescription('');
      setBlockName('');
      setFloorNo('');
      setContactPhone('');
      setFieldErrors({});
    }
  }, [open]);

  const mapFieldIssue = (field: keyof FieldErrors): string | undefined => {
    if (fieldErrors[field]) {
      return fieldErrors[field];
    }
    return apiError?.details.find((item) => item.field === field)?.issue;
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    const errors: FieldErrors = {};
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedPrice = price.trim();
    const trimmedBlock = blockName.trim();
    const trimmedFloor = floorNo.trim();
    const normalizedPhone = normalizeEthiopianPhone(contactPhone);

    if (trimmedTitle.length < MIN_TITLE_LEN || trimmedTitle.length > MAX_TITLE_LEN) {
      errors.title = t('pages.community.rooms.validationTitleLength');
    }

    if (trimmedDesc.length > MAX_DESC_LEN) {
      errors.description = t('pages.community.rooms.validationDescriptionMax');
    }

    if (!isPositiveMoneyString(trimmedPrice)) {
      errors.price = t('pages.community.rooms.validationPrice');
    }

    if (trimmedFloor.length > 0 && !/^[1-9]\d*$/.test(trimmedFloor)) {
      errors.floorNo = t('pages.community.rooms.validationFloorNo');
    }

    if (!isValidEthiopianPhone(normalizedPhone)) {
      errors.contactPhone = t('pages.community.rooms.validationPhone');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      model,
      price: normalizeMoneyString(trimmedPrice),
      originalLang,
      title: trimmedTitle,
      ...(trimmedDesc.length > 0 ? { description: trimmedDesc } : {}),
      ...(trimmedBlock.length > 0 ? { blockName: trimmedBlock } : {}),
      ...(trimmedFloor.length > 0 ? { floorNo: parseInt(trimmedFloor, 10) } : {}),
      contactPhone: normalizedPhone,
    });
  };

  const modelIssue = mapFieldIssue('model');
  const priceIssue = mapFieldIssue('price');
  const langIssue = mapFieldIssue('originalLang');
  const titleIssue = mapFieldIssue('title');
  const descIssue = mapFieldIssue('description');
  const blockIssue = mapFieldIssue('blockName');
  const floorIssue = mapFieldIssue('floorNo');
  const phoneIssue = mapFieldIssue('contactPhone');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby="add-room-dialog-title"
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="add-room-dialog-title">
          {t('pages.community.rooms.addDialogTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {t('pages.community.rooms.addDialogSubtitle')}
          </DialogContentText>

          <Stack spacing={2}>
            {apiError ? (
              <Alert severity="error" variant="outlined">
                {getErrorDisplayMessage(apiError, t)}
              </Alert>
            ) : null}

            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <FormControl size="small" fullWidth error={Boolean(modelIssue)} disabled={loading}>
                  <InputLabel id="add-room-model-label">
                    {t('pages.community.rooms.modelField')}
                  </InputLabel>
                  <Select
                    labelId="add-room-model-label"
                    label={t('pages.community.rooms.modelField')}
                    value={model}
                    onChange={(event) => {
                      setModel(event.target.value as RoomModel);
                      clearFieldError('model');
                    }}
                  >
                    {ROOM_MODELS.map((item) => (
                      <MenuItem key={item} value={item}>
                        {translateEnum('RoomModel', item)}
                      </MenuItem>
                    ))}
                  </Select>
                  {modelIssue ? <FormHelperText>{modelIssue}</FormHelperText> : null}
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl size="small" fullWidth error={Boolean(langIssue)} disabled={loading}>
                  <InputLabel id="add-room-lang-label">
                    {t('pages.community.rooms.originalLangField')}
                  </InputLabel>
                  <Select
                    labelId="add-room-lang-label"
                    label={t('pages.community.rooms.originalLangField')}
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
              </Grid>
            </Grid>

            <TextField
              required
              fullWidth
              size="small"
              label={t('pages.community.rooms.titleField')}
              placeholder={t('pages.community.rooms.titlePlaceholder')}
              value={title}
              disabled={loading}
              error={Boolean(titleIssue)}
              helperText={
                titleIssue ??
                t('pages.community.rooms.titleCharCount', { count: title.trim().length })
              }
              onChange={(event) => {
                setTitle(event.target.value);
                clearFieldError('title');
              }}
            />

            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              maxRows={4}
              label={t('pages.community.rooms.descriptionField')}
              placeholder={t('pages.community.rooms.descriptionPlaceholder')}
              value={description}
              disabled={loading}
              error={Boolean(descIssue)}
              helperText={descIssue}
              onChange={(event) => {
                setDescription(event.target.value);
                clearFieldError('description');
              }}
            />

            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  size="small"
                  label={t('pages.community.rooms.priceField')}
                  placeholder={t('pages.community.rooms.pricePlaceholder')}
                  value={price}
                  disabled={loading}
                  error={Boolean(priceIssue)}
                  helperText={priceIssue ?? t('pages.community.rooms.priceHint')}
                  inputProps={{ inputMode: 'decimal' }}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    clearFieldError('price');
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  size="small"
                  label={t('pages.community.rooms.contactPhoneField')}
                  placeholder={t('pages.community.rooms.contactPhonePlaceholder')}
                  value={contactPhone}
                  disabled={loading}
                  error={Boolean(phoneIssue)}
                  helperText={phoneIssue}
                  onChange={(event) => {
                    setContactPhone(event.target.value);
                    clearFieldError('contactPhone');
                  }}
                />
              </Grid>
            </Grid>

            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('pages.community.rooms.blockNameField')}
                  placeholder={t('pages.community.rooms.blockNamePlaceholder')}
                  value={blockName}
                  disabled={loading}
                  error={Boolean(blockIssue)}
                  helperText={blockIssue}
                  onChange={(event) => {
                    setBlockName(event.target.value);
                    clearFieldError('blockName');
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('pages.community.rooms.floorNoField')}
                  placeholder={t('pages.community.rooms.floorNoPlaceholder')}
                  value={floorNo}
                  disabled={loading}
                  error={Boolean(floorIssue)}
                  helperText={floorIssue}
                  inputProps={{ inputMode: 'numeric' }}
                  onChange={(event) => {
                    setFloorNo(event.target.value);
                    clearFieldError('floorNo');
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
            {loading
              ? t('pages.community.rooms.submittingButton')
              : t('pages.community.rooms.submitButton')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
