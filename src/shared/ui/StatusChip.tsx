import { Chip, type ChipProps } from '@mui/material';

const STATUS_COLOR_MAP: Record<string, ChipProps['color']> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  PAID: 'success',
  PAID_OUT: 'success',
  OK: 'success',
  RESOLVED: 'success',
  AVAILABLE: 'success',
  LOW: 'default',

  PENDING: 'warning',
  PENDING_ACTIVATION: 'warning',
  PENDING_REVIEW: 'warning',
  SUBMITTED: 'warning',
  UNDER_REVIEW: 'warning',
  PARTIAL: 'warning',
  COLLECTING: 'warning',
  SCHEDULED: 'warning',
  FALLBACK: 'warning',
  MEDIUM: 'warning',
  RESERVED: 'warning',
  OPEN: 'info',
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  FOUND: 'info',
  MATCHED: 'info',

  HIGH: 'error',
  URGENT: 'error',
  REJECTED: 'error',
  SUSPENDED: 'error',
  CANCELLED: 'error',
  FAILED: 'error',
  EXPIRED: 'error',
  EMERGENCY: 'error',
  LOST: 'error',

  CLOSED: 'default',
  COMPLETED: 'default',
  WITHDRAWN: 'default',
  ARCHIVED: 'default',
  CLAIMED: 'success',
  RENTED: 'default',
};

export interface StatusChipProps {
  status: string;
  label?: string;
  size?: ChipProps['size'];
}

export function StatusChip({ status, label, size = 'small' }: StatusChipProps) {
  const color = STATUS_COLOR_MAP[status] ?? 'default';
  const displayLabel = label ?? status.replace(/_/g, ' ');

  return <Chip label={displayLabel} color={color} size={size} variant="outlined" />;
}
