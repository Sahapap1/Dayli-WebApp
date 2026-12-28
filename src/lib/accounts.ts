import { supabase } from "./supabase";
import type {
  AccountRecord,
  AccountType,
  AccountWithBalance,
  CreateAccountInput,
  UpdateAccountInput,
} from "../types/account";
import type { TransactionRecord } from "../types/transaction";

export const ACCOUNT_TYPE_ORDER: AccountType[] = [
  "cash",
  "bank",
  "stock",
  "fund",
];

export const ACCOUNT_TYPE_META: Record<
  AccountType,
  {
    label: string;
    englishLabel: string;
    description: string;
    badgeClass: string;
  }
> = {
  cash: {
    label: "เงินสด",
    englishLabel: "Cash",
    description: "เงินสดในกระเป๋าหรือเงินสำรองติดตัว",
    badgeClass: "bg-emerald-500/15 text-emerald-700",
  },
  bank: {
    label: "บัญชีธนาคาร",
    englishLabel: "Bank",
    description: "บัญชีออมทรัพย์ กระแสรายวัน หรือเงินฝากประจำ",
    badgeClass: "bg-blue-500/15 text-blue-600",
  },
  stock: {
    label: "หุ้น",
    englishLabel: "Stock",
    description: "พอร์ตลงทุนหุ้นไทย หุ้นต่างประเทศ",
    badgeClass: "bg-purple-500/15 text-purple-700",
  },
  fund: {
    label: "กองทุน",
    englishLabel: "Fund",
    description: "กองทุนรวม SSF, RMF, ThaiESG",
    badgeClass: "bg-amber-500/15 text-amber-700",
  },
};

export const POPULAR_BANKS = [
  "KBank (กสิกรไทย)",
  "SCB (ไทยพาณิชย์)",
  "BBL (กรุงเทพ)",
  "KTB (กรุงไทย)",
  "BAY (กรุงศรี)",
  "TTB (ทีทีบี)",
  "GSB (ออมสิน)",
] as const;

export function mapAccountError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  if (
    code === "42P01" ||
    code === "PGRST205" ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  ) {
    return "ยังไม่พบตาราง accounts ใน Supabase กรุณารันไฟล์ supabase/accounts_migration.sql ใน SQL Editor ก่อนใช้งาน";
  }
  if (lower.includes("row-level security")) {
    return "ไม่มีสิทธิ์เข้าถึงบัญชีนี้ กรุณาตรวจสอบ RLS Policy หรือเข้าสู่ระบบใหม่อีกครั้ง";
  }
  return message;
}

export async function fetchAccounts(): Promise<AccountRecord[]> {
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(mapAccountError(error.message, error.code));
  }

  return (data ?? []).map((row) => ({
    ...row,
    initial_balance: Number(row.initial_balance),
  })) as AccountRecord[];
}

export async function createAccount(
  input: CreateAccountInput,
): Promise<AccountRecord> {
  const trimmedName = input.name.trim();
  const trimmedInstitution = input.institution?.trim();

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      name: trimmedName,
      account_type: input.account_type,
      institution: trimmedInstitution || null,
      initial_balance: input.initial_balance,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(mapAccountError(error.message, error.code));
  }

  return {
    ...data,
    initial_balance: Number(data.initial_balance),
  } as AccountRecord;
}

export async function createAccountsBatch(
  inputs: CreateAccountInput[],
): Promise<AccountRecord[]> {
  if (inputs.length === 0) return [];

  const payload = inputs.map((input) => ({
    name: input.name.trim(),
    account_type: input.account_type,
    institution: input.institution?.trim() || null,
    initial_balance: input.initial_balance,
  }));

  const { data, error } = await supabase
    .from("accounts")
    .insert(payload)
    .select("*");

  if (error) {
    throw new Error(mapAccountError(error.message, error.code));
  }

  return (data ?? []).map((row) => ({
    ...row,
    initial_balance: Number(row.initial_balance),
  })) as AccountRecord[];
}

export async function updateAccount(
  id: string,
  input: UpdateAccountInput,
): Promise<AccountRecord> {
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.account_type !== undefined) patch.account_type = input.account_type;
  if (input.institution !== undefined) {
    patch.institution = input.institution?.trim() || null;
  }
  if (input.initial_balance !== undefined) {
    patch.initial_balance = input.initial_balance;
  }

  const { data, error } = await supabase
    .from("accounts")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(mapAccountError(error.message, error.code));
  }

  return {
    ...data,
    initial_balance: Number(data.initial_balance),
  } as AccountRecord;
}

export async function deleteAccount(id: string): Promise<void> {
  const { error } = await supabase.from("accounts").delete().eq("id", id);

  if (error) {
    throw new Error(mapAccountError(error.message, error.code));
  }
}

export function computeAccountsWithBalances(
  accounts: AccountRecord[],
  transactions: TransactionRecord[],
): AccountWithBalance[] {
  const inTotals = new Map<string, number>();
  const outTotals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === "income" && tx.account_id) {
      inTotals.set(
        tx.account_id,
        (inTotals.get(tx.account_id) ?? 0) + tx.amount,
      );
    } else if (tx.type === "expense" && tx.account_id) {
      outTotals.set(
        tx.account_id,
        (outTotals.get(tx.account_id) ?? 0) + tx.amount,
      );
    } else if (tx.type === "transfer") {
      if (tx.account_id) {
        outTotals.set(
          tx.account_id,
          (outTotals.get(tx.account_id) ?? 0) + tx.amount,
        );
      }
      if (tx.to_account_id) {
        inTotals.set(
          tx.to_account_id,
          (inTotals.get(tx.to_account_id) ?? 0) + tx.amount,
        );
      }
    }
  }

  return accounts.map((acc) => {
    const totalIn = Math.round((inTotals.get(acc.id) ?? 0) * 100) / 100;
    const totalOut = Math.round((outTotals.get(acc.id) ?? 0) * 100) / 100;
    const currentBalance =
      Math.round((acc.initial_balance + totalIn - totalOut) * 100) / 100;

    return {
      ...acc,
      total_in: totalIn,
      total_out: totalOut,
      current_balance: currentBalance,
    };
  });
}
