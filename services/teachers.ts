import { createClient } from "@/lib/supabase/server";
import type { Teacher, TeacherInsert, TeacherUpdate } from "@/types/database";

// Postgres numeric columns come back from PostgREST as strings to avoid
// precision loss — normalize to JS numbers at the service boundary so the
// rest of the app can treat these as plain numbers.
function mapTeacher(row: Record<string, unknown>): Teacher {
  return {
    id: row.id as string,
    full_name: row.full_name as string,
    email: row.email as string,
    subject: row.subject as string,
    hourly_rate: Number(row.hourly_rate),
    rate_type: row.rate_type as Teacher["rate_type"],
    created_at: row.created_at as string,
  };
}

export async function getTeachers(): Promise<Teacher[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teachers").select("*").order("full_name");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapTeacher);
}

export async function getTeacherById(id: string): Promise<Teacher | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teachers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapTeacher(data) : null;
}

export async function createTeacher(input: TeacherInsert): Promise<Teacher> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teachers").insert(input).select().single();
  if (error) throw error;
  return mapTeacher(data);
}

export async function updateTeacher(id: string, input: TeacherUpdate): Promise<Teacher> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teachers")
    .update(input)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapTeacher(data);
}
