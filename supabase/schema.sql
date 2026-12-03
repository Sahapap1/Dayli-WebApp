-- Run this script in Supabase Dashboard -> SQL Editor

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null,
  transaction_date date not null default current_date,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, transaction_date desc);

create index if not exists idx_transactions_user_type
  on public.transactions (user_id, type);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at
  before update on public.transactions
  for each row
  execute function public.handle_updated_at();

alter table public.transactions enable row level security;

drop policy if exists "Users can view their own transactions" on public.transactions;
create policy "Users can view their own transactions"
  on public.transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own transactions" on public.transactions;
create policy "Users can insert their own transactions"
  on public.transactions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own transactions" on public.transactions;
create policy "Users can update their own transactions"
  on public.transactions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own transactions" on public.transactions;
create policy "Users can delete their own transactions"
  on public.transactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace view public.transaction_summary
with (security_invoker = true) as
select
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::numeric(12, 2) as total_income,
  coalesce(sum(case when type = 'expense' then amount else 0 end), 0)::numeric(12, 2) as total_expense,
  coalesce(
    sum(case when type = 'income' then amount else -amount end),
    0
  )::numeric(12, 2) as balance
from public.transactions;

create or replace view public.monthly_transaction_summary
with (security_invoker = true) as
select
  date_trunc('month', transaction_date)::date as month_start,
  to_char(date_trunc('month', transaction_date), 'Mon') as month_label,
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::numeric(12, 2) as total_income,
  coalesce(sum(case when type = 'expense' then amount else 0 end), 0)::numeric(12, 2) as total_expense
from public.transactions
group by date_trunc('month', transaction_date)
order by month_start asc;

create or replace view public.expense_by_category
with (security_invoker = true) as
select
  category,
  coalesce(sum(amount), 0)::numeric(12, 2) as total_amount
from public.transactions
where type = 'expense'
group by category
order by total_amount desc;

-- 5) ตารางแผนงบประมาณรายวันสำหรับหน้าปฏิทิน
create table if not exists public.daily_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  budget_date date not null,
  category text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, budget_date, category)
);

create index if not exists idx_daily_budgets_user_cat_date
  on public.daily_budgets (user_id, category, budget_date);

drop trigger if exists set_daily_budgets_updated_at on public.daily_budgets;
create trigger set_daily_budgets_updated_at
  before update on public.daily_budgets
  for each row
  execute function public.handle_updated_at();

alter table public.daily_budgets enable row level security;

drop policy if exists "Users can view their own daily budgets" on public.daily_budgets;
create policy "Users can view their own daily budgets"
  on public.daily_budgets
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own daily budgets" on public.daily_budgets;
create policy "Users can insert their own daily budgets"
  on public.daily_budgets
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own daily budgets" on public.daily_budgets;
create policy "Users can update their own daily budgets"
  on public.daily_budgets
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own daily budgets" on public.daily_budgets;
create policy "Users can delete their own daily budgets"
  on public.daily_budgets
  for delete
  to authenticated
  using (auth.uid() = user_id);
