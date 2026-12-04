import { useMemo, useRef } from "react";
import { Plus } from "lucide-react";
import { evaluateAmountExpression } from "../../lib/amountExpression";
import { formatCurrency } from "../../lib/transactions";

interface AmountExpressionInputProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  size?: "md" | "lg";
  placeholder?: string;
}

export default function AmountExpressionInput({
  id,
  value,
  onChange,
  size = "lg",
  placeholder = "0.00 หรือ 50+45+20",
}: AmountExpressionInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const evaluation = useMemo(() => evaluateAmountExpression(value), [value]);

  function appendPlus() {
    const trimmed = value.trimEnd();
    if (!trimmed || trimmed.endsWith("+")) {
      inputRef.current?.focus();
      return;
    }
    onChange(`${trimmed}+`);
    inputRef.current?.focus();
  }

  function applyCalculatedResult() {
    if (evaluation.value === null) return;
    onChange(String(evaluation.value));
    inputRef.current?.focus();
  }

  const inputClasses =
    size === "lg"
      ? "w-full rounded-xl border border-neutral-700 bg-neutral-900 py-4 pl-10 pr-28 text-2xl font-semibold text-white outline-none transition placeholder:text-base placeholder:font-normal placeholder:text-neutral-600 focus:border-blue-500"
      : "w-full rounded-xl border border-neutral-700 bg-neutral-900 py-3 pl-9 pr-24 text-lg font-semibold text-white outline-none transition placeholder:text-sm placeholder:font-normal placeholder:text-neutral-600 focus:border-blue-500";

  return (
    <div className="space-y-2">
      <div className="relative">
        <span
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-neutral-500 ${
            size === "lg" ? "left-4" : "left-3.5"
          }`}
        >
          ฿
        </span>

        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputClasses}
        />

        {evaluation.isExpression && evaluation.value !== null && (
          <button
            type="button"
            onClick={applyCalculatedResult}
            title="คลิกเพื่อรวมยอดเป็นตัวเลขเดียว"
            className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/25"
          >
            <span>= {formatCurrency(evaluation.value)}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={appendPlus}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-semibold text-neutral-300 transition hover:border-neutral-600 hover:bg-neutral-800 hover:text-white"
          >
            <Plus size={12} />
            <span>บวกเพิ่ม</span>
          </button>

          {evaluation.isExpression && evaluation.value !== null && (
            <button
              type="button"
              onClick={applyCalculatedResult}
              className="rounded-lg border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/20"
            >
              รวมยอด (=)
            </button>
          )}
        </div>

        <p className="text-[11px] text-neutral-500">
          {evaluation.error && evaluation.error !== "INCOMPLETE" ? (
            <span className="text-red-400">{evaluation.error}</span>
          ) : evaluation.isExpression && evaluation.value !== null ? (
            <span className="text-emerald-400">
              ยอดรวมที่จะบันทึก: {formatCurrency(evaluation.value)}
            </span>
          ) : evaluation.error === "INCOMPLETE" ? (
            <span>กรอกตัวเลขถัดไป...</span>
          ) : (
            <span>พิมพ์ + เพื่อบวกหลายยอดได้ เช่น 50+45+20</span>
          )}
        </p>
      </div>
    </div>
  );
}
