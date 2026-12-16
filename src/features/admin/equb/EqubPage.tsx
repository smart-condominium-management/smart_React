import { t } from '../../../i18n';
import { NotAvailable, PageHeader } from '../../../shared/ui';

export function EqubPage() {
  return (
    <>
      <PageHeader title={t('pages.equb.title')} subtitle={t('pages.equb.subtitle')} />
      <NotAvailable
        title={t('common.plannedNextMilestone')}
        reason={t('common.plannedDescription')}
      />
    </>
  );
}
