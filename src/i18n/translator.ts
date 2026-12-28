import { LANGUAGES, type Language } from '../shared/enums';
import am from './am.json';
import en from './en.json';
import om from './om.json';

export type Dictionary = typeof en;

export const DEFAULT_LANGUAGE: Language = 'AM';
export const LANGUAGE_STORAGE_KEY = 'bete_language';

const DICTIONARIES: Record<Language, Dictionary> = {
  AM: am,
  OM: om,
  EN: en,
};

export function isSupportedLanguage(value: string | null | undefined): value is Language {
  return Boolean(value && (LANGUAGES as readonly string[]).includes(value));
}

export function readStoredLanguage(): Language {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isSupportedLanguage(raw)) {
        return raw;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_LANGUAGE;
}

let activeLanguage: Language = readStoredLanguage();

function syncDocumentLanguage(language: Language): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language.toLowerCase();
    document.title = `${translateForLanguage(language, 'app.brand')} — ${translateForLanguage(language, 'app.adminPortal')}`;
  }
}

syncDocumentLanguage(activeLanguage);

export function getLanguage(): Language {
  return activeLanguage;
}

export function setActiveLanguage(next: Language): void {
  activeLanguage = next;
  syncDocumentLanguage(next);
}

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

export function translateForLanguage(
  language: Language,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template = resolvePath(DICTIONARIES[language], key) ?? resolvePath(DICTIONARIES.EN, key);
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

export function translateEnumForLanguage(
  language: Language,
  group: keyof Dictionary['enums'],
  value: string,
): string {
  const key = `enums.${group}.${value}`;
  const resolved = resolvePath(DICTIONARIES[language], key) ?? resolvePath(DICTIONARIES.EN, key);
  return resolved ?? value.replace(/_/g, ' ');
}

export function translateAuditActionForLanguage(language: Language, action: string): string {
  const key = `auditActions.${action}`;
  const resolved = resolvePath(DICTIONARIES[language], key) ?? resolvePath(DICTIONARIES.EN, key);
  return resolved ?? action;
}

/**
 * Translates a dot-separated i18n key from the active language dictionary (`AM`, `OM`, or `EN`).
 * Supports `{{param}}` interpolation.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  return translateForLanguage(activeLanguage, key, params);
}

/**
 * Translates an enum value under `enums.<Group>.<Value>`,
 * falling back to readable title-spaced text if an unmapped value appears.
 */
export function translateEnum(group: keyof Dictionary['enums'], value: string): string {
  return translateEnumForLanguage(activeLanguage, group, value);
}

/**
 * Translates an audit action under `auditActions.<ACTION>`,
 * returning the exact raw action value when unmapped (never invented text).
 */
export function translateAuditAction(action: string): string {
  return translateAuditActionForLanguage(activeLanguage, action);
}
