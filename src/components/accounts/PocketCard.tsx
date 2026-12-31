import { createElement, type PointerEvent } from "react";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";
import {
  DRAGGABLE_CLASS,
  getDragStateClass,
  getPocketColor,
  getPocketIcon,
} from "./pocketStyles";

interface PocketCardProps {
  pocket: AccountWithBalance;
  /** Position in the grid; picks the color. */
  index: number;
  isDragged: boolean;
  /** Another card is held over this one. */
  isOver: boolean;
  onPointerDown: (event: PointerEvent) => void;
  onOpen: () => void;
}

export default function PocketCard({
  pocket,
  index,
  isDragged,
  isOver,
  onPointerDown,
  onOpen,
}: PocketCardProps) {
  return (
    <button
      type="button"
      data-drop-id={pocket.id}
      data-swipe-ignore
      onPointerDown={onPointerDown}
      onClick={onOpen}
      aria-haspopup="dialog"
      className={`flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-surface text-left transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${DRAGGABLE_CLASS} ${getDragStateClass(isDragged, isOver)}`}
    >
      <span
        className={`flex h-24 w-full items-center justify-center bg-linear-to-br sm:h-28 ${getPocketColor(index)}`}
      >
        {createElement(getPocketIcon(pocket.name), {
          size: 44,
          strokeWidth: 1.6,
        })}
      </span>
      <span className="block w-full min-w-0 p-3">
        <span className="block truncate text-sm text-slate-500">
          {pocket.name}
        </span>
        <span
          className={`mt-1 block truncate text-base font-bold ${
            pocket.current_balance < 0 ? "text-red-600" : "text-slate-900"
          }`}
        >
          {formatCurrency(pocket.current_balance)}
        </span>
      </span>
    </button>
  );
}
