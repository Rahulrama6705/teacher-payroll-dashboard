import "server-only";

function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. See .env.example for the full list.`
    );
  }
  return value;
}

// Server-only environment variables. The `server-only` import above makes any
// accidental import of this file from a Client Component fail at build time —
// none of these values may ever reach the browser bundle.
export const serverEnv = {
  SUPABASE_SERVICE_ROLE_KEY: requireEnv(
    "SUPABASE_SERVICE_ROLE_KEY",
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ),
  // Intentionally NOT required eagerly (unlike the vars above): missing SMTP
  // credentials must surface as a gracefully logged per-teacher email
  // failure, not an unhandled crash that takes down the whole cron run. See
  // services/email/smtp-client.ts.
  // The sender is always GMAIL_SMTP_USER itself (see
  // services/email/payroll-email-service.ts) — there is no separate "from
  // address" concept, since Gmail SMTP requires the From to match the
  // authenticated account.
  GMAIL_SMTP_USER: process.env.GMAIL_SMTP_USER ?? "",
  GMAIL_SMTP_APP_PASSWORD: process.env.GMAIL_SMTP_APP_PASSWORD ?? "",
  PAYROLL_DAY: process.env.PAYROLL_DAY || "FRI",
  PAYROLL_HOUR: process.env.PAYROLL_HOUR || "19",
  PAYROLL_TIMEZONE: process.env.PAYROLL_TIMEZONE || "America/New_York",
  CRON_SECRET: requireEnv("CRON_SECRET", process.env.CRON_SECRET),
};
