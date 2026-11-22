import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";
import { useQueryClient } from "@tanstack/solid-query";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Sparkles,
} from "lucide-solid";
import { Logo } from "../components/Logo";
import { registerUserApi, loginUserApi } from "../services/api";

export const Route = createFileRoute("/register")({
  component: RegisterComponent,
});

function RegisterComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [username, setUsername] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [confirmPassword, setConfirmPassword] = createSignal("");
  const [showPassword, setShowPassword] = createSignal(false);
  const [agreeTerms, setAgreeTerms] = createSignal(true);

  const [isLoading, setIsLoading] = createSignal(false);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [successMessage, setSuccessMessage] = createSignal<string | null>(null);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const userClean = username().trim();
    const emailClean = email().trim().toLowerCase();

    if (!userClean || userClean.length < 3) {
      setErrorMessage("Username harus terdiri dari minimal 3 karakter.");
      return;
    }
    if (!emailClean || !emailClean.includes("@")) {
      setErrorMessage("Silakan masukkan alamat email yang valid.");
      return;
    }
    if (password().length < 6) {
      setErrorMessage("Password minimal harus 6 karakter.");
      return;
    }
    if (password() !== confirmPassword()) {
      setErrorMessage("Konfirmasi password tidak cocok dengan password yang dimasukkan.");
      return;
    }
    if (!agreeTerms()) {
      setErrorMessage("Anda harus menyetujui ketentuan layanan Autheria.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerUserApi(userClean, emailClean, password());
      if (res.success) {
        setSuccessMessage("Pendaftaran berhasil! Mengalihkan ke halaman login...");
        
        // Auto-login attempt
        try {
          await loginUserApi(emailClean, password());
          queryClient.invalidateQueries({ queryKey: ["userProfile"] });
        } catch {}

        setTimeout(() => {
          navigate({ to: "/" as any });
        }, 1000);
      } else {
        setErrorMessage(res.message || "Gagal membuat akun.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Terjadi kesalahan saat pendaftaran akun.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div class="min-h-[85vh] flex flex-col justify-center items-center px-4 py-8">
      {/* Back to Home Header */}
      <div class="w-full max-w-md mb-4 flex justify-between items-center text-xs">
        <button
          onClick={() => navigate({ to: "/" as any })}
          class="flex items-center gap-1.5 text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Beranda</span>
        </button>
        <span class="text-[#64748b]">Daftar Akun Baru</span>
      </div>

      {/* Main Form Card */}
      <div class="w-full max-w-md bg-[#161c27] border border-[#232d3f] rounded-2xl shadow-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Glow aesthetics */}
        <div class="absolute -top-20 -left-20 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div class="absolute -bottom-20 -right-20 w-44 h-44 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Brand and Heading */}
        <div class="text-center mb-6 relative">
          <div class="inline-flex items-center justify-center p-3 rounded-2xl bg-[#10151f] border border-[#232d3f] shadow-inner mb-3">
            <Logo size={36} class="drop-shadow-[0_0_12px_rgba(99,102,241,0.5)]" />
          </div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Daftar Akun Autheria</h1>
          <p class="text-xs text-[#94a3b8] mt-1">
            Bergabunglah dengan komunitas pembaca, kumpulkan EXP, dan buka fitur interaktif.
          </p>
        </div>

        {/* Error Alert */}
        <Show when={errorMessage()}>
          <div class="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
            <AlertCircle size={16} class="shrink-0 text-red-400 mt-0.5" />
            <span>{errorMessage()}</span>
          </div>
        </Show>

        {/* Success Alert */}
        <Show when={successMessage()}>
          <div class="mb-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
            <CheckCircle2 size={16} class="shrink-0 text-emerald-400" />
            <span>{successMessage()}</span>
          </div>
        </Show>

        {/* Register Form */}
        <form onSubmit={handleSubmit} class="space-y-3.5">
          {/* Username */}
          <div>
            <label class="block text-xs font-semibold text-[#cbd5e1] mb-1">
              Username Pengguna
            </label>
            <div class="relative flex items-center">
              <User size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type="text"
                placeholder="misal: cultivator_99"
                value={username()}
                onInput={(e) => setUsername(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-3 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
              />
            </div>
            <span class="text-[10px] text-[#64748b] mt-0.5 block">Minimal 3 karakter tanpa spasi.</span>
          </div>

          {/* Email */}
          <div>
            <label class="block text-xs font-semibold text-[#cbd5e1] mb-1">
              Alamat Email
            </label>
            <div class="relative flex items-center">
              <Mail size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type="email"
                placeholder="nama@email.com"
                value={email()}
                onInput={(e) => setEmail(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-3 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label class="block text-xs font-semibold text-[#cbd5e1] mb-1">
              Password
            </label>
            <div class="relative flex items-center">
              <Lock size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type={showPassword() ? "text" : "password"}
                placeholder="Minimal 6 karakter"
                value={password()}
                onInput={(e) => setPassword(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-10 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword())}
                class="absolute right-3 text-[#64748b] hover:text-[#e2e8f0] transition-colors cursor-pointer"
              >
                <Show when={showPassword()} fallback={<Eye size={15} />}>
                  <EyeOff size={15} />
                </Show>
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label class="block text-xs font-semibold text-[#cbd5e1] mb-1">
              Konfirmasi Password
            </label>
            <div class="relative flex items-center">
              <Lock size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type={showPassword() ? "text" : "password"}
                placeholder="Ulangi password di atas"
                value={confirmPassword()}
                onInput={(e) => setConfirmPassword(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-3 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50 font-mono"
              />
            </div>
          </div>

          {/* Terms checkbox */}
          <div class="flex items-center gap-2 pt-1 text-[11px] text-[#94a3b8]">
            <input
              type="checkbox"
              id="terms"
              checked={agreeTerms()}
              onChange={(e) => setAgreeTerms(e.currentTarget.checked)}
              class="w-3.5 h-3.5 rounded border-[#232d3f] bg-[#10151f] text-blue-600 focus:ring-0 cursor-pointer"
            />
            <label for="terms" class="cursor-pointer select-none">
              Saya menyetujui aturan komunitas pembaca Autheria.
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading()}
            class="w-full mt-3 py-2.5 px-4 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Show
              when={isLoading()}
              fallback={
                <>
                  <UserPlus size={15} />
                  <span>Daftar Sekarang</span>
                </>
              }
            >
              <Loader2 size={15} class="animate-spin" />
              <span>Membuat akun Anda...</span>
            </Show>
          </button>
        </form>

        {/* Footer switch to Login */}
        <div class="mt-6 pt-5 border-t border-[#232d3f] text-center text-xs text-[#94a3b8]">
          <span>Sudah memiliki akun? </span>
          <button
            onClick={() => navigate({ to: "/login" as any })}
            class="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer ml-1 underline decoration-blue-500/40 hover:decoration-blue-400 transition-all"
          >
            Masuk ke Akun &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
