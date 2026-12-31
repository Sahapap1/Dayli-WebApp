import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useDailyBudgets } from "../hooks/useDailyBudgets";
import { useTransactions } from "../hooks/useTransactions";
import { getMonthRange } from "../lib/budgets";
import {
  TRANSACTION_CATEGORIES,
  formatCurrency,
  getCategoryLabel,
  getTodayDateString,
} from "../lib/transactions";
import type { TransactionRecord } from "../types/transaction";

type PeriodFocus = "all" | "first" | "second";

interface PeriodStats {
  label: string;
  planned: number;
  spent: number;
  remaining: number;
  plannedDays: number;
  totalDays: number;
}

const WEEKDAY_LABELS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const WEEKDAY_NAMES = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];
// Indexes match Date.getDay(), listed Monday first.
const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_GROUPS = [
  { label: "ทุกวัน", days: ALL_WEEKDAYS },
  { label: "จันทร์–ศุกร์", days: [1, 2, 3, 4, 5] },
  { label: "เสาร์–อาทิตย์", days: [6, 0] },
];
const QUICK_PRESETS = [100, 150, 200, 300];

function isSameWeekdays(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((day) => b.includes(day));
}

function describeWeekdays(days: number[]): string {
  if (isSameWeekdays(days, ALL_WEEKDAYS)) return "ทุกวัน";
  const group = WEEKDAY_GROUPS.find((item) => isSameWeekdays(item.days, days));
  if (group) return `ทุกวัน${group.label}`;
  const names = ALL_WEEKDAYS.filter((day) => days.includes(day)).map(
    (day) => WEEKDAY_NAMES[day],
  );
  return `ทุกวัน${names.join(", ")}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildPeriodStats(
  label: string,
  days: Array<{ planned: number; spent: number; hasPlan: boolean }>,
): PeriodStats {
  let planned = 0;
  let spent = 0;
  let plannedDays = 0;
  for (const day of days) {
    planned += day.planned;
    spent += day.spent;
    if (day.hasPlan) plannedDays += 1;
  }
  return {
    label,
    planned,
    spent,
    remaining: planned - spent,
    plannedDays,
    totalDays: days.length,
  };
}

function PeriodSummaryCard({
  stats,
  active,
  onClick,
  extraNote,
}: {
  stats: PeriodStats;
  active: boolean;
  onClick: () => void;
  extraNote?: string;
}) {
  const isOver = stats.remaining < 0;
  const percentUsed =
    stats.planned > 0
      ? Math.min(Math.round((stats.spent / stats.planned) * 100), 100)
      : stats.spent > 0
        ? 100
        : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border p-5 text-left transition ${
        active
          ? "border-blue-500 bg-surface ring-1 ring-blue-500/40"
          : "border-slate-200 bg-surface hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900">{stats.label}</span>
        {stats.planned === 0 && stats.spent === 0 ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
            ยังไม่ตั้งงบ
          </span>
        ) : isOver ? (
          <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-600">
            เกินงบ
          </span>
        ) : (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            อยู่ในงบ
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs text-slate-500">
          {isOver ? "ใช้เงินเกินงบไป" : "งบที่เหลืออยู่"}
        </p>
        <p
          className={`mt-1 text-2xl font-bold tracking-tight ${
            stats.planned === 0 && stats.spent === 0
              ? "text-slate-600"
              : isOver
                ? "text-red-600"
                : "text-emerald-700"
          }`}
        >
          {isOver ? "-" : ""}
          {formatCurrency(Math.abs(stats.remaining))}
        </p>
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full transition-all ${
            isOver ? "bg-red-500" : "bg-emerald-500"
          }`}
          style={{ width: `${percentUsed}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>ตั้งไว้ {formatCurrency(stats.planned)}</span>
        <span>ใช้ไป {formatCurrency(stats.spent)}</span>
      </div>

      {extraNote && (
        <p className="mt-2 text-xs text-slate-500">{extraNote}</p>
      )}
    </button>
  );
}

export default function PlannerPage() {
  const [todayStr] = useState(getTodayDateString);
  const [initialDate] = useState(() => new Date());

  const [viewYear, setViewYear] = useState(() => initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialDate.getMonth());
  const [category, setCategory] = useState<string>("Food");
  const [periodFocus, setPeriodFocus] = useState<PeriodFocus>("all");

  const [dailyInput, setDailyInput] = useState("150");
  const [weekdays, setWeekdays] = useState<number[]>(ALL_WEEKDAYS);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dayBudgetDraft, setDayBudgetDraft] = useState<string>("");
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const {
    transactions,
    loading: txLoading,
    errorMessage: txError,
    reload: reloadTransactions,
  } = useTransactions();

  const {
    budgetByDate,
    loading: budgetLoading,
    saving,
    errorMessage: budgetError,
    reload: reloadBudgets,
    applyToDates,
    updateDayBudget,
    clearMonthBudgets,
  } = useDailyBudgets(viewYear, viewMonth, category);

  const { daysInMonth } = getMonthRange(viewYear, viewMonth);
  const monthPrefix = `${viewYear}-${pad2(viewMonth + 1)}`;

  const monthTitle = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString("th-TH", {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const firstWeekday = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).getDay();
  }, [viewYear, viewMonth]);

  // Group category expense transactions by date in the viewed month
  const spentByDate = useMemo(() => {
    const amountMap: Record<string, number> = {};
    const listMap: Record<string, TransactionRecord[]> = {};

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      if (tx.category !== category) continue;
      if (!tx.transaction_date.startsWith(monthPrefix)) continue;

      amountMap[tx.transaction_date] =
        (amountMap[tx.transaction_date] ?? 0) + tx.amount;
      if (!listMap[tx.transaction_date]) {
        listMap[tx.transaction_date] = [];
      }
      listMap[tx.transaction_date].push(tx);
    }

    return { amountMap, listMap };
  }, [transactions, category, monthPrefix]);

  // Build day cells for 1..daysInMonth
  const calendarDays = useMemo(() => {
    const list: Array<{
      day: number;
      dateStr: string;
      weekday: number;
      weekdayLabel: string;
      planned: number;
      hasPlan: boolean;
      spent: number;
      remaining: number;
      period: "first" | "second";
    }> = [];

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${monthPrefix}-${pad2(day)}`;
      const hasPlan = Object.prototype.hasOwnProperty.call(
        budgetByDate,
        dateStr,
      );
      const planned = hasPlan ? budgetByDate[dateStr] : 0;
      const spent = spentByDate.amountMap[dateStr] ?? 0;
      const weekdayIdx = new Date(viewYear, viewMonth, day).getDay();

      list.push({
        day,
        dateStr,
        weekday: weekdayIdx,
        weekdayLabel: WEEKDAY_LABELS[weekdayIdx],
        planned,
        hasPlan,
        spent,
        remaining: planned - spent,
        period: day <= 15 ? "first" : "second",
      });
    }

    return list;
  }, [daysInMonth, monthPrefix, budgetByDate, spentByDate.amountMap, viewYear, viewMonth]);

  const firstHalfStats = useMemo(
    () =>
      buildPeriodStats(
        "ช่วงที่ 1 (วันที่ 1 – 15)",
        calendarDays.filter((d) => d.day <= 15),
      ),
    [calendarDays],
  );

  const secondHalfStats = useMemo(
    () =>
      buildPeriodStats(
        `ช่วงที่ 2 (วันที่ 16 – ${daysInMonth})`,
        calendarDays.filter((d) => d.day >= 16),
      ),
    [calendarDays, daysInMonth],
  );

  const fullMonthStats = useMemo(
    () =>
      buildPeriodStats(
        `รวมทั้งเดือน (วันที่ 1 – ${daysInMonth})`,
        calendarDays,
      ),
    [calendarDays, daysInMonth],
  );

  const activeSelectedDate = selectedDate.startsWith(monthPrefix)
    ? selectedDate
    : `${monthPrefix}-01`;

  const selectedDayData =
    calendarDays.find((d) => d.dateStr === activeSelectedDate) ??
    calendarDays[0];

  const selectedDayTransactions =
    spentByDate.listMap[selectedDayData?.dateStr ?? ""] ?? [];

  const targetDates = calendarDays
    .filter((d) => weekdays.includes(d.weekday))
    .map((d) => d.dateStr);

  function toggleWeekday(day: number) {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    const nextYear = next.getFullYear();
    const nextMonth = next.getMonth();
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    setActionNotice(null);

    const nextPrefix = `${nextYear}-${pad2(nextMonth + 1)}`;
    const nextSelected = todayStr.startsWith(nextPrefix)
      ? todayStr
      : `${nextPrefix}-01`;
    setSelectedDate(nextSelected);
    setDayBudgetDraft("");
  }

  function goToCurrentMonth() {
    const nowYear = initialDate.getFullYear();
    const nowMonth = initialDate.getMonth();
    setViewYear(nowYear);
    setViewMonth(nowMonth);
    setSelectedDate(todayStr);
    setDayBudgetDraft("");
    setActionNotice(null);
  }

  function handleSelectDay(dateStr: string, planned: number, hasPlan: boolean) {
    setSelectedDate(dateStr);
    setDayBudgetDraft(hasPlan ? String(planned) : "");
    setActionNotice(null);
  }

  async function handleApplyWeekdays(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionNotice(null);
    const amount = Number(dailyInput);
    if (!Number.isFinite(amount) || amount < 0) return;
    if (targetDates.length === 0) return;

    const ok = await applyToDates(targetDates, amount);
    if (ok) {
      if (targetDates.includes(activeSelectedDate)) {
        setDayBudgetDraft(String(amount));
      }
      setActionNotice(
        `บันทึกงบ ${getCategoryLabel(category)} ${describeWeekdays(weekdays)} วันละ ${formatCurrency(amount)} แล้ว (${targetDates.length} วัน)`,
      );
    }
  }

  async function handleSaveSingleDay(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedDayData) return;
    setActionNotice(null);

    const amount = Number(dayBudgetDraft);
    if (!Number.isFinite(amount) || amount < 0) return;

    const ok = await updateDayBudget(selectedDayData.dateStr, amount);
    if (ok) {
      setActionNotice(
        `อัปเดตงบวันที่ ${selectedDayData.day} เป็น ${formatCurrency(amount)} แล้ว`,
      );
    }
  }

  async function handleClearMonth() {
    setActionNotice(null);
    const ok = await clearMonthBudgets();
    if (ok) {
      setDayBudgetDraft("");
      setActionNotice("ล้างแผนงบประมาณของเดือนนี้แล้ว");
    }
  }

  async function handleRetry() {
    await Promise.all([reloadTransactions(), reloadBudgets()]);
  }

  const isLoading = txLoading || budgetLoading;
  const isCurrentMonth =
    viewYear === initialDate.getFullYear() &&
    viewMonth === initialDate.getMonth();

  // Calculate remaining days in current month for helpful pace note
  const currentMonthPaceNote = useMemo(() => {
    if (!isCurrentMonth || fullMonthStats.planned === 0) return undefined;
    const todayDay = initialDate.getDate();
    const daysRemainingIncludingToday = Math.max(daysInMonth - todayDay + 1, 1);
    if (fullMonthStats.remaining < 0) {
      return "เดือนนี้ใช้เกินงบที่ตั้งไว้แล้ว";
    }
    const perDayLeft = fullMonthStats.remaining / daysRemainingIncludingToday;
    return `เฉลี่ยใช้ได้วันละ ${formatCurrency(perDayLeft)} (${daysRemainingIncludingToday} วันสุดท้าย)`;
  }, [isCurrentMonth, fullMonthStats, initialDate, daysInMonth]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-slate-900">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="mb-2 text-sm text-slate-500">
            วางแผน / ปฏิทินงบประมาณ
          </p>
          <h1 className="text-2xl font-bold">ปฏิทินวางแผนงบประมาณ</h1>
          <p className="mt-1 text-sm text-slate-500">
            ตั้งงบรายวันตามหมวดหมู่และติดตามผลรวมช่วงวันที่ 1–15 และ 16–{daysInMonth}
          </p>
        </div>

        {/* Month & Category Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="เลือกหมวดหมู่"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setDayBudgetDraft("");
              setActionNotice(null);
            }}
            className="rounded-xl border border-slate-200 bg-surface px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
          >
            {TRANSACTION_CATEGORIES.expense.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat)}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-surface p-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="เดือนก่อนหน้า"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="min-w-36 px-2 text-center text-sm font-semibold">
              {monthTitle}
            </span>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="เดือนถัดไป"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={goToCurrentMonth}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              กลับมาเดือนนี้
            </button>
          )}
        </div>
      </header>

      {/* Alerts */}
      {(txError || budgetError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <span>{txError ?? budgetError}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRetry()}
            className="flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-500/20"
          >
            <RefreshCw size={14} />
            <span>ลองใหม่</span>
          </button>
        </div>
      )}

      {actionNotice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0 text-emerald-700" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Bulk Daily Plan Setup */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-5">
        <form
          onSubmit={(e) => void handleApplyWeekdays(e)}
          className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="flex-1 space-y-3">
            <label
              htmlFor="daily-budget-input"
              className="flex items-center gap-2 text-sm font-medium text-slate-600"
            >
              <Sparkles size={16} className="text-blue-600" />
              <span>
                ตั้งงบรายวันสำหรับ{" "}
                <strong className="text-slate-900">
                  {getCategoryLabel(category)}
                </strong>
              </span>
            </label>

            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_GROUPS.map((group) => {
                  const active = isSameWeekdays(weekdays, group.days);
                  return (
                    <button
                      key={group.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWeekdays(group.days)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-blue-500 bg-blue-500/15 text-blue-700"
                          : "border-slate-300 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {group.label}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="เลือกวันในสัปดาห์"
                className="grid max-w-sm grid-cols-7 gap-1.5"
              >
                {ALL_WEEKDAYS.map((day) => {
                  const active = weekdays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      aria-label={`วัน${WEEKDAY_NAMES[day]}`}
                      onClick={() => toggleWeekday(day)}
                      className={`rounded-lg border py-2 text-sm font-semibold transition ${
                        active
                          ? "border-blue-500 bg-blue-500 text-white"
                          : "border-slate-300 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {WEEKDAY_LABELS[day]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-44">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                  ฿
                </span>
                <input
                  id="daily-budget-input"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={dailyInput}
                  onChange={(e) => setDailyInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-surface py-2.5 pl-8 pr-3 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDailyInput(String(preset))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      dailyInput === String(preset)
                        ? "border-blue-500 bg-blue-500/15 text-blue-700"
                        : "border-slate-300 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    ฿{preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={saving || targetDates.length === 0}
              className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CalendarDays size={16} />
              )}
              <span>
                {targetDates.length === 0
                  ? "เลือกวันก่อนบันทึก"
                  : `บันทึกงบ (${targetDates.length} วัน)`}
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleClearMonth()}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
            >
              <Trash2 size={15} />
              <span>ล้างแผนเดือนนี้</span>
            </button>
          </div>
        </form>
      </section>

      {/* Period Summary Cards: 1-15, 16-end, Full Month */}
      <section className="grid gap-4 md:grid-cols-3">
        <PeriodSummaryCard
          stats={firstHalfStats}
          active={periodFocus === "first"}
          onClick={() =>
            setPeriodFocus((prev) => (prev === "first" ? "all" : "first"))
          }
          extraNote="คลิกเพื่อเน้นดูวันที่ 1–15 บนปฏิทิน"
        />
        <PeriodSummaryCard
          stats={secondHalfStats}
          active={periodFocus === "second"}
          onClick={() =>
            setPeriodFocus((prev) => (prev === "second" ? "all" : "second"))
          }
          extraNote={`คลิกเพื่อเน้นดูวันที่ 16–${daysInMonth} บนปฏิทิน`}
        />
        <PeriodSummaryCard
          stats={fullMonthStats}
          active={periodFocus === "all"}
          onClick={() => setPeriodFocus("all")}
          extraNote={currentMonthPaceNote}
        />
      </section>

      {/* Calendar + Selected Day Detail */}
      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-surface">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin text-blue-600" />
            <span>กำลังโหลดปฏิทินและรายการใช้จ่าย...</span>
          </div>
        </div>
      ) : (
        <section className="grid gap-6 xl:grid-cols-3">
          {/* Calendar Grid */}
          <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5 xl:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: "ทั้งเดือน" },
                    { id: "first", label: "ช่วง 1–15" },
                    { id: "second", label: `ช่วง 16–${daysInMonth}` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPeriodFocus(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      periodFocus === tab.id
                        ? "bg-blue-500 text-white"
                        : "bg-slate-50 text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  ไม่เกินงบ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  เกินงบ
                </span>
              </div>
            </div>

            {/* Desktop/Tablet 7-column Calendar */}
            <div className="hidden sm:block">
              <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
                {WEEKDAY_LABELS.map((dayName) => (
                  <div key={dayName} className="py-1">
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-24 rounded-xl border border-transparent bg-slate-50"
                  />
                ))}

                {calendarDays.map((item) => {
                  const isToday = item.dateStr === todayStr;
                  const isSelected = item.dateStr === selectedDayData?.dateStr;
                  const dimmed =
                    periodFocus !== "all" && item.period !== periodFocus;
                  const isOver =
                    item.spent > item.planned &&
                    (item.hasPlan || item.spent > 0);
                  const hasActivity = item.spent > 0;

                  return (
                    <button
                      key={item.dateStr}
                      type="button"
                      onClick={() =>
                        handleSelectDay(
                          item.dateStr,
                          item.planned,
                          item.hasPlan,
                        )
                      }
                      className={`flex min-h-24 flex-col justify-between rounded-xl border p-2 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/40"
                          : isOver
                            ? "border-red-500/40 bg-red-500/5 hover:border-red-500/60"
                            : hasActivity && item.hasPlan
                              ? "border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50"
                              : "border-slate-200 bg-slate-50 hover:border-slate-300"
                      } ${dimmed ? "opacity-35" : "opacity-100"}`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? "bg-blue-500 text-white"
                              : "text-slate-700"
                          }`}
                        >
                          {item.day}
                        </span>

                        {item.day === 1 || item.day === 16 ? (
                          <span className="rounded bg-slate-100 px-1 py-0.5 text-[10px] text-slate-500">
                            {item.day === 1 ? "1-15" : `16-${daysInMonth}`}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-2 space-y-0.5 text-[11px] leading-tight">
                        <p className="truncate text-slate-500">
                          แผน:{" "}
                          <span className="text-slate-700">
                            {item.hasPlan ? `฿${item.planned}` : "-"}
                          </span>
                        </p>
                        <p className="truncate text-slate-500">
                          ใช้:{" "}
                          <span
                            className={
                              isOver
                                ? "font-semibold text-red-600"
                                : hasActivity
                                  ? "font-semibold text-slate-900"
                                  : "text-slate-500"
                            }
                          >
                            ฿{item.spent}
                          </span>
                        </p>
                        {(item.hasPlan || item.spent > 0) && (
                          <p
                            className={`truncate font-semibold ${
                              isOver ? "text-red-600" : "text-emerald-700"
                            }`}
                          >
                            {isOver
                              ? `เกิน ฿${Math.abs(item.remaining)}`
                              : `เหลือ ฿${item.remaining}`}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Compact Grid */}
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              {calendarDays
                .filter(
                  (item) =>
                    periodFocus === "all" || item.period === periodFocus,
                )
                .map((item) => {
                  const isToday = item.dateStr === todayStr;
                  const isSelected = item.dateStr === selectedDayData?.dateStr;
                  const isOver =
                    item.spent > item.planned &&
                    (item.hasPlan || item.spent > 0);

                  return (
                    <button
                      key={item.dateStr}
                      type="button"
                      onClick={() =>
                        handleSelectDay(
                          item.dateStr,
                          item.planned,
                          item.hasPlan,
                        )
                      }
                      className={`rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-blue-500/10"
                          : isOver
                            ? "border-red-500/40 bg-red-500/5"
                            : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">
                          {item.day} ({item.weekdayLabel})
                        </span>
                        {isToday && (
                          <span className="rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            วันนี้
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        แผน {item.hasPlan ? `฿${item.planned}` : "-"} · ใช้ ฿
                        {item.spent}
                      </p>
                      {(item.hasPlan || item.spent > 0) && (
                        <p
                          className={`mt-1 text-xs font-semibold ${
                            isOver ? "text-red-600" : "text-emerald-700"
                          }`}
                        >
                          {isOver
                            ? `เกิน ฿${Math.abs(item.remaining)}`
                            : `เหลือ ฿${item.remaining}`}
                        </p>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Selected Day Inspector */}
          {selectedDayData && (
            <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-surface p-5">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {selectedDayData.period === "first"
                        ? "ช่วงที่ 1 (วันที่ 1–15)"
                        : `ช่วงที่ 2 (วันที่ 16–${daysInMonth})`}
                    </p>
                    <h2 className="mt-1 text-lg font-bold">
                      วันที่ {selectedDayData.day} {monthTitle}
                    </h2>
                  </div>

                  <Link
                    to={`/add-transaction?date=${selectedDayData.dateStr}&category=${encodeURIComponent(category)}&type=expense`}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-hover"
                  >
                    <Plus size={14} />
                    <span>เพิ่มรายจ่าย</span>
                  </Link>
                </div>

                {/* Day Numbers */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">งบวันนี้</p>
                    <p className="mt-1 text-base font-bold">
                      {selectedDayData.hasPlan
                        ? formatCurrency(selectedDayData.planned)
                        : "ยังไม่ตั้ง"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">ใช้จริงวันนี้</p>
                    <p
                      className={`mt-1 text-base font-bold ${
                        selectedDayData.spent > selectedDayData.planned &&
                        (selectedDayData.hasPlan || selectedDayData.spent > 0)
                          ? "text-red-600"
                          : "text-slate-900"
                      }`}
                    >
                      {formatCurrency(selectedDayData.spent)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">สรุปเฉพาะวันนี้</p>
                  {selectedDayData.remaining < 0 ? (
                    <p className="mt-1 text-sm font-semibold text-red-600">
                      ใช้เกินงบไป{" "}
                      {formatCurrency(Math.abs(selectedDayData.remaining))}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-emerald-700">
                      เหลืออีก {formatCurrency(selectedDayData.remaining)}
                    </p>
                  )}
                </div>

                {/* Edit Specific Day Budget */}
                <form
                  onSubmit={(e) => void handleSaveSingleDay(e)}
                  className="space-y-2.5 border-t border-slate-200 pt-4"
                >
                  <label
                    htmlFor="single-day-budget"
                    className="block text-xs font-medium text-slate-600"
                  >
                    ปรับงบเฉพาะวันที่ {selectedDayData.day}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="single-day-budget"
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={dayBudgetDraft}
                      onChange={(e) => setDayBudgetDraft(e.target.value)}
                      placeholder="เช่น 150"
                      className="w-full rounded-xl border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="shrink-0 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-200 disabled:opacity-60"
                    >
                      บันทึก
                    </button>
                  </div>
                </form>

                {/* Day Transactions List */}
                <div className="border-t border-slate-200 pt-4">
                  <h3 className="mb-3 text-xs font-semibold text-slate-500">
                    รายการ{getCategoryLabel(category)}ในวันนี้ ({selectedDayTransactions.length})
                  </h3>

                  {selectedDayTransactions.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      ยังไม่มีรายจ่ายหมวดหมู่นี้ในวันที่เลือก
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                      {selectedDayTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="truncate text-slate-700">
                            {tx.description?.trim() || getCategoryLabel(tx.category)}
                          </span>
                          <span className="shrink-0 font-semibold text-red-600">
                            -{formatCurrency(tx.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          )}
        </section>
      )}
    </div>
  );
}
