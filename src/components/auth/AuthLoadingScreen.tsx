import { Loader2 } from "lucide-react";

export function AuthLoadingScreen() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 text-white">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={28} className="animate-spin text-blue-500" />
        <p className="text-sm text-neutral-400">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</p>
      </div>
    </main>
  );
}
