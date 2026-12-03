export interface DailyBudgetRecord {
  id?: string;
  user_id?: string;
  budget_date: string;
  category: string;
  amount: number;
}
