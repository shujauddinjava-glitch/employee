import { NextResponse } from "next/server";
import { scryptSync, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { isAdminAccount, resolveSessionRole } from "@/lib/roles";
import { notifyUnauthorizedAdminAttempt } from "@/lib/adminAlert";

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return timingSafeEqual(derived, keyBuf);
}

export async function POST(request) {
  try {
    const { email, password, loginRole } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userAccount = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { employee: true },
    });

    const passwordMatches = userAccount
      ? verifyPassword(password, userAccount.password)
      : false;

    if (loginRole === "admin" && !isAdminAccount(userAccount || normalizedEmail)) {
      await notifyUnauthorizedAdminAttempt({
        attemptedEmail: normalizedEmail,
        method: "Admin Password Login",
        credentialStatus: !userAccount
          ? "Unregistered email"
          : passwordMatches
            ? "Matched existing employee password"
            : "Wrong password",
        request,
      });

      return NextResponse.json(
        {
          error:
            "This account does not have admin access. Please use Employee Login.",
        },
        { status: 403 }
      );
    }

    if (!userAccount || !passwordMatches) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const access = resolveSessionRole(userAccount, loginRole);
    if (!access.allowed) {
      return NextResponse.json(
        {
          error:
            "This account does not have admin access. Please use Employee Login.",
        },
        { status: 403 }
      );
    }

    const profile = userAccount.employee || {
      name: normalizedEmail.split("@")[0],
      email: userAccount.email,
      department: "General",
    };

    return NextResponse.json({
      success: true,
      user: {
        ...profile,
        email: userAccount.email,
        role: access.role,
        isAdmin: access.isAdmin,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Login failed." },
      { status: 500 }
    );
  }
}
