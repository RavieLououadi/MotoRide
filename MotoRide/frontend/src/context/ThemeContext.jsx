import { useEffect } from "react";
import ThemeContext from "./theme-context-value";
const themeContextValue = Object.freeze({ theme: "light" });

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.dataset.themePreference = "light";
  }, []);

  return (
    <ThemeContext.Provider value={themeContextValue}>
      {children}
    </ThemeContext.Provider>
  );
}
