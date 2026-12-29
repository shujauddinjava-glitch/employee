"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AdminApprovalCenter from "@/components/AdminApprovalCenter";
import AdminEmployeeCrud from "@/components/AdminEmployeeCrud";

const ADMIN_SIDEBAR_ITEMS = [
  { id: "admin-overview", label: "Command Overview" },
  { id: "admin-employees", label: "Employee & CRUD" },
  { id: "admin-profile-requests", label: "Profile & Bank Updates" },
  { id: "admin-leave", label: "Leave & WFH" },
  { id: "admin-attendance", label: "Attendance & Shift" },
  { id: "admin-payroll", label: "Payroll & Tax" },
  { id: "admin-travel", label: "Travel & Expenses" },
  { id: "admin-performance", label: "Performance & Appraisals" },
  { id: "admin-lms", label: "LMS & Training Approvals" },
  { id: "admin-servicedesk", label: "Service Desk & Tickets" },
  { id: "admin-onboarding", label: "Onboarding & Tasks" },
  { id: "team", label: "Directory & Org Chart" },
  { id: "approval-center", label: "All Requests" },
  { id: "settings", label: "Settings" },
];

const SIDEBAR_ITEMS = [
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
];

export default function EmployeeDashboard({
  user,
  isDark,
  onToggleTheme,
  onUpdateUser,
  onSignOut,
}) {
  const [activeTab, setActiveTab] = useState(
    user.role === "Admin" ? "admin-overview" : "overview"
  );
  const [requests, setRequests] = useState([]);
  const activeSectionRef = useRef(null);
  const shouldScrollRef = useRef(false);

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
    const initial = setTimeout(fetchRequests, 0);
    const timer = setInterval(fetchRequests, 5000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchRequests]);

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

  useEffect(() => {
    if (!shouldScrollRef.current) return;
    shouldScrollRef.current = false;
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
    shouldScrollRef.current = true;
    setActiveTab(tabId);
  };
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user.name || "",
    department: user.department || "General",
    role: user.role || "Employee",
    phone: user.phone || "",
    location: user.location || "",
    bio: user.bio || "",
  });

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

  const cardClass = `p-6 rounded-2xl border backdrop-blur-xl ${
    isDark
      ? "bg-slate-900/70 border-white/10"
      : "bg-white/85 border-slate-200 shadow-sm"
  }`;

  const inputClass = `w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? "bg-slate-800/70 border-white/10 text-white"
      : "bg-white border-slate-300 text-slate-900"
  }`;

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
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="h-9 w-9 rounded-xl object-cover"
            />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{user.name}</p>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                  user.role === "Admin"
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
              className={`text-xs ${
                isDark ? "text-slate-400" : "text-slate-500"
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
                onUpdateUser({ ...user, role: nextRole, isAdmin: true });
                setProfileForm((prev) => ({ ...prev, role: nextRole }));
                setActiveTab(
                  nextRole === "Admin" ? "admin-overview" : "overview"
                );
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                isDark
                  ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-300 hover:bg-indigo-500/25"
                  : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              Switch to {user.role === "Admin" ? "Employee" : "Admin"}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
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
            onClick={onSignOut}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Dashboard Layout with Left Sidebar */}
      <div className="max-w-6xl mx-auto mt-8 flex flex-col md:flex-row gap-6">
        <aside
          className={`w-full md:w-56 shrink-0 p-3 rounded-2xl border backdrop-blur-xl h-fit ${
            isDark
              ? "bg-slate-900/70 border-white/10"
              : "bg-white/85 border-slate-200 shadow-sm"
          }`}
        >
          <p
            className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {user.role === "Admin" ? "Admin Console" : "Workspace"}
          </p>
          <nav className="mt-1 space-y-1">
            {(user.role === "Admin" ? ADMIN_SIDEBAR_ITEMS : SIDEBAR_ITEMS).map(
              (item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === item.id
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
              className={`text-sm mt-1 mr-[10px] pr-[20px] text-right ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Status:{" "}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  profileSaved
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
            <div className={cardClass}>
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

            <div className={cardClass}>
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
                    onUpdateUser({ ...user, ...profileForm });
                    setProfileSaved(true);
                    setEditingProfile(false);
                  }}
                  className="mt-4 space-y-3 text-sm"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            name: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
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
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Job Title / Role
                      </label>
                      <input
                        type="text"
                        placeholder="Software Engineer"
                        value={profileForm.role}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            role: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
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
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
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
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Bio
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Tell your team a bit about yourself..."
                      value={profileForm.bio}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, bio: e.target.value }))
                      }
                      className={inputClass}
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

          <div ref={activeSectionRef} className="scroll-mt-6 space-y-6">
          {user.role === "Admin" && activeTab === "admin-overview" && (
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
                    className={`p-5 rounded-2xl border backdrop-blur-xl ${
                      isDark
                        ? "bg-slate-900/70 border-white/10"
                        : "bg-white/85 border-slate-200 shadow-sm"
                    }`}
                  >
                    <p
                      className={`text-xs font-medium ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {card.label}
                    </p>
                    <p className="mt-2 text-xl font-semibold">{card.value}</p>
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

          {user.role === "Admin" && activeTab === "admin-employees" && (
            <AdminEmployeeCrud isDark={isDark} />
          )}

          {user.role === "Admin" && activeTab === "admin-leave" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Attendance & Leave"
              title="Leave & WFH Approvals"
              subtitle="Approve or reject (with or without reason) employee leave & WFH requests"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-attendance" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Attendance & Leave"
              title="Attendance & Shift Management"
              subtitle="Review attendance & shift requests"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-payroll" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Payroll Management"
              title="Payroll & Tax Approvals"
              subtitle="Approve or reject salary advances, tax & allowance claims"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-travel" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Travel & Expense"
              title="Travel & Expenses Approvals"
              subtitle="Review and approve/reject employee travel & expense claims"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-profile-requests" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="My Profile"
              title="Profile & Bank Update Approvals"
              subtitle="Approve or reject employee profile, bank, and tax detail updates"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-performance" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Performance"
              title="Performance & Appraisals"
              subtitle="Review employee self-appraisals and performance feedback"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-lms" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Learning & Dev (LMS)"
              title="LMS & Training Approvals"
              subtitle="Approve or reject employee course enrollment requests"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-servicedesk" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              fixedModule="Service Desk & Tickets"
              title="Service Desk & Tickets"
              subtitle="Triage and resolve IT/HR support tickets"
            />
          )}

          {user.role === "Admin" && activeTab === "admin-onboarding" && (
            <div className={cardClass}>
              <h2 className="text-lg font-semibold">
                Admin Onboarding &amp; Tasks
              </h2>
              <p
                className={`text-xs mt-1 ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Track new-hire onboarding readiness and pending admin actions
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  { title: "Verify new employee MongoDB accounts", done: true },
                  { title: "Review pending approval inbox", done: requests.filter((r) => r.status === "Pending").length === 0 },
                  { title: "Assign department & shift schedules", done: false },
                  { title: "Audit payroll & tax compliance", done: false },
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
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {item.done ? "Done" : "Pending"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {user.role === "Admin" && activeTab === "approval-center" && (
            <AdminApprovalCenter
              isDark={isDark}
              requests={requests}
              onDecision={handleAdminDecision}
              title="All Requests (Approval Center)"
              subtitle="Unified inbox across all modules"
            />
          )}

          {activeTab === "attendance" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={cardClass}>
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
                    className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors ${
                      clockedIn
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
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                        isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div>
                        <p className="font-medium">{log.date}</p>
                        <p
                          className={`text-xs ${
                            isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          In: {log.checkIn} · Out: {log.checkOut}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          log.status === "Present" || log.status === "Completed"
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

              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Leave Management</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!leaveForm.startDate || !leaveForm.endDate) return;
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
                    <label className="block text-xs font-medium mb-1">
                      Leave Type
                    </label>
                    <select
                      value={leaveForm.type}
                      onChange={(e) =>
                        setLeaveForm((p) => ({ ...p, type: e.target.value }))
                      }
                      className={inputClass}
                    >
                      <option value="Annual Leave">Annual Leave</option>
                      <option value="Sick Leave">Sick Leave</option>
                      <option value="Casual Leave">Casual Leave</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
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
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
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
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Reason
                    </label>
                    <input
                      type="text"
                      placeholder="Brief reason..."
                      value={leaveForm.reason}
                      onChange={(e) =>
                        setLeaveForm((p) => ({ ...p, reason: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Apply for Leave
                  </button>
                </form>

                <div className="mt-5 space-y-2 text-sm">
                  {leaveRequests.map((req) => (
                    <div
                      key={req.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                        isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div>
                        <p className="font-medium">{req.type}</p>
                        <p
                          className={`text-xs ${
                            isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {req.dates} · {req.reason}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          req.status === "Approved"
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
            <div className={cardClass}>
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
                    className={`p-4 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <p
                      className={`text-xs ${
                        isDark ? "text-slate-400" : "text-slate-500"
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
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <span>{slip.month}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{slip.amount}</span>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          isDark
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
            </div>
          )}

          {activeTab === "travel" && (
            <div className={cardClass}>
              <h2 className="text-lg font-semibold">
                Travel &amp; Expense Management
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!expenseForm.amount) return;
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
                  className={inputClass}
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
                  className={inputClass}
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
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="sm:col-span-3 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors cursor-pointer"
                >
                  Submit Expense
                </button>
              </form>

              <div className="mt-5 space-y-2 text-sm">
                {expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="font-medium">
                        {exp.category} · {exp.amount}
                      </p>
                      <p
                        className={`text-xs ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {exp.description}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        exp.status === "Approved"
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
            <div className={cardClass}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Performance Management
                </h2>
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                    isDark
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
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="font-medium">{item.goal}</p>
                      <p
                        className={`text-xs ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Progress: {item.progress}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        item.status === "Completed"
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
            </div>
          )}

          {activeTab === "lms" && (
            <div className={cardClass}>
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
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="font-medium">{item.course}</p>
                      <p
                        className={`text-xs ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Duration: {item.duration}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        item.status === "Completed"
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
            </div>
          )}

          {activeTab === "engagement" && (
            <div className={cardClass}>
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
                  className={inputClass}
                />
                <input
                  type="text"
                  required
                  placeholder="Write a recognition message..."
                  value={kudosForm.message}
                  onChange={(e) =>
                    setKudosForm((p) => ({ ...p, message: e.target.value }))
                  }
                  className={`sm:col-span-2 ${inputClass}`}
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
                    className={`px-3.5 py-3 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <p className="font-medium">
                      {k.from} → {k.to}
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        isDark ? "text-slate-300" : "text-slate-600"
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
              <div className={cardClass}>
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
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                        isDark
                          ? "bg-slate-800/50 border-white/5"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div>
                        <p className="font-medium">{emp.name}</p>
                        <p
                          className={`text-xs ${
                            isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {emp.role}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          isDark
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

              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Organization Chart</h2>
                <div className="mt-4 flex flex-col items-center space-y-3 text-sm">
                  <div
                    className={`px-4 py-2 rounded-xl border font-semibold ${
                      isDark
                        ? "bg-indigo-500/20 border-indigo-400/30 text-indigo-200"
                        : "bg-indigo-50 border-indigo-200 text-indigo-800"
                    }`}
                  >
                    CEO · Elena Rostova
                  </div>
                  <div
                    className={`h-4 w-0.5 ${
                      isDark ? "bg-white/20" : "bg-slate-300"
                    }`}
                  />
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <div
                      className={`p-3 rounded-xl border text-center ${
                        isDark
                          ? "bg-slate-800/60 border-white/10"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <p className="font-medium">Engineering</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Sarah Lee
                      </p>
                    </div>
                    <div
                      className={`p-3 rounded-xl border text-center ${
                        isDark
                          ? "bg-slate-800/60 border-white/10"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <p className="font-medium">People Ops</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          isDark ? "text-slate-400" : "text-slate-500"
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
            <div className={cardClass}>
              <h2 className="text-lg font-semibold">
                Service Desk &amp; Ticket Management
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!ticketForm.subject) return;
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
                  className={inputClass}
                />
                <select
                  value={ticketForm.category}
                  onChange={(e) =>
                    setTicketForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className={inputClass}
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
                  className={inputClass}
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

              <div className="mt-5 space-y-2.5 text-sm">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isDark
                        ? "bg-slate-800/50 border-white/5"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="font-medium">
                        #{t.id} · {t.subject}
                      </p>
                      <p
                        className={`text-xs ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {t.category} · {t.priority} Priority
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        t.status === "Resolved"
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
            <div className={cardClass}>
              <h2 className="text-lg font-semibold">Tasks &amp; Onboarding</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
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
          )}

          {activeTab === "settings" && (
            <div className={`${cardClass} space-y-4`}>
              <h2 className="text-lg font-semibold">Settings</h2>
              <div
                className={`flex items-center justify-between p-4 rounded-xl border ${
                  isDark
                    ? "bg-slate-800/50 border-white/5"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div>
                  <p className="text-sm font-medium">Appearance</p>
                  <p
                    className={`text-xs mt-0.5 ${
                      isDark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    Switch between Light and Dark mode
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    isDark
                      ? "bg-slate-900 border-white/15 text-slate-200"
                      : "bg-white border-slate-300 text-slate-700"
                  }`}
                >
                  <span>{isDark ? "☀️" : "🌙"}</span>
                  <span>{isDark ? "Dark Mode" : "Light Mode"}</span>
                </button>
              </div>
              <div
                className={`p-4 rounded-xl border text-xs ${
                  isDark
                    ? "bg-slate-800/50 border-white/5 text-slate-300"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                Signed in as {user.name} ({user.email}) · {user.role || "Employee"} ·{" "}
                {user.department}
              </div>
            </div>
          )}
          </div>
        </main>
      </div>
    </div>
  );
}
