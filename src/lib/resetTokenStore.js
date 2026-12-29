import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export async function createResetToken(email, ttlMs = 15 * 60 * 1000) {
  const token = randomBytes(32).toString("hex");
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = new Date(Date.now() + ttlMs);

  await prisma.passwordResetToken.create({
    data: {
      token,
      email: normalizedEmail,
      expiresAt,
    },
  });

  return token;
}

export async function consumeResetToken(token) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { token },
  });

  if (!record) {
    return {
      valid: false,
      error: "Invalid or already used password reset link.",
    };
  }

  await prisma.passwordResetToken
    .delete({ where: { token } })
    .catch(() => {});

  if (new Date() > record.expiresAt) {
    return {
      valid: false,
      error: "Password reset link has expired. Please request a new one.",
    };
  }

  return { valid: true, email: record.email };
}
