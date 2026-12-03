import { useAuth } from "../../hooks/useAuth";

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
  const displayName = fullName || email.split("@")[0] || "User";
  const initials = getInitials(fullName, email);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 bg-[#171717] px-6 py-4 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3 pl-12 lg:pl-0" />

      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-white">
          {initials}
        </div>
        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-white">{displayName}</p>
          {email && <p className="text-xs text-neutral-400">{email}</p>}
        </div>
      </div>
    </header>
  );
}
