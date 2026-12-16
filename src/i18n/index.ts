import en from './en.json';

type Dictionary = typeof en;

function resolvePath(obj: unknown, key: string): string | null {
  const parts = key.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return null;
    }
  }
  return typeof current === 'string' ? current : null;
}

/**
 * Translates a dot-separated i18n key from `src/i18n/en.json`.
 * Supports `{{param}}` interpolation.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const template = resolvePath(en as Dictionary, key);
  if (template === null) {
    return key;
  }
  if (!params) {
    return template;
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) =>
    name in params ? String(params[name]) : '',
  );
}

/**
 * Translates an enum value from `en.json` under `enums.<Group>.<Value>`,
 * falling back to readable title-spaced text if an unmapped value appears.
 */
export function translateEnum(group: keyof Dictionary['enums'], value: string): string {
  const key = `enums.${group}.${value}`;
  const resolved = resolvePath(en as Dictionary, key);
  return resolved ?? value.replace(/_/g, ' ');
}

/**
 * Translates an audit action from `en.json` under `auditActions.<ACTION>`,
 * returning the exact raw action value when unmapped (never invented text).
 */
export function translateAuditAction(action: string): string {
  const key = `auditActions.${action}`;
  const resolved = resolvePath(en as Dictionary, key);
  return resolved ?? action;
}
