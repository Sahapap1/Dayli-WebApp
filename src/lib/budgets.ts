import { toThaiError } from "./errors";
import { supabase } from "./supabase";
import type { DailyBudgetRecord } from "../types/budget";

function mapBudgetError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  if (
    code === "42P01" ||
    code === "PGRST205" ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  ) {
    return "ยังไม่พบตาราง daily_budgets ใน Supabase กรุณานำคำสั่ง SQL ของ daily_budgets ไปรันใน SQL Editor ก่อนใช้งาน";
  }
  if (lower.includes("row-level security")) {
    return "ไม่มีสิทธิ์เข้าถึงข้อมูลแผนงบประมาณ กรุณาตรวจสอบ RLS Policy หรือเข้าสู่ระบบใหม่อีกครั้ง";
  }
  return toThaiError(message);
}

export function getMonthRange(year: number, monthIndex: number): {
  startDate: string;
  endDate: string;
  daysInMonth: number;
} {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const monthStr = String(monthIndex + 1).padStart(2, "0");
  return {
    startDate: `${year}-${monthStr}-01`,
    endDate: `${year}-${monthStr}-${String(daysInMonth).padStart(2, "0")}`,
    daysInMonth,
  };
}

export async function fetchMonthlyBudgets(
  year: number,
  monthIndex: number,
  category: string,
): Promise<DailyBudgetRecord[]> {
  const { startDate, endDate } = getMonthRange(year, monthIndex);

  const { data, error } = await supabase
    .from("daily_budgets")
    .select("*")
    .eq("category", category)
    .gte("budget_date", startDate)
    .lte("budget_date", endDate)
    .order("budget_date", { ascending: true });

  if (error) {
    throw new Error(mapBudgetError(error.message, error.code));
  }

  return (data ?? []).map((row) => ({
    ...row,
    amount: Number(row.amount),
  })) as DailyBudgetRecord[];
}

export async function upsertDailyBudgets(
  userId: string,
  entries: Array<{ budget_date: string; category: string; amount: number }>,
): Promise<void> {
  if (entries.length === 0) return;

  const payload = entries.map((entry) => ({
    user_id: userId,
    budget_date: entry.budget_date,
    category: entry.category,
    amount: entry.amount,
  }));

  const { error } = await supabase.from("daily_budgets").upsert(payload, {
    onConflict: "user_id,budget_date,category",
  });

  if (error) {
    throw new Error(mapBudgetError(error.message, error.code));
  }
}

export async function deleteMonthlyBudgets(
  year: number,
  monthIndex: number,
  category: string,
): Promise<void> {
  const { startDate, endDate } = getMonthRange(year, monthIndex);

  const { error } = await supabase
    .from("daily_budgets")
    .delete()
    .eq("category", category)
    .gte("budget_date", startDate)
    .lte("budget_date", endDate);

  if (error) {
    throw new Error(mapBudgetError(error.message, error.code));
  }
}
