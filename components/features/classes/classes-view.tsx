"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/state";
import { formatDate, formatHours } from "@/utils/format";
import type { ClassStatus, ClassWithTeacher } from "@/types/database";

type SortKey = "class_date" | "teacher" | "duration_hours" | "class_name";
type SortDirection = "asc" | "desc";

const STATUS_VARIANT: Record<ClassStatus, "success" | "info" | "danger"> = {
  completed: "success",
  scheduled: "info",
  cancelled: "danger",
};

const STATUS_LABEL: Record<ClassStatus, string> = {
  completed: "Completed",
  scheduled: "Scheduled",
  cancelled: "Cancelled",
};

function SortButton({
  label,
  sortKeyValue,
  activeSortKey,
  sortDirection,
  onToggle,
}: {
  label: string;
  sortKeyValue: SortKey;
  activeSortKey: SortKey;
  sortDirection: SortDirection;
  onToggle: (key: SortKey) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(sortKeyValue)}
      className="inline-flex items-center gap-1 hover:text-slate-700"
    >
      {label}
      {activeSortKey === sortKeyValue &&
        (sortDirection === "asc" ? (
          <ArrowUp className="h-3 w-3" />
        ) : (
          <ArrowDown className="h-3 w-3" />
        ))}
    </button>
  );
}

export function ClassesView({
  classes,
  teachers,
}: {
  classes: ClassWithTeacher[];
  teachers: { id: string; full_name: string }[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClassStatus | "all">("all");
  const [teacherFilter, setTeacherFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("class_date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = classes.filter((cls) => {
      if (statusFilter !== "all" && cls.class_status !== statusFilter) return false;
      if (teacherFilter !== "all" && cls.teacher_id !== teacherFilter) return false;
      if (!query) return true;
      return (
        cls.class_name.toLowerCase().includes(query) ||
        (cls.teacher?.full_name.toLowerCase().includes(query) ?? false)
      );
    });

    const dir = sortDirection === "asc" ? 1 : -1;
    result.sort((a, b) => {
      switch (sortKey) {
        case "teacher":
          return (a.teacher?.full_name ?? "").localeCompare(b.teacher?.full_name ?? "") * dir;
        case "duration_hours":
          return (a.duration_hours - b.duration_hours) * dir;
        case "class_name":
          return a.class_name.localeCompare(b.class_name) * dir;
        case "class_date":
        default:
          return (a.class_date.localeCompare(b.class_date)) * dir;
      }
    });

    return result;
  }, [classes, search, statusFilter, teacherFilter, sortKey, sortDirection]);

  return (
    <div>
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Classes</h1>
        <p className="mt-1 text-sm text-slate-500">
          {filtered.length} of {classes.length} class{classes.length === 1 ? "" : "es"}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by class or teacher name..."
            className="pl-9"
          />
        </div>
        <Select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="sm:w-56"
        >
          <option value="all">All Teachers</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.full_name}
            </option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ClassStatus | "all")}
          className="sm:w-44"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="scheduled">Scheduled</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </div>

      <Card className="mt-4">
        {filtered.length === 0 ? (
          <EmptyState
            title="No classes found"
            description="Try adjusting your search or filters."
          />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>
                  <SortButton
                    label="Teacher"
                    sortKeyValue="teacher"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onToggle={toggleSort}
                  />
                </TableHeaderCell>
                <TableHeaderCell>
                  <SortButton
                    label="Class Name"
                    sortKeyValue="class_name"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onToggle={toggleSort}
                  />
                </TableHeaderCell>
                <TableHeaderCell>
                  <SortButton
                    label="Date"
                    sortKeyValue="class_date"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onToggle={toggleSort}
                  />
                </TableHeaderCell>
                <TableHeaderCell>
                  <SortButton
                    label="Duration"
                    sortKeyValue="duration_hours"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onToggle={toggleSort}
                  />
                </TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((cls) => (
                <TableRow key={cls.id}>
                  <TableCell className="font-medium text-slate-900">
                    {cls.teacher?.full_name ?? "—"}
                  </TableCell>
                  <TableCell>{cls.class_name}</TableCell>
                  <TableCell>{formatDate(cls.class_date)}</TableCell>
                  <TableCell>{formatHours(cls.duration_hours)}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[cls.class_status]}>
                      {STATUS_LABEL[cls.class_status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
