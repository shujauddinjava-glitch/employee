import { NextResponse } from "next/server";
import { Resend } from "resend";
import { saveOtp } from "@/lib/otpStore";
import { prisma } from "@/lib/prisma";
import { isAdminAccount } from "@/lib/roles";
import { notifyUnauthorizedAdminAttempt } from "@/lib/adminAlert";

export async function POST(request) {
  try {
    const { email, name, loginRole } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (loginRole === "admin") {
      const employee = await prisma.employee.findUnique({
        where: { email: normalizedEmail },
        select: { email: true, role: true },
      });

      if (!isAdminAccount(employee || normalizedEmail)) {
        await notifyUnauthorizedAdminAttempt({
          attemptedEmail: normalizedEmail,
          method: "Admin OTP Login Request",
          credentialStatus: employee
            ? "Existing non-admin account"
            : "Unregistered email",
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
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not configured in .env." },
        { status: 500 }
      );
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    await saveOtp(email, otp);

    const resend = new Resend(apiKey);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "Employee Hub <onboarding@resend.dev>";

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: "Your Employee Hub Verification Code",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1e293b;">Verify your email</h2>
          <p style="color: #475569;">Hi ${name || "there"},</p>
          <p style="color: #475569;">Use the following 4-digit code to complete your Employee Hub sign up. This code expires in 10 minutes.</p>
          <div style="margin: 24px 0; padding: 16px; background: #f1f5f9; border-radius: 12px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #4f46e5;">
            ${otp}
          </div>
          <p style="color: #94a3b8; font-size: 12px;">If you didn't request this code, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to send OTP email." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Verification code sent to ${email}.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Internal server error." },
      { status: 500 }
    );
  }
}
