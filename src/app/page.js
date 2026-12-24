"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import AdminApprovalCenter from "@/components/AdminApprovalCenter";
import AdminEmployeeCrud from "@/components/AdminEmployeeCrud";
import RequestStatusList from "@/components/RequestStatusList";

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

let cachedUserRaw = null;
let cachedUserObj = null;

function getSavedEmployeeUser() {
  if (typeof window === "undefined") return null;

  const savedUser = sessionStorage.getItem("employeeUser");
  if (!savedUser) {
    cachedUserRaw = null;
    cachedUserObj = null;
    return null;
  }

  if (savedUser === cachedUserRaw) {
    return cachedUserObj;
  }

  try {
    cachedUserRaw = savedUser;
    cachedUserObj = JSON.parse(savedUser);
    return cachedUserObj;
  } catch {
    sessionStorage.removeItem("employeeUser");
    cachedUserRaw = null;
    cachedUserObj = null;
    return null;
  }
}

function subscribeUser(callback) {
  window.addEventListener("employee-user-change", callback);
  return () => window.removeEventListener("employee-user-change", callback);
}

function getServerUserSnapshot() {
  return null;
}

function saveEmployeeUser(nextUser) {
  if (nextUser) {
    sessionStorage.setItem("employeeUser", JSON.stringify(nextUser));
  } else {
    sessionStorage.removeItem("employeeUser");
  }
  window.dispatchEvent(new Event("employee-user-change"));
}

export default function Home() {
  const router = useRouter();
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const applyTheme = (dark) => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  };

  const toggleDarkMode = () => {
    const next = !document.documentElement.classList.contains("dark");
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors in restricted contexts
    }
    applyTheme(next);
    window.dispatchEvent(new Event("theme-change"));
  };
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [loginRole, setLoginRole] = useState("employee"); // "employee" | "admin"
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(null); // { type: "success" | "error", message: string }
  const statusRef = useRef(null);
  const activeSectionRef = useRef(null);
  const shouldScrollToSectionRef = useRef(false);

  useEffect(() => {
    if (status?.type === "error" && statusRef.current) {
      statusRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [status]);
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOptions, setForgotOptions] = useState(false);
  const [resetOtpStep, setResetOtpStep] = useState(false);
  const user = useSyncExternalStore(
    subscribeUser,
    getSavedEmployeeUser,
    getServerUserSnapshot
  ); // { name, email, department, role, phone, location, bio }
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [requests, setRequests] = useState([]);
  const [bankUpdateForm, setBankUpdateForm] = useState({
    field: "Bank Account / IFSC",
    details: "",
  });
  const [payrollRequestForm, setPayrollRequestForm] = useState({
    type: "Salary Advance",
    amount: "",
    reason: "",
  });
  const [appraisalNote, setAppraisalNote] = useState("");
  const [pollVotes, setPollVotes] = useState({
    hybrid: 12,
    remote: 8,
    onsite: 4,
    voted: null,
  });
  const [notifPrefs, setNotifPrefs] = useState({
    emailAlerts: true,
    approvalUpdates: true,
  });
  const [settingsMsg, setSettingsMsg] = useState(null);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/requests", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
    } catch {
      // Ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const initialTimer = setTimeout(fetchRequests, 0);
    const timer = setInterval(fetchRequests, 5000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
    };
  }, [user, fetchRequests]);

  const submitRequest = async (moduleName, details) => {
    if (!user) return;
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeName: user.name,
          employeeEmail: user.email,
          module: moduleName,
          details,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.request) {
        setRequests((prev) => [data.request, ...prev]);
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleAdminDecision = async (id, status, adminComment) => {
    const res = await fetch("/api/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, adminComment }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.request) {
      setRequests((prev) =>
        prev.map((r) => (r.id === data.request.id ? data.request : r))
      );
    }
  };
  const [tasksList, setTasksList] = useState([
    { id: 1, title: "Review company handbook", done: false },
    { id: 2, title: "Set up team workspace", done: false },
    { id: 3, title: "Complete security compliance quiz", done: false },
  ]);
  const [newTaskTitle, setNewTaskTitle] = useState("");

  useEffect(() => {
    if (!shouldScrollToSectionRef.current) return;
    shouldScrollToSectionRef.current = false;
    activeSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [activeTab]);

  const handleSelectTab = (tabId) => {
    if (tabId === activeTab) {
      activeSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }
    shouldScrollToSectionRef.current = true;
    setActiveTab(tabId);
  };
  const [clockedIn, setClockedIn] = useState(false);
  const [attendanceLogs, setAttendanceLogs] = useState([
    { date: "Today", checkIn: "—", checkOut: "—", status: "Not Clocked In" },
  ]);
  const [leaveForm, setLeaveForm] = useState({
    type: "Annual Leave",
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [leaveRequests, setLeaveRequests] = useState([
    {
      id: 1,
      type: "Annual Leave",
      dates: "2026-12-20 to 2026-12-22",
      reason: "Family trip",
      status: "Approved",
    },
  ]);
  const [expenseForm, setExpenseForm] = useState({
    category: "Travel",
    amount: "",
    description: "",
  });
  const [expenses, setExpenses] = useState([
    {
      id: 1,
      category: "Travel",
      amount: "$240",
      description: "Client site flight",
      status: "Approved",
    },
  ]);
  const [kudosForm, setKudosForm] = useState({ recipient: "", message: "" });
  const [kudosList, setKudosList] = useState([
    {
      id: 1,
      from: "Sarah Lee",
      to: "Alex Johnson",
      message: "Great job shipping the Q4 release!",
    },
  ]);
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "IT Support",
    priority: "Medium",
  });
  const [tickets, setTickets] = useState([
    {
      id: 101,
      subject: "VPN access setup",
      category: "IT Support",
      priority: "High",
      status: "Open",
    },
  ]);
  const [profileForm, setProfileForm] = useState({
    name: "",
    department: "",
    role: "",
    phone: "",
    location: "",
    bio: "",
  });

  useEffect(() => {
    if (window.location.pathname === "/dashboard" && !getSavedEmployeeUser()) {
      router.replace("/");
    }
  }, [router]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "",
    gender: "",
    phone: "",
    location: "",
    bio: "",
    avatar: "",
    uploadPhotoLater: false,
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
        body: JSON.stringify({
          email: form.email,
          name: form.name,
          loginRole: mode === "signin" ? loginRole : undefined,
        }),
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
      if (resetOtpStep) {
        setLoading(true);
        setStatus(null);
        try {
          const res = await fetch("/api/auth/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: form.email, otp, loginRole }),
          });
          const data = await res.json();
          if (!res.ok) {
            setStatus({
              type: "error",
              message: data.error || "Invalid OTP.",
            });
            return;
          }
          const nextUser = data.user || {
            name: form.email.split("@")[0],
            email: form.email,
            department: loginRole === "admin" ? "Administration" : "General",
            role: loginRole === "admin" ? "Admin" : "Employee",
            isAdmin: form.email.trim().toLowerCase() === "shujauddinjava@gmail.com",
            phone: "",
            location: "",
            bio: "",
          };
          saveEmployeeUser(nextUser);
          setProfileForm({
            name: nextUser.name || "",
            department: nextUser.department || "General",
            role: nextUser.role || "Employee",
            phone: nextUser.phone || "",
            location: nextUser.location || "",
            bio: nextUser.bio || "",
          });
          router.replace("/dashboard");
          setResetOtpStep(false);
          setOtp("");
        } catch {
          setStatus({
            type: "error",
            message: "Network error while verifying OTP.",
          });
        } finally {
          setLoading(false);
        }
        return;
      }

      if (form.password.length < 6) {
        setStatus({
          type: "error",
          message: "Password must be at least 6 characters.",
        });
        return;
      }

      setLoading(true);
      setStatus(null);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
            loginRole,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatus({
            type: "error",
            message: data.error || "Invalid email or password.",
          });
          return;
        }
        const nextUser = data.user;
        saveEmployeeUser(nextUser);
        setActiveTab(nextUser.role === "Admin" ? "admin-overview" : "overview");
        setProfileForm({
          name: nextUser.name || "",
          department: nextUser.department || "General",
          role: nextUser.role || "Employee",
          phone: nextUser.phone || "",
          location: nextUser.location || "",
          bio: nextUser.bio || "",
        });
        router.replace("/dashboard");
      } catch {
        setStatus({
          type: "error",
          message: "Network error while logging in.",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Sign Up — Step 1: Validate and send OTP via Resend
    if (!otpStep) {
      const cleanedPhone = form.phone.replace(/[\s-]/g, "").replace(/^\+91/, "");
      if (!/^\d{10}$/.test(cleanedPhone)) {
        setStatus({
          type: "error",
          message:
            "Please enter a valid 10-digit cell number (excluding +91).",
        });
        return;
      }

      if (!form.avatar && !form.uploadPhotoLater) {
        setStatus({
          type: "error",
          message:
            "Profile picture is mandatory. Please upload a photo or check 'Upload later'.",
        });
        return;
      }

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
      const signupRes = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          department: form.department || "General",
          gender: form.gender || null,
          phone: form.phone || null,
          location: form.location || null,
          bio: form.bio || null,
          avatar: form.avatar || null,
        }),
      });
      const signupData = await signupRes.json();
      if (!signupRes.ok) {
        setStatus({
          type: "error",
          message: signupData.error || "Failed to save account to database.",
        });
        return;
      }

      const nextUser = signupData.user;
      saveEmployeeUser(nextUser);
      setProfileForm({
        name: nextUser.name || "",
        department: nextUser.department || "General",
        role: nextUser.role || "Employee",
        phone: nextUser.phone || "",
        location: nextUser.location || "",
        bio: nextUser.bio || "",
      });
      router.replace("/dashboard");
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
        className={`min-h-screen transition-colors duration-300 p-4 sm:p-8 font-sans ${isDark
          ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
          : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
          }`}
      >
        {/* Top Bar */}
        <header
          className={`max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 px-6 py-4 rounded-2xl border backdrop-blur-xl shadow-lg ${isDark
            ? "bg-slate-900/70 border-white/10"
            : "bg-white/85 border-slate-200"
            }`}
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold">{user.name}</p>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${user.role === "Admin"
                    ? isDark
                      ? "bg-indigo-500/20 text-indigo-300"
                      : "bg-indigo-100 text-indigo-700"
                    : isDark
                      ? "bg-slate-800 text-slate-300"
                      : "bg-slate-100 text-slate-600"
                    }`}
                >
                  {user.role || "Employee"}
                </span>
              </div>
              <p
                className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                  }`}
              >
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {(user.isAdmin ||
              user.email?.toLowerCase() === "shujauddinjava@gmail.com") && (
              <button
                type="button"
                onClick={() => {
                  const nextRole = user.role === "Admin" ? "Employee" : "Admin";
                  const updatedUser = { ...user, role: nextRole, isAdmin: true };
                  saveEmployeeUser(updatedUser);
                  setProfileForm((prev) => ({ ...prev, role: nextRole }));
                  setActiveTab(nextRole === "Admin" ? "approval-center" : "overview");
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${isDark
                  ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-300 hover:bg-indigo-500/25"
                  : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                  }`}
              >
                Switch to {user.role === "Admin" ? "Employee" : "Admin"}
              </button>
            )}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle light and dark mode"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${isDark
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
                saveEmployeeUser(null);
                setStatus(null);
                router.replace("/");
              }}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Dashboard Layout with Left Sidebar */}
        <div className="max-w-6xl mx-auto mt-8 flex flex-col md:flex-row gap-6">
          {/* Left Sidebar */}
          <aside
            className={`w-full md:w-56 shrink-0 p-3 rounded-2xl border backdrop-blur-xl h-fit ${isDark
              ? "bg-slate-900/70 border-white/10"
              : "bg-white/85 border-slate-200 shadow-sm"
              }`}
          >
            <p
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"
                }`}
            >
              {user.role === "Admin" ? "Admin Console" : "Employee Workspace"}
            </p>
            <nav className="mt-1 space-y-1">
              {(user.role === "Admin"
                ? [
                    { id: "admin-overview", label: "Command Overview" },
                    { id: "admin-employees", label: "Employee & CRUD" },
                    { id: "admin-leave", label: "Leave & WFH" },
                    { id: "admin-attendance", label: "Attendance & Shift" },
                    { id: "admin-payroll", label: "Payroll & Tax" },
                    { id: "admin-travel", label: "Travel & Expenses" },
                    { id: "approval-center", label: "All Requests" },
                    { id: "settings", label: "Settings" },
                  ]
                : [
                    { id: "overview", label: "Overview" },
                    { id: "profile", label: "My Profile" },
                    { id: "attendance", label: "Attendance & Leave" },
                    { id: "payroll", label: "Payroll Management" },
                    { id: "travel", label: "Travel & Expense" },
                    { id: "performance", label: "Performance" },
                    { id: "lms", label: "Learning & Dev (LMS)" },
                    { id: "engagement", label: "Engagement & Kudos" },
                    { id: "team", label: "Directory & Org Chart" },
                    { id: "servicedesk", label: "Service Desk & Tickets" },
                    { id: "tasks", label: "Tasks & Onboarding" },
                    { id: "settings", label: "Settings" },
                  ]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${activeTab === item.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : isDark
                      ? "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 space-y-6">
            <div>
              <h1 className="text-center text-2xl sm:text-3xl font-bold tracking-tight">
                WELCOME @{user.name}
                {user.name.length}
              </h1>
              <p
                className={`text-sm mt-1 mr-[10px] text-right ${isDark ? "text-slate-400" : "text-slate-500"
                  }`}
              >
                Status:{" "}
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${profileSaved
                    ? isDark
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-emerald-100 text-emerald-700"
                    : isDark
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-amber-100 text-amber-700"
                    }`}
                >
                  {profileSaved ? "Active" : "Register"}
                </span>
              </p>
            </div>

            <div ref={activeSectionRef} className="scroll-mt-6 space-y-6">
              {activeTab === "admin-overview" && user.role === "Admin" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: "Total Requests",
                        value: `${requests.length}`,
                        badge: "All Modules",
                      },
                      {
                        label: "Pending Approvals",
                        value: `${requests.filter((r) => r.status === "Pending").length}`,
                        badge: "Action Needed",
                      },
                      {
                        label: "Approved",
                        value: `${requests.filter((r) => r.status === "Approved").length}`,
                        badge: "Completed",
                      },
                      {
                        label: "Rejected",
                        value: `${requests.filter((r) => r.status === "Rejected").length}`,
                        badge: "Reviewed",
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className={`p-5 rounded-2xl border backdrop-blur-xl ${isDark
                          ? "bg-slate-900/70 border-white/10"
                          : "bg-white/85 border-slate-200 shadow-sm"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <p
                            className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                          >
                            {card.label}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${isDark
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

                  <AdminApprovalCenter
                    isDark={isDark}
                    requests={requests}
                    onDecision={handleAdminDecision}
                  />
                </>
              )}

              {activeTab === "admin-employees" && user.role === "Admin" && (
                <AdminEmployeeCrud isDark={isDark} />
              )}

              {activeTab === "admin-leave" && user.role === "Admin" && (
                <AdminApprovalCenter
                  isDark={isDark}
                  requests={requests}
                  onDecision={handleAdminDecision}
                  fixedModule="Attendance & Leave"
                  title="Leave & WFH Approvals"
                  subtitle="Approve or reject (with or without reason) employee leave & WFH requests"
                />
              )}

              {activeTab === "admin-attendance" && user.role === "Admin" && (
                <AdminApprovalCenter
                  isDark={isDark}
                  requests={requests}
                  onDecision={handleAdminDecision}
                  fixedModule="Attendance & Leave"
                  title="Attendance & Shift Management"
                  subtitle="Review attendance & shift requests (approve or reject with/without reason)"
                />
              )}

              {activeTab === "admin-payroll" && user.role === "Admin" && (
                <AdminApprovalCenter
                  isDark={isDark}
                  requests={requests}
                  onDecision={handleAdminDecision}
                  fixedModule="Payroll Management"
                  title="Payroll & Tax Approvals"
                  subtitle="Approve or reject salary advances, tax & allowance claims"
                />
              )}

              {activeTab === "admin-travel" && user.role === "Admin" && (
                <AdminApprovalCenter
                  isDark={isDark}
                  requests={requests}
                  onDecision={handleAdminDecision}
                  fixedModule="Travel & Expense"
                  title="Travel & Expenses Approvals"
                  subtitle="Review and approve/reject employee travel & expense claims"
                />
              )}

              {activeTab === "approval-center" && user.role === "Admin" && (
                <AdminApprovalCenter
                  isDark={isDark}
                  requests={requests}
                  onDecision={handleAdminDecision}
                  title="All Requests (Approval Center)"
                  subtitle="Unified inbox across all modules"
                />
              )}

              {activeTab === "overview" && (
                <>
                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Account Status", value: "Verified", badge: "Active" },
                      { label: "Department", value: user.department, badge: "Team" },
                      { label: "Leave Balance", value: "14 Days", badge: "Annual" },
                      {
                        label: "Pending Tasks",
                        value: `${tasksList.filter((t) => !t.done).length} Items`,
                        badge: "Onboarding",
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className={`p-5 rounded-2xl border backdrop-blur-xl ${isDark
                          ? "bg-slate-900/70 border-white/10"
                          : "bg-white/85 border-slate-200 shadow-sm"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <p
                            className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                          >
                            {card.label}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${isDark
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

                  {/* Recent Request Statuses */}
                  <div
                    className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                      ? "bg-slate-900/70 border-white/10"
                      : "bg-white/85 border-slate-200 shadow-sm"
                      }`}
                  >
                    <h2 className="text-lg font-semibold">Recent Request Statuses</h2>
                    <RequestStatusList
                      isDark={isDark}
                      title="Live Synced Requests"
                      requests={requests
                        .filter(
                          (r) =>
                            !user?.email ||
                            r.employeeEmail === user.email.toLowerCase()
                        )
                        .slice(0, 5)}
                    />
                  </div>

                  {/* Quick Onboarding Summary */}
                  <div
                    className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                      ? "bg-slate-900/70 border-white/10"
                      : "bg-white/85 border-slate-200 shadow-sm"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Onboarding Checklist</h2>
                      <button
                        type="button"
                        onClick={() => handleSelectTab("tasks")}
                        className={`text-xs font-medium cursor-pointer ${isDark
                          ? "text-indigo-400 hover:text-indigo-300"
                          : "text-indigo-600 hover:text-indigo-500"
                          }`}
                      >
                        Manage Tasks →
                      </button>
                    </div>
                    <ul className="mt-4 space-y-3 text-sm">
                      {[
                        { title: "Verify work email with OTP", done: true },
                        { title: "Complete employee profile", done: profileSaved },
                        ...tasksList,
                      ].map((item) => (
                        <li
                          key={item.id ?? item.title}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                            ? "bg-slate-800/50 border-white/5"
                            : "bg-slate-50 border-slate-200"
                            }`}
                        >
                          <span>{item.title}</span>
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${item.done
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
                </>
              )}

              {activeTab === "profile" && (
                <div
                  className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Employee Profile</h2>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingProfile && user) {
                        setProfileForm({
                          name: user.name || "",
                          department: user.department || "",
                          role: user.role || "",
                          phone: user.phone || "",
                          location: user.location || "",
                          bio: user.bio || "",
                        });
                      }
                      setEditingProfile((prev) => !prev);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${isDark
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
                      saveEmployeeUser({ ...user, ...profileForm });
                      setProfileSaved(true);
                      setEditingProfile(false);
                    }}
                    className="mt-4 space-y-3 text-sm"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                          ? "bg-slate-800/70 border-white/10 text-white"
                          : "bg-white border-slate-300 text-slate-900"
                          }`}
                      />
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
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
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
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
                        className={`flex justify-between gap-4 py-2 border-b last:border-b-0 ${isDark ? "border-white/10" : "border-slate-200"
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

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!bankUpdateForm.details.trim()) return;
                    await submitRequest(
                      "My Profile",
                      `${bankUpdateForm.field}: ${bankUpdateForm.details.trim()}`
                    );
                    setBankUpdateForm((p) => ({ ...p, details: "" }));
                  }}
                  className="mt-6 pt-5 border-t border-white/10 space-y-3 text-sm"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    Request Profile / Bank Update
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={bankUpdateForm.field}
                      onChange={(e) =>
                        setBankUpdateForm((p) => ({ ...p, field: e.target.value }))
                      }
                      className={`px-3 py-2 rounded-xl border text-xs ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white"
                        : "bg-white border-slate-300 text-slate-900"
                        }`}
                    >
                      <option value="Bank Account / IFSC">Bank Account / IFSC</option>
                      <option value="Tax / PAN Details">Tax / PAN Details</option>
                      <option value="Emergency Contact">Emergency Contact</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Enter new details for admin approval..."
                      value={bankUpdateForm.details}
                      onChange={(e) =>
                        setBankUpdateForm((p) => ({ ...p, details: e.target.value }))
                      }
                      className={`sm:col-span-2 px-3 py-2 rounded-xl border text-xs ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white"
                        : "bg-white border-slate-300 text-slate-900"
                        }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Submit Update Request
                  </button>
                </form>

                <RequestStatusList
                  isDark={isDark}
                  title="Profile & Bank Update Requests"
                  requests={requests.filter(
                    (r) =>
                      r.module === "My Profile" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />
              </div>
              )}
            {activeTab === "attendance" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Attendance Management */}
                <div
                  className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                      Attendance Management
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date().toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        if (!clockedIn) {
                          setClockedIn(true);
                          setAttendanceLogs((prev) => [
                            {
                              date: "Today",
                              checkIn: now,
                              checkOut: "—",
                              status: "Present",
                            },
                            ...prev.slice(1),
                          ]);
                        } else {
                          setClockedIn(false);
                          setAttendanceLogs((prev) => [
                            {
                              ...prev[0],
                              checkOut: now,
                              status: "Completed",
                            },
                            ...prev.slice(1),
                          ]);
                        }
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors ${clockedIn
                        ? "bg-rose-600 hover:bg-rose-500"
                        : "bg-emerald-600 hover:bg-emerald-500"
                        }`}
                    >
                      {clockedIn ? "Clock Out" : "Clock In"}
                    </button>
                  </div>

                  <div className="mt-4 space-y-2.5 text-sm">
                    {attendanceLogs.map((log, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <div>
                          <p className="font-medium">{log.date}</p>
                          <p
                            className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                          >
                            In: {log.checkIn} · Out: {log.checkOut}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${log.status === "Present" || log.status === "Completed"
                            ? isDark
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-emerald-100 text-emerald-700"
                            : isDark
                              ? "bg-slate-700 text-slate-300"
                              : "bg-slate-200 text-slate-600"
                            }`}
                        >
                          {log.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Leave Management */}
                <div
                  className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                >
                  <h2 className="text-lg font-semibold">Leave Management</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!leaveForm.startDate || !leaveForm.endDate) return;
                      const reqDetails = `${leaveForm.type}: ${leaveForm.startDate} to ${leaveForm.endDate} (${leaveForm.reason || "No reason"})`;
                      setLeaveRequests((prev) => [
                        {
                          id: Date.now(),
                          type: leaveForm.type,
                          dates: `${leaveForm.startDate} to ${leaveForm.endDate}`,
                          reason: leaveForm.reason || "—",
                          status: "Pending",
                        },
                        ...prev,
                      ]);
                      await submitRequest("Attendance & Leave", reqDetails);
                      setLeaveForm({
                        type: "Annual Leave",
                        startDate: "",
                        endDate: "",
                        reason: "",
                      });
                    }}
                    className="mt-4 space-y-3 text-sm"
                  >
                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                      >
                        Leave Type
                      </label>
                      <select
                        value={leaveForm.type}
                        onChange={(e) =>
                          setLeaveForm((p) => ({ ...p, type: e.target.value }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                          ? "bg-slate-800/70 border-white/10 text-white"
                          : "bg-white border-slate-300 text-slate-900"
                          }`}
                      >
                        <option value="Annual Leave">Annual Leave</option>
                        <option value="Sick Leave">Sick Leave</option>
                        <option value="Casual Leave">Casual Leave</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
                            }`}
                        >
                          Start Date
                        </label>
                        <input
                          type="date"
                          required
                          value={leaveForm.startDate}
                          onChange={(e) =>
                            setLeaveForm((p) => ({
                              ...p,
                              startDate: e.target.value,
                            }))
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                      <div>
                        <label
                          className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
                            }`}
                        >
                          End Date
                        </label>
                        <input
                          type="date"
                          required
                          value={leaveForm.endDate}
                          onChange={(e) =>
                            setLeaveForm((p) => ({
                              ...p,
                              endDate: e.target.value,
                            }))
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                            ? "bg-slate-800/70 border-white/10 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                            }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        className={`block text-xs font-medium mb-1 ${isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                      >
                        Reason
                      </label>
                      <input
                        type="text"
                        placeholder="Brief reason..."
                        value={leaveForm.reason}
                        onChange={(e) =>
                          setLeaveForm((p) => ({ ...p, reason: e.target.value }))
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                          ? "bg-slate-800/70 border-white/10 text-white"
                          : "bg-white border-slate-300 text-slate-900"
                          }`}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                    >
                      Apply for Leave
                    </button>
                  </form>

                  <RequestStatusList
                    isDark={isDark}
                    title="Live Leave Requests"
                    requests={requests.filter(
                      (r) =>
                        r.module === "Attendance & Leave" &&
                        (!user?.email || r.employeeEmail === user.email.toLowerCase())
                    )}
                  />

                  <div className="mt-5 space-y-2 text-sm">
                    {leaveRequests.map((req) => (
                      <div
                        key={req.id}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <div>
                          <p className="font-medium">{req.type}</p>
                          <p
                            className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                          >
                            {req.dates} · {req.reason}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${req.status === "Approved"
                            ? isDark
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-emerald-100 text-emerald-700"
                            : isDark
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-amber-100 text-amber-700"
                            }`}
                        >
                          {req.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {activeTab === "payroll" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">Payroll Management</h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {[
                    { label: "Base Salary", value: "$4,500" },
                    { label: "Allowances", value: "$500" },
                    { label: "Deductions", value: "$350" },
                    { label: "Net Pay", value: "$4,650" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`p-4 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <p
                        className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                      >
                        {item.label}
                      </p>
                      <p className="mt-1 text-lg font-semibold">{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-2 text-sm">
                  {[
                    { month: "November 2026", amount: "$4,650", status: "Paid" },
                    { month: "October 2026", amount: "$4,650", status: "Paid" },
                  ].map((slip) => (
                    <div
                      key={slip.month}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <span>{slip.month}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-medium">{slip.amount}</span>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                            }`}
                        >
                          {slip.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!payrollRequestForm.amount) return;
                    await submitRequest(
                      "Payroll Management",
                      `${payrollRequestForm.type}: $${payrollRequestForm.amount} (${payrollRequestForm.reason || "No notes"})`
                    );
                    setPayrollRequestForm({
                      type: "Salary Advance",
                      amount: "",
                      reason: "",
                    });
                  }}
                  className="mt-5 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
                >
                  <select
                    value={payrollRequestForm.type}
                    onChange={(e) =>
                      setPayrollRequestForm((p) => ({ ...p, type: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-xs ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  >
                    <option value="Salary Advance">Salary Advance</option>
                    <option value="Tax Reimbursement">Tax Reimbursement</option>
                    <option value="Bonus / Allowance Claim">Bonus / Allowance Claim</option>
                  </select>
                  <input
                    type="number"
                    required
                    placeholder="Amount ($)"
                    value={payrollRequestForm.amount}
                    onChange={(e) =>
                      setPayrollRequestForm((p) => ({ ...p, amount: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-xs ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <input
                    type="text"
                    placeholder="Reason / Tax ref..."
                    value={payrollRequestForm.reason}
                    onChange={(e) =>
                      setPayrollRequestForm((p) => ({ ...p, reason: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-xs ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs cursor-pointer"
                  >
                    Submit Payroll / Advance Request
                  </button>
                </form>

                <RequestStatusList
                  isDark={isDark}
                  title="Live Payroll & Reimbursement Requests"
                  requests={requests.filter(
                    (r) =>
                      r.module === "Payroll Management" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />
              </div>
            )}

            {activeTab === "travel" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">
                  Travel &amp; Expense Management
                </h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!expenseForm.amount) return;
                    await submitRequest(
                      "Travel & Expense",
                      `${expenseForm.category} Claim: $${expenseForm.amount} — ${expenseForm.description || "No description"}`
                    );
                    setExpenses((prev) => [
                      {
                        id: Date.now(),
                        category: expenseForm.category,
                        amount: `$${expenseForm.amount}`,
                        description: expenseForm.description || "—",
                        status: "Pending",
                      },
                      ...prev,
                    ]);
                    setExpenseForm({
                      category: "Travel",
                      amount: "",
                      description: "",
                    });
                  }}
                  className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
                >
                  <select
                    value={expenseForm.category}
                    onChange={(e) =>
                      setExpenseForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  >
                    <option value="Travel">Travel</option>
                    <option value="Meals">Meals</option>
                    <option value="Lodging">Lodging</option>
                  </select>
                  <input
                    type="number"
                    required
                    placeholder="Amount ($)"
                    value={expenseForm.amount}
                    onChange={(e) =>
                      setExpenseForm((p) => ({ ...p, amount: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={expenseForm.description}
                    onChange={(e) =>
                      setExpenseForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Submit Expense
                  </button>
                </form>

                <RequestStatusList
                  isDark={isDark}
                  title="Live Travel & Expense Claims"
                  requests={requests.filter(
                    (r) =>
                      r.module === "Travel & Expense" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />

                <div className="mt-5 space-y-2 text-sm">
                  {expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <div>
                        <p className="font-medium">
                          {exp.category} · {exp.amount}
                        </p>
                        <p
                          className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          {exp.description}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${exp.status === "Approved"
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                          : isDark
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-amber-100 text-amber-700"
                          }`}
                      >
                        {exp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "performance" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    Performance Management
                  </h2>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${isDark
                      ? "bg-indigo-500/15 text-indigo-300"
                      : "bg-indigo-50 text-indigo-700"
                      }`}
                  >
                    Rating: 4.5 / 5
                  </span>
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  {[
                    {
                      goal: "Complete Q4 Project Deliverables",
                      progress: "90%",
                      status: "On Track",
                    },
                    {
                      goal: "Mentor Junior Team Members",
                      progress: "100%",
                      status: "Completed",
                    },
                    {
                      goal: "Improve API Response Latency",
                      progress: "65%",
                      status: "In Progress",
                    },
                  ].map((item) => (
                    <div
                      key={item.goal}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <div>
                        <p className="font-medium">{item.goal}</p>
                        <p
                          className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          Progress: {item.progress}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${item.status === "Completed"
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                          : isDark
                            ? "bg-indigo-500/15 text-indigo-300"
                            : "bg-indigo-50 text-indigo-700"
                          }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!appraisalNote.trim()) return;
                    await submitRequest(
                      "Performance",
                      `Self-Appraisal: ${appraisalNote.trim()}`
                    );
                    setAppraisalNote("");
                  }}
                  className="mt-5 pt-5 border-t border-white/10 space-y-2 text-sm"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    Self-Appraisal &amp; Feedback
                  </p>
                  <textarea
                    rows={2}
                    required
                    placeholder="Summarize your achievements & feedback for manager review..."
                    value={appraisalNote}
                    onChange={(e) => setAppraisalNote(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Submit Self-Appraisal
                  </button>
                </form>

                <RequestStatusList
                  isDark={isDark}
                  title="Submitted Appraisals"
                  requests={requests.filter(
                    (r) =>
                      r.module === "Performance" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />
              </div>
            )}
            {activeTab === "lms" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">
                  Learning &amp; Development (LMS)
                </h2>
                <div className="mt-4 space-y-3 text-sm">
                  {[
                    {
                      course: "Next.js & Modern Web Architecture",
                      duration: "4h 30m",
                      status: "Completed",
                    },
                    {
                      course: "Data Security & Compliance",
                      duration: "2h 00m",
                      status: "In Progress",
                    },
                    {
                      course: "Leadership & Team Communication",
                      duration: "3h 15m",
                      status: "Enrolled",
                    },
                  ].map((item) => (
                    <div
                      key={item.course}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <div>
                        <p className="font-medium">{item.course}</p>
                        <p
                          className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          Duration: {item.duration}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${item.status === "Completed"
                            ? isDark
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-emerald-100 text-emerald-700"
                            : isDark
                              ? "bg-indigo-500/15 text-indigo-300"
                              : "bg-indigo-50 text-indigo-700"
                            }`}
                        >
                          {item.status}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            submitRequest(
                              "Learning & Dev (LMS)",
                              `Course Enrollment Request: ${item.course} (${item.duration})`
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium cursor-pointer"
                        >
                          Request Enroll
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <RequestStatusList
                  isDark={isDark}
                  title="Course Enrollment Requests"
                  requests={requests.filter(
                    (r) =>
                      r.module === "Learning & Dev (LMS)" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />
              </div>
            )}

            {activeTab === "engagement" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">
                  Employee Engagement &amp; Recognition
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!kudosForm.recipient || !kudosForm.message) return;
                    setKudosList((prev) => [
                      {
                        id: Date.now(),
                        from: user.name,
                        to: kudosForm.recipient,
                        message: kudosForm.message,
                      },
                      ...prev,
                    ]);
                    setKudosForm({ recipient: "", message: "" });
                  }}
                  className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
                >
                  <input
                    type="text"
                    required
                    placeholder="Colleague Name"
                    value={kudosForm.recipient}
                    onChange={(e) =>
                      setKudosForm((p) => ({ ...p, recipient: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Write a recognition message..."
                    value={kudosForm.message}
                    onChange={(e) =>
                      setKudosForm((p) => ({ ...p, message: e.target.value }))
                    }
                    className={`sm:col-span-2 px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Send Kudos
                  </button>
                </form>

                <div className="mt-5 space-y-2.5 text-sm">
                  {kudosList.map((k) => (
                    <div
                      key={k.id}
                      className={`px-3.5 py-3 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <p className="font-medium">
                        {k.from} → {k.to}
                      </p>
                      <p
                        className={`text-xs mt-1 ${isDark ? "text-slate-300" : "text-slate-600"
                          }`}
                      >
                        &ldquo;{k.message}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "team" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Employee Directory */}
                <div
                  className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                >
                  <h2 className="text-lg font-semibold">Employee Directory</h2>
                  <div className="mt-4 space-y-2.5 text-sm">
                    {[
                      {
                        name: user.name,
                        role: user.role || "Employee",
                        dept: user.department,
                      },
                      {
                        name: "Sarah Lee",
                        role: "Engineering Manager",
                        dept: "Engineering",
                      },
                      {
                        name: "David Kim",
                        role: "HR Lead",
                        dept: "People Ops",
                      },
                    ].map((emp) => (
                      <div
                        key={emp.name}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <div>
                          <p className="font-medium">{emp.name}</p>
                          <p
                            className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                              }`}
                          >
                            {emp.role}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${isDark
                            ? "bg-indigo-500/15 text-indigo-300"
                            : "bg-indigo-50 text-indigo-700"
                            }`}
                        >
                          {emp.dept}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Organization Chart */}
                <div
                  className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                    ? "bg-slate-900/70 border-white/10"
                    : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                >
                  <h2 className="text-lg font-semibold">Organization Chart</h2>
                  <div className="mt-4 flex flex-col items-center space-y-3 text-sm">
                    <div
                      className={`px-4 py-2 rounded-xl border font-semibold ${isDark
                        ? "bg-indigo-500/20 border-indigo-400/30 text-indigo-200"
                        : "bg-indigo-50 border-indigo-200 text-indigo-800"
                        }`}
                    >
                      CEO · Elena Rostova
                    </div>
                    <div
                      className={`h-4 w-0.5 ${isDark ? "bg-white/20" : "bg-slate-300"
                        }`}
                    />
                    <div className="grid grid-cols-2 gap-3 w-full">
                      <div
                        className={`p-3 rounded-xl border text-center ${isDark
                          ? "bg-slate-800/60 border-white/10"
                          : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <p className="font-medium">Engineering</p>
                        <p
                          className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          Sarah Lee
                        </p>
                      </div>
                      <div
                        className={`p-3 rounded-xl border text-center ${isDark
                          ? "bg-slate-800/60 border-white/10"
                          : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <p className="font-medium">People Ops</p>
                        <p
                          className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          David Kim
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === "servicedesk" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">
                  Service Desk &amp; Ticket Management
                </h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!ticketForm.subject) return;
                    await submitRequest(
                      "Service Desk & Tickets",
                      `[${ticketForm.priority}] ${ticketForm.category}: ${ticketForm.subject}`
                    );
                    setTickets((prev) => [
                      {
                        id: Math.floor(100 + Math.random() * 900),
                        subject: ticketForm.subject,
                        category: ticketForm.category,
                        priority: ticketForm.priority,
                        status: "Open",
                      },
                      ...prev,
                    ]);
                    setTicketForm({
                      subject: "",
                      category: "IT Support",
                      priority: "Medium",
                    });
                  }}
                  className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
                >
                  <input
                    type="text"
                    required
                    placeholder="Ticket subject..."
                    value={ticketForm.subject}
                    onChange={(e) =>
                      setTicketForm((p) => ({ ...p, subject: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <select
                    value={ticketForm.category}
                    onChange={(e) =>
                      setTicketForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  >
                    <option value="IT Support">IT Support</option>
                    <option value="HR Query">HR Query</option>
                    <option value="Facilities">Facilities</option>
                  </select>
                  <select
                    value={ticketForm.priority}
                    onChange={(e) =>
                      setTicketForm((p) => ({ ...p, priority: e.target.value }))
                    }
                    className={`px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-3 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Create Ticket
                  </button>
                </form>

                <RequestStatusList
                  isDark={isDark}
                  title="Live Service Desk Tickets"
                  requests={requests.filter(
                    (r) =>
                      r.module === "Service Desk & Tickets" &&
                      (!user?.email || r.employeeEmail === user.email.toLowerCase())
                  )}
                />

                <div className="mt-5 space-y-2.5 text-sm">
                  {tickets.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <div>
                        <p className="font-medium">
                          #{t.id} · {t.subject}
                        </p>
                        <p
                          className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                            }`}
                        >
                          {t.category} · {t.priority} Priority
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${t.status === "Resolved"
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                          : isDark
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-amber-100 text-amber-700"
                          }`}
                      >
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "tasks" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">
                  Tasks &amp; Onboarding
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newTaskTitle.trim();
                    if (!trimmed) return;
                    setTasksList((prev) => [
                      ...prev,
                      { id: Date.now(), title: trimmed, done: false },
                    ]);
                    setNewTaskTitle("");
                  }}
                  className="mt-4 flex flex-col sm:flex-row gap-3 text-sm"
                >
                  <input
                    type="text"
                    placeholder="Add a new onboarding or work task..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className={`flex-1 px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                      }`}
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Add Task
                  </button>
                </form>

                <ul className="mt-5 space-y-2.5 text-sm">
                  <li
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                      ? "bg-slate-800/50 border-white/5"
                      : "bg-slate-50 border-slate-200"
                      }`}
                  >
                    <span>Verify work email with OTP</span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${isDark
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-emerald-100 text-emerald-700"
                        }`}
                    >
                      Done
                    </span>
                  </li>
                  <li
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                      ? "bg-slate-800/50 border-white/5"
                      : "bg-slate-50 border-slate-200"
                      }`}
                  >
                    <span>Complete employee profile</span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${profileSaved
                        ? isDark
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-emerald-100 text-emerald-700"
                        : isDark
                          ? "bg-slate-700 text-slate-300"
                          : "bg-slate-200 text-slate-600"
                        }`}
                    >
                      {profileSaved ? "Done" : "Pending"}
                    </span>
                  </li>
                  {tasksList.map((task) => (
                    <li
                      key={task.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={task.done}
                          onChange={() =>
                            setTasksList((prev) =>
                              prev.map((t) =>
                                t.id === task.id ? { ...t, done: !t.done } : t
                              )
                            )
                          }
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className={task.done ? "line-through opacity-70" : ""}>
                          {task.title}
                        </span>
                      </label>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${task.done
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-emerald-100 text-emerald-700"
                          : isDark
                            ? "bg-slate-700 text-slate-300"
                            : "bg-slate-200 text-slate-600"
                          }`}
                      >
                        {task.done ? "Done" : "Pending"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === "settings" && (
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl space-y-5 ${isDark
                  ? "bg-slate-900/70 border-white/10"
                  : "bg-white/85 border-slate-200 shadow-sm"
                  }`}
              >
                <h2 className="text-lg font-semibold">Settings</h2>

                <div
                  className={`flex items-center justify-between p-4 rounded-xl border ${isDark
                    ? "bg-slate-800/50 border-white/5"
                    : "bg-slate-50 border-slate-200"
                    }`}
                >
                  <div>
                    <p className="text-sm font-medium">Appearance</p>
                    <p
                      className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                    >
                      Switch between Light and Dark mode
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${isDark
                      ? "bg-slate-900 border-white/15 text-slate-200 hover:bg-slate-700"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                  >
                    <span>{isDark ? "☀️" : "🌙"}</span>
                    <span>{isDark ? "Dark Mode" : "Light Mode"}</span>
                  </button>
                </div>

                <div
                  className={`p-4 rounded-xl border space-y-2 text-sm ${isDark
                    ? "bg-slate-800/50 border-white/5"
                    : "bg-slate-50 border-slate-200"
                    }`}
                >
                  <p className="font-medium">Account Details</p>
                  <p
                    className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                  >
                    Signed in as {user.name} ({user.email}) ·{" "}
                    {user.role || "Employee"} · {user.department}
                  </p>
                </div>
              </div>
            )}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-300 flex items-center justify-center p-4 sm:p-8 font-sans ${isDark
        ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
        : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
        }`}
    >
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleDarkMode}
        aria-label="Toggle light and dark mode"
        className={`fixed top-4 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all cursor-pointer shadow-sm ${isDark
          ? "bg-slate-900/80 border-white/15 text-slate-200 hover:bg-slate-800"
          : "bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
      >
        <span>{isDark ? "☀️" : "🌙"}</span>
        <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
      </button>

      <div
        className={`w-full max-w-md rounded-3xl p-8 sm:p-10 border backdrop-blur-xl shadow-2xl transition-colors duration-300 ${isDark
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
            <span>EMPLOYEE HUB</span>
          </div>
          <h1
            className={`mt-5 text-xl font-bold tracking-tight ${isDark ? "text-white" : "text-slate-900"
              }`}
          >
            {mode === "signin"
              ? loginRole === "admin"
                ? "Admin Login"
                : "Employee Login"
              : "Create Account"}
          </h1>
        </div>

        {mode === "signin" && (
          <div className="mb-5 space-y-3">
            <div
              className={`grid grid-cols-2 p-1 rounded-xl border ${
                isDark
                  ? "bg-slate-800/80 border-white/10"
                  : "bg-slate-100 border-slate-200"
              }`}
            >
              <button
                type="button"
                onClick={() => setLoginRole("employee")}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer hover:bg-[rgb(117,112,128)] hover:text-white ${
                  loginRole === "employee"
                    ? "bg-[#339aa0] text-white shadow-sm"
                    : isDark
                    ? "text-slate-400"
                    : "text-slate-600"
                }`}
              >
                Employee Login
              </button>
              <button
                type="button"
                onClick={() => setLoginRole("admin")}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer hover:bg-[rgb(117,112,128)] hover:text-white ${
                  loginRole === "admin"
                    ? "bg-[#339aa0] text-white shadow-sm"
                    : isDark
                    ? "text-slate-400"
                    : "text-slate-600"
                }`}
              >
                Admin Login
              </button>
            </div>

            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed ${
                isDark
                  ? "bg-slate-800/50 border-white/10 text-slate-300"
                  : "bg-slate-50 border-slate-200 text-slate-600"
              }`}
            >
              <span className="font-semibold">
                {loginRole === "admin"
                  ? "Admin Responsibilities: "
                  : "Employee Responsibilities: "}
              </span>
              {loginRole === "admin"
                ? "Manage employee directory, approve leave & expense claims, oversee payroll, and resolve service desk tickets."
                : "View profile, clock in/out attendance, apply for leave, submit expenses, and raise support tickets."}
            </div>
          </div>
        )}

        {status && (
          <div
            ref={statusRef}
            className={`mb-5 px-4 py-3 rounded-xl text-sm border ${status.type === "error"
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
                  className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
                    }`}
                >
                  Enter 4-Digit OTP sent to {form.email}
                </label>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    if (status) setStatus(null);
                  }}
                  placeholder="0123"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-center tracking-[0.4em] font-mono text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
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
                    setResetOtpStep(false);
                    setOtp("");
                    setStatus(null);
                  }}
                  className={`cursor-pointer ${isDark
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-500 hover:text-slate-900"
                    }`}
                >
                  ← {mode === "signin" ? "Back to Login" : "Edit details"}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={sendOtpRequest}
                  className={`cursor-pointer disabled:opacity-50 ${isDark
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
                style={{
                  backgroundColor:
                    mode === "signin" ? "rgb(16, 168, 16)" : "#178c92",
                }}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg cursor-pointer"
              >
                {loading
                  ? "Verifying..."
                  : mode === "signin"
                  ? "Verify OTP & Login"
                  : "Verify & Create Account"}
              </button>
            </>
          ) : (
            <>
              {mode === "signup" && (
                <>
                  <div>
                    <label
                      htmlFor="name"
                      className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="department"
                      className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="gender"
                        className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                      >
                        Gender
                      </label>
                      <select
                        id="gender"
                        name="gender"
                        value={form.gender}
                        onChange={handleChange}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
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
                        className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                          ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                          : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                          }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="location"
                      className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bio"
                      className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                        ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                        : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="avatar"
                      className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
                        }`}
                    >
                      Profile Picture <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-3">
                      {form.avatar && (
                        <img
                          src={form.avatar}
                          alt="Profile preview"
                          className="h-10 w-10 rounded-full object-cover border border-indigo-400"
                        />
                      )}
                      <input
                        id="avatar"
                        name="avatar"
                        type="file"
                        accept="image/*"
                        disabled={form.uploadPhotoLater}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            setForm((prev) => ({
                              ...prev,
                              avatar: reader.result,
                            }));
                            if (status) setStatus(null);
                          };
                          reader.readAsDataURL(file);
                        }}
                        className={`w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#178c92] file:text-white hover:file:bg-[#197277] disabled:opacity-50 ${isDark ? "text-slate-300" : "text-slate-700"
                          }`}
                      />
                    </div>
                    <label
                      className={`mt-2 inline-flex items-center gap-2 text-xs cursor-pointer ${isDark ? "text-slate-400" : "text-slate-600"
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.uploadPhotoLater}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            uploadPhotoLater: e.target.checked,
                          }));
                          if (status) setStatus(null);
                        }}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Upload later</span>
                    </label>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                    ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className={`block text-xs font-medium ${isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={`text-xs cursor-pointer ${isDark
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
                  required={!resetOtpStep}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                    ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                />
              </div>

              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className={`block text-xs font-medium mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"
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
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${isDark
                      ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
                      : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                      }`}
                  />
                </div>
              )}

              {mode === "signin" && resetOtpStep && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label
                      htmlFor="reset-otp"
                      className={`block text-xs font-medium mb-1.5 ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    >
                      Enter 4-Digit OTP sent to {form.email}
                    </label>
                    <input
                      id="reset-otp"
                      name="otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={otp}
                      onChange={(e) => {
                        setOtp(e.target.value);
                        if (status) setStatus(null);
                      }}
                      placeholder="0123"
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
                        setResetOtpStep(false);
                        setOtp("");
                        setStatus(null);
                      }}
                      className={`cursor-pointer ${
                        isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      ← Back to Login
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
                </div>
              )}

              {mode === "signin" && !resetOtpStep && (
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setForgotOptions((prev) => !prev)}
                      className={`text-xs font-medium cursor-pointer ${
                        isDark
                          ? "text-indigo-400 hover:text-indigo-300"
                          : "text-indigo-600 hover:text-indigo-500"
                      }`}
                    >
                      Forgot password?
                    </button>
                  </div>

                  {forgotOptions && (
                    <div
                      className={`p-3 rounded-xl border grid grid-cols-2 gap-2 ${
                        isDark
                          ? "bg-slate-800/60 border-white/10"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={loading}
                        onClick={async () => {
                          if (!form.email) {
                            setStatus({
                              type: "error",
                              message: "Please enter your email first.",
                            });
                            return;
                          }
                          setLoading(true);
                          setStatus(null);
                          try {
                            const res = await fetch("/api/auth/forgot-password", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ email: form.email }),
                            });
                            const data = await res.json();
                            if (!res.ok) {
                              setStatus({
                                type: "error",
                                message:
                                  data.error ||
                                  "Failed to send password reset link.",
                              });
                              return;
                            }
                            setStatus({
                              type: "success",
                              message: data.message,
                            });
                            setForgotOptions(false);
                          } catch {
                            setStatus({
                              type: "error",
                              message:
                                "Network error while sending password reset link.",
                            });
                          } finally {
                            setLoading(false);
                          }
                        }}
                        className={`py-2 px-2.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors disabled:opacity-60 ${
                          isDark
                            ? "bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-700"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        Password Reset Link
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={async () => {
                          if (!form.email) {
                            setStatus({
                              type: "error",
                              message: "Please enter your email first.",
                            });
                            return;
                          }
                          const sent = await sendOtpRequest();
                          if (sent) {
                            setResetOtpStep(true);
                            setForgotOptions(false);
                          }
                        }}
                        className="py-2 px-2.5 rounded-lg text-xs font-medium bg-[#178c92] hover:bg-[#197277] text-white cursor-pointer transition-colors disabled:opacity-60"
                      >
                        Reset via OTP
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  backgroundColor:
                    mode === "signin" ? "rgb(16, 168, 16)" : "#178c92",
                }}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg cursor-pointer"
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
          className={`mt-6 text-center text-xs ${isDark ? "text-slate-400" : "text-slate-500"
            }`}
        >
          {mode === "signin" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`text-base font-semibold cursor-pointer ${isDark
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
                className={`text-base font-semibold cursor-pointer ${isDark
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
