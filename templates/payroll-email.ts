import { formatCurrency, formatDate, formatHours } from "@/utils/format";
import { env } from "@/lib/env";
import type { RateType } from "@/types/database";

// The actual Coral Academy wordmark (background chroma-keyed out to
// transparent so it sits naturally on the email's white card), hosted in the
// Supabase Storage "assets" bucket (public) so it renders in email clients,
// which can't reach local /public files. Matches public/coral-academy-logo.png.
const LOGO_URL = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/assets/coral-academy-logo.png`;

// Same favicon used for the app's browser tab (app/icon.png), re-hosted as a
// PNG for email — .ico has poor/inconsistent support across email clients.
const FAVICON_URL = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/assets/coral-academy-favicon.png`;

export interface PayrollEmailData {
  teacherName: string;
  teacherEmail: string;
  weekStart: string; // "YYYY-MM-DD"
  weekEnd: string; // "YYYY-MM-DD"
  totalClasses: number;
  totalHours: number;
  hourlyRate: number;
  rateType: RateType;
  totalAmount: number;
  // Weekly emails are informational summaries — actual payment/payout tracking
  // stays on the monthly Payroll Dashboard, which is the only place "paid"
  // status is ever set. These emails always report "Pending" honestly, since
  // no money movement happens as part of this job.
  payrollStatus: "Pending" | "Paid";
  paymentDate: string | null;
}

function formatWeekRange(weekStart: string, weekEnd: string): string {
  const start = new Date(`${weekStart}T00:00:00Z`);
  const end = new Date(`${weekEnd}T00:00:00Z`);
  const startLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(start);
  const endLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(end);
  return `${startLabel} - ${endLabel}`;
}

function row(label: string, value: string): string {
  return `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e1e0d9; font-size: 14px; color: #52514e;">${label}</td>
      <td style="padding: 12px 0; border-bottom: 1px solid #e1e0d9; font-size: 14px; color: #0b0b0b; font-weight: 600; text-align: right;">${value}</td>
    </tr>`;
}

function getLastName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : fullName;
}

// Teachers don't have a stored title/gender field, so this is a first-name
// lookup used only as a stopgap — it will be wrong for any name not listed
// here. The correct fix is a `title` column on teachers (admin-set when
// adding/editing a teacher, e.g. Mr./Mrs./Ms./Mx.) so this can be looked up
// rather than guessed; swap this function out once that field exists.
const KNOWN_TITLES: Record<string, "Mr." | "Mrs." | "Ms."> = {
  john: "Mr.",
  michael: "Mr.",
  david: "Mr.",
  steve: "Mr.",
  sarah: "Ms.",
  emily: "Ms.",
  jane: "Ms.",
};

function guessTitle(fullName: string): "Mr." | "Mrs." | "Ms." {
  const firstName = fullName.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return KNOWN_TITLES[firstName] ?? "Mr.";
}

export function renderPayrollEmailHtml(data: PayrollEmailData): string {
  const salutation = `${guessTitle(data.teacherName)} ${getLastName(data.teacherName)}`;
  const weekRangeLabel = formatWeekRange(data.weekStart, data.weekEnd);
  const rateLabel = `${formatCurrency(data.hourlyRate)}${data.rateType === "per_hour" ? "/hour" : "/class"}`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Weekly Payroll Summary</title>
    <style>
      @media (max-width: 480px) {
        .container { width: 100% !important; padding: 24px 16px !important; }
        .card { padding: 20px !important; }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f9f9f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9f9f7;">
      <tr>
        <td align="center" class="container" style="padding: 40px 20px;">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="width: 480px; max-width: 100%;">
            <tr>
              <td style="padding-bottom: 24px; text-align: center;">
                <img src="${FAVICON_URL}" width="32" height="32" alt="" style="display: inline-block; vertical-align: middle; margin-right: 8px; border-radius: 6px;" />
                <img src="${LOGO_URL}" width="180" height="32" alt="Coral Academy" style="display: inline-block; vertical-align: middle;" />
              </td>
            </tr>
            <tr>
              <td class="card" style="background-color: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e1e0d9;">
                <p style="margin: 0 0 4px; font-size: 18px; font-weight: 700; color: #0b0b0b;">Hello ${salutation},</p>
                <p style="margin: 0 0 24px; font-size: 14px; color: #52514e; line-height: 1.5;">
                  This is the Coral Academy team. We hope you are doing well.
                  <br /><br />
                  Here is the summary of your weekly payroll.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 8px;">
                  ${row("Payroll Period", weekRangeLabel)}
                  ${row("Classes Taken", String(data.totalClasses))}
                  ${row("Teaching Hours", formatHours(data.totalHours))}
                  ${row("Rate", rateLabel)}
                  ${row("Total Earnings", formatCurrency(data.totalAmount))}
                  ${row("Payroll Status", data.payrollStatus)}
                  ${data.paymentDate ? row("Payment Date", formatDate(data.paymentDate)) : ""}
                </table>

                <p style="margin: 24px 0 0; font-size: 14px; color: #52514e; line-height: 1.5;">
                  Thank you for teaching with Coral Academy.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding-top: 20px; text-align: center;">
                <p style="margin: 0; font-size: 12px; color: #898781;">
                  This is an automated payroll summary. Please contact the Coral Academy admin team with any questions.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
