import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { t, translateEnum } from '../../../i18n';
import { ApiError, getErrorMessageKey, type AnnouncementPreview } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  AI_STATUSES,
  ANNOUNCEMENT_TYPES,
  LANGUAGES,
  type AnnouncementType,
  type Language,
} from '../../../shared/enums';
import { addisDateTimeLocalToUtcIso } from '../../../shared/format';
import { ConfirmDialog, NotAvailable, StatusChip, useToast } from '../../../shared/ui';
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_BODY_MIN,
  ANNOUNCEMENT_TITLE_MAX,
  ANNOUNCEMENT_TITLE_MIN,
  containsMockAiMarker,
  usePreviewAnnouncementMutation,
  usePublishAnnouncementMutation,
  type CreateAnnouncementPayload,
} from './announcementsQuery';

const DEFAULT_LANG: Language = LANGUAGES[2]; // EN
const DEFAULT_TYPE: AnnouncementType = ANNOUNCEMENT_TYPES[0]; // GENERAL
const FALLBACK_AI_STATUS = AI_STATUSES[2];
const PREVIEW_DEBOUNCE_MS = 400;

interface TranslationCardData {
  lang: Language;
  title: string | null;
  body: string | null;
  summary: string[];
}

export interface AnnouncementComposePanelProps {
  onPublished: (announcementId: string) => void;
}

export function AnnouncementComposePanel({ onPublished }: AnnouncementComposePanelProps) {
  const { showToast } = useToast();
  const previewMutation = usePreviewAnnouncementMutation();
  const publishMutation = usePublishAnnouncementMutation();

  const [originalLang, setOriginalLang] = useState<Language>(DEFAULT_LANG);
  const [type, setType] = useState<AnnouncementType>(DEFAULT_TYPE);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAtLocal, setExpiresAtLocal] = useState('');

  const [previewResult, setPreviewResult] = useState<AnnouncementPreview | null>(null);
  const [previewSignature, setPreviewSignature] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [formErrorKey, setFormErrorKey] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [highlightedFields, setHighlightedFields] = useState<Set<string>>(new Set());

  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) {
        clearTimeout(previewTimerRef.current);
      }
    };
  }, []);

  const canPreview = isCapabilityEnabled('announcementsPreview');
  const canPublish = isCapabilityEnabled('announcementsPublish');
  const canEditTranslations = isCapabilityEnabled('editableTranslationsBeforePublish');

  const isBusy = previewMutation.isPending || publishMutation.isPending;
  const currentSignature = JSON.stringify({
    originalLang,
    type,
    title: title.trim(),
    body: body.trim(),
    isPinned,
    expiresAtLocal: expiresAtLocal.trim(),
  });
  const isPreviewStale = Boolean(previewResult && previewSignature !== currentSignature);

  const clearFieldHighlight = (field: string) => {
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setHighlightedFields((prev) => {
      if (!prev.has(field)) {
        return prev;
      }
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  };

  const validateAndBuildPayload = (): CreateAnnouncementPayload | null => {
    setFormErrorKey(null);
    const nextFieldErrors: Record<string, string | undefined> = {};
    const nextHighlighted = new Set<string>();

    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (trimmedTitle.length < ANNOUNCEMENT_TITLE_MIN) {
      nextFieldErrors.title = 'pages.announcements.titleValidationMin';
      nextHighlighted.add('title');
    } else if (trimmedTitle.length > ANNOUNCEMENT_TITLE_MAX) {
      nextFieldErrors.title = 'pages.announcements.titleValidationMax';
      nextHighlighted.add('title');
    }

    if (trimmedBody.length < ANNOUNCEMENT_BODY_MIN) {
      nextFieldErrors.body = 'pages.announcements.bodyValidationMin';
      nextHighlighted.add('body');
    } else if (trimmedBody.length > ANNOUNCEMENT_BODY_MAX) {
      nextFieldErrors.body = 'pages.announcements.bodyValidationMax';
      nextHighlighted.add('body');
    }

    let expiresAtIso: string | undefined;
    if (expiresAtLocal.trim().length > 0) {
      const converted = addisDateTimeLocalToUtcIso(expiresAtLocal);
      if (!converted) {
        nextFieldErrors.expiresAt = 'pages.announcements.expiresAtInvalid';
        nextHighlighted.add('expiresAt');
      } else {
        expiresAtIso = converted;
      }
    }

    setFieldErrors(nextFieldErrors);
    setHighlightedFields(nextHighlighted);

    if (nextHighlighted.size > 0) {
      return null;
    }

    return {
      type,
      originalLang,
      title: trimmedTitle,
      body: trimmedBody,
      isPinned,
      ...(expiresAtIso ? { expiresAt: expiresAtIso } : {}),
    };
  };

  const applyApiError = (err: unknown) => {
    if (err instanceof ApiError) {
      const key = getErrorMessageKey(err.code);
      setFormErrorKey(key);
      if (err.details.length > 0) {
        const nextHighlights = new Set<string>();
        for (const detail of err.details) {
          nextHighlights.add(detail.field);
        }
        setHighlightedFields(nextHighlights);
      }
      showToast(t(key), 'error');
      return;
    }
    setFormErrorKey('errors.UNKNOWN_ERROR');
    showToast(t('errors.UNKNOWN_ERROR'), 'error');
  };

  const handlePreviewClick = () => {
    if (!canPreview || isBusy) {
      return;
    }
    const payload = validateAndBuildPayload();
    if (!payload) {
      return;
    }
    const signature = currentSignature;

    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
    }

    previewTimerRef.current = setTimeout(() => {
      previewTimerRef.current = null;
      void previewMutation
        .mutateAsync(payload)
        .then((result) => {
          setPreviewResult(result);
          setPreviewSignature(signature);
        })
        .catch(applyApiError);
    }, PREVIEW_DEBOUNCE_MS);
  };

  const handleOpenPublishConfirm = () => {
    if (!canPublish || isBusy) {
      return;
    }
    const payload = validateAndBuildPayload();
    if (!payload) {
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmPublish = async () => {
    const payload = validateAndBuildPayload();
    if (!payload) {
      setConfirmOpen(false);
      return;
    }
    try {
      const created = await publishMutation.mutateAsync(payload);
      setConfirmOpen(false);
      setTitle('');
      setBody('');
      setIsPinned(false);
      setExpiresAtLocal('');
      setPreviewResult(null);
      setPreviewSignature(null);
      setFormErrorKey(null);
      setFieldErrors({});
      setHighlightedFields(new Set());
      showToast(t('pages.announcements.publishSuccess'), 'success');
      onPublished(created.id);
    } catch (err) {
      setConfirmOpen(false);
      applyApiError(err);
    }
  };

  const previewCards: TranslationCardData[] = previewResult
    ? [
        {
          lang: LANGUAGES[0], // AM
          title: previewResult.titleAm,
          body: previewResult.bodyAm,
          summary: previewResult.summaryAm,
        },
        {
          lang: LANGUAGES[1], // OM
          title: previewResult.titleOm,
          body: previewResult.bodyOm,
          summary: previewResult.summaryOm,
        },
        {
          lang: LANGUAGES[2], // EN
          title: previewResult.titleEn,
          body: previewResult.bodyEn,
          summary: previewResult.summaryEn,
        },
      ]
    : [];

  const previewHasMock = previewResult
    ? containsMockAiMarker(
        previewResult.titleAm,
        previewResult.titleOm,
        previewResult.titleEn,
        previewResult.bodyAm,
        previewResult.bodyOm,
        previewResult.bodyEn,
        ...previewResult.summaryAm,
        ...previewResult.summaryOm,
        ...previewResult.summaryEn,
      )
    : false;

  const previewButton = (
    <Button
      variant="outlined"
      onClick={handlePreviewClick}
      disabled={!canPreview || isBusy}
      startIcon={
        previewMutation.isPending ? (
          <CircularProgress size={16} color="inherit" />
        ) : (
          <AutoAwesomeOutlinedIcon fontSize="small" />
        )
      }
    >
      {previewMutation.isPending
        ? t('pages.announcements.previewPending')
        : t('pages.announcements.previewButton')}
    </Button>
  );

  const publishButton = (
    <Button
      variant="contained"
      onClick={handleOpenPublishConfirm}
      disabled={!canPublish || isBusy}
      startIcon={
        publishMutation.isPending ? (
          <CircularProgress size={16} color="inherit" />
        ) : (
          <SendOutlinedIcon fontSize="small" />
        )
      }
    >
      {publishMutation.isPending
        ? t('pages.announcements.publishPending')
        : t('pages.announcements.publishButton')}
    </Button>
  );

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, mb: 3 }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h6" fontWeight={700}>
            {t('pages.announcements.composeTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('pages.announcements.composeSubtitle')}
          </Typography>
        </Box>

        {formErrorKey ? (
          <Alert severity="error" role="alert">
            {t(formErrorKey)}
          </Alert>
        ) : null}

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              name="originalLang"
              label={t('pages.announcements.originalLangField')}
              value={originalLang}
              onChange={(e) => {
                setOriginalLang(e.target.value as Language);
                clearFieldHighlight('originalLang');
              }}
              error={highlightedFields.has('originalLang')}
              disabled={isBusy}
              fullWidth
              size="small"
            >
              {LANGUAGES.map((lang) => (
                <MenuItem key={lang} value={lang}>
                  {translateEnum('Language', lang)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              name="type"
              label={t('pages.announcements.typeField')}
              value={type}
              onChange={(e) => {
                setType(e.target.value as AnnouncementType);
                clearFieldHighlight('type');
              }}
              error={highlightedFields.has('type')}
              disabled={isBusy}
              fullWidth
              size="small"
            >
              {ANNOUNCEMENT_TYPES.map((itemType) => (
                <MenuItem key={itemType} value={itemType}>
                  {translateEnum('AnnouncementType', itemType)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} sm={7} md={4}>
            <TextField
              name="expiresAt"
              label={t('pages.announcements.expiresAtField')}
              type="datetime-local"
              value={expiresAtLocal}
              onChange={(e) => {
                setExpiresAtLocal(e.target.value);
                clearFieldHighlight('expiresAt');
              }}
              error={highlightedFields.has('expiresAt')}
              helperText={
                fieldErrors.expiresAt
                  ? t(fieldErrors.expiresAt)
                  : t('pages.announcements.expiresAtHint')
              }
              InputLabelProps={{ shrink: true }}
              disabled={isBusy}
              fullWidth
              size="small"
            />
          </Grid>

          <Grid item xs={12} sm={5} md={2} sx={{ display: 'flex', alignItems: 'center' }}>
            <FormControlLabel
              control={
                <Switch
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  disabled={isBusy}
                />
              }
              label={t('pages.announcements.pinnedSwitch')}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              name="title"
              label={t('pages.announcements.titleField')}
              placeholder={t('pages.announcements.titlePlaceholder')}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldHighlight('title');
              }}
              error={highlightedFields.has('title')}
              helperText={
                fieldErrors.title
                  ? t(fieldErrors.title)
                  : t('pages.announcements.titleCharCount', { count: title.trim().length })
              }
              inputProps={{ maxLength: ANNOUNCEMENT_TITLE_MAX }}
              disabled={isBusy}
              fullWidth
              size="small"
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              name="body"
              label={t('pages.announcements.bodyField')}
              placeholder={t('pages.announcements.bodyPlaceholder')}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                clearFieldHighlight('body');
              }}
              error={highlightedFields.has('body')}
              helperText={
                fieldErrors.body
                  ? t(fieldErrors.body)
                  : t('pages.announcements.bodyCharCount', { count: body.trim().length })
              }
              multiline
              minRows={3}
              inputProps={{ maxLength: ANNOUNCEMENT_BODY_MAX }}
              disabled={isBusy}
              fullWidth
            />
          </Grid>
        </Grid>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          <Typography variant="caption" color="text.secondary">
            {t('pages.announcements.publishTranslationNote')}
          </Typography>

          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <NotAvailable reason={t('common.notAvailableYet')}>
              <Button
                variant="text"
                disabled={!canEditTranslations}
                startIcon={<EditOutlinedIcon fontSize="small" />}
              >
                {t('pages.announcements.editTranslationsButton')}
              </Button>
            </NotAvailable>
            {canPreview ? (
              previewButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{previewButton}</NotAvailable>
            )}
            {canPublish ? (
              publishButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{publishButton}</NotAvailable>
            )}
          </Stack>
        </Stack>

        {previewResult ? (
          <>
            <Divider />
            <Stack spacing={2}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                gap={1}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  {t('pages.announcements.previewResultTitle')}
                </Typography>
                <StatusChip
                  status={previewResult.aiStatus}
                  label={translateEnum('AiStatus', previewResult.aiStatus)}
                />
              </Stack>

              {isPreviewStale ? (
                <Alert severity="info">{t('pages.announcements.previewOutdatedHint')}</Alert>
              ) : null}

              {previewHasMock ? (
                <Alert severity="info">{t('pages.announcements.mockAiNotice')}</Alert>
              ) : null}

              {previewResult.aiStatus === FALLBACK_AI_STATUS ? (
                <Alert severity="warning">{t('pages.announcements.fallbackBanner')}</Alert>
              ) : null}

              <Grid container spacing={2}>
                {previewCards.map((card) => (
                  <Grid item xs={12} md={4} key={card.lang}>
                    <Paper
                      variant="outlined"
                      sx={{ p: 2, height: '100%', borderRadius: 2, bgcolor: 'background.default' }}
                    >
                      <Stack spacing={1.25}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography variant="subtitle2" fontWeight={700}>
                            {translateEnum('Language', card.lang)}
                          </Typography>
                          <Chip
                            size="small"
                            variant="outlined"
                            label={t('pages.announcements.aiReviewBadge')}
                          />
                        </Stack>

                        <Typography variant="subtitle2" fontWeight={600}>
                          {card.title ?? '—'}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ whiteSpace: 'pre-line' }}
                        >
                          {card.body ?? '—'}
                        </Typography>

                        <Divider />

                        <Typography variant="caption" fontWeight={600} color="text.secondary">
                          {t('pages.announcements.summaryTitle')}
                        </Typography>
                        {card.summary.length > 0 ? (
                          <Box component="ul" sx={{ m: 0, pl: 2 }}>
                            {card.summary.map((bullet, idx) => (
                              <Typography
                                component="li"
                                variant="caption"
                                color="text.secondary"
                                key={idx}
                              >
                                {bullet}
                              </Typography>
                            ))}
                          </Box>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            {t('pages.announcements.previewNoBullets')}
                          </Typography>
                        )}
                      </Stack>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Stack>
          </>
        ) : null}
      </Stack>

      <ConfirmDialog
        open={confirmOpen}
        title={t('pages.announcements.publishConfirmTitle')}
        description={t('pages.announcements.publishConfirmDescription')}
        confirmLabel={t('pages.announcements.publishConfirmAction')}
        confirmColor="primary"
        loading={publishMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmPublish()}
      />
    </Paper>
  );
}
