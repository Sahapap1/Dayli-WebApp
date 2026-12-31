import { useEffect, useRef, useState } from "react";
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
import { useSidebarSwipe } from "../../hooks/useSidebarSwipe";

interface NavItem {
  name: string;
  icon: LucideIcon;
  path?: string;
}

// Same width for every item, so icons line up while the group stays centered.
const ITEM_CONTENT = "flex w-36 items-center gap-3 whitespace-nowrap text-left";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useSidebarSwipe(sidebar, menuButton, open, setOpen);

  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const mainItems: NavItem[] = [
    { name: "ภาพรวม", icon: LayoutDashboard, path: "/dashboard" },
    { name: "บัญชี", icon: Landmark, path: "/accounts" },
    { name: "วางแผนงบ", icon: CalendarDays, path: "/planner" },
    { name: "เพิ่มรายการ", icon: Pencil, path: "/add-transaction" },
  ];

  const reportItems: NavItem[] = [
    { name: "รายการทั้งหมด", icon: ArrowLeftRight, path: "/transactions" },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    confirmation.current?.close();
    setOpen(false);
    navigate("/login", { replace: true });
  }

  // Keep the page behind the open mobile menu from scrolling.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.classList.add("max-lg:overflow-hidden");
    return () => root.classList.remove("max-lg:overflow-hidden");
  }, [open]);

  function renderItem(item: NavItem) {
    const Icon = item.icon;
    const selected = item.path
      ? location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`)
      : false;

    const className = `
      flex w-full items-center justify-center rounded-lg
      px-3 py-3 text-sm transition cursor-pointer
      ${
        selected
          ? "bg-blue-500/15 font-semibold text-blue-600"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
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
          <span className={ITEM_CONTENT}>
            <Icon size={18} className="shrink-0" />
            <span>{item.name}</span>
          </span>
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
        <span className={ITEM_CONTENT}>
          <Icon size={18} className="shrink-0" />
          <span>{item.name}</span>
        </span>
      </Link>
    );
  }

  return (
    <>
      {/* Mobile Menu Button: rides the sidebar's edge, using the same timing.
          4.375rem = 1rem margin on each side + the button's 38px width. */}
      <button
        ref={menuButton}
        type="button"
        onClick={() => setOpen(!open)}
        className={`
          fixed left-4 top-4 z-50 rounded-lg border border-slate-300 bg-surface p-2
          text-slate-900 transition duration-300 hover:bg-slate-100 lg:hidden
          ${open ? "translate-x-[calc(100vw-4.375rem)]" : "translate-x-0"}
        `}
        aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar: full screen on mobile. inset-y-0 sets the height there, since
          100vh is taller than the visible area on iOS. */}
      <aside
        ref={sidebar}
        className={`
          fixed inset-y-0 left-0 z-40 flex w-full touch-none flex-col shrink-0 lg:h-screen lg:w-64 lg:touch-auto
          border-r border-slate-200 bg-surface p-5 text-slate-900
          transition-transform duration-300 lg:sticky lg:top-0
          lg:translate-x-0 
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Brand */}
        <div className="mb-10 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500">
            <Wallet size={22} className="text-white" />
          </div>

          <div>
            <h1 className="font-bold tracking-wide text-slate-900">DAYLI</h1>
            <p className="text-xs text-blue-600">
              การเงินส่วนบุคคล
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav aria-label="เมนูหลัก" className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
          <p className="mb-3 px-3 text-center text-xs font-semibold text-slate-500">
            เมนูหลัก
          </p>

          <div className="space-y-2">{mainItems.map(renderItem)}</div>

          {/* Divider */}
          <div className="my-6 border-t border-slate-200" />

          {/* Report Navigation */}
          <section>
            <h2 className="mb-3 px-3 text-center text-xs font-semibold text-slate-500">
              รายงาน
            </h2>

            <div className="space-y-2">{reportItems.map(renderItem)}</div>
          </section>
        </nav>

        {/* Logout */}
        <div className="mt-auto border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => confirmation.current?.showModal()}
            className="flex w-full items-center justify-center rounded-lg px-3 py-3 text-sm text-slate-500 transition hover:bg-red-500/10 hover:text-red-600"
          >
            <span className={ITEM_CONTENT}>
              <LogOut size={18} className="shrink-0" />
              <span>ออกจากระบบ</span>
            </span>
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
        className="m-auto w-[90%] max-w-sm rounded-2xl border border-slate-300 bg-surface p-6 text-slate-900 shadow-2xl backdrop:bg-overlay"
      >
        <h2 className="mb-2 text-lg font-bold">ออกจากระบบ DAYLI?</h2>

        <p className="mb-6 text-sm text-slate-500">
          คุณจะต้องเข้าสู่ระบบใหม่เพื่อใช้งานบัญชีของคุณ
        </p>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => confirmation.current?.close()}
            className="rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-200"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
          >
            {loggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
          </button>
        </div>
      </dialog>
    </>
  );
}
