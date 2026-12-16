/**
 * Formats an E.164 Ethiopian phone number (`+251911000010`) for display only.
 * Wire values always stay raw E.164.
 */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) {
    return '—';
  }
  const trimmed = e164.trim();
  const match = /^\+251([97]\d{2})(\d{3})(\d{3})$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  return `+251 ${match[1]} ${match[2]} ${match[3]}`;
}
