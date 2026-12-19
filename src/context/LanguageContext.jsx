import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getStoredLanguage, translate } from "../utils/i18n";
import { useAuth } from "./AuthContext";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const { user } = useAuth();

  const [lang, setLang] = useState(() => {
    // 1) If a saved manual choice exists, use it
    const saved = localStorage.getItem("bete-language");
    if (saved) return saved;

    // 2) Else use user's preferred language if logged in
    if (user?.preferredLanguage) return user.preferredLanguage;

    // 3) Default to Amharic
    return "AM";
  });

  // When user changes (login), align language once to preferredLanguage
  useEffect(() => {
    if (!user?.preferredLanguage) return;
    const saved = localStorage.getItem("bete-language");
    // only override if user hasn't manually picked something different
    if (!saved) {
      setLang(user.preferredLanguage);
    }
  }, [user?.preferredLanguage]);

  useEffect(() => {
    localStorage.setItem("bete-language", lang);
    // Update html lang attribute for accessibility
    document.documentElement.lang =
      lang === "AM" ? "am" : lang === "OM" ? "om" : "en";
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (key) => translate(lang, key),
    }),
    [lang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx)
    throw new Error("useLanguage must be used inside <LanguageProvider>");
  return ctx;
}