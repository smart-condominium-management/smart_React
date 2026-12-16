import { t } from '../../../i18n';
import { NotAvailable, PageHeader } from '../../../shared/ui';

export function CommunityPage() {
  return (
    <>
      <PageHeader title={t('pages.community.title')} subtitle={t('pages.community.subtitle')} />
      <NotAvailable
        title={t('common.plannedNextMilestone')}
        reason={t('common.plannedDescription')}
      />
    </>
  );
}
