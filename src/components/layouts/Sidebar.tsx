import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  ArrowLeftRight,
  CalendarDays,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

interface NavItem {
  name: string;
  icon: LucideIcon;
  path?: string;
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const mainItems: NavItem[] = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { name: "Accounts", icon: Landmark, path: "/accounts" },
    { name: "Budget Planner", icon: CalendarDays, path: "/planner" },
    { name: "Add Transaction", icon: Pencil, path: "/add-transaction" },
  ];

  const reportItems: NavItem[] = [
    { name: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    confirmation.current?.close();
    setOpen(false);
    navigate("/login", { replace: true });
  }

  function renderItem(item: NavItem) {
    const Icon = item.icon;
    const selected = item.path ? location.pathname === item.path : false;

    const className = `
      flex w-full items-center gap-3 rounded-lg
      px-3 py-3 text-sm transition cursor-pointer
      ${
        selected
          ? "bg-blue-500/15 font-semibold text-blue-400"
          : "text-neutral-400 hover:bg-neutral-800 hover:text-white"
      }
    `;

    if (!item.path) {
      return (
        <button
          key={item.name}
          type="button"
          onClick={() => setOpen(false)}
          className={className}
        >
          <Icon size={18} />
          <span>{item.name}</span>
        </button>
      );
    }

    return (
      <Link
        to={item.path}
        key={item.name}
        onClick={() => setOpen(false)}
        aria-current={selected ? "page" : undefined}
        className={className}
      >
        <Icon size={18} />
        <span>{item.name}</span>
      </Link>
    );
  }

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="fixed left-4 top-4 z-50 rounded-lg border border-neutral-700 bg-[#171717] p-2 text-white transition hover:bg-neutral-800 lg:hidden"
        aria-label={open ? "Close menu" : "Open menu"}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile Overlay */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex w-64 flex-col h-screen shrink-0
          border-r border-neutral-800 bg-[#171717] p-5 text-white
          transition-transform duration-300 lg:sticky lg:top-0
          lg:translate-x-0 
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Brand */}
        <div className="mb-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500">
            <Wallet size={22} className="text-white" />
          </div>

          <div>
            <h1 className="font-bold tracking-wide text-white">DAYLI</h1>
            <p className="text-xs tracking-[3px] text-blue-400">
              Personal Finance
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav aria-label="Main navigation"  className="min-h-0 flex-1 overflow-y-auto">
          <p className="mb-3 px-3 text-xs font-semibold text-neutral-500">
            MAIN MENU
          </p>

          <div className="space-y-2">{mainItems.map(renderItem)}</div>

          {/* Divider */}
          <div className="my-6 border-t border-neutral-800" />

          {/* Report Navigation */}
          <section>
            <h2 className="mb-3 px-3 text-xs font-semibold text-neutral-500">
              REPORT
            </h2>

            <div className="space-y-2">{reportItems.map(renderItem)}</div>
          </section>
        </nav>

        {/* Logout */}
        <div className="mt-auto border-t border-neutral-800 pt-4">
          <button
            type="button"
            onClick={() => confirmation.current?.showModal()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-neutral-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Dialog */}
      <dialog
        ref={confirmation}
        onClick={(event) => {
          if (event.target === confirmation.current) {
            confirmation.current?.close();
          }
        }}
        className="m-auto w-[90%] max-w-sm rounded-2xl border border-neutral-700 bg-[#171717] p-6 text-white shadow-2xl backdrop:bg-black/60"
      >
        <h2 className="mb-2 text-lg font-bold">Log out of DAYLI?</h2>

        <p className="mb-6 text-sm text-neutral-400">
          You will need to sign in again to access your account.
        </p>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => confirmation.current?.close()}
            className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 transition hover:bg-neutral-700"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60"
          >
            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      </dialog>
    </>
  );
}
