import { Loader2 } from "lucide-react";

export function AuthLoadingScreen() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center text-slate-700">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={28} className="animate-spin text-blue-600" />
        <p className="text-sm text-slate-500">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</p>
      </div>
    </main>
  );
}
