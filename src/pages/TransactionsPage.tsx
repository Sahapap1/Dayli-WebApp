import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import AccountSelect from "../components/transactions/AccountSelect";
import AmountExpressionInput from "../components/transactions/AmountExpressionInput";
import { useAccounts } from "../hooks/useAccounts";
import { useTransactions } from "../hooks/useTransactions";
import { computeAccountsWithBalances } from "../lib/accounts";
import { evaluateAmountExpression } from "../lib/amountExpression";
import { getCategoryIcon } from "../lib/categoryIcons";
import {
  TRANSACTION_CATEGORIES,
  formatCurrency,
  formatTransactionDate,
} from "../lib/transactions";
import type { TransactionRecord, TransactionType } from "../types/transaction";

type FilterType = "all" | TransactionType;

export default function TransactionsPage() {
  const { transactions, loading, errorMessage, reload, remove, update } =
    useTransactions();
  const { accounts } = useAccounts();

  const accountsWithBalances = useMemo(
    () => computeAccountsWithBalances(accounts, transactions),
    [accounts, transactions],
  );

  const accountNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const acc of accounts) {
      map.set(acc.id, acc.name);
    }
    return map;
  }, [accounts]);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<TransactionRecord | null>(
    null,
  );
  const [editType, setEditType] = useState<TransactionType>("expense");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAccountId, setEditAccountId] = useState("");
  const [editToAccountId, setEditToAccountId] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!editingItem) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !savingEdit) {
        setEditingItem(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingItem, savingEdit]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setSuccessMessage(null);
    await remove(id);
    setDeletingId(null);
  }

  function handleEdit(id: string) {
    const target = transactions.find((item) => item.id === id);
    if (!target) return;

    setEditingItem(target);
    setEditType(target.type);
    setEditAmount(String(target.amount));
    setEditCategory(target.category);
    setEditDate(target.transaction_date);
    setEditDescription(target.description ?? "");
    setEditAccountId(target.account_id ?? "");
    setEditToAccountId(target.to_account_id ?? "");
    setEditError(null);
    setSuccessMessage(null);
  }

  function closeEditModal() {
    if (savingEdit) return;
    setEditingItem(null);
    setEditError(null);
  }

  function handleTypeSwitch(nextType: TransactionType) {
    setEditType(nextType);
    const validCategories: readonly string[] = TRANSACTION_CATEGORIES[nextType];
    if (!validCategories.includes(editCategory)) {
      setEditCategory(nextType === "transfer" ? "Internal Transfer" : "");
    }
    if (nextType !== "transfer") {
      setEditToAccountId("");
    }
  }

  async function handleSaveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingItem) return;
    setEditError(null);

    const evaluation = evaluateAmountExpression(editAmount);
    if (evaluation.error) {
      setEditError(
        evaluation.error === "INCOMPLETE"
          ? "กรุณากรอกสูตรคำนวณจำนวนเงินให้ครบถ้วน"
          : evaluation.error,
      );
      return;
    }

    const numericAmount = evaluation.value;
    if (
      numericAmount === null ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setEditError("กรุณากรอกจำนวนเงินที่มากกว่า 0");
      return;
    }

    if (editType === "transfer") {
      if (!editAccountId || !editToAccountId) {
        setEditError("กรุณาเลือกทั้งบัญชีต้นทางและบัญชีปลายทาง");
        return;
      }
      if (editAccountId === editToAccountId) {
        setEditError("บัญชีต้นทางและบัญชีปลายทางต้องไม่เป็นบัญชีเดียวกัน");
        return;
      }
    }

    if (!editCategory) {
      setEditError("กรุณาเลือกหมวดหมู่");
      return;
    }

    if (!editDate) {
      setEditError("กรุณาเลือกวันที่");
      return;
    }

    setSavingEdit(true);
    const updated = await update(editingItem.id, {
      type: editType,
      amount: numericAmount,
      category: editCategory,
      transaction_date: editDate,
      description: editDescription,
      account_id: editAccountId || null,
      to_account_id: editType === "transfer" ? editToAccountId || null : null,
    });
    setSavingEdit(false);

    if (!updated) {
      setEditError("ไม่สามารถอัปเดตรายการได้ กรุณาลองใหม่อีกครั้ง");
      return;
    }

    setEditingItem(null);
    setSuccessMessage("แก้ไขรายการเรียบร้อยแล้ว");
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
      const fromAcc = (
        item.account_id ? (accountNameMap.get(item.account_id) ?? "") : ""
      ).toLowerCase();
      const toAcc = (
        item.to_account_id ? (accountNameMap.get(item.to_account_id) ?? "") : ""
      ).toLowerCase();
      return (
        desc.includes(query) ||
        cat.includes(query) ||
        fromAcc.includes(query) ||
        toAcc.includes(query)
      );
    });
  }, [transactions, typeFilter, searchQuery, accountNameMap]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of filteredTransactions) {
      if (item.type === "income") income += item.amount;
      else if (item.type === "expense") expense += item.amount;
    }
    return {
      income,
      expense,
      net: income - expense,
    };
  }, [filteredTransactions]);

  const categoryOptions = useMemo(() => {
    const base: readonly string[] = TRANSACTION_CATEGORIES[editType];
    if (editCategory && !base.includes(editCategory)) {
      return [...base, editCategory];
    }
    return [...base];
  }, [editType, editCategory]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-white">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-neutral-500">Report / Transactions</p>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="mt-1 text-sm text-neutral-400">
            View, filter, and manage all your recorded transactions and transfers.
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
        <div className="flex flex-wrap gap-1 rounded-xl bg-neutral-900 p-1">
          {(["all", "income", "expense", "transfer"] as const).map((tab) => (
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
            placeholder="Search category, account, description..."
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
          <p className="text-xs text-neutral-400">Net Cashflow</p>
          <p className="mt-2 text-lg font-bold text-white">
            {formatCurrency(filteredTotals.net)}
          </p>
        </div>
      </section>

      {/* Alerts */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-sm text-emerald-300"
        >
          <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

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
              const Icon =
                item.type === "transfer"
                  ? ArrowLeftRight
                  : getCategoryIcon(item.category);
              const isIncome = item.type === "income";
              const isTransfer = item.type === "transfer";
              const fromName = item.account_id
                ? accountNameMap.get(item.account_id)
                : undefined;
              const toName = item.to_account_id
                ? accountNameMap.get(item.to_account_id)
                : undefined;

              const title = isTransfer
                ? item.description?.trim() ||
                  `${fromName ?? "บัญชีต้นทาง"} → ${toName ?? "บัญชีปลายทาง"}`
                : item.description?.trim() || item.category;

              const accountLabel = isTransfer
                ? `${fromName ?? "?"} → ${toName ?? "?"}`
                : fromName
                  ? `${isIncome ? "เข้า" : "จาก"}: ${fromName}`
                  : null;

              const isDeleting = deletingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-4 transition hover:bg-neutral-800/40 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`rounded-xl p-3 ${
                        isTransfer
                          ? "bg-blue-500/15 text-blue-400"
                          : "bg-neutral-800 text-neutral-300"
                      }`}
                    >
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
                        <span>{item.category}</span>
                        {accountLabel && (
                          <>
                            <span>·</span>
                            <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[11px] text-neutral-300">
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

                  <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                    <div className="text-right">
                      <p
                        className={`text-sm font-semibold ${
                          isTransfer
                            ? "text-blue-400"
                            : isIncome
                              ? "text-emerald-400"
                              : "text-red-400"
                        }`}
                      >
                        {isTransfer ? "⇄ " : isIncome ? "+" : "-"}
                        {formatCurrency(item.amount)}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {isTransfer
                          ? "Transfer"
                          : isIncome
                            ? "Income"
                            : "Expense"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleEdit(item.id)}
                      aria-label={`Edit ${title}`}
                      className="rounded-lg p-2 text-neutral-500 transition hover:bg-yellow-500/10 hover:text-yellow-400 disabled:opacity-50"
                    >
                      <Pencil size={16} />
                    </button>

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

      {/* Edit Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-transaction-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeEditModal();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-800 bg-[#171717] p-6 text-white shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b border-neutral-800 pb-4">
              <div>
                <h2 id="edit-transaction-title" className="text-lg font-bold">
                  แก้ไขรายการ
                </h2>
                <p className="mt-0.5 text-xs text-neutral-400">
                  ปรับปรุงข้อมูลรายรับ-รายจ่าย การโอนเงิน และบัญชีที่เกี่ยวข้อง
                </p>
              </div>
              <button
                type="button"
                disabled={savingEdit}
                onClick={closeEditModal}
                aria-label="ปิดหน้าต่างแก้ไข"
                className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-400"
                />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
              {/* Type */}
              <div>
                <label className="mb-2 block text-xs font-medium text-neutral-300">
                  Transaction Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("income")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition sm:text-sm ${
                      editType === "income"
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                        : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
                    }`}
                  >
                    <ArrowDownCircle size={16} />
                    <span>Income</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("expense")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition sm:text-sm ${
                      editType === "expense"
                        ? "border-red-500 bg-red-500/10 text-red-400"
                        : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
                    }`}
                  >
                    <ArrowUpCircle size={16} />
                    <span>Expense</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("transfer")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition sm:text-sm ${
                      editType === "transfer"
                        ? "border-blue-500 bg-blue-500/10 text-blue-400"
                        : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
                    }`}
                  >
                    <ArrowLeftRight size={16} />
                    <span>Transfer</span>
                  </button>
                </div>
              </div>

              {/* Account Selection */}
              {accountsWithBalances.length > 0 &&
                (editType === "transfer" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AccountSelect
                      id="edit-from-account"
                      label="โอนจากบัญชี (From)"
                      accounts={accountsWithBalances}
                      value={editAccountId}
                      onChange={setEditAccountId}
                      required
                      emptyLabel="เลือกบัญชีต้นทาง"
                    />
                    <AccountSelect
                      id="edit-to-account"
                      label="โอนไปบัญชี (To)"
                      accounts={accountsWithBalances}
                      value={editToAccountId}
                      onChange={setEditToAccountId}
                      required
                      excludeId={editAccountId}
                      emptyLabel="เลือกบัญชีปลายทาง"
                    />
                  </div>
                ) : (
                  <AccountSelect
                    id="edit-account"
                    label={
                      editType === "income"
                        ? "รับเงินเข้าบัญชี"
                        : "จ่ายจากบัญชี"
                    }
                    accounts={accountsWithBalances}
                    value={editAccountId}
                    onChange={setEditAccountId}
                    emptyLabel="ไม่ระบุบัญชี"
                  />
                ))}

              {/* Amount */}
              <div>
                <label
                  htmlFor="edit-amount"
                  className="mb-2 block text-xs font-medium text-neutral-300"
                >
                  Amount
                </label>
                <AmountExpressionInput
                  id="edit-amount"
                  value={editAmount}
                  onChange={setEditAmount}
                  size="md"
                />
              </div>

              {/* Category & Date */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-category"
                    className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-300"
                  >
                    <Tag size={14} />
                    <span>Category</span>
                  </label>
                  <select
                    id="edit-category"
                    required
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  >
                    <option value="">Select category</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-date"
                    className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-300"
                  >
                    <CalendarDays size={14} />
                    <span>Date</span>
                  </label>
                  <input
                    id="edit-date"
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="edit-description"
                  className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-300"
                >
                  <FileText size={14} />
                  <span>Description</span>
                  <span className="text-neutral-500">(Optional)</span>
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="What was this transaction for?"
                  className="w-full resize-none rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-neutral-600 focus:border-blue-500"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-neutral-800 pt-4">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={closeEditModal}
                  className="rounded-xl border border-neutral-700 px-4 py-2.5 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800 disabled:opacity-60"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingEdit && <Loader2 size={16} className="animate-spin" />}
                  <span>{savingEdit ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
