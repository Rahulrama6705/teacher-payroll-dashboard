"use server";

import { revalidatePath } from "next/cache";
import { teacherSchema } from "@/lib/validations/teacher";
import { createTeacher, updateTeacher } from "@/services/teachers";

export interface TeacherActionState {
  error?: string;
  fieldErrors?: Partial<
    Record<"full_name" | "email" | "subject" | "hourly_rate" | "rate_type", string>
  >;
  success?: boolean;
}

function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: TeacherActionState["fieldErrors"] = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof NonNullable<TeacherActionState["fieldErrors"]>;
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function mapDbError(err: unknown): string {
  if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "23505") {
    return "A teacher with this email already exists.";
  }
  return "Something went wrong. Please try again.";
}

export async function createTeacherAction(input: unknown): Promise<TeacherActionState> {
  const parsed = teacherSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error.issues) };

  try {
    await createTeacher(parsed.data);
  } catch (err) {
    return { error: mapDbError(err) };
  }

  revalidatePath("/teachers");
  return { success: true };
}

export async function updateTeacherAction(
  id: string,
  input: unknown
): Promise<TeacherActionState> {
  const parsed = teacherSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error.issues) };

  try {
    await updateTeacher(id, parsed.data);
  } catch (err) {
    return { error: mapDbError(err) };
  }

  revalidatePath("/teachers");
  return { success: true };
}
