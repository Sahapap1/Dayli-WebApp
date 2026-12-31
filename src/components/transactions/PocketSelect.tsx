import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";

interface PocketSelectProps {
  id: string;
  /** The account's own balance and its pockets, as far as they can be picked. */
  options: AccountWithBalance[];
  value: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
}

function getPocketName(option: AccountWithBalance): string {
  return option.parent_name ? option.name : "ยอดหลัก";
}

function getBalanceClass(option: AccountWithBalance): string {
  return option.current_balance < 0 ? "text-red-600" : "text-slate-900";
}

/** A dropdown whose choices are cards with the pocket's name and balance. */
export default function PocketSelect({
  id,
  options,
  value,
  open,
  onOpenChange,
  onChange,
}: PocketSelectProps) {
  const toggle = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.id === value);
  if (!selected) return null;

  return (
    <div className="mt-2 rounded-xl border border-slate-300 bg-surface">
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-pockets`}
        onClick={() => onOpenChange(!open)}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm transition hover:bg-slate-50"
      >
        <span className="min-w-0 truncate">
          <span className="text-slate-500">Pocket: </span>
          <span className="font-semibold text-slate-900">
            {getPocketName(selected)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className={`font-bold ${getBalanceClass(selected)}`}>
            {formatCurrency(selected.current_balance)}
          </span>
          <ChevronDown
            size={17}
            className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open && (
        <div
          id={`${id}-pockets`}
          className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2 border-t border-slate-200 p-2.5"
        >
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === value}
              onClick={() => {
                onChange(option.id);
                onOpenChange(false);
                toggle.current?.focus();
              }}
              className={`min-w-0 rounded-xl border p-3 text-left transition ${
                option.id === value
                  ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500"
                  : "border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span className="block truncate text-sm font-semibold text-slate-900">
                {getPocketName(option)}
              </span>
              <span
                className={`mt-1 block text-sm font-bold ${getBalanceClass(option)}`}
              >
                {formatCurrency(option.current_balance)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
