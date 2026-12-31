import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";
import AccountLogo from "./AccountLogo";

interface PocketDialogProps {
  account: AccountWithBalance;
  /** The pocket to rename; leave out to create one. */
  pocket?: AccountWithBalance;
  saving: boolean;
  /** Why the last save failed. */
  saveError: string | null;
  onSave: (name: string, amount: number) => void;
  onClose: () => void;
}

export default function PocketDialog({
  account,
  pocket,
  saving,
  saveError,
  onSave,
  onClose,
}: PocketDialogProps) {
  const [name, setName] = useState(pocket?.name ?? "");
  const [amount, setAmount] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const error = inputError ?? saveError;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInputError(null);

    if (!name.trim()) {
      setInputError("กรุณากรอกชื่อ pocket");
      return;
    }
    const value = Math.round(Number(amount || "0") * 100) / 100;
    if (!Number.isFinite(value) || value < 0) {
      setInputError("กรุณากรอกจำนวนเงินตั้งแต่ 0 ขึ้นไป");
      return;
    }
    if (value > 0 && value > account.current_balance) {
      setInputError(
        `ยอดหลักมี ${formatCurrency(account.current_balance)} ไม่พอสำหรับจำนวนที่กรอก`,
      );
      return;
    }
    onSave(name.trim(), value);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pocket-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-surface p-6 text-slate-900 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <AccountLogo
              account={account}
              className="h-10 w-10 rounded-xl"
              iconSize={18}
            />
            <div className="min-w-0">
              <h2 id="pocket-form-title" className="text-lg font-bold">
                {pocket ? "แก้ไข pocket" : "เพิ่ม pocket"}
              </h2>
              <p className="truncate text-xs text-slate-500">{account.name}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="ปิด"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="pocket-name"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              ชื่อ pocket
            </label>
            <input
              id="pocket-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ค่ากิน, ท่องเที่ยว, เงินเก็บ"
              className="w-full rounded-xl border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          {!pocket && (
            <div>
              <label
                htmlFor="pocket-amount"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                แบ่งเงินจากยอดหลัก (฿) (ไม่บังคับ)
              </label>
              <input
                id="pocket-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 bg-surface px-3.5 py-2.5 text-base font-semibold text-slate-900 outline-none focus:border-blue-500"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                ยอดหลักมี {formatCurrency(account.current_balance)}{" "}
                เงินที่แบ่งจะบันทึกเป็นการโอน ยอดรวมของบัญชีไม่เปลี่ยน
              </p>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? "กำลังบันทึก..." : pocket ? "บันทึกการแก้ไข" : "เพิ่ม pocket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
