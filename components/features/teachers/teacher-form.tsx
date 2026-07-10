"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { teacherSchema, type TeacherInput } from "@/lib/validations/teacher";
import { createTeacherAction, updateTeacherAction } from "@/app/(dashboard)/teachers/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError, Select } from "@/components/ui/input";
import type { Teacher } from "@/types/database";

export function TeacherForm({
  teacher,
  onSuccess,
}: {
  teacher?: Teacher;
  onSuccess: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof teacherSchema>, unknown, TeacherInput>({
    resolver: zodResolver(teacherSchema),
    defaultValues: teacher
      ? {
          full_name: teacher.full_name,
          email: teacher.email,
          subject: teacher.subject,
          hourly_rate: teacher.hourly_rate,
          rate_type: teacher.rate_type,
        }
      : {
          full_name: "",
          email: "",
          subject: "",
          hourly_rate: undefined,
          rate_type: "per_hour",
        },
  });

  const onSubmit = (data: TeacherInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = teacher
        ? await updateTeacherAction(teacher.id, data)
        : await createTeacherAction(data);

      if (result.error) {
        setServerError(result.error);
        return;
      }
      if (result.success) onSuccess();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="full_name">Full Name</Label>
        <Input id="full_name" placeholder="Jane Doe" {...register("full_name")} />
        <FieldError>{errors.full_name?.message}</FieldError>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="jane.doe@coralacademy.com"
          {...register("email")}
        />
        <FieldError>{errors.email?.message}</FieldError>
      </div>

      <div>
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" placeholder="Mathematics" {...register("subject")} />
        <FieldError>{errors.subject?.message}</FieldError>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="hourly_rate">Rate (USD)</Label>
          <Input
            id="hourly_rate"
            type="number"
            step="0.01"
            min="0"
            placeholder="35.00"
            {...register("hourly_rate")}
          />
          <FieldError>{errors.hourly_rate?.message}</FieldError>
        </div>

        <div>
          <Label htmlFor="rate_type">Rate Type</Label>
          <Select id="rate_type" {...register("rate_type")}>
            <option value="per_hour">Per Hour</option>
            <option value="per_class">Per Class</option>
          </Select>
          <FieldError>{errors.rate_type?.message}</FieldError>
        </div>
      </div>

      {serverError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" isLoading={isPending}>
          {teacher ? "Save Changes" : "Add Teacher"}
        </Button>
      </div>
    </form>
  );
}
