import { toThaiError } from "./errors";
import { supabase } from "./supabase";
import type {
  CreateTransactionInput,
  TransactionRecord,
  TransactionType,
  UpdateTransactionInput,
} from "../types/transaction";

export const TRANSACTION_CATEGORIES = {
  income: ["Salary", "Business", "Investment", "Gift", "Other"],
  expense: [
    "Food",
    "Transportation",
    "Shopping",
    "Bills",
    "Entertainment",
    "Health",
    "Other",
  ],
  transfer: ["Internal Transfer", "Investment Top-up", "Cash Withdrawal", "Other"],
} as const;

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "รายรับ",
  expense: "รายจ่าย",
  transfer: "โอนเงิน",
};

// Categories are stored in English; these are for display only.
const CATEGORY_LABELS: Record<string, string> = {
  Salary: "เงินเดือน",
  Business: "ธุรกิจ",
  Investment: "การลงทุน",
  Gift: "ของขวัญ",
  Food: "ค่าอาหาร",
  Transportation: "ค่าเดินทาง",
  Shopping: "ช้อปปิ้ง",
  Bills: "บิล/ค่าใช้จ่าย",
  Entertainment: "บันเทิง",
  Health: "สุขภาพ",
  "Internal Transfer": "โอนระหว่างบัญชี",
  "Investment Top-up": "เติมเงินลงทุน",
  "Cash Withdrawal": "ถอนเงินสด",
  Transfer: "โอนเงิน",
  Other: "อื่นๆ",
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatCurrency(amount: number): string {
  return `฿${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTransactionDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("th-TH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function mapTransactionError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  if (
    code === "42P01" ||
    code === "PGRST205" ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  ) {
    return "ยังไม่พบตาราง transactions ใน Supabase กรุณานำไฟล์ supabase/schema.sql ไปรันใน SQL Editor ก่อนใช้งาน";
  }
  if (
    code === "42703" ||
    code === "PGRST204" ||
    lower.includes("account_id") ||
    lower.includes("to_account_id")
  ) {
    return "ยังไม่พบคอลัมน์ account_id / to_account_id ในตาราง transactions กรุณารันไฟล์ supabase/accounts_migration.sql ใน SQL Editor ก่อนใช้งาน";
  }
  if (lower.includes("row-level security")) {
    return "ไม่มีสิทธิ์เข้าถึงข้อมูลนี้ กรุณาตรวจสอบ RLS Policy หรือเข้าสู่ระบบใหม่อีกครั้ง";
  }
  return toThaiError(message);
}

export async function fetchTransactions(): Promise<TransactionRecord[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(mapTransactionError(error.message, error.code));
  }

  return (data ?? []).map((row) => ({
    ...row,
    amount: Number(row.amount),
  })) as TransactionRecord[];
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<TransactionRecord> {
  const trimmedDescription = input.description?.trim();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      type: input.type,
      amount: input.amount,
      category: input.category,
      transaction_date: input.transaction_date,
      description: trimmedDescription || null,
      account_id: input.account_id ?? null,
      to_account_id: input.to_account_id ?? null,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(mapTransactionError(error.message, error.code));
  }

  return {
    ...data,
    amount: Number(data.amount),
  } as TransactionRecord;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);

  if (error) {
    throw new Error(mapTransactionError(error.message, error.code));
  }
}

export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
): Promise<TransactionRecord> {
  const trimmedDescription = input.description?.trim();
  const { data, error } = await supabase
    .from("transactions")
    .update({
      type: input.type,
      amount: input.amount,
      category: input.category,
      transaction_date: input.transaction_date,
      description: trimmedDescription || null,
      account_id: input.account_id ?? null,
      to_account_id: input.to_account_id ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(mapTransactionError(error.message, error.code));
  }

  return {
    ...data,
    amount: Number(data.amount),
  } as TransactionRecord;
}