"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

interface ThemeToggleProps {
  className?: string;
  dir?: "ltr" | "rtl";
  labels?: {
    light: string;
    dark: string;
  };
}

export function ThemeToggle({ className, dir = "ltr", labels }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const dark = stored === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("light", !dark);
    if (!stored) localStorage.setItem("theme", "light");
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    document.documentElement.classList.toggle("light", !nextDark);
    localStorage.setItem("theme", nextDark ? "dark" : "light");
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative h-10 w-16 rounded-full border border-mix-border bg-mix-surface p-1 transition ${className || ""}`}
      aria-label={isDark ? labels?.light || "Switch to light theme" : labels?.dark || "Switch to dark theme"}
    >
      <span
        className="absolute top-1 grid h-8 w-8 place-items-center rounded-full bg-mix-accent text-white shadow-sm transition-all"
        style={
          dir === "rtl"
            ? { right: isDark ? "1.75rem" : "0.25rem" }
            : { left: isDark ? "1.75rem" : "0.25rem" }
        }
      >
        {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </span>
    </button>
  );
}
