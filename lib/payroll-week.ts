import "server-only";
import { serverEnv } from "@/lib/env-server";

// classes.class_date is a plain DATE (no time component), so a "payroll week"
// is defined purely in terms of calendar dates — Monday through Friday of
// whichever week "now" falls in, as observed in PAYROLL_TIMEZONE. The only
// place a timezone actually matters is figuring out what "today" is; once we
// have that, the Mon-Fri range is plain date arithmetic.

const WEEKDAY_ABBR: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

export interface ZonedNow {
  year: number;
  month: number; // 1-12
  day: number;
  weekday: number; // 0 (Sun) - 6 (Sat)
  hour: number; // 0-23, in the target timezone
}

export function getZonedNow(timeZone: string, date: Date = new Date()): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdayAbbr = get("weekday").toUpperCase().slice(0, 3);
  // Intl can format the midnight hour as "24" with hour12:false in some locales/environments.
  const hour = Number(get("hour")) % 24;

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: WEEKDAY_ABBR[weekdayAbbr] ?? date.getUTCDay(),
    hour,
  };
}

function toUtcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export interface WeekBounds {
  weekStart: string; // Monday, "YYYY-MM-DD"
  weekEnd: string; // Friday, "YYYY-MM-DD"
}

export function getWeekBounds(year: number, month: number, day: number): WeekBounds {
  const date = toUtcDate(year, month, day);
  const weekday = date.getUTCDay(); // 0 Sun - 6 Sat
  const daysSinceMonday = weekday === 0 ? 6 : weekday - 1;

  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - daysSinceMonday);

  const friday = new Date(monday);
  friday.setUTCDate(monday.getUTCDate() + 4);

  return { weekStart: formatDate(monday), weekEnd: formatDate(friday) };
}

function parsePayrollDay(value: string): number {
  const trimmed = value.trim().toUpperCase();
  if (trimmed in WEEKDAY_ABBR) return WEEKDAY_ABBR[trimmed];
  const numeric = Number(trimmed);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 6) return numeric;
  return WEEKDAY_ABBR.FRI; // sensible fallback
}

/** The Monday-Friday week containing "now" in PAYROLL_TIMEZONE. */
export function getCurrentPayrollWeek(): WeekBounds {
  const now = getZonedNow(serverEnv.PAYROLL_TIMEZONE);
  return getWeekBounds(now.year, now.month, now.day);
}

/**
 * Whether the payroll job should run right now, per PAYROLL_DAY/PAYROLL_HOUR/
 * PAYROLL_TIMEZONE. Vercel Cron's own schedule (vercel.json) is a static cron
 * string and can't read these env vars — this check is what makes the *day*
 * genuinely configurable without redeploying vercel.json, and acts as a safety
 * gate if the cron fires more than once around the target time. Duplicate
 * protection in payroll_email_logs means an extra firing is harmless either way.
 */
export function shouldRunPayrollJobNow(date: Date = new Date()): boolean {
  const now = getZonedNow(serverEnv.PAYROLL_TIMEZONE, date);
  const targetDay = parsePayrollDay(serverEnv.PAYROLL_DAY);
  const targetHour = Number(serverEnv.PAYROLL_HOUR);
  return now.weekday === targetDay && now.hour >= targetHour;
}
