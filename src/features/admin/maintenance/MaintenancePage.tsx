import { t } from '../../../i18n';
import { NotAvailable, PageHeader } from '../../../shared/ui';

export function MaintenancePage() {
  return (
    <>
      <PageHeader title={t('pages.maintenance.title')} subtitle={t('pages.maintenance.subtitle')} />
      <NotAvailable
        title={t('common.plannedNextMilestone')}
        reason={t('common.plannedDescription')}
      />
    </>
  );
}
