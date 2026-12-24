const globalForRequests = globalThis;

const INITIAL_REQUESTS = [
  {
    id: 1001,
    employeeName: "Alex Johnson",
    employeeEmail: "alex@company.com",
    module: "Attendance & Leave",
    details: "Annual Leave: 2026-12-28 to 2026-12-30 (Family trip)",
    date: "2026-12-22",
    status: "Approved",
    adminComment: "Approved. Enjoy your holiday!",
  },
  {
    id: 1002,
    employeeName: "Sarah Lee",
    employeeEmail: "sarah@company.com",
    module: "Travel & Expense",
    details: "Travel Claim: $240 — Client site flight",
    date: "2026-12-23",
    status: "Pending",
    adminComment: "",
  },
  {
    id: 1003,
    employeeName: "David Kim",
    employeeEmail: "david@company.com",
    module: "Service Desk & Tickets",
    details: "[High] IT Support: VPN access setup",
    date: "2026-12-23",
    status: "Pending",
    adminComment: "",
  },
];

if (!globalForRequests.__employeeRequestsStore) {
  globalForRequests.__employeeRequestsStore = [...INITIAL_REQUESTS];
}

export function getAllRequests() {
  return globalForRequests.__employeeRequestsStore;
}

export function createRequest({ employeeName, employeeEmail, module, details }) {
  const newReq = {
    id: Date.now(),
    employeeName: employeeName || "Employee",
    employeeEmail: (employeeEmail || "").trim().toLowerCase(),
    module,
    details,
    date: new Date().toISOString().slice(0, 10),
    status: "Pending",
    adminComment: "",
  };
  globalForRequests.__employeeRequestsStore = [
    newReq,
    ...globalForRequests.__employeeRequestsStore,
  ];
  return newReq;
}

export function updateRequestStatus({ id, status, adminComment }) {
  const idx = globalForRequests.__employeeRequestsStore.findIndex(
    (r) => String(r.id) === String(id)
  );
  if (idx === -1) return null;

  const updated = {
    ...globalForRequests.__employeeRequestsStore[idx],
    status,
    adminComment: (adminComment ?? "").trim(),
  };
  globalForRequests.__employeeRequestsStore[idx] = updated;
  return updated;
}
