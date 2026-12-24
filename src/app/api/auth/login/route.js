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
    const employee = await prisma.employee.findUnique({
      where: { email: normalizedEmail },
    });

    const passwordMatches = employee
      ? verifyPassword(password, employee.password)
      : false;

    if (loginRole === "admin" && !isAdminAccount(employee || normalizedEmail)) {
      await notifyUnauthorizedAdminAttempt({
        attemptedEmail: normalizedEmail,
        method: "Admin Password Login",
        credentialStatus: !employee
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

    if (!employee || !passwordMatches) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const access = resolveSessionRole(employee, loginRole);
    if (!access.allowed) {
      return NextResponse.json(
        {
          error:
            "This account does not have admin access. Please use Employee Login.",
        },
        { status: 403 }
      );
    }

    const { password: _, ...safeUser } = employee;
    return NextResponse.json({
      success: true,
      user: {
        ...safeUser,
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
