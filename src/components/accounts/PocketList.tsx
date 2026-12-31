import { ArrowLeftRight, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";

interface PocketListProps {
  account: AccountWithBalance;
  pockets: AccountWithBalance[];
  deletingId: string | null;
  onAdd: () => void;
  onEdit: (pocket: AccountWithBalance) => void;
  onDelete: (pocket: AccountWithBalance) => void;
}

function Balance({ value }: { value: number }) {
  return (
    <span
      className={`shrink-0 text-sm font-bold ${value < 0 ? "text-red-600" : "text-slate-900"}`}
    >
      {formatCurrency(value)}
    </span>
  );
}

export default function PocketList({
  account,
  pockets,
  deletingId,
  onAdd,
  onEdit,
  onDelete,
}: PocketListProps) {
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-600">
          Pocket ({pockets.length})
        </p>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-600 transition hover:bg-slate-50"
        >
          <Plus size={13} />
          เพิ่ม pocket
        </button>
      </div>

      {pockets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
          ยังไม่มี pocket กดเพิ่มเพื่อแบ่งเงินเป็นส่วนๆ
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          <li className="flex items-center justify-between gap-2 px-3 py-2.5">
            <span className="text-sm text-slate-600">ยอดหลัก</span>
            <Balance value={account.current_balance} />
          </li>
          {pockets.map((pocket) => (
            <li key={pocket.id} className="px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-medium text-slate-900">
                  {pocket.name}
                </span>
                <Balance value={pocket.current_balance} />
              </div>
              <div className="-ml-1.5 mt-0.5 flex items-center gap-1 text-slate-500">
                <Link
                  to={`/add-transaction?type=transfer&account=${account.id}&toAccount=${pocket.id}`}
                  className="flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-500/10"
                >
                  <ArrowLeftRight size={13} />
                  โอนเข้า
                </Link>
                <Link
                  to={`/add-transaction?type=expense&account=${pocket.id}`}
                  className="rounded-lg p-1.5 text-xs font-medium text-red-600 transition hover:bg-red-500/10"
                >
                  จ่ายออก
                </Link>
                <button
                  type="button"
                  onClick={() => onEdit(pocket)}
                  aria-label={`แก้ไข pocket ${pocket.name}`}
                  className="ml-auto rounded-lg p-1.5 transition hover:bg-yellow-500/10 hover:text-yellow-700"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  disabled={deletingId === pocket.id}
                  onClick={() => onDelete(pocket)}
                  aria-label={`ลบ pocket ${pocket.name}`}
                  className="rounded-lg p-1.5 transition hover:bg-red-500/10 hover:text-red-600"
                >
                  {deletingId === pocket.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
