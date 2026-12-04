export type TransactionType = "income" | "expense" | "transfer";

export interface TransactionRecord {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  transaction_date: string;
  description: string | null;
  account_id: string | null;
  to_account_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  transaction_date: string;
  description?: string;
  account_id?: string | null;
  to_account_id?: string | null;
}

export type UpdateTransactionInput = CreateTransactionInput;
