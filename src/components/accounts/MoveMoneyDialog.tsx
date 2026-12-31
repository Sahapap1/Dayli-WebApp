import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { formatCurrency } from "../../lib/transactions";

export interface MoneySpot {
  id: string;
  name: string;
  balance: number;
}

interface MoveMoneyDialogProps {
  from: MoneySpot;
  to: MoneySpot;
  saving: boolean;
  /** Why the last move failed. */
  saveError: string | null;
  onMove: (amount: number) => void;
  onClose: () => void;
}

export default function MoveMoneyDialog({
  from,
  to,
  saving,
  saveError,
  onMove,
  onClose,
}: MoveMoneyDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const error = inputError ?? saveError;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setInputError(null);
    const value = Math.round(Number(amount) * 100) / 100;
    if (!Number.isFinite(value) || value <= 0) {
      setInputError("กรุณากรอกจำนวนเงินที่มากกว่า 0");
      return;
    }
    if (value > from.balance) {
      setInputError(
        `${from.name} มี ${formatCurrency(from.balance)} ไม่พอสำหรับจำนวนที่กรอก`,
      );
      return;
    }
    onMove(value);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="move-money-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-surface text-slate-900 shadow-2xl backdrop:bg-overlay"
    >
      <form noValidate onSubmit={handleSubmit} className="p-5">
        <h2 id="move-money-title" className="text-lg font-bold">
          ย้ายเงิน
        </h2>

        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {[from, to].map((spot, index) => (
            <div
              key={spot.id}
              className={`min-w-0 rounded-xl bg-slate-50 p-3 ${index === 1 ? "col-start-3" : ""}`}
            >
              <p className="text-xs text-slate-500">
                {index === 0 ? "จาก" : "ไปที่"}
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold">
                {spot.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {formatCurrency(spot.balance)}
              </p>
            </div>
          ))}
          <ArrowRight
            size={20}
            aria-hidden
            className="col-start-2 row-start-1 text-blue-600"
          />
        </div>

        <div className="mt-5 mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="move-amount"
            className="text-sm font-medium text-slate-600"
          >
            จำนวนเงิน (฿)
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setInputError(null);
              setAmount(String(from.balance));
            }}
            className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-500/20"
          >
            ย้ายทั้งหมด
          </button>
        </div>
        <input
          id="move-amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          autoFocus
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="w-full rounded-xl border border-slate-300 bg-surface px-4 py-3 text-xl font-bold text-slate-900 outline-none focus:border-blue-500"
        />

        {error && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            {error}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-300 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-500 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? "กำลังย้าย..." : "ย้ายเงิน"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
