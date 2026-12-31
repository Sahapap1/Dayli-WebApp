export type AccountType = "cash" | "bank" | "wallet" | "stock" | "fund";

export interface AccountRecord {
  id: string;
  user_id: string;
  name: string;
  account_type: AccountType;
  institution: string | null;
  initial_balance: number;
  /** Set on a pocket: the account it belongs to. */
  parent_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAccountInput {
  name: string;
  account_type: AccountType;
  institution?: string;
  initial_balance: number;
  parent_id?: string;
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
  /** Set on a pocket: the name of the account it belongs to. */
  parent_name?: string;
  pocket_count: number;
}

/** An account with its pockets; the totals cover all of them together. */
export interface AccountGroup {
  account: AccountWithBalance;
  pockets: AccountWithBalance[];
  balance: number;
  /** Moves between the account's own pockets are left out. */
  total_in: number;
  total_out: number;
}
