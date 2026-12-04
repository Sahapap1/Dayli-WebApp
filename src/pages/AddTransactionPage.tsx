import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Landmark,
  Loader2,
  Tag,
  Wallet,
} from "lucide-react";
import AccountSelect from "../components/transactions/AccountSelect";
import AmountExpressionInput from "../components/transactions/AmountExpressionInput";
import { useAccounts } from "../hooks/useAccounts";
import { useTransactions } from "../hooks/useTransactions";
import { computeAccountsWithBalances } from "../lib/accounts";
import { evaluateAmountExpression } from "../lib/amountExpression";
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
    initialTypeParam === "income"
      ? "income"
      : initialTypeParam === "transfer"
        ? "transfer"
        : "expense";

  const initialCategoryParam = searchParams.get("category") ?? "";
  const validCategories: readonly string[] = TRANSACTION_CATEGORIES[initialType];
  const initialCategory = validCategories.includes(initialCategoryParam)
    ? initialCategoryParam
    : initialType === "transfer"
      ? "Internal Transfer"
      : "";

  const initialDateParam = searchParams.get("date");
  const initialDate =
    initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)
      ? initialDateParam
      : getTodayDateString();

  const initialAccountParam = searchParams.get("account") ?? "";
  const initialToAccountParam = searchParams.get("toAccount") ?? "";

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [date, setDate] = useState(initialDate);
  const [description, setDescription] = useState("");
  const [accountId, setAccountId] = useState(initialAccountParam);
  const [toAccountId, setToAccountId] = useState(initialToAccountParam);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { accounts } = useAccounts();
  const { transactions, reload: reloadTransactions } = useTransactions();

  const accountsWithBalances = useMemo(
    () => computeAccountsWithBalances(accounts, transactions),
    [accounts, transactions],
  );

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    setCategory(nextType === "transfer" ? "Internal Transfer" : "");
    if (nextType !== "transfer") {
      setToAccountId("");
    }
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function resetForm() {
    setAmount("");
    setCategory(type === "transfer" ? "Internal Transfer" : "");
    setDate(getTodayDateString());
    setDescription("");
    setAccountId("");
    setToAccountId("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const evaluation = evaluateAmountExpression(amount);
    if (evaluation.error) {
      setErrorMessage(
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
      setErrorMessage("กรุณากรอกจำนวนเงินที่มากกว่า 0");
      return;
    }

    if (type === "transfer") {
      if (!accountId || !toAccountId) {
        setErrorMessage("กรุณาเลือกทั้งบัญชีต้นทางและบัญชีปลายทางที่ต้องการโอน");
        return;
      }
      if (accountId === toAccountId) {
        setErrorMessage("บัญชีต้นทางและบัญชีปลายทางต้องไม่เป็นบัญชีเดียวกัน");
        return;
      }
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
        account_id: accountId || null,
        to_account_id: type === "transfer" ? toAccountId || null : null,
      });

      await reloadTransactions();
      setSuccessMessage(
        type === "transfer"
          ? "บันทึกการโอนย้ายเงินเรียบร้อยแล้ว"
          : "บันทึกรายการเรียบร้อยแล้ว",
      );
      setAmount("");
      setDescription("");
      if (type !== "transfer") {
        setCategory("");
      }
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
          บันทึกรายรับ รายจ่าย หรือโอนย้ายเงินระหว่างบัญชี เงินสด หุ้น และกองทุน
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
            <div className="flex items-center gap-4">
              <Link
                to="/accounts"
                className="font-semibold text-blue-300 underline underline-offset-2 hover:text-white"
              >
                ดูยอดบัญชี
              </Link>
              <Link
                to="/dashboard"
                className="font-semibold text-emerald-200 underline underline-offset-2 hover:text-white"
              >
                ดูหน้า Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Transaction Type */}
        <div className="mb-8">
          <label className="mb-3 block text-sm font-medium text-neutral-300">
            Transaction Type
          </label>

          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm transition sm:p-4 ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                  : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
              }`}
            >
              <ArrowDownCircle size={19} />
              <span className="font-semibold">Income</span>
            </button>

            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm transition sm:p-4 ${
                type === "expense"
                  ? "border-red-500 bg-red-500/10 text-red-400"
                  : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
              }`}
            >
              <ArrowUpCircle size={19} />
              <span className="font-semibold">Expense</span>
            </button>

            <button
              type="button"
              onClick={() => handleTypeChange("transfer")}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm transition sm:p-4 ${
                type === "transfer"
                  ? "border-blue-500 bg-blue-500/10 text-blue-400"
                  : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
              }`}
            >
              <ArrowLeftRight size={19} />
              <span className="font-semibold">Transfer</span>
            </button>
          </div>
        </div>

        {/* Account Selection */}
        <div className="mb-6">
          {accountsWithBalances.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/50 px-4 py-3 text-xs text-neutral-400">
              <div className="flex items-center gap-2">
                <Landmark size={16} className="text-blue-400" />
                <span>
                  ยังไม่ได้ตั้งค่าบัญชี/กระเป๋าเงิน (ตั้งค่าเพื่อระบุว่าเงินเข้าที่ไหนหรือโอนไปที่ไหน)
                </span>
              </div>
              <Link
                to="/accounts"
                className="font-semibold text-blue-400 underline underline-offset-2 hover:text-blue-300"
              >
                ตั้งค่าบัญชีเริ่มต้น
              </Link>
            </div>
          ) : type === "transfer" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <AccountSelect
                id="from-account"
                label="โอนจากบัญชี (From)"
                accounts={accountsWithBalances}
                value={accountId}
                onChange={setAccountId}
                required
                emptyLabel="เลือกบัญชีต้นทาง"
              />
              <AccountSelect
                id="to-account"
                label="โอนไปที่บัญชี (To)"
                accounts={accountsWithBalances}
                value={toAccountId}
                onChange={setToAccountId}
                required
                excludeId={accountId}
                emptyLabel="เลือกบัญชีปลายทาง"
              />
            </div>
          ) : (
            <AccountSelect
              id="account"
              label={
                type === "income"
                  ? "รับเงินเข้าบัญชี / กระเป๋าไหน (Receive into)"
                  : "จ่ายจากบัญชี / กระเป๋าไหน (Pay from)"
              }
              accounts={accountsWithBalances}
              value={accountId}
              onChange={setAccountId}
              emptyLabel="เลือกบัญชี (หรือเว้นว่างถ้าไม่ระบุ)"
            />
          )}
        </div>

        {/* Amount */}
        <div className="mb-6">
          <label
            htmlFor="amount"
            className="mb-2 block text-sm font-medium text-neutral-300"
          >
            Amount
          </label>

          <AmountExpressionInput
            id="amount"
            value={amount}
            onChange={setAmount}
            size="lg"
          />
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
            <span>
              {submitting
                ? "Saving..."
                : type === "transfer"
                  ? "Save Transfer"
                  : "Save Transaction"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
