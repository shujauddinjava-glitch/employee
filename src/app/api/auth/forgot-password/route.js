import { NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { createResetToken } from "@/lib/resetTokenStore";

export async function POST(request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userAccount = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { email: true, employee: { select: { name: true } } },
    });

    if (!userAccount) {
      return NextResponse.json(
        { error: "No account found with this email." },
        { status: 404 }
      );
    }
    const employee = {
      email: userAccount.email,
      name: userAccount.employee?.name || "",
    };

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not configured in .env." },
        { status: 500 }
      );
    }

    const token = await createResetToken(normalizedEmail);
    const resetUrl = `${request.nextUrl.origin}/reset-password?token=${token}`;
    const resend = new Resend(apiKey);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "Employee Hub <onboarding@resend.dev>";

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: normalizedEmail,
      subject: "Reset your Employee Hub password",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1e293b;">Password Reset Request</h2>
          <p style="color: #475569;">Hi ${employee.name || "there"},</p>
          <p style="color: #475569;">Click the button below to set a new password for your Employee Hub account. This link expires in 15 minutes.</p>
          <div style="margin: 24px 0; text-align: center;">
            <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #178c92; color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 600;">
              Reset Password
            </a>
          </div>
          <p style="color: #64748b; font-size: 12px; word-break: break-all;">Or copy this link: ${resetUrl}</p>
          <p style="color: #94a3b8; font-size: 12px;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to send password reset email." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Password reset link sent to ${normalizedEmail}.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Internal server error." },
      { status: 500 }
    );
  }
}
