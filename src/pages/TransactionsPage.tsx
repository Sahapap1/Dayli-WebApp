import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useTransactions } from "../hooks/useTransactions";
import { getCategoryIcon } from "../lib/categoryIcons";
import { formatCurrency, formatTransactionDate } from "../lib/transactions";
import type { TransactionType } from "../types/transaction";

type FilterType = "all" | TransactionType;

export default function TransactionsPage() {
  const { transactions, loading, errorMessage, reload, remove } =
    useTransactions();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  async function handleDelete(id: string) {
    setDeletingId(id);
    await remove(id);
    setDeletingId(null);
  }

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transactions.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) {
        return false;
      }
      if (!query) return true;
      const desc = (item.description ?? "").toLowerCase();
      const cat = item.category.toLowerCase();
      return desc.includes(query) || cat.includes(query);
    });
  }, [transactions, typeFilter, searchQuery]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of filteredTransactions) {
      if (item.type === "income") income += item.amount;
      else expense += item.amount;
    }
    return {
      income,
      expense,
      net: income - expense,
    };
  }, [filteredTransactions]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-white">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-neutral-500">Report / Transactions</p>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="mt-1 text-sm text-neutral-400">
            View, filter, and manage all your recorded transactions.
          </p>
        </div>

        <Link
          to="/add-transaction"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
        >
          <Plus size={16} />
          <span>Add Transaction</span>
        </Link>
      </header>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-[#171717] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-neutral-900 p-1">
          {(["all", "income", "expense"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
                typeFilter === tab
                  ? "bg-blue-500 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search category or description..."
            className="w-full rounded-xl border border-neutral-700 bg-neutral-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Filtered Totals */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-neutral-800 bg-[#171717] p-4">
          <p className="text-xs text-neutral-400">Filtered Income</p>
          <p className="mt-2 text-lg font-bold text-emerald-400">
            +{formatCurrency(filteredTotals.income)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-[#171717] p-4">
          <p className="text-xs text-neutral-400">Filtered Expenses</p>
          <p className="mt-2 text-lg font-bold text-red-400">
            -{formatCurrency(filteredTotals.expense)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-[#171717] p-4">
          <p className="text-xs text-neutral-400">Net Total</p>
          <p className="mt-2 text-lg font-bold text-white">
            {formatCurrency(filteredTotals.net)}
          </p>
        </div>
      </section>

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
          >
            <RefreshCw size={14} />
            <span>ลองใหม่</span>
          </button>
        </div>
      )}

      {/* List */}
      <section className="rounded-2xl border border-neutral-800 bg-[#171717]">
        {loading ? (
          <div className="flex min-h-56 items-center justify-center">
            <div className="flex items-center gap-3 text-sm text-neutral-400">
              <Loader2 size={20} className="animate-spin text-blue-500" />
              <span>กำลังโหลดรายการทั้งหมด...</span>
            </div>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-5 py-14 text-center">
            <p className="text-sm text-neutral-400">
              {transactions.length === 0
                ? "ยังไม่มีรายการรายรับ-รายจ่าย"
                : "ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา"}
            </p>
            {transactions.length === 0 && (
              <Link
                to="/add-transaction"
                className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
              >
                บันทึกรายการแรก
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-neutral-800">
            {filteredTransactions.map((item) => {
              const Icon = getCategoryIcon(item.category);
              const isIncome = item.type === "income";
              const title = item.description?.trim() || item.category;
              const isDeleting = deletingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-4 transition hover:bg-neutral-800/40 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-neutral-800 p-3">
                      <Icon size={20} className="text-neutral-300" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{title}</p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {item.category} ·{" "}
                        {formatTransactionDate(item.transaction_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <p
                        className={`text-sm font-semibold ${
                          isIncome ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(item.amount)}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {isIncome ? "Income" : "Expense"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => void handleDelete(item.id)}
                      aria-label={`Delete ${title}`}
                      className="rounded-lg p-2 text-neutral-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
