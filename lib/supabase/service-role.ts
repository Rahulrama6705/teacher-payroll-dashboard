import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { env } from "@/lib/env";
import { serverEnv } from "@/lib/env-server";

// This client bypasses Row Level Security entirely. It exists ONLY for the
// weekly payroll email cron job, which runs with no logged-in admin session
// and therefore cannot satisfy the `authenticated`-only RLS policies used
// everywhere else in this app. Do not import this outside services/email/*
// and the cron route handler — every other part of the app must keep using
// lib/supabase/server.ts (the normal authenticated, RLS-respecting client).
export function createServiceRoleClient() {
  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
