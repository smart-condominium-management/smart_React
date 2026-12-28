import { Typography } from '@mui/material';
import {
  t as defaultT,
  translateEnum as defaultTranslateEnum,
  type LanguageContextValue,
} from '../../../i18n';
import type { AdminPaymentItem } from '../../../shared/api';
import { formatDateTime, formatMoney } from '../../../shared/format';
import { StatusChip, type DataTableColumn } from '../../../shared/ui';

export function createPaymentColumns(
  t: LanguageContextValue['t'] = defaultT,
  translateEnum: LanguageContextValue['translateEnum'] = defaultTranslateEnum,
): readonly DataTableColumn<AdminPaymentItem>[] {
  return [
    {
      id: 'resident',
      label: t('pages.payments.columns.resident'),
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.payer?.fullName ?? '—'}
        </Typography>
      ),
    },
    {
      id: 'unit',
      label: t('pages.payments.columns.unit'),
      noWrap: true,
      render: (row) => row.payer?.unit?.unitNo ?? '—',
    },
    {
      id: 'reference',
      label: t('pages.payments.columns.reference'),
      noWrap: true,
      render: (row) => row.referenceNumber,
    },
    {
      id: 'amount',
      label: t('pages.payments.columns.amount'),
      noWrap: true,
      render: (row) => formatMoney(row.amount),
    },
    {
      id: 'method',
      label: t('pages.payments.columns.method'),
      noWrap: true,
      render: (row) => translateEnum('PaymentMethod', row.method),
    },
    {
      id: 'status',
      label: t('pages.payments.columns.status'),
      noWrap: true,
      render: (row) => (
        <StatusChip status={row.status} label={translateEnum('PaymentStatus', row.status)} />
      ),
    },
    {
      id: 'date',
      label: t('pages.payments.columns.date'),
      noWrap: true,
      render: (row) => formatDateTime(row.createdAt),
    },
  ];
}
