import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Loader2,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { ACCOUNT_ICONS } from "../components/accounts/accountIcons";
import { useAccounts } from "../hooks/useAccounts";
import { useTransactions } from "../hooks/useTransactions";
import {
  ACCOUNT_TYPE_META,
  ACCOUNT_TYPE_ORDER,
  computeAccountsWithBalances,
  getAccountDisplayNames,
} from "../lib/accounts";
import { getCategoryColor, getCategoryIcon } from "../lib/categoryIcons";
import {
  TRANSACTION_TYPE_LABELS,
  formatCurrency,
  formatTransactionDate,
  getCategoryLabel,
} from "../lib/transactions";
import type { AccountType } from "../types/account";

function getMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export default function DashboardPage() {
  const { transactions, loading, errorMessage, reload } = useTransactions();
  const { accounts, reload: reloadAccounts } = useAccounts();
  const [referenceDate] = useState(() => new Date());

  const accountsWithBalances = useMemo(
    () => computeAccountsWithBalances(accounts, transactions),
    [accounts, transactions],
  );

  const accountNameMap = useMemo(
    () => getAccountDisplayNames(accounts),
    [accounts],
  );

  const accountGroupTotals = useMemo(() => {
    const totals: Record<AccountType, number> = {
      cash: 0,
      bank: 0,
      wallet: 0,
      stock: 0,
      fund: 0,
    };
    for (const acc of accountsWithBalances) {
      totals[acc.account_type] += acc.current_balance;
    }
    return totals;
  }, [accountsWithBalances]);

  const {
    totalIncome,
    totalExpense,
    totalBalance,
    currentMonthIncome,
    currentMonthExpense,
    currentMonthLabel,
    monthlyData,
    expenseCategories,
    recentTransactions,
  } = useMemo(() => {
    const now = referenceDate;
    const currentKey = getMonthKey(now);
    const currentLabel = now.toLocaleDateString("th-TH", {
      month: "long",
      year: "numeric",
    });

    let incomeSum = 0;
    let expenseSum = 0;
    let monthIncomeSum = 0;
    let monthExpenseSum = 0;

    const monthBuckets: Array<{
      key: string;
      month: string;
      income: number;
      expense: number;
    }> = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      monthBuckets.push({
        key: getMonthKey(d),
        month: d.toLocaleDateString("th-TH", { month: "short" }),
        income: 0,
        expense: 0,
      });
    }

    const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
    const categoryTotals = new Map<string, number>();

    for (const tx of transactions) {
      const txMonthKey = tx.transaction_date.slice(0, 7);
      const bucket = bucketMap.get(txMonthKey);

      if (tx.type === "income") {
        incomeSum += tx.amount;
        if (txMonthKey === currentKey) {
          monthIncomeSum += tx.amount;
        }
        if (bucket) {
          bucket.income += tx.amount;
        }
      } else if (tx.type === "expense") {
        expenseSum += tx.amount;
        if (txMonthKey === currentKey) {
          monthExpenseSum += tx.amount;
        }
        if (bucket) {
          bucket.expense += tx.amount;
        }
        categoryTotals.set(
          tx.category,
          (categoryTotals.get(tx.category) ?? 0) + tx.amount,
        );
      }
    }

    const initialSum = accounts.reduce(
      (sum, acc) => sum + acc.initial_balance,
      0,
    );

    const categories = Array.from(categoryTotals.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent:
          expenseSum > 0 ? Math.round((amount / expenseSum) * 100) : 0,
        color: getCategoryColor(name),
        icon: getCategoryIcon(name),
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      totalIncome: incomeSum,
      totalExpense: expenseSum,
      totalBalance: initialSum + incomeSum - expenseSum,
      currentMonthIncome: monthIncomeSum,
      currentMonthExpense: monthExpenseSum,
      currentMonthLabel: currentLabel,
      monthlyData: monthBuckets,
      expenseCategories: categories,
      recentTransactions: transactions.slice(0, 5),
    };
  }, [transactions, accounts, referenceDate]);

  const maxChartValue = Math.max(
    ...monthlyData.map((item) => Math.max(item.income, item.expense)),
    0,
  );

  const summaryCards = [
    {
      title: "ยอดเงินรวม",
      amount: formatCurrency(totalBalance),
      subtitle: `บันทึกแล้ว ${transactions.length} รายการ`,
      icon: Wallet,
      color: "blue" as const,
    },
    {
      title: "รายรับรวม",
      amount: formatCurrency(totalIncome),
      subtitle: `เดือนนี้ ${formatCurrency(currentMonthIncome)}`,
      icon: ArrowDownCircle,
      color: "emerald" as const,
    },
    {
      title: "รายจ่ายรวม",
      amount: formatCurrency(totalExpense),
      subtitle: `เดือนนี้ ${formatCurrency(currentMonthExpense)}`,
      icon: ArrowUpCircle,
      color: "red" as const,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 text-slate-900">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-slate-500">หน้าหลัก / ภาพรวม</p>
          <h1 className="text-2xl font-bold">ภาพรวม</h1>
          <p className="mt-1 text-sm text-slate-500">
            สรุปการเงินทั้งหมดของคุณ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-surface px-4 py-2.5 text-sm text-slate-600">
            <span>{currentMonthLabel}</span>
          </div>

          <Link
            to="/add-transaction"
            className="flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Plus size={16} />
            <span>เพิ่มรายการ</span>
          </Link>
        </div>
      </header>

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void Promise.all([reload(), reloadAccounts()])}
            className="flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-500/20"
          >
            <RefreshCw size={14} />
            <span>ลองใหม่</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-surface">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin text-blue-600" />
            <span>กำลังโหลดข้อมูลรายรับ-รายจ่าย...</span>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {summaryCards.map((item) => {
              const Icon = item.icon;

              const colors = {
                blue: "bg-blue-500/10 text-blue-600",
                emerald: "bg-emerald-500/10 text-emerald-700",
                red: "bg-red-500/10 text-red-600",
              };

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-surface p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">{item.title}</p>
                    <div className={`rounded-xl p-3 ${colors[item.color]}`}>
                      <Icon size={21} />
                    </div>
                  </div>

                  <h2 className="mt-5 text-2xl font-bold tracking-tight">
                    {item.amount}
                  </h2>

                  <p className="mt-2 text-xs text-slate-500">
                    {item.subtitle}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Accounts & Assets Strip */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold">กระเป๋าเงิน & สินทรัพย์ที่มีอยู่</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  แยกตามเงินสด บัญชีธนาคาร วอลเล็ต หุ้น และกองทุน
                </p>
              </div>
              <Link
                to="/accounts"
                className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
              >
                {accounts.length === 0 ? "ตั้งค่ายอดเริ่มต้น" : "จัดการบัญชีทั้งหมด"}
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                <span>
                  ยังไม่ได้กำหนดเงินสด บัญชีธนาคาร วอลเล็ต หุ้น หรือกองทุนเริ่มต้น
                </span>
                <Link
                  to="/accounts"
                  className="rounded-lg bg-blue-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-hover"
                >
                  ตั้งค่าเงินเริ่มต้น
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                {ACCOUNT_TYPE_ORDER.map((typeKey) => {
                  const meta = ACCOUNT_TYPE_META[typeKey];
                  const Icon = ACCOUNT_ICONS[typeKey];
                  const count = accountsWithBalances.filter(
                    (a) => a.account_type === typeKey && !a.parent_name,
                  ).length;

                  return (
                    <Link
                      key={typeKey}
                      to="/accounts"
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 transition hover:border-slate-300"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${meta.badgeClass}`}>
                          <Icon size={17} />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            {meta.label}
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {formatCurrency(accountGroupTotals[typeKey])}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-500">
                        {count} บัญชี
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Charts */}
          <section className="grid gap-6 xl:grid-cols-3">
            {/* Monthly Overview */}
            <div className="rounded-2xl border border-slate-200 bg-surface p-5 xl:col-span-2">
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-semibold">รายรับและรายจ่าย</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    ย้อนหลัง 6 เดือน
                  </p>
                </div>

                <div className="flex gap-4 text-xs">
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    {TRANSACTION_TYPE_LABELS.income}
                  </span>
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    {TRANSACTION_TYPE_LABELS.expense}
                  </span>
                </div>
              </div>

              <div className="flex h-64 items-end justify-between gap-3 border-b border-slate-200 pb-2">
                {monthlyData.map((item) => {
                  const incomeHeight =
                    maxChartValue > 0
                      ? Math.max(
                          (item.income / maxChartValue) * 100,
                          item.income > 0 ? 4 : 0,
                        )
                      : 0;
                  const expenseHeight =
                    maxChartValue > 0
                      ? Math.max(
                          (item.expense / maxChartValue) * 100,
                          item.expense > 0 ? 4 : 0,
                        )
                      : 0;

                  return (
                    <div
                      key={item.key}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-3"
                    >
                      <div className="flex h-full w-full items-end justify-center gap-1">
                        <div
                          title={`รายรับ: ${formatCurrency(item.income)}`}
                          className="w-3 rounded-t-md bg-blue-500 transition hover:bg-blue-400 sm:w-5"
                          style={{ height: `${incomeHeight}%` }}
                        />

                        <div
                          title={`รายจ่าย: ${formatCurrency(item.expense)}`}
                          className="w-3 rounded-t-md bg-red-500 transition hover:bg-red-400 sm:w-5"
                          style={{ height: `${expenseHeight}%` }}
                        />
                      </div>

                      <span className="text-xs text-slate-500">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expense Categories */}
            <div className="rounded-2xl border border-slate-200 bg-surface p-5">
              <div className="mb-6">
                <h2 className="font-semibold">รายจ่ายตามหมวดหมู่</h2>
                <p className="mt-1 text-xs text-slate-500">
                  เงินของคุณใช้ไปกับอะไรบ้าง
                </p>
              </div>

              <div className="mb-6">
                <p className="text-sm text-slate-500">รายจ่ายรวม</p>
                <h3 className="mt-1 text-2xl font-bold">
                  {formatCurrency(totalExpense)}
                </h3>
              </div>

              <div className="mb-6 flex h-3 overflow-hidden rounded-full bg-slate-100">
                {expenseCategories.map((item) => (
                  <div
                    key={item.name}
                    className={item.color}
                    style={{ width: `${item.percent}%` }}
                  />
                ))}
              </div>

              {expenseCategories.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  ยังไม่มีข้อมูลรายจ่าย
                </p>
              ) : (
                <div className="space-y-5">
                  {expenseCategories.map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.name}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-slate-100 p-2">
                            <Icon size={17} className="text-slate-600" />
                          </div>
                          <div>
                            <p className="text-sm">
                              {getCategoryLabel(item.name)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.percent}%
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-medium">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Recent Transactions */}
          <section className="rounded-2xl border border-slate-200 bg-surface">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="font-semibold">รายการล่าสุด</h2>
                <p className="mt-1 text-xs text-slate-500">
                  ความเคลื่อนไหวทางการเงินล่าสุดของคุณ
                </p>
              </div>

              <Link
                to="/transactions"
                className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
              >
                ดูทั้งหมด
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center">
                <p className="text-sm text-slate-500">
                  ยังไม่มีรายการรายรับ-รายจ่าย
                </p>
                <Link
                  to="/add-transaction"
                  className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover"
                >
                  บันทึกรายการแรก
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentTransactions.map((item) => {
                  const isIncome = item.type === "income";
                  const isTransfer = item.type === "transfer";
                  const Icon = isTransfer
                    ? ArrowLeftRight
                    : getCategoryIcon(item.category);
                  const fromName = item.account_id
                    ? accountNameMap.get(item.account_id)
                    : undefined;
                  const toName = item.to_account_id
                    ? accountNameMap.get(item.to_account_id)
                    : undefined;

                  const title = isTransfer
                    ? item.description?.trim() ||
                      `${fromName ?? "บัญชีต้นทาง"} → ${toName ?? "บัญชีปลายทาง"}`
                    : item.description?.trim() ||
                      getCategoryLabel(item.category);

                  const accountLabel = isTransfer
                    ? `${fromName ?? "?"} → ${toName ?? "?"}`
                    : fromName
                      ? `${isIncome ? "เข้า" : "จาก"}: ${fromName}`
                      : null;

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50 sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`rounded-xl p-3 ${
                            isTransfer
                              ? "bg-blue-500/15 text-blue-600"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Icon size={20} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {title}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>{getCategoryLabel(item.category)}</span>
                            {accountLabel && (
                              <>
                                <span>·</span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                                  {accountLabel}
                                </span>
                              </>
                            )}
                            <span>·</span>
                            <span>
                              {formatTransactionDate(item.transaction_date)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`text-sm font-semibold ${
                            isTransfer
                              ? "text-blue-600"
                              : isIncome
                                ? "text-emerald-700"
                                : "text-red-600"
                          }`}
                        >
                          {isTransfer ? "⇄ " : isIncome ? "+" : "-"}
                          {formatCurrency(item.amount)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {TRANSACTION_TYPE_LABELS[item.type]}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
