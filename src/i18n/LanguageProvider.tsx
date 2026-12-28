import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { LANGUAGES, type Language } from '../shared/enums';
import {
  LANGUAGE_STORAGE_KEY,
  readStoredLanguage,
  setActiveLanguage,
  translateAuditActionForLanguage,
  translateEnumForLanguage,
  translateForLanguage,
  type Dictionary,
} from './translator';

export interface LanguageContextValue {
  language: Language;
  languages: readonly Language[];
  setLanguage: (next: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  translateEnum: (group: keyof Dictionary['enums'], value: string) => string;
  translateAuditAction: (action: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);

  // Keep module-level helpers aligned with active React language before children render.
  setActiveLanguage(language);

  useEffect(() => {
    setActiveLanguage(language);
  }, [language]);

  const setLanguage = useCallback(
    (next: Language) => {
      if (next === language) {
        return;
      }
      setActiveLanguage(next);
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      setLanguageState(next);
      void queryClient.invalidateQueries();
    },
    [language, queryClient],
  );

  const translate = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translateForLanguage(language, key, params),
    [language],
  );

  const translateEnumBound = useCallback(
    (group: keyof Dictionary['enums'], value: string) =>
      translateEnumForLanguage(language, group, value),
    [language],
  );

  const translateAuditActionBound = useCallback(
    (action: string) => translateAuditActionForLanguage(language, action),
    [language],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      languages: LANGUAGES,
      setLanguage,
      t: translate,
      translateEnum: translateEnumBound,
      translateAuditAction: translateAuditActionBound,
    }),
    [language, setLanguage, translate, translateEnumBound, translateAuditActionBound],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
