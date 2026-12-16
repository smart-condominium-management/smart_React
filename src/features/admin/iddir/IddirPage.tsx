import { t } from '../../../i18n';
import { NotAvailable, PageHeader } from '../../../shared/ui';

export function IddirPage() {
  return (
    <>
      <PageHeader title={t('pages.iddir.title')} subtitle={t('pages.iddir.subtitle')} />
      <NotAvailable
        title={t('common.plannedNextMilestone')}
        reason={t('common.plannedDescription')}
      />
    </>
  );
}
