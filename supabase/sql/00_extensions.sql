-- Ensures gen_random_uuid() is available. Supabase projects have this enabled
-- by default, but this makes the migration self-contained on any Postgres 13+.
create extension if not exists pgcrypto;
