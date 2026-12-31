import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Hand,
  Loader2,
  Plus,
  RefreshCw,
} from "lucide-react";
import AccountLogo from "../components/accounts/AccountLogo";
import MoveMoneyDialog, {
  type MoneySpot,
} from "../components/accounts/MoveMoneyDialog";
import PocketActionsDialog from "../components/accounts/PocketActionsDialog";
import PocketCard from "../components/accounts/PocketCard";
import PocketDialog from "../components/accounts/PocketDialog";
import {
  DRAGGABLE_CLASS,
  getDragStateClass,
} from "../components/accounts/pocketStyles";
import { useAccounts } from "../hooks/useAccounts";
import { useCardDrag } from "../hooks/useCardDrag";
import { useTransactions } from "../hooks/useTransactions";
import {
  computeAccountsWithBalances,
  groupAccountsWithPockets,
} from "../lib/accounts";
import {
  createTransaction,
  formatCurrency,
  getTodayDateString,
} from "../lib/transactions";
import type { AccountWithBalance } from "../types/account";

const CASHBOX_NAME = "Cashbox";

/** Pockets are accounts too, so moving money is an ordinary transfer. */
async function transfer(fromId: string, toId: string, amount: number) {
  await createTransaction({
    type: "transfer",
    amount,
    category: "Internal Transfer",
    transaction_date: getTodayDateString(),
    description: "",
    account_id: fromId,
    to_account_id: toId,
  });
}

/** One account's pockets as cards, e.g. MAKE's Cloud Pockets. */
export default function PocketsPage() {
  const { accountId } = useParams();
  const {
    accounts,
    loading: accLoading,
    errorMessage: accError,
    reload: reloadAccounts,
    create,
    update,
    remove,
  } = useAccounts();
  const {
    transactions,
    loading: txLoading,
    errorMessage: txError,
    reload: reloadTransactions,
  } = useTransactions();

  const [openPocketId, setOpenPocketId] = useState<string | null>(null);
  const [form, setForm] = useState<{ pocket?: AccountWithBalance } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [move, setMove] = useState<{ fromId: string; toId: string } | null>(
    null,
  );
  const [moveError, setMoveError] = useState<string | null>(null);

  // The account's card is often far down the page this one is opened from.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const group = useMemo(
    () =>
      groupAccountsWithPockets(
        computeAccountsWithBalances(accounts, transactions),
        transactions,
      ).find(({ account }) => account.id === accountId),
    [accounts, transactions, accountId],
  );
  const openPocket = group?.pockets.find(({ id }) => id === openPocketId);

  /** Everywhere money can be dragged from or to. */
  const spots = useMemo(() => {
    const map = new Map<string, MoneySpot>();
    if (!group) return map;
    for (const acc of [group.account, ...group.pockets]) {
      map.set(acc.id, {
        id: acc.id,
        name: acc.id === group.account.id ? CASHBOX_NAME : acc.name,
        balance: acc.current_balance,
      });
    }
    return map;
  }, [group]);

  const handleDrop = useCallback(
    (fromId: string, toId: string) => {
      const from = spots.get(fromId);
      if (!from || !spots.has(toId)) return;
      setNotice(null);
      setMoveError(null);
      if (from.balance <= 0) {
        setActionError(`${from.name} ไม่มีเงินให้ย้าย`);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setActionError(null);
      setMove({ fromId, toId });
    },
    [spots],
  );
  const { drag, startDrag } = useCardDrag(handleDrop);
  const dragged = drag && spots.get(drag.id);
  const moveFrom = move && spots.get(move.fromId);
  const moveTo = move && spots.get(move.toId);

  async function handleMove(amount: number) {
    if (!moveFrom || !moveTo) return;
    setMoveError(null);
    setSaving(true);
    try {
      await transfer(moveFrom.id, moveTo.id, amount);
    } catch (err) {
      setMoveError(
        err instanceof Error ? err.message : "ย้ายเงินไม่สำเร็จ กรุณาลองอีกครั้ง",
      );
      setSaving(false);
      return;
    }
    setMove(null);
    setSaving(false);
    setNotice(
      `ย้าย ${formatCurrency(amount)} จาก ${moveFrom.name} ไป ${moveTo.name} แล้ว`,
    );
    await reloadTransactions();
  }

  function clearMessages() {
    setNotice(null);
    setActionError(null);
  }

  function openForm(pocket?: AccountWithBalance) {
    clearMessages();
    setOpenPocketId(null);
    setForm({ pocket });
  }

  async function handleSave(name: string, amount: number) {
    if (!group || !form) return;
    const { account } = group;
    const { pocket } = form;
    clearMessages();
    setSaving(true);

    const saved = pocket
      ? await update(pocket.id, { name })
      : await create({
          name,
          account_type: account.account_type,
          institution: account.institution ?? undefined,
          initial_balance: 0,
          parent_id: account.id,
        });
    if (!saved) {
      setSaving(false);
      return;
    }

    let transferError: string | null = null;
    if (!pocket && amount > 0) {
      try {
        await transfer(account.id, saved.id, amount);
        await reloadTransactions();
      } catch (err) {
        transferError = `เพิ่ม pocket "${name}" แล้ว แต่ยังไม่ได้แบ่งเงินเข้า: ${
          err instanceof Error ? err.message : "กรุณาลองโอนอีกครั้ง"
        }`;
      }
    }

    setSaving(false);
    setForm(null);
    if (transferError) {
      setActionError(transferError);
    } else {
      setNotice(
        pocket
          ? `แก้ไข pocket "${name}" แล้ว`
          : `เพิ่ม pocket "${name}" แล้ว`,
      );
    }
  }

  async function handleDelete(pocket: AccountWithBalance) {
    clearMessages();
    // Deleting a pocket that holds money would drop it from the total.
    if (pocket.current_balance !== 0) {
      setActionError(
        `pocket "${pocket.name}" ยังมียอด ${formatCurrency(pocket.current_balance)} กรุณาโอนให้เหลือ 0 ก่อนลบ`,
      );
      return;
    }

    setDeletingId(pocket.id);
    const ok = await remove(pocket.id);
    setDeletingId(null);
    if (ok) {
      setOpenPocketId(null);
      setNotice(`ลบ pocket "${pocket.name}" แล้ว`);
    }
  }

  const loadError = accError ?? txError;
  const pageError = actionError ?? loadError;

  return (
    <div className="mx-auto max-w-5xl space-y-5 text-slate-900">
      <header>
        <Link
          to="/accounts"
          className="mb-4 inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 bg-surface pl-4 pr-5 text-base font-semibold text-slate-900 transition hover:bg-slate-100"
        >
          <ArrowLeft size={20} />
          บัญชีทั้งหมด
        </Link>
        {group && (
          <>
            <h1 className="truncate text-2xl font-bold">
              {group.account.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              ยอดรวมทุก pocket{" "}
              <span className="font-semibold text-slate-900">
                {formatCurrency(group.balance)}
              </span>
            </p>
          </>
        )}
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {pageError && !openPocket && !form && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <span>{pageError}</span>
          </div>
          {!actionError && (
            <button
              type="button"
              onClick={() =>
                void Promise.all([reloadAccounts(), reloadTransactions()])
              }
              className="flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-500/20"
            >
              <RefreshCw size={14} />
              ลองใหม่
            </button>
          )}
        </div>
      )}

      {accLoading || txLoading ? (
        <div className="flex min-h-56 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-surface text-sm text-slate-500">
          <Loader2 size={20} className="animate-spin text-blue-600" />
          กำลังโหลด pocket...
        </div>
      ) : !group ? (
        !loadError && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-surface p-8 text-center text-sm text-slate-500">
            ไม่พบบัญชีนี้
          </p>
        )
      ) : (
        <>
          <section
            data-drop-id={group.account.id}
            data-swipe-ignore
            onPointerDown={(e) => startDrag(e, group.account.id)}
            className={`flex items-center gap-4 rounded-2xl border bg-surface p-4 transition ${DRAGGABLE_CLASS} ${getDragStateClass(
              drag?.id === group.account.id,
              drag?.overId === group.account.id,
            )}`}
          >
            <AccountLogo
              account={group.account}
              className="h-12 w-12 rounded-xl"
              iconSize={22}
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm text-slate-500">{CASHBOX_NAME}</h2>
              <p
                className={`truncate text-xl font-bold ${
                  group.account.current_balance < 0 ? "text-red-600" : ""
                }`}
              >
                {formatCurrency(group.account.current_balance)}
              </p>
            </div>
            {group.pockets.length > 0 && (
              <p className="flex shrink-0 flex-col items-center gap-1 text-center text-[11px] leading-tight text-slate-500">
                <Hand size={20} />
                <span>
                  กดค้างแล้วลาก
                  <br />
                  เพื่อย้ายเงิน
                </span>
              </p>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Cloud Pocket</h2>
                <p className="text-sm text-slate-500">
                  ของฉัน ({group.pockets.length})
                </p>
              </div>
              <button
                type="button"
                onClick={() => openForm()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg py-1.5 pl-2 text-sm font-semibold text-blue-600 transition hover:text-blue-800"
              >
                เพิ่ม Cloud Pocket
                <Plus size={18} />
              </button>
            </div>

            {group.pockets.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-surface px-4 py-10 text-center text-sm text-slate-500">
                ยังไม่มี pocket กดเพิ่มเพื่อแบ่งเงินเป็นส่วนๆ
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {group.pockets.map((pocket, index) => (
                  <li key={pocket.id} className="min-w-0">
                    <PocketCard
                      pocket={pocket}
                      index={index}
                      isDragged={drag?.id === pocket.id}
                      isOver={drag?.overId === pocket.id}
                      onPointerDown={(e) => startDrag(e, pocket.id)}
                      onOpen={() => {
                        clearMessages();
                        setOpenPocketId(pocket.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {drag && dragged && (
        <div
          aria-hidden
          style={{ left: drag.x, top: drag.y }}
          className="pointer-events-none fixed z-50 max-w-56 -translate-x-1/2 -translate-y-[115%] rounded-2xl border border-blue-500 bg-surface px-4 py-2.5 text-center shadow-2xl"
        >
          <p className="truncate text-xs text-slate-500">
            {drag.overId
              ? `${dragged.name} → ${spots.get(drag.overId)?.name ?? ""}`
              : dragged.name}
          </p>
          <p className="font-bold">{formatCurrency(dragged.balance)}</p>
        </div>
      )}

      {moveFrom && moveTo && (
        <MoveMoneyDialog
          from={moveFrom}
          to={moveTo}
          saving={saving}
          saveError={moveError}
          onMove={(amount) => void handleMove(amount)}
          onClose={() => setMove(null)}
        />
      )}

      {group && openPocket && (
        <PocketActionsDialog
          account={group.account}
          pocket={openPocket}
          deleting={deletingId === openPocket.id}
          error={actionError ?? accError}
          onEdit={() => openForm(openPocket)}
          onDelete={() => void handleDelete(openPocket)}
          onClose={() => {
            setActionError(null);
            setOpenPocketId(null);
          }}
        />
      )}

      {group && form && (
        <PocketDialog
          account={group.account}
          pocket={form.pocket}
          saving={saving}
          saveError={accError}
          onSave={(name, amount) => void handleSave(name, amount)}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
