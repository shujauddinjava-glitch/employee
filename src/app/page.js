"use client";

import { useState } from "react";

export default function Home() {
  const [isDark, setIsDark] = useState(false);
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(null); // { type: "success" | "error", message: string }
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null); // { name, email, department, role, phone, location, bio }
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    department: "",
    role: "",
    phone: "",
    location: "",
    bio: "",
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "",
    gender: "",
    phone: "",
    location: "",
    bio: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (status) setStatus(null);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStatus(null);
    setShowPassword(false);
    setOtpStep(false);
    setOtp("");
  };

  const sendOtpRequest = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, name: form.name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "Failed to send OTP.",
        });
        return false;
      }
      setStatus({ type: "success", message: data.message });
      return true;
    } catch {
      setStatus({
        type: "error",
        message: "Network error while sending OTP.",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === "signin") {
      if (form.password.length < 6) {
        setStatus({
          type: "error",
          message: "Password must be at least 6 characters.",
        });
        return;
      }
      const nextUser = {
        name: form.email.split("@")[0],
        email: form.email,
        department: "General",
        role: "Employee",
        phone: "",
        location: "",
        bio: "",
      };
      setUser(nextUser);
      setProfileForm({
        name: nextUser.name,
        department: nextUser.department,
        role: nextUser.role,
        phone: "",
        location: "",
        bio: "",
      });
      return;
    }

    // Sign Up — Step 1: Validate and send OTP via Resend
    if (!otpStep) {
      if (form.password !== form.confirmPassword) {
        setStatus({ type: "error", message: "Passwords do not match." });
        return;
      }

      if (form.password.length < 6) {
        setStatus({
          type: "error",
          message: "Password must be at least 6 characters.",
        });
        return;
      }

      const sent = await sendOtpRequest();
      if (sent) {
        setOtpStep(true);
      }
      return;
    }

    // Sign Up — Step 2: Verify OTP
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "OTP verification failed.",
        });
        return;
      }
      const nextUser = {
        name: form.name,
        email: form.email,
        department: form.department || "General",
        gender: form.gender || "Not set",
        role: "Employee",
        phone: form.phone,
        location: form.location,
        bio: form.bio,
      };
      setUser(nextUser);
      setProfileForm({
        name: nextUser.name,
        department: nextUser.department,
        role: nextUser.role,
        phone: nextUser.phone,
        location: nextUser.location,
        bio: nextUser.bio,
      });
      setOtpStep(false);
      setOtp("");
    } catch {
      setStatus({
        type: "error",
        message: "Network error while verifying OTP.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div
        className={`min-h-screen transition-colors duration-300 p-4 sm:p-8 font-sans ${
          isDark
            ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
            : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
        }`}
      >
        {/* Top Bar */}
        <header
          className={`max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 px-6 py-4 rounded-2xl border backdrop-blur-xl shadow-lg ${
            isDark
              ? "bg-slate-900/70 border-white/10"
              : "bg-white/85 border-slate-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold">{user.name}</p>
              <p
                className={`text-xs ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                isDark
                  ? "bg-slate-800 border-white/15 text-slate-200 hover:bg-slate-700"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <span>{isDark ? "☀️" : "🌙"}</span>
              <span>{isDark ? "Light" : "Dark"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUser(null);
                setStatus(null);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="max-w-6xl mx-auto mt-8 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Employee Dashboard
            </h1>
            <p
              className={`text-sm mt-1 ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Welcome back, {user.name}. Your email is verified and your
              workspace is ready.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Account Status", value: "Verified", badge: "Active" },
              { label: "Department", value: user.department, badge: "Team" },
              { label: "Leave Balance", value: "14 Days", badge: "Annual" },
              { label: "Pending Tasks", value: "3 Items", badge: "Onboarding" },
            ].map((card) => (
              <div
                key={card.label}
                className={`p-5 rounded-2xl border backdrop-blur-xl ${
                  isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p
                    className={`text-xs font-medium ${
                      isDark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {card.label}
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      isDark
                        ? "bg-indigo-500/15 text-indigo-300"
                        : "bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    {card.badge}
                  </span>
                </div>
                <p className="mt-3 text-xl font-semibold">{card.value}</p>
              </div>
            ))}
          </div>

          {/* Onboarding & Profile Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div
              className={`p-6 rounded-2xl border backdrop-blur-xl ${
                isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
              }`}
            >
              <h2 className="text-lg font-semibold">Onboarding Checklist</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {[
                  { title: "Verify work email with OTP", done: true },
                  { title: "Complete employee profile", done: profileSaved },
                  { title: "Review company handbook", done: false },
                  { title: "Set up team workspace", done: false },
                ].map((item) => (
                  <li
                    key={item.title}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <span>{item.title}</span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        item.done
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                          : isDark
                          ? "bg-slate-700 text-slate-300"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {item.done ? "Done" : "Pending"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`p-6 rounded-2xl border backdrop-blur-xl ${
                isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Employee Profile</h2>
                <button
                  type="button"
                  onClick={() => setEditingProfile((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    isDark
                      ? "bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30"
                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  }`}
                >
                  {editingProfile ? "Cancel" : "Edit Profile"}
                </button>
              </div>

              {editingProfile ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setUser((prev) => ({ ...prev, ...profileForm }));
                    setProfileSaved(true);
                    setEditingProfile(false);
                  }}
                  className="mt-4 space-y-3 text-sm"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, name: e.target.value }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Department
                      </label>
                      <input
                        type="text"
                        value={profileForm.department}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            department: e.target.value,
                          }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Job Title / Role
                      </label>
                      <input
                        type="text"
                        placeholder="Software Engineer"
                        value={profileForm.role}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, role: e.target.value }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        placeholder="+1 555 010 9988"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-medium mb-1 ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    >
                      Location
                    </label>
                    <input
                      type="text"
                      placeholder="New York, USA"
                      value={profileForm.location}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          location: e.target.value,
                        }))
                      }
                      className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isDark
                          ? "bg-slate-800/70 border-white/10 text-white"
                          : "bg-white border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>

                  <div>
                    <label
                      className={`block text-xs font-medium mb-1 ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    >
                      Bio
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Tell your team a bit about yourself..."
                      value={profileForm.bio}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, bio: e.target.value }))
                      }
                      className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isDark
                          ? "bg-slate-800/70 border-white/10 text-white"
                          : "bg-white border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Save Profile
                  </button>
                </form>
              ) : (
                <dl className="mt-4 space-y-2.5 text-sm">
                  {[
                    { label: "Full Name", value: user.name },
                    { label: "Work Email", value: user.email },
                    { label: "Department", value: user.department },
                    { label: "Job Title", value: user.role || "Employee" },
                    { label: "Phone", value: user.phone || "Not set" },
                    { label: "Location", value: user.location || "Not set" },
                    { label: "Bio", value: user.bio || "Not set" },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={`flex justify-between gap-4 py-2 border-b last:border-b-0 ${
                        isDark ? "border-white/10" : "border-slate-200"
                      }`}
                    >
                      <dt
                        className={isDark ? "text-slate-400" : "text-slate-500"}
                      >
                        {row.label}
                      </dt>
                      <dd className="font-medium text-right">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-300 flex items-center justify-center p-4 sm:p-8 font-sans ${
        isDark
          ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
          : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
      }`}
    >
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={() => setIsDark((prev) => !prev)}
        aria-label="Toggle light and dark mode"
        className={`fixed top-4 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all cursor-pointer shadow-sm ${
          isDark
            ? "bg-slate-900/80 border-white/15 text-slate-200 hover:bg-slate-800"
            : "bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100"
        }`}
      >
        <span>{isDark ? "☀️" : "🌙"}</span>
        <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
      </button>

      <div
        className={`w-full max-w-md rounded-3xl p-8 sm:p-10 border backdrop-blur-xl shadow-2xl transition-colors duration-300 ${
          isDark
            ? "border-white/10 bg-slate-900/70"
            : "border-slate-200 bg-white/90"
        }`}
      >
        {/* Centered Employee Hub Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="relative flex items-center justify-center gap-3 h-[60px] w-full max-w-[360px] px-8 text-[24px] font-bold tracking-wide whitespace-nowrap select-none shadow-md"
            style={{
              backgroundColor: "#178c92",
              color: "#f3ebeb",
              border: "2px solid #197277",
              borderRadius: "10px 90px 10px 90px",
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 448 512"
              fill="currentColor"
              className="w-6 h-6 shrink-0"
              aria-hidden="true"
            >
              <path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-96 55.2C54 332.9 0 401.3 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7c0-81-54-149.4-128-171.1V362c0 8.8-7.2 16-16 16s-16-7.2-16-16V304.9c-6-.6-12.1-.9-18.3-.9H256l-16 48 16 112-32 32-32-32 16-112-16-48H178.3c-6.2 0-12.3 .3-18.3 .9V362c0 8.8-7.2 16-16 16s-16-7.2-16-16V311.2z" />
            </svg>
            <span>EMPLOYEE HUB.</span>
          </div>
          <h1
            className={`mt-5 text-xl font-bold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            {mode === "signin" ? "Login" : "Create Account"}
          </h1>
        </div>

          {status && (
            <div
              className={`mb-5 px-4 py-3 rounded-xl text-sm border ${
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

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && otpStep ? (
              <>
                <div>
                  <label
                    htmlFor="otp"
                    className={`block text-xs font-medium mb-1.5 ${
                      isDark ? "text-slate-300" : "text-slate-700"
                    }`}
                  >
                    Enter 6-Digit OTP sent to {form.email}
                  </label>
                  <input
                    id="otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value);
                      if (status) setStatus(null);
                    }}
                    placeholder="123456"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-center tracking-[0.4em] font-mono text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                      isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtp("");
                      setStatus(null);
                    }}
                    className={`cursor-pointer ${
                      isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    ← Edit details
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={sendOtpRequest}
                    className={`cursor-pointer disabled:opacity-50 ${
                      isDark
                        ? "text-indigo-400 hover:text-indigo-300"
                        : "text-indigo-600 hover:text-indigo-500"
                    }`}
                  >
                    Resend OTP
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg shadow-indigo-600/25 cursor-pointer"
                >
                  {loading ? "Verifying..." : "Verify & Create Account"}
                </button>
              </>
            ) : (
              <>
                {mode === "signup" && (
                  <>
                    <div>
                      <label
                        htmlFor="name"
                        className={`block text-xs font-medium mb-1.5 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Full Name
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        required
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Alex Johnson"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                            : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="department"
                        className={`block text-xs font-medium mb-1.5 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Department
                      </label>
                      <input
                        id="department"
                        name="department"
                        type="text"
                        value={form.department}
                        onChange={handleChange}
                        placeholder="Engineering"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                            : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="gender"
                          className={`block text-xs font-medium mb-1.5 ${
                            isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                        >
                          Gender
                        </label>
                        <select
                          id="gender"
                          name="gender"
                          value={form.gender}
                          onChange={handleChange}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                            isDark
                              ? "bg-slate-800/70 border-white/10 text-white"
                              : "bg-white border-slate-300 text-slate-900"
                          }`}
                        >
                          <option value="">Select gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">
                            Prefer not to say
                          </option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="phone"
                          className={`block text-xs font-medium mb-1.5 ${
                            isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                        >
                          Phone
                        </label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          value={form.phone}
                          onChange={handleChange}
                          placeholder="+1 555 010 9988"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                            isDark
                              ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                              : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="location"
                        className={`block text-xs font-medium mb-1.5 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Location
                      </label>
                      <input
                        id="location"
                        name="location"
                        type="text"
                        value={form.location}
                        onChange={handleChange}
                        placeholder="New York, USA"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                            : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="bio"
                        className={`block text-xs font-medium mb-1.5 ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Bio
                      </label>
                      <textarea
                        id="bio"
                        name="bio"
                        rows={2}
                        value={form.bio}
                        onChange={handleChange}
                        placeholder="Tell us a bit about yourself..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                          isDark
                            ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                            : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="email"
                    className={`block text-xs font-medium mb-1.5 ${
                      isDark ? "text-slate-300" : "text-slate-700"
                    }`}
                  >
                    Work Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="alex@company.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                      isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="password"
                      className={`block text-xs font-medium ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`text-xs cursor-pointer ${
                        isDark
                          ? "text-indigo-400 hover:text-indigo-300"
                          : "text-indigo-600 hover:text-indigo-500"
                      }`}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                      isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                </div>

                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className={`block text-xs font-medium mb-1.5 ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    >
                      Confirm Password
                    </label>
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                        isDark
                          ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                          : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                      }`}
                    />
                  </div>
                )}

                {mode === "signin" && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setStatus({
                          type: "success",
                          message: form.email
                            ? `Password reset link sent to ${form.email}.`
                            : "Please enter your email first.",
                        })
                      }
                      className={`text-xs font-medium cursor-pointer ${
                        isDark
                          ? "text-indigo-400 hover:text-indigo-300"
                          : "text-indigo-600 hover:text-indigo-500"
                      }`}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg shadow-indigo-600/25 cursor-pointer"
                >
                  {loading
                    ? "Sending OTP..."
                    : mode === "signin"
                    ? "Login"
                    : "Send Verification OTP"}
                </button>
              </>
            )}
          </form>

          <p
            className={`mt-6 text-center text-xs ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {mode === "signin" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={`text-base font-semibold cursor-pointer ${
                    isDark
                      ? "text-indigo-400 hover:text-indigo-300"
                      : "text-indigo-600 hover:text-indigo-500"
                  }`}
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className={`font-medium cursor-pointer ${
                    isDark
                      ? "text-indigo-400 hover:text-indigo-300"
                      : "text-indigo-600 hover:text-indigo-500"
                  }`}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
      </div>
    </div>
  );
}
