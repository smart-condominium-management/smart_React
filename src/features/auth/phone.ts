const E164_ETHIOPIA_REGEX = /^\+251[97]\d{8}$/;

/**
 * Normalizes Ethiopian mobile inputs (`09...`, `07...`, `9...`, `7...`,
 * `2519...`, `+2519...`, with optional spaces/dashes) into E.164 (`+251[97]XXXXXXXX`).
 */
export function normalizeEthiopianPhone(raw: string): string {
  const compact = raw.replace(/[\s()-]/g, '');
  if (!compact) {
    return '';
  }
  if (compact.startsWith('+')) {
    return compact;
  }
  if (compact.startsWith('251')) {
    return `+${compact}`;
  }
  if (compact.startsWith('09') || compact.startsWith('07')) {
    return `+251${compact.slice(1)}`;
  }
  if (compact.startsWith('9') || compact.startsWith('7')) {
    return `+251${compact}`;
  }
  return compact;
}

export function isValidEthiopianPhone(e164: string): boolean {
  return E164_ETHIOPIA_REGEX.test(e164);
}
