import { useEffect, useRef, useState } from "react";
import { CircleSlash } from "lucide-react";
import { ACCOUNT_TYPE_META } from "../../lib/accounts";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";
import AccountLogo from "../accounts/AccountLogo";
import PocketSelect from "./PocketSelect";

interface AccountSelectProps {
  id: string;
  label: string;
  accounts: AccountWithBalance[];
  value: string;
  onChange: (value: string) => void;
  /** When false, a "no account" card is offered as well. */
  required?: boolean;
  excludeId?: string;
}

const CARD_CLASS =
  "relative flex min-w-0 cursor-pointer snap-start flex-col justify-between gap-2 rounded-xl border border-slate-300 bg-surface p-3 transition hover:bg-slate-50 has-checked:border-blue-500 has-checked:bg-blue-500/10 has-checked:ring-1 has-checked:ring-blue-500 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-500";

export default function AccountSelect({
  id,
  label,
  accounts,
  value,
  onChange,
  required = false,
  excludeId,
}: AccountSelectProps) {
  const [pocketsOpen, setPocketsOpen] = useState(false);

  // One card per account. Pockets are picked in a dropdown below, so an
  // account stays available while any of its pockets does.
  const options = accounts
    .filter((acc) => !acc.parent_name)
    .map((account) => {
      const members = [
        account,
        ...accounts.filter(
          (acc) => acc.parent_name && acc.parent_id === account.id,
        ),
      ];
      return {
        account,
        balance:
          Math.round(
            members.reduce((sum, acc) => sum + acc.current_balance, 0) * 100,
          ) / 100,
        choices: members.filter((acc) => acc.id !== excludeId),
      };
    })
    .filter(({ choices }) => choices.length > 0);

  const selected = options.find(({ choices }) =>
    choices.some((acc) => acc.id === value),
  );

  const strip = useRef<HTMLDivElement>(null);
  const optionCount = options.length;

  // Keep the selected card in sight, e.g. when editing a transaction whose
  // account is further along the strip.
  useEffect(() => {
    const container = strip.current;
    const card = container
      ?.querySelector("input:checked")
      ?.closest("label");
    if (!container || !card) return;

    const view = container.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    if (box.left < view.left) {
      container.scrollLeft -= view.left - box.left;
    } else if (box.right > view.right) {
      container.scrollLeft += box.right - view.right;
    }
  }, [value, optionCount]);

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 block text-xs font-medium text-slate-600 sm:text-sm">
        {label}
      </legend>

      {/* Two rows, four columns in view; the rest scrolls sideways. Phones
          show fewer columns so that names and balances stay readable. */}
      <div
        ref={strip}
        data-swipe-ignore
        className="-m-1 grid snap-x scroll-px-1 auto-cols-[max(8.25rem,calc((100%-1.5rem)/4))] grid-flow-col grid-rows-2 gap-2 overflow-x-auto overscroll-x-contain p-1 pb-3 [scrollbar-width:thin]"
      >
        {!required && (
          <label className={CARD_CLASS}>
            <input
              type="radio"
              name={id}
              value=""
              checked={value === ""}
              onChange={() => onChange("")}
              className="sr-only"
            />
            <span className="flex flex-1 items-center gap-2 text-sm font-medium text-slate-500">
              <CircleSlash size={18} className="shrink-0" />
              ไม่ระบุบัญชี
            </span>
          </label>
        )}

        {options.map(({ account: acc, balance, choices }) => (
          <label key={acc.id} className={CARD_CLASS}>
            <input
              type="radio"
              name={id}
              value={acc.id}
              checked={selected?.account.id === acc.id}
              onChange={() => {
                onChange(choices[0].id);
                setPocketsOpen(true);
              }}
              required={required}
              className="sr-only"
            />
            <span className="flex min-w-0 items-center gap-2">
              <AccountLogo
                account={acc}
                className="h-9 w-9 rounded-lg"
                iconSize={18}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {acc.name}
                </span>
                <span className="block truncate text-[11px] text-slate-500">
                  {acc.pocket_count > 0
                    ? `${acc.pocket_count} pocket`
                    : ACCOUNT_TYPE_META[acc.account_type].label}
                </span>
              </span>
            </span>
            <span
              className={`text-sm font-bold ${
                balance < 0 ? "text-red-600" : "text-slate-900"
              }`}
            >
              {formatCurrency(balance)}
            </span>
          </label>
        ))}
      </div>

      {selected && selected.account.pocket_count > 0 && (
        <PocketSelect
          id={id}
          options={selected.choices}
          value={value}
          open={pocketsOpen}
          onOpenChange={setPocketsOpen}
          onChange={onChange}
        />
      )}
    </fieldset>
  );
}
