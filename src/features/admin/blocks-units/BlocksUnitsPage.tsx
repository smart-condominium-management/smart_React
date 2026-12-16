import { t } from '../../../i18n';
import { NotAvailable, PageHeader } from '../../../shared/ui';

export function BlocksUnitsPage() {
  return (
    <>
      <PageHeader title={t('pages.blocksUnits.title')} subtitle={t('pages.blocksUnits.subtitle')} />
      <NotAvailable
        title={t('common.plannedNextMilestone')}
        reason={t('common.plannedDescription')}
      />
    </>
  );
}
