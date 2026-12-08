const globalForOtp = globalThis;

if (!globalForOtp.__otpStore) {
  globalForOtp.__otpStore = new Map();
}

const otpStore = globalForOtp.__otpStore;

export function saveOtp(email, otp, ttlMs = 10 * 60 * 1000) {
  otpStore.set(email.toLowerCase(), {
    otp,
    expiresAt: Date.now() + ttlMs,
  });
}

export function verifyOtp(email, otp) {
  const key = email.toLowerCase();
  const record = otpStore.get(key);

  if (!record) {
    return { valid: false, error: "No OTP found for this email. Please request a new one." };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return { valid: false, error: "OTP has expired. Please request a new one." };
  }

  if (record.otp !== otp.trim()) {
    return { valid: false, error: "Invalid OTP code. Please try again." };
  }

  otpStore.delete(key);
  return { valid: true };
}
