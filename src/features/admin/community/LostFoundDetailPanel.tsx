import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { Box, Button, Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { useLanguage } from '../../../i18n';
import { ApiError, getErrorMessageKey, type LostFoundItem } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime } from '../../../shared/format';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NotAvailable,
  ProtectedImage,
  StatusChip,
} from '../../../shared/ui';
import { resolveTrilingualField, useLostFoundDetailQuery } from './communityQuery';

export interface LostFoundDetailPanelProps {
  selectedItem: LostFoundItem | null;
  verifying: boolean;
  onRequestVerifyClaim: (item: LostFoundItem) => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500}>
        {value}
      </Typography>
    </Box>
  );
}

export function LostFoundDetailPanel({
  selectedItem,
  verifying,
  onRequestVerifyClaim,
}: LostFoundDetailPanelProps) {
  const { language, t, translateEnum } = useLanguage();
  const canDetail = isCapabilityEnabled('lostFoundDetail');
  const canVerifyClaim = isCapabilityEnabled('lostFoundVerify');

  const detailQuery = useLostFoundDetailQuery(selectedItem?.id ?? null);

  if (!selectedItem) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.community.lostFound.selectPromptTitle')}
          description={t('pages.community.lostFound.selectPromptDescription')}
        />
      </Paper>
    );
  }

  if (canDetail && detailQuery.isLoading && !detailQuery.data) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <LoadingState />
      </Paper>
    );
  }

  if (canDetail && detailQuery.isError && !detailQuery.data) {
    const errCode = detailQuery.error instanceof ApiError ? detailQuery.error.code : undefined;
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <ErrorState
          message={t(getErrorMessageKey(errCode))}
          onRetry={() => void detailQuery.refetch()}
        />
      </Paper>
    );
  }

  const item = detailQuery.data ?? selectedItem;
  const title = resolveTrilingualField(item, 'title', language) ?? '—';
  const description = resolveTrilingualField(item, 'description', language);
  const hasClaim = Boolean(item.claimedById);
  const isClaimVerified = item.claimVerified === true;
  const canClickVerify = canVerifyClaim && hasClaim && !isClaimVerified && !verifying;

  const verifyButton = (
    <Button
      variant="contained"
      color="primary"
      data-testid="verify-claim-button"
      startIcon={<VerifiedUserOutlinedIcon fontSize="small" />}
      disabled={!canClickVerify}
      onClick={() => onRequestVerifyClaim(item)}
      fullWidth
    >
      {verifying
        ? t('pages.community.lostFound.verifyingClaimButton')
        : t('pages.community.lostFound.verifyClaimButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.community.lostFound.detailTitle')}
    >
      <Stack spacing={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.community.lostFound.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {title}
            </Typography>
          </Box>
          <StatusChip status={item.status} label={translateEnum('LostFoundStatus', item.status)} />
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            size="small"
            variant="outlined"
            color={item.type === 'LOST' ? 'warning' : 'info'}
            label={translateEnum('LostFoundType', item.type)}
          />
          <Chip
            size="small"
            variant="outlined"
            label={translateEnum('LostFoundCategory', item.category)}
          />
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          {description ? (
            <DetailRow
              label={t('pages.community.lostFound.descriptionLabel')}
              value={description}
            />
          ) : null}
          <DetailRow
            label={t('pages.community.lostFound.reporterLabel')}
            value={item.reporter?.fullName ?? '—'}
          />
          <DetailRow
            label={t('pages.community.lostFound.locationLabel')}
            value={item.location ?? '—'}
          />
          <DetailRow
            label={t('pages.community.lostFound.dateLabel')}
            value={formatDateTime(item.dateLostFound)}
          />
        </Stack>

        {item.photoUrl ? (
          <>
            <Divider />
            <Stack spacing={1}>
              <Typography variant="subtitle2" fontWeight={600}>
                {t('pages.community.lostFound.photoTitle')}
              </Typography>
              <ProtectedImage
                src={item.photoUrl}
                alt={t('pages.community.lostFound.photoAlt')}
                height={180}
              />
            </Stack>
          </>
        ) : null}

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.community.lostFound.claimSectionTitle')}
          </Typography>

          {!hasClaim ? (
            <Typography variant="body2" color="text.secondary">
              {t('pages.community.lostFound.noClaimSubmitted')}
            </Typography>
          ) : (
            <Stack spacing={1.25}>
              <DetailRow
                label={t('pages.community.lostFound.claimantLabel')}
                value={item.claimedBy?.fullName ?? item.claimedById ?? '—'}
              />
              <DetailRow
                label={t('pages.community.lostFound.proofNoteLabel')}
                value={
                  item.proofNote?.trim()
                    ? item.proofNote
                    : t('pages.community.lostFound.proofNoteMissing')
                }
              />
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  sx={{ mb: 0.5 }}
                >
                  {t('pages.community.lostFound.claimVerifiedLabel')}
                </Typography>
                <Chip
                  size="small"
                  color={isClaimVerified ? 'success' : 'warning'}
                  variant="outlined"
                  label={
                    isClaimVerified
                      ? t('pages.community.lostFound.claimStatusVerified')
                      : t('pages.community.lostFound.claimStatusPending')
                  }
                />
              </Box>
            </Stack>
          )}

          {canVerifyClaim ? (
            verifyButton
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{verifyButton}</NotAvailable>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
