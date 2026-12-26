const MONEY_PATTERN = /^-?\d+(?:\.\d+)?$/;

/**
 * Formats a decimal money string (e.g. "1500.00") using string operations only.
 * Never uses parseFloat, Number, or floating-point math.
 */
export function formatMoney(amount: string | null | undefined, currency = 'ETB'): string {
  if (!amount) {
    return '—';
  }
  const trimmed = amount.trim();
  if (!MONEY_PATTERN.test(trimmed)) {
    return currency ? `${trimmed} ${currency}` : trimmed;
  }

  const isNegative = trimmed.startsWith('-');
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [rawInt = '0', rawFrac = ''] = unsigned.split('.');

  const normalizedInt = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const withCommas = normalizedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (rawFrac + '00').slice(0, 2);
  const formatted = `${isNegative ? '-' : ''}${withCommas}.${frac}`;

  return currency ? `${formatted} ${currency}` : formatted;
}

/**
 * Checks whether an input string matches the wire money format (`"1500.00"` or `"1500"`).
 */
export function isValidMoneyInput(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim());
}

/**
 * String-safe positivity check (`> 0`) without Number/parseFloat.
 */
export function isPositiveMoneyString(value: string): boolean {
  const trimmed = value.trim();
  if (!isValidMoneyInput(trimmed)) {
    return false;
  }
  return /[1-9]/.test(trimmed);
}

/**
 * Normalizes a valid decimal money string to exact two-decimal wire format
 * (`"1500"` -> `"1500.00"`, `"1500.5"` -> `"1500.50"`) without numbers.
 */
export function normalizeMoneyString(value: string): string {
  const trimmed = value.trim();
  const [rawInt = '0', rawFrac = ''] = trimmed.split('.');
  const normalizedInt = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const frac = (rawFrac + '00').slice(0, 2);
  return `${normalizedInt}.${frac}`;
}

/**
 * Compares two valid positive decimal money strings without Number/parseFloat.
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareMoneyStrings(a: string, b: string): -1 | 0 | 1 {
  const [intA = '0', fracA = '00'] = normalizeMoneyString(a).split('.');
  const [intB = '0', fracB = '00'] = normalizeMoneyString(b).split('.');

  if (intA.length !== intB.length) {
    return intA.length > intB.length ? 1 : -1;
  }
  if (intA !== intB) {
    return intA > intB ? 1 : -1;
  }
  if (fracA !== fracB) {
    return fracA > fracB ? 1 : -1;
  }
  return 0;
}
