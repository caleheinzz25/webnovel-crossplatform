import { Component, Show, createSignal, onCleanup, onMount } from "solid-js";
import { Sparkles } from "lucide-solid";
import { Logo } from "./Logo";

export interface LoadingModalProps {
  isOpen?: boolean;
  title?: string;
  subtitle?: string;
  message?: string;
  isRouterPending?: boolean;
}

export const LoadingModal: Component<LoadingModalProps> = (props) => {
  const [dots, setDots] = createSignal(".");

  onMount(() => {
    const timer = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "." : prev + "."));
    }, 400);
    onCleanup(() => clearInterval(timer));
  });

  const shouldShow = () => props.isRouterPending || props.isOpen !== false;

  return (
    <Show when={shouldShow()}>
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-md bg-black/65 transition-all duration-300 animate-in fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="Loading modal"
      >
        <div class="relative max-w-sm w-full m-auto bg-[#121824] border border-[#232d3f] rounded-2xl p-6 sm:p-8 shadow-2xl shadow-blue-950/50 text-center overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Subtle Ambient Top Glow */}
          <div class="absolute -top-16 left-1/2 -translate-x-1/2 w-48 h-32 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />

          {/* Glowing Animated Spinner / Logo Box */}
          <div class="relative mx-auto mb-5 w-20 h-20 flex items-center justify-center">
            {/* Outer spinning gradient ring */}
            <div class="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 border-r-indigo-500 border-b-purple-500 animate-spin" />

            {/* Middle pulsing glow */}
            <div class="absolute inset-2 rounded-full bg-linear-to-tr from-blue-600/20 to-indigo-600/20 blur-sm animate-pulse" />

            {/* Inner logo badge */}
            <div class="relative w-12 h-12 rounded-xl bg-[#161c27] border border-[#2a364a] flex items-center justify-center shadow-inner">
              <Logo size={26} class="text-blue-400" />
            </div>
          </div>

          {/* Title & Status with animated dots */}
          <h3 class="text-base sm:text-lg font-bold text-white tracking-wide mb-1.5 flex items-center justify-center gap-1">
            <span>{props.title || "Memuat Konten"}</span>
            <span class="w-6 text-left font-mono text-blue-400">{dots()}</span>
          </h3>

          <p class="text-xs text-[#94a3b8] leading-relaxed max-w-xs mx-auto mb-6">
            {props.subtitle ||
              props.message ||
              "Menghubungkan ke database Autheria dan menyiapkan data terbaru..."}
          </p>

          {/* Sleek Indeterminate Progress Bar */}
          <div class="w-full bg-[#1a2332] rounded-full h-1.5 overflow-hidden border border-[#232d3f] relative">
            <div class="h-full bg-linear-to-r from-blue-500 via-indigo-500 to-cyan-400 rounded-full w-1/2 animate-indeterminate shadow-[0_0_12px_rgba(59,130,246,0.6)]" />
          </div>

          {/* Footer Badge */}
          <div class="mt-4 pt-3 border-t border-[#1e2736] flex items-center justify-center gap-2 text-[11px] text-[#64748b] font-mono">
            <Sparkles size={12} class="text-amber-400" />
            <span>Autheria Live Synchronizer</span>
          </div>
        </div>
      </div>
    </Show>
  );
};
