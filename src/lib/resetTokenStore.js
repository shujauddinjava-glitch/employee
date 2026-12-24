import { randomBytes } from "crypto";

const globalForReset = globalThis;

if (!globalForReset.__resetTokenStore) {
  globalForReset.__resetTokenStore = new Map();
}

const resetTokenStore = globalForReset.__resetTokenStore;

export function createResetToken(email, ttlMs = 15 * 60 * 1000) {
  const token = randomBytes(32).toString("hex");
  resetTokenStore.set(token, {
    email: email.trim().toLowerCase(),
    expiresAt: Date.now() + ttlMs,
  });
  return token;
}

export function consumeResetToken(token) {
  const record = resetTokenStore.get(token);

  if (!record) {
    return {
      valid: false,
      error: "Invalid or already used password reset link.",
    };
  }

  if (Date.now() > record.expiresAt) {
    resetTokenStore.delete(token);
    return {
      valid: false,
      error: "Password reset link has expired. Please request a new one.",
    };
  }

  resetTokenStore.delete(token);
  return { valid: true, email: record.email };
}
