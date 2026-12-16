import { useMemo } from 'react';
import { t } from '../../../i18n';
import type { AnnouncementItem } from '../../../shared/api';
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '../../../shared/ui';

export function AnnouncementsPage() {
  const columns = useMemo<readonly DataTableColumn<AnnouncementItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.announcements.columns.title'),
        render: (row) => row.title,
      },
      {
        id: 'type',
        label: t('pages.announcements.columns.type'),
        render: (row) => row.type,
      },
      {
        id: 'aiStatus',
        label: t('pages.announcements.columns.aiStatus'),
        render: (row) => <StatusChip status={row.aiStatus} />,
      },
      {
        id: 'publishedAt',
        label: t('pages.announcements.columns.publishedAt'),
        render: (row) => row.publishedAt ?? row.createdAt,
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title={t('pages.announcements.title')}
        subtitle={t('pages.announcements.subtitle')}
      />
      <DataTable
        columns={columns}
        rows={[]}
        getRowId={(row) => row.id}
        emptyTitle={t('pages.announcements.emptyTitle')}
        emptyDescription={t('pages.announcements.emptyDescription')}
      />
    </>
  );
}
