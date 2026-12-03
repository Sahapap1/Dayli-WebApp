import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Loader2,
  Tag,
  Wallet,
} from "lucide-react";
import {
  TRANSACTION_CATEGORIES,
  createTransaction,
  getTodayDateString,
} from "../lib/transactions";
import type { TransactionType } from "../types/transaction";

export default function AddTransactionPage() {
  const [searchParams] = useSearchParams();
  const initialTypeParam = searchParams.get("type");
  const initialType: TransactionType =
    initialTypeParam === "income" ? "income" : "expense";
  const initialCategoryParam = searchParams.get("category") ?? "";
  const validCategories: readonly string[] = TRANSACTION_CATEGORIES[initialType];
  const initialCategory = validCategories.includes(initialCategoryParam)
    ? initialCategoryParam
    : "";
  const initialDateParam = searchParams.get("date");
  const initialDate =
    initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)
      ? initialDateParam
      : getTodayDateString();

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [date, setDate] = useState(initialDate);
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function resetForm() {
    setAmount("");
    setCategory("");
    setDate(getTodayDateString());
    setDescription("");
    setType("expense");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage("กรุณากรอกจำนวนเงินที่มากกว่า 0");
      return;
    }

    if (!category) {
      setErrorMessage("กรุณาเลือกหมวดหมู่");
      return;
    }

    setSubmitting(true);
    try {
      await createTransaction({
        type,
        amount: numericAmount,
        category,
        transaction_date: date,
        description,
      });

      setSuccessMessage("บันทึกรายการเรียบร้อยแล้ว");
      setAmount("");
      setCategory("");
      setDescription("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกข้อมูล",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl text-white">
      {/* Header */}
      <div className="mb-8">
        <p className="mb-2 text-sm text-neutral-500">
          Transactions / Add Transaction
        </p>
        <h1 className="text-2xl font-bold">Add Transaction</h1>
        <p className="mt-2 text-sm text-neutral-400">
          Record your income and expenses.
        </p>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-neutral-800 bg-[#171717] p-5 sm:p-8"
      >
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                size={18}
                className="shrink-0 text-emerald-400"
              />
              <span>{successMessage}</span>
            </div>
            <Link
              to="/dashboard"
              className="font-semibold text-emerald-200 underline underline-offset-2 hover:text-white"
            >
              ดูหน้า Dashboard
            </Link>
          </div>
        )}

        {/* Transaction Type */}
        <div className="mb-8">
          <label className="mb-3 block text-sm font-medium text-neutral-300">
            Transaction Type
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setType("income");
                setCategory("");
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border p-4 transition ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                  : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
              }`}
            >
              <ArrowDownCircle size={20} />
              <span className="font-semibold">Income</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setType("expense");
                setCategory("");
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border p-4 transition ${
                type === "expense"
                  ? "border-red-500 bg-red-500/10 text-red-400"
                  : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
              }`}
            >
              <ArrowUpCircle size={20} />
              <span className="font-semibold">Expense</span>
            </button>
          </div>
        </div>

        {/* Amount */}
        <div className="mb-6">
          <label
            htmlFor="amount"
            className="mb-2 block text-sm font-medium text-neutral-300"
          >
            Amount
          </label>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500">
              ฿
            </span>

            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-neutral-700 bg-neutral-900 py-4 pl-10 pr-4 text-2xl font-semibold outline-none transition focus:border-blue-500"
            />
          </div>
        </div>

        {/* Category and Date */}
        <div className="mb-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="category"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-neutral-300"
            >
              <Tag size={16} />
              Category
            </label>

            <select
              id="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="">Select category</option>
              {TRANSACTION_CATEGORIES[type].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="transaction-date"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-neutral-300"
            >
              <CalendarDays size={16} />
              Date
            </label>

            <input
              id="transaction-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Description */}
        <div className="mb-8">
          <label
            htmlFor="description"
            className="mb-2 flex items-center gap-2 text-sm font-medium text-neutral-300"
          >
            <FileText size={16} />
            Description
            <span className="text-neutral-500">(Optional)</span>
          </label>

          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What was this transaction for?"
            className="w-full resize-none rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-blue-500"
          />
        </div>

        {/* Buttons */}
        <div className="flex flex-col-reverse gap-3 border-t border-neutral-800 pt-6 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              resetForm();
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className="rounded-xl border border-neutral-700 px-6 py-3 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800 disabled:opacity-60"
          >
            Reset
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Wallet size={18} />
            )}
            <span>{submitting ? "Saving..." : "Save Transaction"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
