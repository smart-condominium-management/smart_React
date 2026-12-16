import { t } from '../../../i18n';
import { EmptyState, PageHeader } from '../../../shared/ui';

export function DashboardPage() {
  return (
    <>
      <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
      <EmptyState
        title={t('pages.dashboard.emptyTitle')}
        description={t('pages.dashboard.emptyDescription')}
      />
    </>
  );
}
