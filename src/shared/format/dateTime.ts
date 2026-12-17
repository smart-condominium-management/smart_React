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

/**
 * Converts a `datetime-local` input string (`YYYY-MM-DDTHH:mm`) entered in
 * `Africa/Addis_Ababa` (fixed UTC+03:00) into an ISO-8601 UTC string (`...Z`).
 */
export function addisDateTimeLocalToUtcIso(localValue: string | null | undefined): string | null {
  if (!localValue) {
    return null;
  }
  const trimmed = localValue.trim();
  if (!trimmed) {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const normalized = `${match[1]}:${match[2] ?? '00'}+03:00`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
