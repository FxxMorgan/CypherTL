import { useState, useEffect } from "react";
import { useUserAuth } from "./useUserAuth";
import { api } from "../utils/api";

export function useTheme() {
  const { user } = useUserAuth();
  
  // Resolve initial theme
  const getInitialTheme = () => {
    const local = localStorage.getItem("cypher_theme");
    if (local) return local;
    if (user?.tema_preferido) return user.tema_preferido;
    return "light";
  };

  const [theme, setTheme] = useState(getInitialTheme);

  // Apply theme to document
  useEffect(() => {
    const root = window.document.documentElement;
    
    if (theme === "system") {
      const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-theme", systemPrefersDark ? "dark" : "light");
    } else {
      root.setAttribute("data-theme", theme);
    }
  }, [theme]);

  // Sync with user changes
  useEffect(() => {
    if (!user?.tema_preferido) return;

    // If the user preference arrives after hydration, only adopt it when there's no explicit local choice yet.
    const local = localStorage.getItem("cypher_theme");
    if (local) return;

    if (user.tema_preferido !== theme) {
      setTheme(user.tema_preferido);
    }

    // Persist so it stays stable across reloads.
    localStorage.setItem("cypher_theme", user.tema_preferido);
  }, [user]);

  // Handle system theme changes if set to system
  useEffect(() => {
    if (theme !== "system") return;
    
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e) => {
      window.document.documentElement.setAttribute("data-theme", e.matches ? "dark" : "light");
    };
    
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme]);

  const changeTheme = async (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("cypher_theme", newTheme);
    
    if (user) {
      try {
        await api.put("/profiles/theme", { theme: newTheme });
      } catch (err) {
        console.error("Failed to save theme preference:", err);
      }
    }
  };

  return { theme, changeTheme };
}
