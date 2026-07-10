import { z } from "zod";

export const teacherSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  subject: z.string().trim().min(2, "Subject is required").max(80),
  hourly_rate: z.coerce
    .number({ error: "Enter a valid rate" })
    .positive("Rate must be greater than $0")
    .max(1000, "Rate seems too high — double check this value"),
  rate_type: z.enum(["per_hour", "per_class"], { error: "Select a rate type" }),
});

export type TeacherInput = z.infer<typeof teacherSchema>;
