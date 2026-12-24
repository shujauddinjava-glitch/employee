"use client";

import { useState } from "react";

const MODULE_OPTIONS = [
  "All",
  "My Profile",
  "Attendance & Leave",
  "Payroll Management",
  "Travel & Expense",
  "Performance",
  "Learning & Dev (LMS)",
  "Service Desk & Tickets",
];

export default function AdminApprovalCenter({
  isDark,
  requests,
  onDecision,
  fixedModule = null,
  title = "Admin Approval Center",
  subtitle = "Unified inbox for all employee requests",
}) {
  const [moduleFilter, setModuleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [comments, setComments] = useState({});
  const [busyId, setBusyId] = useState(null);

  const activeModule = fixedModule || moduleFilter;

  const filtered = requests.filter((req) => {
    const matchModule =
      activeModule === "All" || req.module === activeModule;
    const matchStatus =
      statusFilter === "All" || req.status === statusFilter;
    return matchModule && matchStatus;
  });

  const pendingCount = requests.filter(
    (r) =>
      r.status === "Pending" &&
      (activeModule === "All" || r.module === activeModule)
  ).length;

  const handleAction = async (id, status) => {
    setBusyId(id);
    try {
      await onDecision(id, status, comments[id] || "");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className={`p-6 rounded-2xl border backdrop-blur-xl space-y-5 ${
        isDark
          ? "bg-slate-900/70 border-white/10"
          : "bg-white/85 border-slate-200 shadow-sm"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p
            className={`text-xs mt-0.5 ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {subtitle} ({pendingCount} pending)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!fixedModule && (
            <select
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? "bg-slate-800/70 border-white/10 text-white"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            >
              {MODULE_OPTIONS.map((mod) => (
                <option key={mod} value={mod}>
                  {mod === "All" ? "All Modules" : mod}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark
                ? "bg-slate-800/70 border-white/10 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p
          className={`text-sm py-8 text-center ${
            isDark ? "text-slate-400" : "text-slate-500"
          }`}
        >
          No requests match the selected filters.
        </p>
      ) : (
        <div className="space-y-3 text-sm">
          {filtered.map((req) => (
            <div
              key={req.id}
              className={`p-4 rounded-xl border space-y-3 ${
                isDark
                  ? "bg-slate-800/50 border-white/10"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{req.employeeName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        isDark
                          ? "bg-indigo-500/15 text-indigo-300"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {req.module}
                    </span>
                    <span
                      className={`text-xs ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {req.date}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm">{req.details}</p>
                  {req.adminComment && (
                    <p
                      className={`mt-1 text-xs ${
                        isDark ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      Admin Remark: {req.adminComment}
                    </p>
                  )}
                </div>

                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                    req.status === "Approved"
                      ? isDark
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-emerald-100 text-emerald-700"
                      : req.status === "Rejected"
                        ? isDark
                          ? "bg-rose-500/15 text-rose-300"
                          : "bg-rose-100 text-rose-700"
                        : isDark
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {req.status}
                </span>
              </div>

              {req.status === "Pending" && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Optional admin comment..."
                    value={comments[req.id] || ""}
                    onChange={(e) =>
                      setComments((prev) => ({
                        ...prev,
                        [req.id]: e.target.value,
                      }))
                    }
                    className={`flex-1 px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      isDark
                        ? "bg-slate-900/70 border-white/10 text-white"
                        : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAction(req.id, "Approved")}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-medium cursor-pointer transition-colors"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAction(req.id, "Rejected")}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-medium cursor-pointer transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
