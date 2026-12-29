"use client";

export default function ThemeToggle({ isDark, onToggle, className = "" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Toggle light and dark mode"
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all cursor-pointer shadow-sm ${
        isDark
          ? "bg-slate-900/80 border-white/15 text-slate-200 hover:bg-slate-800"
          : "bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100"
      } ${className}`}
    >
      <span>{isDark ? "☀️" : "🌙"}</span>
      <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
    </button>
  );
}
