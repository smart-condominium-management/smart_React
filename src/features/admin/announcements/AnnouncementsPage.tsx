import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import { Alert, Box, Chip, Grid, Stack, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../../i18n';
import { ApiError, getErrorMessageKey, type AnnouncementItem } from '../../../shared/api';
import { ANNOUNCEMENT_TYPES } from '../../../shared/enums';
import { formatDateTime } from '../../../shared/format';
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '../../../shared/ui';
import { AnnouncementComposePanel } from './AnnouncementComposePanel';
import { AnnouncementDetailPanel } from './AnnouncementDetailPanel';
import { containsMockAiMarker, useAnnouncementsQuery } from './announcementsQuery';

const EMERGENCY_TYPE = ANNOUNCEMENT_TYPES[2];

export function AnnouncementsPage() {
  const { t, translateEnum } = useLanguage();
  const announcementsQuery = useAnnouncementsQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(() => announcementsQuery.data ?? [], [announcementsQuery.data]);
  const selectedAnnouncement = useMemo(
    () => rows.find((item) => item.id === selectedId) ?? null,
    [rows, selectedId],
  );

  const hasMockRows = useMemo(
    () => rows.some((row) => containsMockAiMarker(row.title, row.body, ...row.summary)),
    [rows],
  );

  const columns = useMemo<readonly DataTableColumn<AnnouncementItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.announcements.columns.title'),
        render: (row) => (
          <Stack direction="row" spacing={0.75} alignItems="center">
            {row.isPinned ? (
              <PushPinOutlinedIcon
                fontSize="small"
                color="primary"
                aria-label={t('pages.announcements.pinnedLabel')}
              />
            ) : null}
            <Typography variant="body2" fontWeight={600}>
              {row.title}
            </Typography>
          </Stack>
        ),
      },
      {
        id: 'type',
        label: t('pages.announcements.columns.type'),
        noWrap: true,
        render: (row) => (
          <Stack direction="row" spacing={0.75} alignItems="center">
            <StatusChip status={row.type} label={translateEnum('AnnouncementType', row.type)} />
            {row.type === EMERGENCY_TYPE ? (
              <Chip size="small" color="error" label={t('pages.announcements.urgentChip')} />
            ) : null}
          </Stack>
        ),
      },
      {
        id: 'publishedAt',
        label: t('pages.announcements.columns.publishedAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.publishedAt ?? row.createdAt),
      },
      {
        id: 'languages',
        label: t('pages.announcements.columns.languages'),
        noWrap: true,
        render: (row) => (
          <Stack direction="row" spacing={0.5}>
            {row.availableLanguages.map((lang) => (
              <Chip key={lang} size="small" variant="outlined" label={lang} />
            ))}
          </Stack>
        ),
      },
      {
        id: 'aiStatus',
        label: t('pages.announcements.columns.aiStatus'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.aiStatus} label={translateEnum('AiStatus', row.aiStatus)} />
        ),
      },
    ],
    [t, translateEnum],
  );

  const errorCode =
    announcementsQuery.error instanceof ApiError ? announcementsQuery.error.code : undefined;

  return (
    <Box>
      <PageHeader
        title={t('pages.announcements.title')}
        subtitle={t('pages.announcements.subtitle')}
      />

      <AnnouncementComposePanel onPublished={(id) => setSelectedId(id)} />

      {hasMockRows ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('pages.announcements.mockAiNotice')}
        </Alert>
      ) : null}

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.id}
            loading={announcementsQuery.isLoading}
            errorMessage={announcementsQuery.isError ? t(getErrorMessageKey(errorCode)) : null}
            onRetry={() => void announcementsQuery.refetch()}
            emptyTitle={t('pages.announcements.emptyTitle')}
            emptyDescription={t('pages.announcements.emptyDescription')}
            onRowClick={(row) => setSelectedId(row.id)}
            selectedRowId={selectedAnnouncement?.id ?? null}
          />
        </Grid>

        <Grid item xs={12} lg={4}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <AnnouncementDetailPanel announcement={selectedAnnouncement} />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
