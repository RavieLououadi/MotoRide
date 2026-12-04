import { useEffect } from "react";
import ThemeContext from "./theme-context-value";
const themeContextValue = Object.freeze({ theme: "dark" });

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.dataset.themePreference = "dark";
  }, []);

  return (
    <ThemeContext.Provider value={themeContextValue}>
      {children}
    </ThemeContext.Provider>
  );
}
