import { ACCOUNT_TYPE_META } from "../../lib/accounts";
import { formatCurrency } from "../../lib/transactions";
import type { AccountWithBalance } from "../../types/account";

interface AccountSelectProps {
  id: string;
  label: string;
  accounts: AccountWithBalance[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  excludeId?: string;
  emptyLabel?: string;
}

export default function AccountSelect({
  id,
  label,
  accounts,
  value,
  onChange,
  required = false,
  excludeId,
  emptyLabel = "ไม่ระบุบัญชี",
}: AccountSelectProps) {
  const options = excludeId
    ? accounts.filter((acc) => acc.id !== excludeId)
    : accounts;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-medium text-neutral-300 sm:text-sm"
      >
        {label}
      </label>

      <select
        id={id}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
      >
        <option value="">{emptyLabel}</option>
        {options.map((acc) => {
          const meta = ACCOUNT_TYPE_META[acc.account_type];
          const inst = acc.institution ? ` · ${acc.institution}` : "";
          return (
            <option key={acc.id} value={acc.id}>
              [{meta.label}] {acc.name}
              {inst} ({formatCurrency(acc.current_balance)})
            </option>
          );
        })}
      </select>
    </div>
  );
}
