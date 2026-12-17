import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import { Alert, Box, Chip, Divider, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import { t, translateEnum } from '../../../i18n';
import { ApiError, getErrorMessageKey, type AnnouncementItem } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { AI_STATUSES, ANNOUNCEMENT_TYPES } from '../../../shared/enums';
import { formatDateTime } from '../../../shared/format';
import { EmptyState, ErrorState, LoadingState, NotAvailable, StatusChip } from '../../../shared/ui';
import { useAnnouncementReadStatsQuery } from './announcementsQuery';

const EMERGENCY_TYPE = ANNOUNCEMENT_TYPES[2];
const FALLBACK_AI_STATUS = AI_STATUSES[2];

export interface AnnouncementDetailPanelProps {
  announcement: AnnouncementItem | null;
}

export function AnnouncementDetailPanel({ announcement }: AnnouncementDetailPanelProps) {
  const readStatsQuery = useAnnouncementReadStatsQuery(announcement?.id ?? null);

  if (!announcement) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.announcements.selectPromptTitle')}
          description={t('pages.announcements.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const isUrgent = announcement.type === EMERGENCY_TYPE;
  const isFallback = announcement.aiStatus === FALLBACK_AI_STATUS;
  const readStatsErrorCode =
    readStatsQuery.error instanceof ApiError ? readStatsQuery.error.code : undefined;

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.announcements.detailTitle')}
    >
      <Stack spacing={2}>
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Typography variant="caption" color="text.secondary">
              {t('pages.announcements.detailTitle')}
            </Typography>
            {announcement.isPinned ? (
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                icon={<PushPinOutlinedIcon fontSize="small" />}
                label={t('pages.announcements.pinnedLabel')}
              />
            ) : null}
          </Stack>

          <Typography variant="h6" fontWeight={700}>
            {announcement.title}
          </Typography>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <StatusChip
              status={announcement.type}
              label={translateEnum('AnnouncementType', announcement.type)}
            />
            {isUrgent ? (
              <Chip size="small" color="error" label={t('pages.announcements.urgentChip')} />
            ) : null}
            <StatusChip
              status={announcement.aiStatus}
              label={translateEnum('AiStatus', announcement.aiStatus)}
            />
          </Stack>
        </Stack>

        {isFallback ? (
          <Alert severity="warning">{t('pages.announcements.fallbackBanner')}</Alert>
        ) : null}

        <Divider />

        <Stack spacing={1.25}>
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.announcements.publishedAtLabel')}
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {formatDateTime(announcement.publishedAt ?? announcement.createdAt)}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.announcements.originalLanguageLabel')}
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {translateEnum('Language', announcement.originalLang)}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
              {t('pages.announcements.availableLanguagesLabel')}
            </Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {announcement.availableLanguages.map((lang) => (
                <Chip
                  key={lang}
                  size="small"
                  variant="outlined"
                  label={translateEnum('Language', lang)}
                />
              ))}
            </Stack>
          </Box>
        </Stack>

        <Divider />

        <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
          {announcement.body}
        </Typography>

        {announcement.summary.length > 0 ? (
          <Box>
            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 0.75 }}>
              {t('pages.announcements.summaryTitle')}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {announcement.summary.map((bullet, index) => (
                <Typography component="li" variant="body2" color="text.secondary" key={index}>
                  {bullet}
                </Typography>
              ))}
            </Box>
          </Box>
        ) : null}

        <Divider />

        <Box aria-label={t('pages.announcements.readStatsTitle')}>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
            {t('pages.announcements.readStatsTitle')}
          </Typography>

          {!isCapabilityEnabled('announcementsReadStats') ? (
            <NotAvailable
              title={t('pages.announcements.readStatsTitle')}
              reason={t('common.notAvailableYet')}
            />
          ) : readStatsQuery.isLoading ? (
            <LoadingState />
          ) : readStatsQuery.isError ? (
            <ErrorState
              message={t(getErrorMessageKey(readStatsErrorCode))}
              onRetry={() => void readStatsQuery.refetch()}
            />
          ) : readStatsQuery.data ? (
            <Stack spacing={1.25}>
              <Typography variant="body2" fontWeight={500}>
                {t('pages.announcements.readStatsSummary', {
                  readCount: readStatsQuery.data.readCount,
                  totalResidents: readStatsQuery.data.totalResidents,
                  readPercentage: readStatsQuery.data.readPercentage,
                })}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={Math.min(100, Math.max(0, readStatsQuery.data.readPercentage))}
                sx={{ height: 8, borderRadius: 99 }}
              />
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                <Typography variant="caption" color="text.secondary">
                  {`${t('pages.announcements.readStatsRead')}: ${readStatsQuery.data.readCount}`}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {`${t('pages.announcements.readStatsUnread')}: ${readStatsQuery.data.unreadCount}`}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {`${t('pages.announcements.readStatsTotal')}: ${readStatsQuery.data.totalResidents}`}
                </Typography>
              </Stack>
            </Stack>
          ) : null}
        </Box>
      </Stack>
    </Paper>
  );
}
