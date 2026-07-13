import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env-server";

let client: Resend | null = null;

export function getResendClient(): Resend {
  if (!serverEnv.RESEND_API_KEY) {
    // Caught by the per-teacher try/catch in payroll-email-service.ts and
    // logged as a "failed" row rather than crashing the whole cron run.
    throw new Error("Missing RESEND_API_KEY environment variable.");
  }
  if (!client) {
    client = new Resend(serverEnv.RESEND_API_KEY);
  }
  return client;
}
