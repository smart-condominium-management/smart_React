import { useMemo } from 'react';
import { t } from '../../../i18n';
import type { AdminPaymentItem } from '../../../shared/api';
import { DataTable, PageHeader, StatusChip, type DataTableColumn } from '../../../shared/ui';

export function PaymentsPage() {
  const columns = useMemo<readonly DataTableColumn<AdminPaymentItem>[]>(
    () => [
      {
        id: 'resident',
        label: t('pages.payments.columns.resident'),
        render: (row) => row.payer?.fullName ?? row.id,
      },
      {
        id: 'unit',
        label: t('pages.payments.columns.unit'),
        render: (row) => row.payer?.unit?.unitNo ?? '',
      },
      {
        id: 'reference',
        label: t('pages.payments.columns.reference'),
        render: (row) => row.referenceNumber,
      },
      {
        id: 'amount',
        label: t('pages.payments.columns.amount'),
        render: (row) => row.amount,
      },
      {
        id: 'method',
        label: t('pages.payments.columns.method'),
        render: (row) => row.method,
      },
      {
        id: 'status',
        label: t('pages.payments.columns.status'),
        render: (row) => <StatusChip status={row.status} />,
      },
      {
        id: 'date',
        label: t('pages.payments.columns.date'),
        render: (row) => row.createdAt,
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader title={t('pages.payments.title')} subtitle={t('pages.payments.subtitle')} />
      <DataTable
        columns={columns}
        rows={[]}
        getRowId={(row) => row.id}
        emptyTitle={t('pages.payments.emptyTitle')}
        emptyDescription={t('pages.payments.emptyDescription')}
      />
    </>
  );
}
