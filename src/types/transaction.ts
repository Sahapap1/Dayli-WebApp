export type TransactionType = "income" | "expense";

export interface TransactionRecord {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  transaction_date: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  transaction_date: string;
  description?: string;
}
