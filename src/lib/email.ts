// File: src/lib/email.ts
import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { appUrl } from "./tokens";

const APP_NAME = process.env.APP_NAME ?? "SoYou Hub";

let transporter: Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

/**
 * Sends an email over SMTP (works with Resend SMTP, GoDaddy, AWS SES, Gmail, etc.).
 * Without SMTP settings (local development) the email is printed to the server console.
 */
export async function sendEmail(to: string | string[], subject: string, html: string) {
  const t = getTransporter();
  if (!t) {
    console.log(`\n[email] To: ${[to].flat().join(", ")}\n[email] Subject: ${subject}\n[email] ${stripHtml(html)}\n`);
    return;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM ?? `${APP_NAME} <no-reply@example.com>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    // Email failure should not break the user's action; it is logged for the team.
    console.error("[email] Failed to send:", subject, err);
  }
}

function stripHtml(html: string) {
  return html.replace(/<a [^>]*href="([^"]+)"[^>]*>[^<]*<\/a>/g, "$1").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function layout(title: string, body: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:32px">
  <tr><td style="font-size:20px;font-weight:bold;padding-bottom:16px">${APP_NAME}</td></tr>
  <tr><td style="font-size:18px;font-weight:bold;padding-bottom:12px">${title}</td></tr>
  <tr><td style="font-size:15px;line-height:1.6">${body}</td></tr>
  ${
    cta
      ? `<tr><td style="padding-top:24px"><a href="${cta.url}" style="background:#e11d48;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold">${cta.label}</a></td></tr>
  <tr><td style="font-size:12px;color:#78716c;padding-top:16px">If the button doesn't work, open this link: <a href="${cta.url}">${cta.url}</a></td></tr>`
      : ""
  }
  </table></td></tr></table></body></html>`;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const emails = {
  verifyEmail: (to: string, name: string, token: string) =>
    sendEmail(
      to,
      `Verify your email for ${APP_NAME}`,
      layout(
        "Confirm your email",
        `Hi ${esc(name)},<br/><br/>Please confirm your email address to continue. This link expires in 24 hours.`,
        { label: "Verify email", url: appUrl(`/api/auth/verify-email?token=${token}`) },
      ),
    ),

  resetPassword: (to: string, name: string, token: string) =>
    sendEmail(
      to,
      `Reset your ${APP_NAME} password`,
      layout(
        "Reset your password",
        `Hi ${esc(name)},<br/><br/>We received a request to reset your password. This link expires in 1 hour. If you didn't ask for this, you can ignore this email.`,
        { label: "Reset password", url: appUrl(`/reset-password?token=${token}`) },
      ),
    ),

  invite: (to: string, roleLabel: string, inviterName: string, token: string, context?: string) =>
    sendEmail(
      to,
      `You're invited to ${APP_NAME}`,
      layout(
        "You've been invited",
        `${esc(inviterName)} invited you to join ${APP_NAME} as <b>${esc(roleLabel)}</b>${context ? ` for <b>${esc(context)}</b>` : ""}.<br/><br/>This invite expires in 7 days.`,
        { label: "Accept invite", url: appUrl(`/invite/${token}`) },
      ),
    ),

  clientApproved: (to: string, name: string, company: string) =>
    sendEmail(
      to,
      `${company} is approved on ${APP_NAME}`,
      layout(
        "Your account is approved",
        `Hi ${esc(name)},<br/><br/>Your brand account for <b>${esc(company)}</b> has been approved. You can now sign in to your dashboard.`,
        { label: "Go to dashboard", url: appUrl("/login") },
      ),
    ),

  clientRejected: (to: string, name: string, company: string) =>
    sendEmail(
      to,
      `Update on your ${APP_NAME} registration`,
      layout(
        "Registration update",
        `Hi ${esc(name)},<br/><br/>Unfortunately, the registration for <b>${esc(company)}</b> was not approved. If you think this is a mistake, please contact our team.`,
      ),
    ),

  newRegistration: (to: string[], company: string, contact: string, email: string) =>
    sendEmail(
      to,
      `New brand registration: ${company}`,
      layout(
        "New brand waiting for approval",
        `<b>${esc(company)}</b> (${esc(contact)}, ${esc(email)}) registered and is waiting for approval.`,
        { label: "Review in admin panel", url: appUrl("/admin/clients?status=PENDING") },
      ),
    ),
};