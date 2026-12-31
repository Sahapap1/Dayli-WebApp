import { useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Loader2,
  Pencil,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Link } from "react-router";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";

interface PocketActionsDialogProps {
  account: AccountWithBalance;
  pocket: AccountWithBalance;
  deleting: boolean;
  /** Why the pocket could not be deleted. */
  error: string | null;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const ACTION_CLASS =
  "flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-center text-xs font-semibold transition";

export default function PocketActionsDialog({
  account,
  pocket,
  deleting,
  error,
  onEdit,
  onDelete,
  onClose,
}: PocketActionsDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="pocket-actions-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-surface text-slate-900 shadow-2xl backdrop:bg-overlay max-sm:mb-4"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="pocket-actions-title"
              className="truncate text-sm text-slate-500"
            >
              {pocket.name}
            </h2>
            <p
              className={`mt-1 text-2xl font-bold ${
                pocket.current_balance < 0 ? "text-red-600" : ""
              }`}
            >
              {formatCurrency(pocket.current_balance)}
            </p>
          </div>
          <button
            type="button"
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
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Link
            to={`/add-transaction?type=transfer&account=${account.id}&toAccount=${pocket.id}`}
            className={`${ACTION_CLASS} bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20`}
          >
            <ArrowDownCircle size={20} />
            เติมเงินเข้า
          </Link>
          <Link
            to={`/add-transaction?type=transfer&account=${pocket.id}&toAccount=${account.id}`}
            className={`${ACTION_CLASS} bg-blue-500/10 text-blue-600 hover:bg-blue-500/20`}
          >
            <Undo2 size={20} />
            คืนเข้า Cashbox
          </Link>
          <Link
            to={`/add-transaction?type=expense&account=${pocket.id}`}
            className={`${ACTION_CLASS} bg-red-500/10 text-red-600 hover:bg-red-500/20`}
          >
            <ArrowUpCircle size={20} />
            จ่ายออก
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 text-sm font-medium text-slate-600">
          <button
            type="button"
            disabled={deleting}
            onClick={onEdit}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 transition hover:bg-slate-100"
          >
            <Pencil size={15} />
            แก้ไขชื่อ
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onDelete}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 transition hover:bg-red-500/10 hover:text-red-600"
          >
            {deleting ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Trash2 size={15} />
            )}
            ลบ pocket
          </button>
        </div>
      </div>
    </dialog>
  );
}
