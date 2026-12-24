import { Resend } from "resend";

const ADMIN_ALERT_EMAIL = "shujauddinjava@gmail.com";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Sends a security notification to the admin email when a non-admin email
 * attempts to sign in via Admin Login. Raw passwords are never included.
 */
export async function notifyUnauthorizedAdminAttempt({
  attemptedEmail,
  method,
  credentialStatus,
  request,
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "RESEND_API_KEY is not set." };

  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Employee Hub <onboarding@resend.dev>";
  const ip =
    request?.headers?.get("x-forwarded-for") ||
    request?.headers?.get("x-real-ip") ||
    "Unknown";
  const userAgent = request?.headers?.get("user-agent") || "Unknown";
  const timestamp = new Date().toISOString();

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: ADMIN_ALERT_EMAIL,
      subject: `Security Alert: Unauthorized Admin Login Attempt (${attemptedEmail})`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #dc2626; margin-top: 0;">Unauthorized Admin Access Attempt</h2>
          <p style="color: #334155;">Someone tried to sign into <strong>Employee Hub Admin Login</strong> using a non-admin email.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; color: #1e293b;">
            <tr><td style="padding: 6px 0; font-weight: 600;">Attempted Email:</td><td>${escapeHtml(attemptedEmail)}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: 600;">Method:</td><td>${escapeHtml(method)}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: 600;">Credential Check:</td><td>${escapeHtml(credentialStatus)}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: 600;">Time (UTC):</td><td>${escapeHtml(timestamp)}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: 600;">IP Address:</td><td>${escapeHtml(ip)}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: 600;">Device / Browser:</td><td>${escapeHtml(userAgent)}</td></tr>
          </table>
          <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">Access was blocked automatically.</p>
        </div>
      `,
    });

    if (error) {
      console.error("Failed to send admin attempt alert:", error);
      return { sent: false, reason: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.error("Error sending admin attempt alert:", err);
    return { sent: false, reason: err.message };
  }
}
