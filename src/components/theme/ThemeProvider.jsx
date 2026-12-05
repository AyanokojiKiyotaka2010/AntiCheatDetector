import { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_THEME, THEME_STORAGE_KEY, applyTheme } from "@/lib/themes";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let stored = null;
    try {
      stored = JSON.parse(window.localStorage.getItem(THEME_STORAGE_KEY) || "null");
    } catch {
      stored = null;
    }
    if (stored && typeof stored === "object") setTheme({ ...DEFAULT_THEME, ...stored });
    setHydrated(true);
  }, []);

  useEffect(() => {
    applyTheme(theme);
    if (!hydrated) return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    } catch {
      /* storage unavailable */
    }
  }, [theme, hydrated]);

  const update = (patch) => setTheme((prev) => ({ ...prev, ...patch }));
  const reset = () => setTheme(DEFAULT_THEME);

  return <ThemeContext.Provider value={{ theme, update, reset }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext) || { theme: DEFAULT_THEME, update: () => {}, reset: () => {} };
}