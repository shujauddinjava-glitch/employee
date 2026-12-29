import { NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otpStore";
import { prisma } from "@/lib/prisma";
import { resolveSessionRole } from "@/lib/roles";
import { createResetToken } from "@/lib/resetTokenStore";
import { notifyUnauthorizedAdminAttempt } from "@/lib/adminAlert";

export async function POST(request) {
  try {
    const { email, otp, loginRole, issueResetToken } = await request.json();

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and OTP are required." },
        { status: 400 }
      );
    }

    const result = await verifyOtp(email, otp);
    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    if (loginRole) {
      const normalizedEmail = email.trim().toLowerCase();
      const employee = await prisma.employee.findUnique({
        where: { email: normalizedEmail },
      });

      const access = resolveSessionRole(employee || normalizedEmail, loginRole);
      if (!access.allowed) {
        await notifyUnauthorizedAdminAttempt({
          attemptedEmail: normalizedEmail,
          method: "Admin OTP Verification",
          credentialStatus: employee
            ? "Existing non-admin account"
            : "Unregistered email",
          request,
        });

        return NextResponse.json(
          { error: "This account does not have admin access. Please use Employee Login." },
          { status: 403 }
        );
      }

      if (employee) {
        const { password: _, ...safeUser } = employee;
        return NextResponse.json({
          success: true,
          message: "Email verified successfully!",
          user: {
            ...safeUser,
            role: access.role,
            isAdmin: access.isAdmin,
          },
        });
      }

      return NextResponse.json({
        success: true,
        message: "Email verified successfully!",
        user: {
          name: normalizedEmail.split("@")[0],
          email: normalizedEmail,
          department: access.role === "Admin" ? "Administration" : "General",
          role: access.role,
          isAdmin: access.isAdmin,
          phone: "",
          location: "",
          bio: "",
        },
      });
    }

    if (issueResetToken) {
      const resetToken = await createResetToken(email);
      return NextResponse.json({
        success: true,
        message: "OTP verified! Please set your new password.",
        resetToken,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Email verified successfully!",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Internal server error." },
      { status: 500 }
    );
  }
}
