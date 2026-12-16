"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

export type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export default function ThemeProvider({
  children
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>("dark");

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);

    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = nextTheme;
    }

    try {
      localStorage.setItem("dimension-nexus-theme", nextTheme);
    } catch {
      // Continue using the selected theme for the current session.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  useEffect(() => {
    let savedTheme: Theme = "dark";

    try {
      const storedTheme = localStorage.getItem("dimension-nexus-theme");

      if (storedTheme === "light" || storedTheme === "dark") {
        savedTheme = storedTheme;
      }
    } catch {
      // Use the default dark theme when storage is unavailable.
    }

    setThemeState(savedTheme);
    document.documentElement.dataset.theme = savedTheme;
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
