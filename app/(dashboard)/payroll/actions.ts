"use server";

import { revalidatePath } from "next/cache";
import { markPayrollPaid } from "@/services/payroll";

export interface MarkPaidState {
  error?: string;
}

export async function markPayrollPaidAction(payrollId: string): Promise<MarkPaidState> {
  try {
    await markPayrollPaid(payrollId);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Something went wrong." };
  }

  revalidatePath("/payroll");
  return {};
}
