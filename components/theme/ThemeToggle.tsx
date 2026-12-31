"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function applyTheme(theme: string) {
  document.documentElement.setAttribute("data-theme", theme);
  document
    .querySelectorAll(".tl-app, .tl-auth, .tl-welcome")
    .forEach((el) => el.setAttribute("data-theme", theme));
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<string>("dark");

  useEffect(() => {
    const stored = localStorage.getItem("pm-theme");
    const initial = stored === "light" ? "light" : "dark";
    setTheme(initial);
    applyTheme(initial);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const html = document.documentElement;
    if (!reduced) html.classList.add("theme-transitioning");

    setTheme(next);
    localStorage.setItem("pm-theme", next);
    applyTheme(next);

    if (reduced) return;
    window.setTimeout(() => {
      html.classList.remove("theme-transitioning");
    }, 350);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className={`tl-theme-toggle ${theme === "dark" ? "is-dark" : "is-light"}`}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="tl-theme-toggle-icon tl-theme-toggle-sun">
        <Sun size={16} />
      </span>
      <span className="tl-theme-toggle-icon tl-theme-toggle-moon">
        <Moon size={16} />
      </span>
    </button>
  );
}