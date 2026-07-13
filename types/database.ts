// Hand-maintained mirror of the Supabase schema defined in supabase/sql/01_schema.sql.
// Regenerate with `supabase gen types typescript` once the project is linked, if desired.
//
// IMPORTANT: these must be `type` aliases, not `interface`s. supabase-js's generic
// resolution for insert()/update() breaks when the Row/Insert/Update shapes are
// separately-declared interfaces instead of type aliases (a TS structural-typing
// quirk with this library's deeply recursive conditional types) — verified against
// the actual installed @supabase/supabase-js version during development.

export type RateType = "per_hour" | "per_class";
export type ClassStatus = "scheduled" | "completed" | "cancelled";
export type PayoutStatus = "pending" | "paid";

export type Teacher = {
  id: string;
  full_name: string;
  email: string;
  subject: string;
  hourly_rate: number;
  rate_type: RateType;
  created_at: string;
};

export type TeacherInsert = {
  full_name: string;
  email: string;
  subject: string;
  hourly_rate: number;
  rate_type: RateType;
};

export type TeacherUpdate = Partial<TeacherInsert>;

export type Class = {
  id: string;
  teacher_id: string;
  class_name: string;
  class_date: string;
  duration_hours: number;
  class_status: ClassStatus;
  created_at: string;
};

export type ClassWithTeacher = Class & {
  teacher: Pick<Teacher, "id" | "full_name" | "subject"> | null;
};

export type Payroll = {
  id: string;
  teacher_id: string;
  payroll_period: string; // e.g. "2026-06"
  total_classes: number;
  total_hours: number;
  hourly_rate: number;
  total_amount: number;
  payout_status: PayoutStatus;
  paid_at: string | null;
  created_at: string;
};

export type PayrollWithTeacher = Payroll & {
  teacher: Pick<Teacher, "id" | "full_name" | "subject" | "rate_type"> | null;
};

// Shape returned by the calculate_payroll RPC function.
export type CalculatePayrollResult = {
  teacher_id: string;
  teacher_name: string;
  subject: string;
  rate_type: RateType;
  payroll_period: string;
  total_classes: number;
  total_hours: number;
  hourly_rate: number;
  total_amount: number;
  payout_status: PayoutStatus;
  paid_at: string | null;
  payroll_id: string | null;
};

// Shape returned by the calculate_weekly_payroll RPC function.
export type WeeklyPayrollResult = {
  teacher_id: string;
  teacher_name: string;
  teacher_email: string;
  subject: string;
  rate_type: RateType;
  hourly_rate: number;
  total_classes: number;
  total_hours: number;
  total_amount: number;
};

export type PayrollEmailStatus = "sent" | "failed";

export type PayrollEmailLog = {
  id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_email: string;
  week_start: string;
  week_end: string;
  amount: number;
  status: PayrollEmailStatus;
  resend_message_id: string | null;
  sent_at: string | null;
  error_message: string | null;
  cron_run_id: string;
  created_at: string;
};

export type PayrollEmailLogInsert = Omit<PayrollEmailLog, "id" | "created_at">;

export type Database = {
  // Required by supabase-js to correctly resolve overloads like insert()/update()
  // against the installed PostgREST version — must match the project's actual version.
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      teachers: {
        Row: Teacher;
        Insert: TeacherInsert;
        Update: TeacherUpdate;
        Relationships: [];
      };
      classes: {
        Row: Class;
        Insert: Omit<Class, "id" | "created_at">;
        Update: Partial<Omit<Class, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
        ];
      };
      payroll: {
        Row: Payroll;
        Insert: Omit<Payroll, "id" | "created_at">;
        Update: Partial<Omit<Payroll, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "payroll_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
        ];
      };
      payroll_email_logs: {
        Row: PayrollEmailLog;
        Insert: PayrollEmailLogInsert;
        Update: Partial<PayrollEmailLogInsert>;
        Relationships: [
          {
            foreignKeyName: "payroll_email_logs_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      calculate_payroll: {
        Args: { p_period: string };
        Returns: CalculatePayrollResult[];
      };
      mark_payroll_paid: {
        Args: { p_payroll_id: string };
        Returns: Payroll;
      };
      calculate_weekly_payroll: {
        Args: { p_week_start: string; p_week_end: string };
        Returns: WeeklyPayrollResult[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
