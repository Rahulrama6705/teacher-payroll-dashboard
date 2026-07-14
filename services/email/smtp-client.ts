import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { serverEnv } from "@/lib/env-server";

let transporter: Transporter | null = null;

// Sends real mail via Gmail SMTP using an account App Password. This is a
// stand-in for a real transactional email provider (Resend/SendGrid/Mailgun
// with a verified domain) — Gmail SMTP has no sandbox restriction so it
// delivers to any real inbox immediately, which is why it's used here for a
// live same-day test. Swap back to a proper ESP for real production use
// (Gmail has daily sending caps and isn't meant for bulk automated mail).
export function getSmtpTransporter(): Transporter {
  if (!serverEnv.GMAIL_SMTP_USER || !serverEnv.GMAIL_SMTP_APP_PASSWORD) {
    // Caught by the per-teacher try/catch in payroll-email-service.ts and
    // logged as a "failed" row rather than crashing the whole cron run.
    throw new Error("Missing GMAIL_SMTP_USER or GMAIL_SMTP_APP_PASSWORD environment variable.");
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: serverEnv.GMAIL_SMTP_USER,
        pass: serverEnv.GMAIL_SMTP_APP_PASSWORD,
      },
    });
  }
  return transporter;
}
