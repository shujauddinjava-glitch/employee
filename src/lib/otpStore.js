import { prisma } from "@/lib/prisma";

export async function saveOtp(email, otp, ttlMs = 10 * 60 * 1000) {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = new Date(Date.now() + ttlMs);

  await prisma.otpVerification.upsert({
    where: { email: normalizedEmail },
    update: { otp, expiresAt },
    create: { email: normalizedEmail, otp, expiresAt },
  });
}

export async function verifyOtp(email, otp) {
  const normalizedEmail = email.trim().toLowerCase();
  const record = await prisma.otpVerification.findUnique({
    where: { email: normalizedEmail },
  });

  if (!record) {
    return {
      valid: false,
      error: "No OTP found for this email. Please request a new one.",
    };
  }

  if (new Date() > record.expiresAt) {
    await prisma.otpVerification
      .delete({ where: { email: normalizedEmail } })
      .catch(() => {});
    return {
      valid: false,
      error: "OTP has expired. Please request a new one.",
    };
  }

  if (record.otp !== otp.trim()) {
    return { valid: false, error: "Invalid OTP code. Please try again." };
  }

  await prisma.otpVerification
    .delete({ where: { email: normalizedEmail } })
    .catch(() => {});
  return { valid: true };
}
