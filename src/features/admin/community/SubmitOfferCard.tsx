import {
  Alert,
  Box,
  Button,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { t, translateEnum } from '../../../i18n';
import { ApiError, getErrorDisplayMessage } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  LANGUAGES,
  PROMOTION_CATEGORIES,
  type Language,
  type PromotionCategory,
} from '../../../shared/enums';
import {
  addisDateTimeLocalToUtcIso,
  isPositiveMoneyString,
  normalizeMoneyString,
} from '../../../shared/format';
import { NotAvailable, useToast } from '../../../shared/ui';
import { isValidEthiopianPhone, normalizeEthiopianPhone } from '../../auth/phone';
import { useSubmitOfferMutation } from './communityQuery';

interface OfferFieldErrors {
  businessName?: string;
  contactPhone?: string;
  category?: string;
  originalLang?: string;
  title?: string;
  description?: string;
  price?: string;
  expiresAt?: string;
}

const MIN_BUSINESS_LEN = 2;
const MAX_BUSINESS_LEN = 100;
const MIN_TITLE_LEN = 2;
const MAX_TITLE_LEN = 120;
const MIN_DESC_LEN = 10;
const MAX_DESC_LEN = 2000;

export function SubmitOfferCard() {
  const { showToast } = useToast();
  const submitOfferMutation = useSubmitOfferMutation();
  const canSubmitOffer = isCapabilityEnabled('promotionsSubmit');

  const [businessName, setBusinessName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [category, setCategory] = useState<PromotionCategory>('SHOP');
  const [originalLang, setOriginalLang] = useState<Language>('EN');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [expiresAtLocal, setExpiresAtLocal] = useState('');
  const [fieldErrors, setFieldErrors] = useState<OfferFieldErrors>({});
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const mapFieldIssue = (field: keyof OfferFieldErrors): string | undefined => {
    if (fieldErrors[field]) {
      return fieldErrors[field];
    }
    return apiError?.details.find((item) => item.field === field)?.issue;
  };

  const clearFieldError = (field: keyof OfferFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmitOffer || submitOfferMutation.isPending) {
      return;
    }

    const errors: OfferFieldErrors = {};
    const trimmedBusiness = businessName.trim();
    const normalizedPhone = normalizeEthiopianPhone(contactPhone);
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedPrice = price.trim();
    const expiresAtIso = addisDateTimeLocalToUtcIso(expiresAtLocal);

    if (trimmedBusiness.length < MIN_BUSINESS_LEN || trimmedBusiness.length > MAX_BUSINESS_LEN) {
      errors.businessName = t('pages.community.offers.validationBusinessName');
    }

    if (!isValidEthiopianPhone(normalizedPhone)) {
      errors.contactPhone = t('pages.community.offers.validationPhone');
    }

    if (trimmedTitle.length < MIN_TITLE_LEN || trimmedTitle.length > MAX_TITLE_LEN) {
      errors.title = t('pages.community.offers.validationTitle');
    }

    if (trimmedDesc.length < MIN_DESC_LEN || trimmedDesc.length > MAX_DESC_LEN) {
      errors.description = t('pages.community.offers.validationDescription');
    }

    if (!isPositiveMoneyString(trimmedPrice)) {
      errors.price = t('pages.community.offers.validationPrice');
    }

    if (!expiresAtIso) {
      errors.expiresAt = t('pages.community.offers.validationExpiresAt');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setApiError(null);
    try {
      await submitOfferMutation.mutateAsync({
        businessName: trimmedBusiness,
        contactPhone: normalizedPhone,
        category,
        originalLang,
        title: trimmedTitle,
        description: trimmedDesc,
        price: normalizeMoneyString(trimmedPrice),
        expiresAt: expiresAtIso as string,
      });
      setBusinessName('');
      setContactPhone('');
      setTitle('');
      setDescription('');
      setPrice('');
      setExpiresAtLocal('');
      showToast(t('pages.community.offers.submitSuccess'), 'success');
    } catch (err) {
      const parsed = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setApiError(parsed);
      showToast(getErrorDisplayMessage(parsed, t), 'error');
    }
  };

  const businessIssue = mapFieldIssue('businessName');
  const phoneIssue = mapFieldIssue('contactPhone');
  const categoryIssue = mapFieldIssue('category');
  const langIssue = mapFieldIssue('originalLang');
  const titleIssue = mapFieldIssue('title');
  const descIssue = mapFieldIssue('description');
  const priceIssue = mapFieldIssue('price');
  const expiresIssue = mapFieldIssue('expiresAt');

  const isDisabled = !canSubmitOffer || submitOfferMutation.isPending;

  const submitButton = (
    <Button type="submit" variant="contained" disabled={isDisabled}>
      {submitOfferMutation.isPending
        ? t('pages.community.offers.submittingButton')
        : t('pages.community.offers.submitButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.community.offers.submitCardTitle')}
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {t('pages.community.offers.submitCardTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('pages.community.offers.sectionSubtitle')}
            </Typography>
          </Box>

          <Alert severity="info" variant="outlined">
            {t('pages.community.offers.platformReviewNote')}
          </Alert>

          {apiError ? (
            <Alert severity="error" variant="outlined">
              {getErrorDisplayMessage(apiError, t)}
            </Alert>
          ) : null}

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                size="small"
                label={t('pages.community.offers.businessNameField')}
                placeholder={t('pages.community.offers.businessNamePlaceholder')}
                value={businessName}
                disabled={isDisabled}
                error={Boolean(businessIssue)}
                helperText={businessIssue}
                onChange={(event) => {
                  setBusinessName(event.target.value);
                  clearFieldError('businessName');
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                size="small"
                label={t('pages.community.offers.contactPhoneField')}
                placeholder={t('pages.community.offers.contactPhonePlaceholder')}
                value={contactPhone}
                disabled={isDisabled}
                error={Boolean(phoneIssue)}
                helperText={phoneIssue}
                onChange={(event) => {
                  setContactPhone(event.target.value);
                  clearFieldError('contactPhone');
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <FormControl
                size="small"
                fullWidth
                error={Boolean(categoryIssue)}
                disabled={isDisabled}
              >
                <InputLabel id="offer-category-label">
                  {t('pages.community.offers.categoryField')}
                </InputLabel>
                <Select
                  labelId="offer-category-label"
                  label={t('pages.community.offers.categoryField')}
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value as PromotionCategory);
                    clearFieldError('category');
                  }}
                >
                  {PROMOTION_CATEGORIES.map((item) => (
                    <MenuItem key={item} value={item}>
                      {translateEnum('PromotionCategory', item)}
                    </MenuItem>
                  ))}
                </Select>
                {categoryIssue ? <FormHelperText>{categoryIssue}</FormHelperText> : null}
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <FormControl size="small" fullWidth error={Boolean(langIssue)} disabled={isDisabled}>
                <InputLabel id="offer-lang-label">
                  {t('pages.community.offers.originalLangField')}
                </InputLabel>
                <Select
                  labelId="offer-lang-label"
                  label={t('pages.community.offers.originalLangField')}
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

            <Grid item xs={12} md={4}>
              <TextField
                required
                fullWidth
                size="small"
                label={t('pages.community.offers.priceField')}
                placeholder={t('pages.community.offers.pricePlaceholder')}
                value={price}
                disabled={isDisabled}
                error={Boolean(priceIssue)}
                helperText={priceIssue ?? t('pages.community.offers.priceHint')}
                inputProps={{ inputMode: 'decimal' }}
                onChange={(event) => {
                  setPrice(event.target.value);
                  clearFieldError('price');
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                size="small"
                label={t('pages.community.offers.titleField')}
                placeholder={t('pages.community.offers.titlePlaceholder')}
                value={title}
                disabled={isDisabled}
                error={Boolean(titleIssue)}
                helperText={titleIssue}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clearFieldError('title');
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                size="small"
                type="datetime-local"
                label={t('pages.community.offers.expiresAtField')}
                value={expiresAtLocal}
                disabled={isDisabled}
                error={Boolean(expiresIssue)}
                helperText={expiresIssue ?? t('pages.community.offers.expiresAtHint')}
                InputLabelProps={{ shrink: true }}
                onChange={(event) => {
                  setExpiresAtLocal(event.target.value);
                  clearFieldError('expiresAt');
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                size="small"
                multiline
                minRows={3}
                maxRows={6}
                label={t('pages.community.offers.descriptionField')}
                placeholder={t('pages.community.offers.descriptionPlaceholder')}
                value={description}
                disabled={isDisabled}
                error={Boolean(descIssue)}
                helperText={
                  descIssue ??
                  t('pages.community.offers.descriptionCharCount', {
                    count: description.trim().length,
                  })
                }
                onChange={(event) => {
                  setDescription(event.target.value);
                  clearFieldError('description');
                }}
              />
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            {canSubmitOffer ? (
              submitButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{submitButton}</NotAvailable>
            )}
          </Box>
        </Stack>
      </form>
    </Paper>
  );
}
