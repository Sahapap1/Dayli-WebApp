import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { formatCurrency } from "../../lib/transactions";
import type { AccountGroup, AccountWithBalance } from "../../types/account";
import AccountLogo from "./AccountLogo";
import PocketList from "./PocketList";

interface PocketDetailDialogProps {
  group: AccountGroup;
  deletingId: string | null;
  error: string | null;
  notice: string | null;
  onAdd: () => void;
  onEdit: (pocket: AccountWithBalance) => void;
  onDelete: (pocket: AccountWithBalance) => void;
  onClose: () => void;
}

export default function PocketDetailDialog({
  group,
  deletingId,
  error,
  notice,
  onAdd,
  onEdit,
  onDelete,
  onClose,
}: PocketDetailDialogProps) {
  const { account, pockets, balance } = group;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pocket-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85dvh] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-surface text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <AccountLogo
              account={account}
              className="h-10 w-10 rounded-xl"
              iconSize={18}
            />
            <div className="min-w-0">
              <h2 id="pocket-detail-title" className="truncate text-lg font-bold">
                {account.name}
              </h2>
              <p className="text-xs text-slate-500">
                ยอดรวม {formatCurrency(balance)}
              </p>
            </div>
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

        <div className="overflow-y-auto overscroll-contain px-5 pb-5">
          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          ) : (
            notice && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <span>{notice}</span>
              </div>
            )
          )}

          <PocketList
            account={account}
            pockets={pockets}
            deletingId={deletingId}
            onAdd={onAdd}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </div>
      </div>
    </div>
  );
}
