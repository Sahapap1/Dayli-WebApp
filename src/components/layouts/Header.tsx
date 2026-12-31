import { useAuth } from "../../hooks/useAuth";
import ThemeSwitch from "./ThemeSwitch";

function getInitials(name: string, email?: string): string {
  const cleaned = name.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "U";
}

export default function Header() {
  const { user } = useAuth();

  const fullName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const email = user?.email ?? "";
  const displayName = fullName || email.split("@")[0] || "ผู้ใช้";
  const initials = getInitials(fullName, email);

  // Stays put on mobile, where the fixed menu button sits inside this bar.
  return (
    <header className="max-lg:sticky max-lg:top-0 max-lg:z-30 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-surface px-6 py-4 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3 pl-12 lg:pl-0" />

      <div className="flex items-center gap-3">
        <ThemeSwitch />
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-white">
          {initials}
        </div>
        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-slate-900">{displayName}</p>
          {email && <p className="text-xs text-slate-500">{email}</p>}
        </div>
      </div>
    </header>
  );
}
