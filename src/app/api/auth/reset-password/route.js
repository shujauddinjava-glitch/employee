import { NextResponse } from "next/server";
import { randomBytes, scryptSync } from "crypto";
import { prisma } from "@/lib/prisma";
import { consumeResetToken } from "@/lib/resetTokenStore";

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function POST(request) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { error: "Reset token and new password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const result = await consumeResetToken(token);
    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const hashedPassword = hashPassword(password);
    const updatedUser = await prisma.user.upsert({
      where: { email: result.email },
      update: { password: hashedPassword },
      create: {
        email: result.email,
        password: hashedPassword,
        role: "Employee",
      },
    });

    await prisma.employee
      .updateMany({
        where: { email: result.email, userId: null },
        data: { userId: updatedUser.id },
      })
      .catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to reset password." },
      { status: 500 }
    );
  }
}
