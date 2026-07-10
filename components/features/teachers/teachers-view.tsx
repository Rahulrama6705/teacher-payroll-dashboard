"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/state";
import { TeacherForm } from "@/components/features/teachers/teacher-form";
import { formatCurrency } from "@/utils/format";
import type { Teacher } from "@/types/database";

type DialogState = { mode: "add" } | { mode: "edit"; teacher: Teacher } | null;

export function TeachersView({ teachers }: { teachers: Teacher[] }) {
  const router = useRouter();
  const [dialogState, setDialogState] = useState<DialogState>(null);

  const closeDialog = () => setDialogState(null);
  const handleSuccess = () => {
    closeDialog();
    router.refresh();
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Teachers</h1>
          <p className="mt-1 text-sm text-slate-500">
            {teachers.length} teacher{teachers.length === 1 ? "" : "s"} on staff
          </p>
        </div>
        <Button onClick={() => setDialogState({ mode: "add" })}>
          <Plus className="h-4 w-4" />
          Add Teacher
        </Button>
      </div>

      <Card className="mt-6">
        {teachers.length === 0 ? (
          <EmptyState
            title="No teachers yet"
            description="Add your first teacher to get started."
            action={
              <Button className="mt-2" onClick={() => setDialogState({ mode: "add" })}>
                <Plus className="h-4 w-4" />
                Add Teacher
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Subject</TableHeaderCell>
                <TableHeaderCell>Rate</TableHeaderCell>
                <TableHeaderCell>Rate Type</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {teachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium text-slate-900">
                    {teacher.full_name}
                  </TableCell>
                  <TableCell>{teacher.email}</TableCell>
                  <TableCell>{teacher.subject}</TableCell>
                  <TableCell>
                    {formatCurrency(teacher.hourly_rate)}
                    <span className="text-slate-400">
                      {teacher.rate_type === "per_hour" ? "/hr" : "/class"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={teacher.rate_type === "per_hour" ? "info" : "neutral"}>
                      {teacher.rate_type === "per_hour" ? "Per Hour" : "Per Class"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={() => setDialogState({ mode: "edit", teacher })}
                      className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog
        open={dialogState !== null}
        onClose={closeDialog}
        title={dialogState?.mode === "edit" ? "Edit Teacher" : "Add Teacher"}
      >
        <TeacherForm
          teacher={dialogState?.mode === "edit" ? dialogState.teacher : undefined}
          onSuccess={handleSuccess}
        />
      </Dialog>
    </div>
  );
}
