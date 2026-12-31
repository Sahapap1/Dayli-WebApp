import { toThaiError } from "./errors";
import { supabase } from "./supabase";
import type {
  AccountGroup,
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
  "wallet",
  "stock",
  "fund",
];

export const ACCOUNT_TYPE_META: Record<
  AccountType,
  {
    label: string;
    description: string;
    badgeClass: string;
  }
> = {
  cash: {
    label: "เงินสด",
    description: "เงินสดในกระเป๋าหรือเงินสำรองติดตัว",
    badgeClass: "bg-emerald-500/15 text-emerald-700",
  },
  bank: {
    label: "บัญชีธนาคาร",
    description: "บัญชีออมทรัพย์ กระแสรายวัน หรือเงินฝากประจำ",
    badgeClass: "bg-blue-500/15 text-blue-600",
  },
  wallet: {
    label: "วอลเล็ต",
    description: "กระเป๋าเงินอิเล็กทรอนิกส์ เช่น TrueMoney",
    badgeClass: "bg-orange-500/15 text-orange-700",
  },
  stock: {
    label: "หุ้น",
    description: "พอร์ตลงทุนหุ้นไทย หุ้นต่างประเทศ",
    badgeClass: "bg-purple-500/15 text-purple-700",
  },
  fund: {
    label: "กองทุน",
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
  "MAKE by KBank",
] as const;

/** Quick choices in the account form; other names can still be typed. */
export const INSTITUTION_CHOICES: Record<AccountType, readonly string[]> = {
  cash: [],
  bank: POPULAR_BANKS,
  wallet: ["TrueMoney (ทรูมันนี่)"],
  stock: ["Dime"],
  fund: ["Dime"],
};

export function mapAccountError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("accounts_parent_fkey")) {
    return "บัญชีนี้ยังมี pocket อยู่ กรุณาลบ pocket ให้หมดก่อน";
  }
  if (lower.includes("parent_id")) {
    return "ฐานข้อมูลยังไม่รองรับ pocket กรุณารันไฟล์ supabase/account_pockets.sql ใน SQL Editor ก่อนใช้งาน";
  }
  if (
    code === "42P01" ||
    code === "PGRST205" ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  ) {
    return "ยังไม่พบตาราง accounts ใน Supabase กรุณารันไฟล์ supabase/accounts_migration.sql ใน SQL Editor ก่อนใช้งาน";
  }
  if (lower.includes("accounts_account_type_check")) {
    return "ฐานข้อมูลยังไม่รองรับบัญชีประเภทวอลเล็ต กรุณารันไฟล์ supabase/wallet_account_type.sql ใน SQL Editor ก่อนใช้งาน";
  }
  if (lower.includes("row-level security")) {
    return "ไม่มีสิทธิ์เข้าถึงบัญชีนี้ กรุณาตรวจสอบ RLS Policy หรือเข้าสู่ระบบใหม่อีกครั้ง";
  }
  return toThaiError(message);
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
      ...(input.parent_id ? { parent_id: input.parent_id } : {}),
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

  const byId = new Map(accounts.map((acc) => [acc.id, acc]));
  const pocketsByParent = new Map<string, AccountRecord[]>();
  const topLevel: AccountRecord[] = [];
  for (const acc of accounts) {
    if (acc.parent_id && byId.has(acc.parent_id)) {
      const siblings = pocketsByParent.get(acc.parent_id) ?? [];
      siblings.push(acc);
      pocketsByParent.set(acc.parent_id, siblings);
    } else {
      topLevel.push(acc);
    }
  }

  // Each account is followed by its pockets.
  const ordered = topLevel.flatMap((acc) => [
    acc,
    ...(pocketsByParent.get(acc.id) ?? []),
  ]);

  return ordered.map((acc) => {
    const parent = acc.parent_id ? byId.get(acc.parent_id) : undefined;
    const totalIn = Math.round((inTotals.get(acc.id) ?? 0) * 100) / 100;
    const totalOut = Math.round((outTotals.get(acc.id) ?? 0) * 100) / 100;
    const currentBalance =
      Math.round((acc.initial_balance + totalIn - totalOut) * 100) / 100;

    return {
      ...acc,
      // A pocket follows its account if that one's type or bank is edited.
      account_type: parent?.account_type ?? acc.account_type,
      institution: parent ? parent.institution : acc.institution,
      parent_name: parent?.name,
      pocket_count: pocketsByParent.get(acc.id)?.length ?? 0,
      total_in: totalIn,
      total_out: totalOut,
      current_balance: currentBalance,
    };
  });
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Folds pockets into their account, so each account appears once. */
export function groupAccountsWithPockets(
  accounts: AccountWithBalance[],
  transactions: TransactionRecord[],
): AccountGroup[] {
  const groupIdOf = new Map(
    accounts.map((acc) => [
      acc.id,
      acc.parent_name !== undefined && acc.parent_id ? acc.parent_id : acc.id,
    ]),
  );

  const internalMoves = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== "transfer" || !tx.account_id || !tx.to_account_id) continue;
    const groupId = groupIdOf.get(tx.account_id);
    if (groupId && groupId === groupIdOf.get(tx.to_account_id)) {
      internalMoves.set(groupId, (internalMoves.get(groupId) ?? 0) + tx.amount);
    }
  }

  return accounts
    .filter((acc) => groupIdOf.get(acc.id) === acc.id)
    .map((account) => {
      const pockets = accounts.filter(
        (acc) => acc.id !== account.id && groupIdOf.get(acc.id) === account.id,
      );
      const members = [account, ...pockets];
      const internal = internalMoves.get(account.id) ?? 0;
      const sum = (pick: (acc: AccountWithBalance) => number) =>
        members.reduce((total, acc) => total + pick(acc), 0);

      return {
        account,
        pockets,
        balance: roundMoney(sum((acc) => acc.current_balance)),
        total_in: roundMoney(sum((acc) => acc.total_in) - internal),
        total_out: roundMoney(sum((acc) => acc.total_out) - internal),
      };
    });
}

/** Names for transaction lists; a pocket reads "account / pocket". */
export function getAccountDisplayNames(
  accounts: AccountRecord[],
): Map<string, string> {
  const names = new Map(accounts.map((acc) => [acc.id, acc.name]));
  return new Map(
    accounts.map((acc) => {
      const parentName = acc.parent_id ? names.get(acc.parent_id) : undefined;
      return [acc.id, parentName ? `${parentName} / ${acc.name}` : acc.name];
    }),
  );
}
