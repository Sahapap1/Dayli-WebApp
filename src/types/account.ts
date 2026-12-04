export type AccountType = "cash" | "bank" | "stock" | "fund";

export interface AccountRecord {
  id: string;
  user_id: string;
  name: string;
  account_type: AccountType;
  institution: string | null;
  initial_balance: number;
  created_at: string;
  updated_at: string;
}

export interface CreateAccountInput {
  name: string;
  account_type: AccountType;
  institution?: string;
  initial_balance: number;
}

export interface UpdateAccountInput {
  name?: string;
  account_type?: AccountType;
  institution?: string | null;
  initial_balance?: number;
}

export interface AccountWithBalance extends AccountRecord {
  current_balance: number;
  total_in: number;
  total_out: number;
}
