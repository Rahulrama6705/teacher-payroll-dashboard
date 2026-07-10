import { createClient } from "@/lib/supabase/server";
import type { ClassWithTeacher } from "@/types/database";

function mapClass(row: Record<string, unknown>): ClassWithTeacher {
  const teacher = row.teacher as Record<string, unknown> | null;
  return {
    id: row.id as string,
    teacher_id: row.teacher_id as string,
    class_name: row.class_name as string,
    class_date: row.class_date as string,
    duration_hours: Number(row.duration_hours),
    class_status: row.class_status as ClassWithTeacher["class_status"],
    created_at: row.created_at as string,
    teacher: teacher
      ? {
          id: teacher.id as string,
          full_name: teacher.full_name as string,
          subject: teacher.subject as string,
        }
      : null,
  };
}

export async function getClasses(): Promise<ClassWithTeacher[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("*, teacher:teachers(id, full_name, subject)")
    .order("class_date", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapClass);
}
