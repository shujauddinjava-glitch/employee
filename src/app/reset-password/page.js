"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function subscribeTheme(callback) {
  window.addEventListener("theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
  return false;
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setStatus({ type: "error", message: "Missing password reset token." });
      return;
    }
    if (password.length < 6) {
      setStatus({
        type: "error",
        message: "Password must be at least 6 characters.",
      });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({ type: "error", message: "Passwords do not match." });
      return;
    }

    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "Failed to reset password.",
        });
        return;
      }
      setStatus({ type: "success", message: data.message });
      setPassword("");
      setConfirmPassword("");
    } catch {
      setStatus({
        type: "error",
        message: "Network error while resetting password.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 sm:p-8 font-sans ${
        isDark
          ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
          : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
      }`}
    >
      <div
        className={`w-full max-w-md rounded-3xl p-8 sm:p-10 border backdrop-blur-xl shadow-2xl ${
          isDark
            ? "border-white/10 bg-slate-900/70"
            : "border-slate-200 bg-white/90"
        }`}
      >
        <h1 className="text-xl font-bold tracking-tight text-center">
          Reset Password
        </h1>
        <p
          className={`mt-1 text-xs text-center ${
            isDark ? "text-slate-400" : "text-slate-500"
          }`}
        >
          Enter a new password for your Employee Hub account.
        </p>

        {status && (
          <div
            className={`mt-5 px-4 py-3 rounded-xl text-sm border ${
              status.type === "error"
                ? isDark
                  ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                  : "bg-rose-50 border-rose-200 text-rose-700"
                : isDark
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-emerald-50 border-emerald-200 text-emerald-700"
            }`}
          >
            {status.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className={`block text-xs font-medium mb-1.5 ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                  : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className={`block text-xs font-medium mb-1.5 ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              Confirm New Password
            </label>
            <input
              id="confirm-new-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                  : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
              }`}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#178c92] hover:bg-[#197277] disabled:opacity-60 text-white font-medium text-sm transition-colors cursor-pointer"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className={`text-xs font-medium ${
              isDark
                ? "text-indigo-400 hover:text-indigo-300"
                : "text-indigo-600 hover:text-indigo-500"
            }`}
          >
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
