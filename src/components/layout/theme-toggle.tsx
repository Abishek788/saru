"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";

import { useFinance } from "@/context/finance-context";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem("paypath-theme", theme);
  } catch {
    // A blocked LocalStorage should not make the appearance control unusable.
  }
}

export function ThemeToggle() {
  const { data, hydrated, updateSettings } = useFinance();
  const theme: Theme = data.settings.theme === "dark" ? "dark" : "light";

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(theme);
  }, [hydrated, theme]);

  function toggleTheme() {
    if (!hydrated) return;
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    updateSettings({ theme: nextTheme });
  }

  const nextLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={!hydrated}
      aria-label={nextLabel}
      title={nextLabel}
      className="group flex size-10 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted shadow-sm transition-[color,background-color,border-color,transform,opacity] hover:-translate-y-px hover:border-border-strong hover:bg-surface-muted hover:text-foreground disabled:cursor-wait disabled:opacity-60"
    >
      {theme === "dark" ? (
        <Sun className="size-[1.05rem] transition-transform group-hover:rotate-6" aria-hidden="true" />
      ) : (
        <Moon className="size-[1.05rem] transition-transform group-hover:-rotate-6" aria-hidden="true" />
      )}
    </button>
  );
}
