import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Banknote,
  CheckCircle2,
  Landmark,
  Loader2,
  Pencil,
  PieChart,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { useAccounts } from "../hooks/useAccounts";
import { useTransactions } from "../hooks/useTransactions";
import {
  ACCOUNT_TYPE_META,
  ACCOUNT_TYPE_ORDER,
  POPULAR_BANKS,
  computeAccountsWithBalances,
} from "../lib/accounts";
import { formatCurrency } from "../lib/transactions";
import type {
  AccountType,
  AccountWithBalance,
  CreateAccountInput,
} from "../types/account";

interface InitRowDraft {
  key: string;
  account_type: AccountType;
  name: string;
  institution: string;
  amount: string;
}

const ACCOUNT_ICONS = {
  cash: Banknote,
  bank: Landmark,
  stock: TrendingUp,
  fund: PieChart,
} as const;

function createInitialDraftRows(): InitRowDraft[] {
  return [
    {
      key: "init-cash",
      account_type: "cash",
      name: "เงินสด",
      institution: "",
      amount: "",
    },
    {
      key: "init-bank-1",
      account_type: "bank",
      name: "บัญชีหลัก",
      institution: "KBank (กสิกรไทย)",
      amount: "",
    },
    {
      key: "init-stock-1",
      account_type: "stock",
      name: "พอร์ตหุ้น",
      institution: "",
      amount: "",
    },
    {
      key: "init-fund-1",
      account_type: "fund",
      name: "กองทุนรวม",
      institution: "",
      amount: "",
    },
  ];
}

export default function AccountsPage() {
  const {
    accounts,
    loading: accLoading,
    errorMessage: accError,
    reload: reloadAccounts,
    create,
    createMany,
    update,
    remove,
  } = useAccounts();

  const {
    transactions,
    loading: txLoading,
    errorMessage: txError,
    reload: reloadTransactions,
  } = useTransactions();

  const [showInitModal, setShowInitModal] = useState(false);
  const [initRows, setInitRows] = useState<InitRowDraft[]>(
    createInitialDraftRows,
  );
  const [initError, setInitError] = useState<string | null>(null);
  const [savingInit, setSavingInit] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAccount, setEditingAccount] =
    useState<AccountWithBalance | null>(null);
  const [formType, setFormType] = useState<AccountType>("bank");
  const [formName, setFormName] = useState("");
  const [formInstitution, setFormInstitution] = useState("");
  const [formBalance, setFormBalance] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const accountsWithBalances = useMemo(
    () => computeAccountsWithBalances(accounts, transactions),
    [accounts, transactions],
  );

  const totalsByType = useMemo(() => {
    const map: Record<AccountType, { balance: number; count: number }> = {
      cash: { balance: 0, count: 0 },
      bank: { balance: 0, count: 0 },
      stock: { balance: 0, count: 0 },
      fund: { balance: 0, count: 0 },
    };

    let totalBalance = 0;
    let totalInitial = 0;

    for (const acc of accountsWithBalances) {
      map[acc.account_type].balance += acc.current_balance;
      map[acc.account_type].count += 1;
      totalBalance += acc.current_balance;
      totalInitial += acc.initial_balance;
    }

    return {
      byType: map,
      totalBalance,
      totalInitial,
    };
  }, [accountsWithBalances]);

  function openInitWizard() {
    setInitRows(createInitialDraftRows());
    setInitError(null);
    setSuccessMessage(null);
    setShowInitModal(true);
  }

  function addInitRow(type: AccountType) {
    const defaults: Record<AccountType, { name: string; institution: string }> = {
      cash: { name: "เงินสดสำรอง", institution: "" },
      bank: { name: "บัญชีออมทรัพย์", institution: "SCB (ไทยพาณิชย์)" },
      stock: { name: "พอร์ตหุ้นเพิ่มเติม", institution: "" },
      fund: { name: "กองทุนเพิ่มเติม", institution: "" },
    };

    setInitRows((prev) => [
      ...prev,
      {
        key: `init-${type}-${Date.now()}-${prev.length}`,
        account_type: type,
        name: defaults[type].name,
        institution: defaults[type].institution,
        amount: "",
      },
    ]);
  }

  function updateInitRow(key: string, patch: Partial<InitRowDraft>) {
    setInitRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function removeInitRow(key: string) {
    setInitRows((prev) => prev.filter((row) => row.key !== key));
  }

  async function handleSubmitInit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInitError(null);

    const payload: CreateAccountInput[] = [];
    for (const row of initRows) {
      const trimmedAmount = row.amount.trim();
      if (!trimmedAmount) continue;

      const numeric = Number(trimmedAmount);
      if (!Number.isFinite(numeric) || numeric < 0) {
        setInitError(`ยอดเงินของ "${row.name || ACCOUNT_TYPE_META[row.account_type].label}" ไม่ถูกต้อง`);
        return;
      }

      if (!row.name.trim()) {
        setInitError("กรุณาระบุชื่อบัญชีให้ครบสำหรับรายการที่กรอกยอดเงิน");
        return;
      }

      payload.push({
        name: row.name.trim(),
        account_type: row.account_type,
        institution: row.institution.trim() || undefined,
        initial_balance: Math.round(numeric * 100) / 100,
      });
    }

    if (payload.length === 0) {
      setInitError("กรุณากรอกยอดเงินเริ่มต้นอย่างน้อย 1 บัญชี");
      return;
    }

    setSavingInit(true);
    const created = await createMany(payload);
    setSavingInit(false);

    if (!created) {
      setInitError("ไม่สามารถบันทึกบัญชีเริ่มต้นได้ กรุณาตรวจสอบตาราง accounts");
      return;
    }

    setShowInitModal(false);
    setSuccessMessage(`ตั้งค่าเงินเริ่มต้น ${created.length} บัญชีเรียบร้อยแล้ว`);
  }

  function openAddAccount(defaultType: AccountType = "bank") {
    setEditingAccount(null);
    setFormType(defaultType);
    setFormName(
      defaultType === "cash"
        ? "เงินสด"
        : defaultType === "bank"
          ? ""
          : defaultType === "stock"
            ? "พอร์ตหุ้น"
            : "กองทุนรวม",
    );
    setFormInstitution(defaultType === "bank" ? "KBank (กสิกรไทย)" : "");
    setFormBalance("");
    setFormError(null);
    setShowAddModal(true);
  }

  function openEditAccount(acc: AccountWithBalance) {
    setEditingAccount(acc);
    setFormType(acc.account_type);
    setFormName(acc.name);
    setFormInstitution(acc.institution ?? "");
    setFormBalance(String(acc.initial_balance));
    setFormError(null);
    setShowAddModal(true);
  }

  async function handleSaveAccountForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError("กรุณากรอกชื่อบัญชีหรือสินทรัพย์");
      return;
    }

    const numericBalance = Number(formBalance || "0");
    if (!Number.isFinite(numericBalance) || numericBalance < 0) {
      setFormError("กรุณากรอกยอดเงินตั้งต้นตั้งแต่ 0 ขึ้นไป");
      return;
    }

    const rounded = Math.round(numericBalance * 100) / 100;
    setSavingForm(true);

    if (editingAccount) {
      const updated = await update(editingAccount.id, {
        name: formName,
        account_type: formType,
        institution: formInstitution,
        initial_balance: rounded,
      });
      setSavingForm(false);
      if (!updated) {
        setFormError("ไม่สามารถอัปเดตบัญชีได้");
        return;
      }
      setShowAddModal(false);
      setSuccessMessage(`อัปเดต "${updated.name}" เรียบร้อยแล้ว`);
      return;
    }

    const created = await create({
      name: formName,
      account_type: formType,
      institution: formInstitution,
      initial_balance: rounded,
    });
    setSavingForm(false);

    if (!created) {
      setFormError("ไม่สามารถเพิ่มบัญชีได้");
      return;
    }

    setShowAddModal(false);
    setSuccessMessage(`เพิ่ม "${created.name}" เรียบร้อยแล้ว`);
  }

  async function handleDelete(acc: AccountWithBalance) {
    setDeletingId(acc.id);
    setSuccessMessage(null);
    const ok = await remove(acc.id);
    setDeletingId(null);
    if (ok) {
      setSuccessMessage(`ลบบัญชี "${acc.name}" แล้ว`);
    }
  }

  async function handleRetry() {
    await Promise.all([reloadAccounts(), reloadTransactions()]);
  }

  const isLoading = accLoading || txLoading;
  const combinedError = accError ?? txError;

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-white">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-neutral-500">
            Assets / Accounts & Initial Balance
          </p>
          <h1 className="text-2xl font-bold">กระเป๋าเงิน & สินทรัพย์เริ่มต้น</h1>
          <p className="mt-1 text-sm text-neutral-400">
            กำหนดเงินสด บัญชีธนาคาร หุ้น และกองทุนที่มีอยู่ พร้อมติดตามยอดคงเหลือและการโอนเงิน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openInitWizard}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20"
          >
            <Sparkles size={16} />
            <span>ตั้งค่าเงินเริ่มต้น</span>
          </button>

          <button
            type="button"
            onClick={() => openAddAccount("bank")}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
          >
            <Plus size={16} />
            <span>เพิ่มบัญชี / สินทรัพย์</span>
          </button>
        </div>
      </header>

      {/* Alerts */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-sm text-emerald-300"
        >
          <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {combinedError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <span>{combinedError}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRetry()}
            className="flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
          >
            <RefreshCw size={14} />
            <span>ลองใหม่</span>
          </button>
        </div>
      )}

      {/* Net Worth & Breakdown Summary */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-blue-500/30 bg-[#171717] p-5 sm:col-span-2 xl:col-span-1">
          <p className="text-xs font-medium text-blue-300">สินทรัพย์รวมปัจจุบัน</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
            {formatCurrency(totalsByType.totalBalance)}
          </h2>
          <p className="mt-2 text-xs text-neutral-400">
            เงินตั้งต้น {formatCurrency(totalsByType.totalInitial)}
          </p>
        </div>

        {ACCOUNT_TYPE_ORDER.map((typeKey) => {
          const meta = ACCOUNT_TYPE_META[typeKey];
          const Icon = ACCOUNT_ICONS[typeKey];
          const stat = totalsByType.byType[typeKey];

          return (
            <div
              key={typeKey}
              className="rounded-2xl border border-neutral-800 bg-[#171717] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-neutral-400">{meta.label}</p>
                <div className={`rounded-xl p-2.5 ${meta.badgeClass}`}>
                  <Icon size={18} />
                </div>
              </div>
              <h3 className="mt-4 text-xl font-bold">
                {formatCurrency(stat.balance)}
              </h3>
              <p className="mt-1.5 text-xs text-neutral-500">
                {stat.count} บัญชี
              </p>
            </div>
          );
        })}
      </section>

      {/* Main Content */}
      {isLoading ? (
        <div className="flex min-h-56 items-center justify-center rounded-2xl border border-neutral-800 bg-[#171717]">
          <div className="flex items-center gap-3 text-sm text-neutral-400">
            <Loader2 size={20} className="animate-spin text-blue-500" />
            <span>กำลังโหลดบัญชีและคำนวณยอดคงเหลือ...</span>
          </div>
        </div>
      ) : accountsWithBalances.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-neutral-700 bg-[#171717] p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
            <Sparkles size={24} />
          </div>
          <h2 className="text-lg font-bold">ยังไม่ได้กำหนดเงินที่มีอยู่เริ่มต้น</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-400">
            เริ่มต้นกำหนดว่าคุณมีเงินสด บัญชีธนาคารไหนบ้าง และเงินลงทุนในหุ้นหรือกองทุนอยู่เท่าไหร่ เพื่อติดตามรายรับเข้าและโอนย้ายเงินได้ครบทุกบัญชี
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openInitWizard}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              <Sparkles size={16} />
              <span>ตั้งค่าเงินที่มีอยู่ทั้งหมดตอนนี้</span>
            </button>
            <button
              type="button"
              onClick={() => openAddAccount("bank")}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-700 px-5 py-2.5 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800"
            >
              <Plus size={16} />
              <span>เพิ่มทีละบัญชี</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {ACCOUNT_TYPE_ORDER.map((typeKey) => {
            const list = accountsWithBalances.filter(
              (acc) => acc.account_type === typeKey,
            );
            if (list.length === 0) return null;

            const meta = ACCOUNT_TYPE_META[typeKey];
            const Icon = ACCOUNT_ICONS[typeKey];

            return (
              <section key={typeKey} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`rounded-lg p-2 ${meta.badgeClass}`}>
                      <Icon size={17} />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold">
                        {meta.label} ({list.length})
                      </h2>
                      <p className="text-xs text-neutral-500">
                        {meta.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddAccount(typeKey)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-800 bg-[#171717] px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:border-neutral-700 hover:text-white"
                  >
                    <Plus size={14} />
                    <span>เพิ่ม{meta.label}</span>
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {list.map((acc) => {
                    const isDeleting = deletingId === acc.id;

                    return (
                      <div
                        key={acc.id}
                        className="flex flex-col justify-between rounded-2xl border border-neutral-800 bg-[#171717] p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-white">
                                {acc.name}
                              </h3>
                              {acc.institution && (
                                <p className="mt-0.5 truncate text-xs text-blue-400">
                                  {acc.institution}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => openEditAccount(acc)}
                                aria-label={`Edit ${acc.name}`}
                                className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-yellow-500/10 hover:text-yellow-400"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDelete(acc)}
                                aria-label={`Delete ${acc.name}`}
                                className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-red-500/10 hover:text-red-400"
                              >
                                {isDeleting ? (
                                  <Loader2 size={15} className="animate-spin" />
                                ) : (
                                  <Trash2 size={15} />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="mt-4">
                            <p className="text-xs text-neutral-400">
                              ยอดคงเหลือปัจจุบัน
                            </p>
                            <p
                              className={`mt-1 text-2xl font-bold tracking-tight ${acc.current_balance < 0
                                  ? "text-red-400"
                                  : "text-white"
                                }`}
                            >
                              {formatCurrency(acc.current_balance)}
                            </p>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-neutral-900 p-2.5 text-xs">
                            <div>
                              <p className="text-neutral-500">ตั้งต้น</p>
                              <p className="mt-0.5 truncate font-medium text-neutral-200">
                                {formatCurrency(acc.initial_balance)}
                              </p>
                            </div>
                            <div>
                              <p className="text-neutral-500">เข้า/รับ</p>
                              <p className="mt-0.5 truncate font-medium text-emerald-400">
                                +{formatCurrency(acc.total_in)}
                              </p>
                            </div>
                            <div>
                              <p className="text-neutral-500">ออก/จ่าย</p>
                              <p className="mt-0.5 truncate font-medium text-red-400">
                                -{formatCurrency(acc.total_out)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Quick Transaction Actions */}
                        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-neutral-800 pt-3">
                          <Link
                            to={`/add-transaction?type=income&account=${acc.id}`}
                            className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
                          >
                            <ArrowDownCircle size={13} />
                            <span>รับเข้า</span>
                          </Link>
                          <Link
                            to={`/add-transaction?type=expense&account=${acc.id}`}
                            className="flex items-center justify-center gap-1 rounded-lg bg-red-500/10 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
                          >
                            <ArrowUpCircle size={13} />
                            <span>จ่ายออก</span>
                          </Link>
                          <Link
                            to={`/add-transaction?type=transfer&account=${acc.id}`}
                            className="flex items-center justify-center gap-1 rounded-lg bg-blue-500/10 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20"
                          >
                            <ArrowLeftRight size={13} />
                            <span>โอน</span>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Quick Init Wizard Modal */}
      {showInitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="init-accounts-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingInit) {
              setShowInitModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-neutral-800 bg-[#171717] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 px-6 py-4">
              <div>
                <h2 id="init-accounts-title" className="text-lg font-bold">
                  ตั้งค่าเงินที่มีอยู่เป็นค่าเริ่มต้น
                </h2>
                <p className="mt-0.5 text-xs text-neutral-400">
                  กรอกเฉพาะบัญชีที่มีอยู่ (ช่องที่เว้นว่างไว้จะไม่ถูกเพิ่ม)
                </p>
              </div>
              <button
                type="button"
                disabled={savingInit}
                onClick={() => setShowInitModal(false)}
                className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitInit(e)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {initError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                  >
                    <AlertCircle
                      size={18}
                      className="mt-0.5 shrink-0 text-red-400"
                    />
                    <span>{initError}</span>
                  </div>
                )}

                {initRows.map((row) => {
                  const meta = ACCOUNT_TYPE_META[row.account_type];
                  return (
                    <div
                      key={row.key}
                      className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900/70 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {initRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeInitRow(row.key)}
                            className="text-xs text-neutral-500 transition hover:text-red-400"
                          >
                            ลบแถวนี้
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] text-neutral-400">
                            ชื่อบัญชี / พอร์ต
                          </label>
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) =>
                              updateInitRow(row.key, { name: e.target.value })
                            }
                            placeholder="เช่น บัญชีเงินเดือน"
                            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] text-neutral-400">
                            {row.account_type === "bank"
                              ? "ธนาคาร"
                              : row.account_type === "cash"
                                ? "หมายเหตุ (ถ้ามี)"
                                : "โบรกเกอร์ / บลจ."}
                          </label>
                          {row.account_type === "bank" ? (
                            <select
                              value={row.institution}
                              onChange={(e) =>
                                updateInitRow(row.key, {
                                  institution: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                            >
                              <option value="">เลือกธนาคาร</option>
                              {POPULAR_BANKS.map((bank) => (
                                <option key={bank} value={bank}>
                                  {bank}
                                </option>
                              ))}
                              <option value="อื่นๆ">ธนาคารอื่นๆ</option>
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={row.institution}
                              onChange={(e) =>
                                updateInitRow(row.key, {
                                  institution: e.target.value,
                                })
                              }
                              placeholder={
                                row.account_type === "stock"
                                  ? "เช่น InnovestX, Dime"
                                  : row.account_type === "fund"
                                    ? "เช่น K-Asset, SCB"
                                    : "ไม่บังคับ"
                              }
                              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                            />
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] text-neutral-400">
                            ยอดเงินเริ่มต้น (฿)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={row.amount}
                            onChange={(e) =>
                              updateInitRow(row.key, { amount: e.target.value })
                            }
                            placeholder="0.00"
                            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap gap-2 pt-1">
                  {ACCOUNT_TYPE_ORDER.map((typeKey) => (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => addInitRow(typeKey)}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
                    >
                      <Plus size={13} />
                      <span>เพิ่ม{ACCOUNT_TYPE_META[typeKey].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-neutral-800 px-6 py-4">
                <button
                  type="button"
                  disabled={savingInit}
                  onClick={() => setShowInitModal(false)}
                  className="rounded-xl border border-neutral-700 px-4 py-2.5 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingInit}
                  className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60"
                >
                  {savingInit && <Loader2 size={16} className="animate-spin" />}
                  <span>
                    {savingInit ? "กำลังบันทึก..." : "บันทึกค่าเริ่มต้นทั้งหมด"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Single Account Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-form-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingForm) {
              setShowAddModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-[#171717] p-6 text-white shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-800 pb-4">
              <h2 id="account-form-title" className="text-lg font-bold">
                {editingAccount ? "แก้ไขบัญชี / เงินตั้งต้น" : "เพิ่มบัญชี / สินทรัพย์"}
              </h2>
              <button
                type="button"
                disabled={savingForm}
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-400"
                />
                <span>{formError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => void handleSaveAccountForm(e)}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-xs font-medium text-neutral-300">
                  ประเภทสินทรัพย์
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ACCOUNT_TYPE_ORDER.map((typeKey) => {
                    const meta = ACCOUNT_TYPE_META[typeKey];
                    return (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => setFormType(typeKey)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${formType === typeKey
                            ? "border-blue-500 bg-blue-500/15 text-blue-300"
                            : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
                          }`}
                      >
                        {meta.label} ({meta.englishLabel})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="acc-name"
                  className="mb-1.5 block text-xs font-medium text-neutral-300"
                >
                  ชื่อบัญชี / พอร์ต
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น เงินสด, บัญชีเงินเดือน, พอร์ตหุ้นไทย"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-institution"
                  className="mb-1.5 block text-xs font-medium text-neutral-300"
                >
                  {formType === "bank"
                    ? "ธนาคาร"
                    : formType === "stock" || formType === "fund"
                      ? "โบรกเกอร์ / บลจ. (ไม่บังคับ)"
                      : "รายละเอียดเพิ่มเติม (ไม่บังคับ)"}
                </label>
                {formType === "bank" && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {POPULAR_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setFormInstitution(bank)}
                        className={`rounded-lg border px-2 py-1 text-[11px] transition ${formInstitution === bank
                            ? "border-blue-500 bg-blue-500/15 text-blue-300"
                            : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
                          }`}
                      >
                        {bank.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                )}
                <input
                  id="acc-institution"
                  type="text"
                  value={formInstitution}
                  onChange={(e) => setFormInstitution(e.target.value)}
                  placeholder={
                    formType === "bank"
                      ? "เช่น KBank (กสิกรไทย)"
                      : formType === "stock"
                        ? "เช่น InnovestX, Dime"
                        : "ไม่บังคับ"
                  }
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-initial"
                  className="mb-1.5 block text-xs font-medium text-neutral-300"
                >
                  ยอดเงินเริ่มต้น (฿)
                </label>
                <input
                  id="acc-initial"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={formBalance}
                  onChange={(e) => setFormBalance(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2.5 text-base font-semibold text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-neutral-800 pt-4">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-neutral-700 px-4 py-2.5 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60"
                >
                  {savingForm && <Loader2 size={16} className="animate-spin" />}
                  <span>
                    {savingForm
                      ? "กำลังบันทึก..."
                      : editingAccount
                        ? "บันทึกการแก้ไข"
                        : "เพิ่มบัญชี"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
