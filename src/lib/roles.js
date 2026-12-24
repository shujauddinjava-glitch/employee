const ADMIN_EMAILS = new Set(["shujauddinjava@gmail.com"]);

/**
 * Returns true if the given email or user record has admin privileges.
 */
export function isAdminAccount(userOrEmail) {
  if (!userOrEmail) return false;
  if (typeof userOrEmail === "string") {
    return ADMIN_EMAILS.has(userOrEmail.trim().toLowerCase());
  }
  const email = userOrEmail.email?.trim().toLowerCase();
  const role = userOrEmail.role?.trim().toLowerCase();
  return (email ? ADMIN_EMAILS.has(email) : false) || role === "admin";
}

/**
 * Resolves whether an account may start a session under the requested loginRole.
 * Admin accounts can sign in as either "Admin" or "Employee" with the same credentials.
 */
export function resolveSessionRole(userOrEmail, requestedRole) {
  const isAdmin = isAdminAccount(userOrEmail);
  if (requestedRole === "admin") {
    if (!isAdmin) {
      return { allowed: false, role: "Employee", isAdmin: false };
    }
    return { allowed: true, role: "Admin", isAdmin: true };
  }
  return { allowed: true, role: "Employee", isAdmin };
}
