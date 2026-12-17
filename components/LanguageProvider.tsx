
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type SiteLanguage =
  | "EN"
  | "বাংলা"
  | "हिन्दी"
  | "ES"
  | "FR"
  | "AR"
  | "中文";

type LanguageContextValue = {
  language: SiteLanguage;
  setLanguage: (language: SiteLanguage) => void;
  isLanguageReady: boolean;
};

type LanguageProviderProps = {
  children: ReactNode;
};

const LANGUAGE_STORAGE_KEY = "dimension-nexus-language";

const SUPPORTED_LANGUAGES: readonly SiteLanguage[] = [
  "EN",
  "বাংলা",
  "हिन्दी",
  "ES",
  "FR",
  "AR",
  "中文",
];

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

function isSupportedLanguage(
  value: string | null
): value is SiteLanguage {
  return (
    value !== null &&
    SUPPORTED_LANGUAGES.includes(value as SiteLanguage)
  );
}

function applyDocumentLanguage(language: SiteLanguage) {
  if (typeof document === "undefined") return;

  const languageAttributes: Record<
    SiteLanguage,
    { lang: string; dir: "ltr" | "rtl" }
  > = {
    EN: { lang: "en", dir: "ltr" },
    "বাংলা": { lang: "bn", dir: "ltr" },
    "हिन्दी": { lang: "hi", dir: "ltr" },
    ES: { lang: "es", dir: "ltr" },
    FR: { lang: "fr", dir: "ltr" },
    AR: { lang: "ar", dir: "rtl" },
    "中文": { lang: "zh", dir: "ltr" },
  };

  const attributes = languageAttributes[language];

  document.documentElement.lang = attributes.lang;
  document.documentElement.dir = attributes.dir;
}

export default function LanguageProvider({
  children,
}: LanguageProviderProps) {
  const [language, setLanguageState] = useState<SiteLanguage>("EN");
  const [isLanguageReady, setIsLanguageReady] = useState(false);

  useEffect(() => {
    let savedLanguage: SiteLanguage = "EN";

    try {
      const storedLanguage = window.localStorage.getItem(
        LANGUAGE_STORAGE_KEY
      );

      if (isSupportedLanguage(storedLanguage)) {
        savedLanguage = storedLanguage;
      }
    } catch {
      // Keep English as the default when browser storage is unavailable.
    }

    setLanguageState(savedLanguage);
    applyDocumentLanguage(savedLanguage);
    setIsLanguageReady(true);
  }, []);

  const setLanguage = useCallback((nextLanguage: SiteLanguage) => {
    if (!SUPPORTED_LANGUAGES.includes(nextLanguage)) return;

    setLanguageState(nextLanguage);
    applyDocumentLanguage(nextLanguage);

    try {
      window.localStorage.setItem(
        LANGUAGE_STORAGE_KEY,
        nextLanguage
      );
    } catch {
      // The selected language remains active for the current session.
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      language,
      setLanguage,
      isLanguageReady,
    }),
    [language, setLanguage, isLanguageReady]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}
