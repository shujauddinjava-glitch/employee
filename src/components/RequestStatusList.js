"use client";

export default function RequestStatusList({
  isDark,
  requests,
  title = "My Requests",
  emptyText = "No requests submitted yet.",
}) {
  return (
    <div className="mt-5 space-y-2.5 text-sm">
      <p
        className={`text-xs font-semibold uppercase tracking-wider ${
          isDark ? "text-slate-400" : "text-slate-500"
        }`}
      >
        {title}
      </p>
      {requests.length === 0 ? (
        <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {emptyText}
        </p>
      ) : (
        requests.map((req) => (
          <div
            key={req.id}
            className={`flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${
              isDark
                ? "bg-slate-800/50 border-white/5"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div>
              <p className="font-medium">{req.details}</p>
              <p
                className={`text-xs mt-0.5 ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {req.module} · {req.date}
              </p>
              {req.adminComment && (
                <p
                  className={`text-xs mt-1 ${
                    isDark ? "text-indigo-300" : "text-indigo-700"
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
        ))
      )}
    </div>
  );
}
