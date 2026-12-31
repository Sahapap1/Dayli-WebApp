import { useState } from "react";
import { Moon, Sun } from "lucide-react";

// index.html reads the same key before first paint.
const STORAGE_KEY = "dayli-theme";

export default function ThemeSwitch() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  function toggle() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    // Match the browser and status bar to the header (--color-surface).
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next ? "#171717" : "#ffffff");
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Storage can be blocked; the theme still applies until reload.
    }
    setIsDark(next);
  }

  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="โหมดมืด"
      title={isDark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
      onClick={toggle}
      className={`flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
        isDark ? "border-blue-500 bg-blue-500" : "border-slate-300 bg-slate-100"
      }`}
    >
      <span
        className={`flex h-5.5 w-5.5 items-center justify-center rounded-full bg-surface text-slate-600 shadow-sm transition-transform ${
          isDark ? "translate-x-6" : "translate-x-0"
        }`}
      >
        <Icon size={13} aria-hidden="true" />
      </span>
    </button>
  );
}
