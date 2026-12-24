"use client";

import { useEffect, useState } from "react";

const EMPTY_FORM = {
  name: "",
  email: "",
  department: "Engineering",
  role: "Employee",
  gender: "",
  phone: "",
  location: "",
  bio: "",
};

export default function AdminEmployeeCrud({ isDark }) {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadEmployees = async () => {
    try {
      const res = await fetch("/api/employees", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.employees)) {
        setEmployees(data.employees);
      }
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    const t = setTimeout(loadEmployees, 0);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/employees", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "Operation failed.",
        });
        return;
      }
      setStatus({
        type: "success",
        message: editingId
          ? "Employee record updated."
          : "Employee onboarded successfully.",
      });
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEmployees();
    } catch {
      setStatus({ type: "error", message: "Network error." });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setStatus(null);
    try {
      const res = await fetch(`/api/employees?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      setStatus({ type: "success", message: "Employee record deleted." });
    } catch {
      setStatus({ type: "error", message: "Failed to delete employee." });
    }
  };

  const inputClass = `px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? "bg-slate-800/70 border-white/10 text-white"
      : "bg-white border-slate-300 text-slate-900"
  }`;

  return (
    <div
      className={`p-6 rounded-2xl border backdrop-blur-xl space-y-6 ${
        isDark
          ? "bg-slate-900/70 border-white/10"
          : "bg-white/85 border-slate-200 shadow-sm"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">
            Employee &amp; CRUD (Full Onboarding Records)
          </h2>
          <p
            className={`text-xs mt-0.5 ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            Create, update, and manage employee onboarding records ({employees.length} total)
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-600 text-white cursor-pointer"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {status && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs border ${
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

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
      >
        <input
          type="text"
          required
          placeholder="Full Name *"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          className={inputClass}
        />
        <input
          type="email"
          required
          disabled={Boolean(editingId)}
          placeholder="Work Email *"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          className={inputClass}
        />
        <input
          type="text"
          placeholder="Department"
          value={form.department}
          onChange={(e) =>
            setForm((p) => ({ ...p, department: e.target.value }))
          }
          className={inputClass}
        />
        <select
          value={form.role}
          onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
          className={inputClass}
        >
          <option value="Employee">Employee</option>
          <option value="Manager">Manager</option>
          <option value="Admin">Admin</option>
        </select>
        <input
          type="tel"
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          className={inputClass}
        />
        <input
          type="text"
          placeholder="Location"
          value={form.location}
          onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
          className={inputClass}
        />
        <select
          value={form.gender}
          onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
          className={inputClass}
        >
          <option value="">Gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-medium cursor-pointer"
        >
          {loading
            ? "Saving..."
            : editingId
              ? "Update Employee"
              : "Onboard Employee"}
        </button>
      </form>

      <div className="space-y-2.5 text-sm">
        {employees.map((emp) => (
          <div
            key={emp.id}
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border ${
              isDark
                ? "bg-slate-800/50 border-white/10"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div>
              <p className="font-semibold">
                {emp.name}{" "}
                <span
                  className={`ml-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    isDark
                      ? "bg-indigo-500/15 text-indigo-300"
                      : "bg-indigo-50 text-indigo-700"
                  }`}
                >
                  {emp.role}
                </span>
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {emp.email} · {emp.department}
                {emp.phone ? ` · ${emp.phone}` : ""}
                {emp.location ? ` · ${emp.location}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(emp.id);
                  setForm({
                    name: emp.name || "",
                    email: emp.email || "",
                    department: emp.department || "",
                    role: emp.role || "Employee",
                    gender: emp.gender || "",
                    phone: emp.phone || "",
                    location: emp.location || "",
                    bio: emp.bio || "",
                  });
                }}
                className="px-3 py-1 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(emp.id)}
                className="px-3 py-1 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
