import "server-only";
import type { NextRequest } from "next/server";
import { serverEnv } from "@/lib/env-server";

// Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when
// invoking a scheduled function, as long as a CRON_SECRET env var is set on
// the project. Requiring this header (always — even for the manual-test
// `force` path) is what "no browser code can invoke this endpoint" means in
// practice: without the secret, the request is rejected outright.
export function isAuthorizedCronRequest(request: NextRequest): boolean {
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${serverEnv.CRON_SECRET}`;
}
