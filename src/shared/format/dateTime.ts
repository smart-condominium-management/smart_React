const ADDIS_TIMEZONE = 'Africa/Addis_Ababa';

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ADDIS_TIMEZONE,
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ADDIS_TIMEZONE,
  year: 'numeric',
  month: 'short',
  day: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ADDIS_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function parseIsoDate(isoUtc: string | null | undefined): Date | null {
  if (!isoUtc) {
    return null;
  }
  const date = new Date(isoUtc);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(isoUtc: string | null | undefined): string {
  const date = parseIsoDate(isoUtc);
  return date ? dateTimeFormatter.format(date) : '—';
}

export function formatDate(isoUtc: string | null | undefined): string {
  const date = parseIsoDate(isoUtc);
  return date ? dateFormatter.format(date) : '—';
}

export function formatTime(isoUtc: string | null | undefined): string {
  const date = parseIsoDate(isoUtc);
  return date ? timeFormatter.format(date) : '—';
}
