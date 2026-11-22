import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";
import { useQueryClient } from "@tanstack/solid-query";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  ArrowLeft,
} from "lucide-solid";
import { Logo } from "../components/Logo";
import { loginUserApi } from "../services/api";

export const Route = createFileRoute("/login")({
  component: LoginComponent,
});

function LoginComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [identifier, setIdentifier] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [showPassword, setShowPassword] = createSignal(false);
  const [isLoading, setIsLoading] = createSignal(false);
  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [successMessage, setSuccessMessage] = createSignal<string | null>(null);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!identifier().trim()) {
      setErrorMessage("Silakan masukkan username atau email.");
      return;
    }
    if (!password()) {
      setErrorMessage("Silakan masukkan password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginUserApi(identifier(), password());
      if (res.success) {
        setSuccessMessage(res.message || "Login berhasil! Mengalihkan...");
        // Invalidate profile query so header, dropdown, and permissions update immediately
        queryClient.invalidateQueries({ queryKey: ["userProfile"] });

        setTimeout(() => {
          navigate({ to: "/" as any });
        }, 800);
      } else {
        setErrorMessage(res.message || "Gagal masuk. Periksa kembali username dan password Anda.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Terjadi kesalahan saat menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div class="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8">
      {/* Back button */}
      <div class="w-full max-w-md mb-4 flex justify-between items-center text-xs">
        <button
          onClick={() => navigate({ to: "/" as any })}
          class="flex items-center gap-1.5 text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Beranda</span>
        </button>
        <span class="text-[#64748b]">Autheria v0.1</span>
      </div>

      {/* Main Card */}
      <div class="w-full max-w-md bg-[#161c27] border border-[#232d3f] rounded-2xl shadow-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div class="absolute -top-20 -right-20 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div class="absolute -bottom-20 -left-20 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div class="text-center mb-6 relative">
          <div class="inline-flex items-center justify-center p-3 rounded-2xl bg-[#10151f] border border-[#232d3f] shadow-inner mb-3">
            <Logo size={36} class="drop-shadow-[0_0_12px_rgba(99,102,241,0.5)]" />
          </div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Masuk ke Autheria</h1>
          <p class="text-xs text-[#94a3b8] mt-1">
            Akses novel favorit, progres membaca, rak buku, dan panel admin.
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

        {/* Form */}
        <form onSubmit={handleSubmit} class="space-y-4">
          {/* Username / Email Field */}
          <div>
            <label class="block text-xs font-semibold text-[#cbd5e1] mb-1.5">
              Username atau Email
            </label>
            <div class="relative flex items-center">
              <User size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type="text"
                placeholder="Masukkan username atau email"
                value={identifier()}
                onInput={(e) => setIdentifier(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-3 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-semibold text-[#cbd5e1]">Password</label>
            </div>
            <div class="relative flex items-center">
              <Lock size={15} class="absolute left-3 text-[#64748b] pointer-events-none" />
              <input
                type={showPassword() ? "text" : "password"}
                placeholder="Masukkan password"
                value={password()}
                onInput={(e) => setPassword(e.currentTarget.value)}
                disabled={isLoading()}
                class="w-full bg-[#10151f] text-xs text-[#e2e8f0] placeholder-[#64748b] pl-9 pr-10 py-2.5 rounded-lg border border-[#232d3f] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword())}
                class="absolute right-3 text-[#64748b] hover:text-[#e2e8f0] transition-colors cursor-pointer"
                aria-label="Toggle password visibility"
              >
                <Show when={showPassword()} fallback={<Eye size={15} />}>
                  <EyeOff size={15} />
                </Show>
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading()}
            class="w-full mt-2 py-2.5 px-4 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Show
              when={isLoading()}
              fallback={
                <>
                  <LogIn size={15} />
                  <span>Masuk Sekarang</span>
                </>
              }
            >
              <Loader2 size={15} class="animate-spin" />
              <span>Memverifikasi akun...</span>
            </Show>
          </button>
        </form>

        {/* Footer switch to Register */}
        <div class="mt-6 pt-5 border-t border-[#232d3f] text-center text-xs text-[#94a3b8]">
          <span>Belum memiliki akun Autheria? </span>
          <button
            onClick={() => navigate({ to: "/register" as any })}
            class="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer ml-1 underline decoration-blue-500/40 hover:decoration-blue-400 transition-all"
          >
            Daftar Sekarang &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
