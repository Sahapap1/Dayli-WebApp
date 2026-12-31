import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  Wallet,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { toThaiError } from "../lib/errors";

type AuthMode = "login" | "signup" | "forgot";

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง";
  }
  if (lower.includes("email not confirmed")) {
    return "กรุณายืนยันอีเมลจากลิงก์ในกล่องข้อความก่อนเข้าสู่ระบบ";
  }
  if (lower.includes("user already registered")) {
    return "อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบแทน";
  }
  if (lower.includes("password should be at least")) {
    return "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร";
  }
  if (lower.includes("rate limit")) {
    return "ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่";
  }
  if (lower.includes("security purposes")) {
    return "ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่";
  }
  if (lower.includes("email address") && lower.includes("invalid")) {
    return "รูปแบบอีเมลไม่ถูกต้อง";
  }
  return toThaiError(message);
}

export default function LoginPage() {
  const { signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    "/dashboard";

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("กรุณากรอกอีเมล");
      return;
    }

    if (mode === "forgot") {
      setSubmitting(true);
      const { error } = await resetPassword(trimmedEmail);
      setSubmitting(false);

      if (error) {
        setErrorMessage(mapAuthError(error.message));
        return;
      }

      setSuccessMessage(
        "ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องข้อความ",
      );
      return;
    }

    if (password.length < 6) {
      setErrorMessage("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }

    if (mode === "signup" && password !== confirmPassword) {
      setErrorMessage("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setSubmitting(true);

    if (mode === "login") {
      const { error } = await signIn(trimmedEmail, password);
      setSubmitting(false);

      if (error) {
        setErrorMessage(mapAuthError(error.message));
        return;
      }

      navigate(from, { replace: true });
      return;
    }

    const { error, needsEmailConfirmation } = await signUp(
      trimmedEmail,
      password,
      fullName,
    );
    setSubmitting(false);

    if (error) {
      setErrorMessage(mapAuthError(error.message));
      return;
    }

    if (needsEmailConfirmation) {
      setSuccessMessage(
        "สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ",
      );
      setPassword("");
      setConfirmPassword("");
      setMode("login");
      return;
    }

    navigate(from, { replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-700">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-500/20">
            <Wallet size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-wide text-slate-900">DAYLI</h1>
          <p className="mt-1 text-sm text-blue-600">
            การเงินส่วนบุคคล
          </p>
        </div>

        {/* Auth Card */}
        <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-2xl sm:p-8">
          {/* Mode Tabs */}
          {mode !== "forgot" ? (
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg py-2.5 text-sm font-medium transition ${
                  mode === "login"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`rounded-lg py-2.5 text-sm font-medium transition ${
                  mode === "signup"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                สมัครสมาชิก
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-slate-900">
                ลืมรหัสผ่าน
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                กรอกอีเมลที่ใช้สมัครเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่
              </p>
            </div>
          )}

          {/* Feedback Alerts */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700"
            >
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-emerald-700"
              />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name (Sign up only) */}
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-medium text-slate-600"
                >
                  ชื่อ-นามสกุล
                </label>
                <div className="relative">
                  <User
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="เช่น สมชาย ใจดี"
                    className="w-full rounded-xl border border-slate-300 bg-surface py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-600"
              >
                อีเมล
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-surface py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Password */}
            {mode !== "forgot" && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-600"
                  >
                    รหัสผ่าน
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs text-blue-600 transition hover:text-blue-800"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Lock
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-surface py-3 pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}

            {/* Confirm Password */}
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-slate-600"
                >
                  ยืนยันรหัสผ่าน
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-surface py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={17} className="animate-spin" />}
              <span>
                {mode === "login"
                  ? submitting
                    ? "กำลังเข้าสู่ระบบ..."
                    : "เข้าสู่ระบบ"
                  : mode === "signup"
                    ? submitting
                      ? "กำลังสมัครสมาชิก..."
                      : "สมัครสมาชิก"
                    : submitting
                      ? "กำลังส่งอีเมล..."
                      : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
              </span>
            </button>
          </form>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="mt-4 w-full text-center text-sm text-slate-500 transition hover:text-slate-900"
            >
              กลับไปหน้าเข้าสู่ระบบ
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
