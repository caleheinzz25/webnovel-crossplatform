import { createRootRouteWithContext, Outlet, useRouterState, useNavigate } from "@tanstack/solid-router";
import { TanStackRouterDevtools } from "@tanstack/solid-router-devtools";
import { SolidQueryDevtools } from "@tanstack/solid-query-devtools";
import type { QueryClient } from "@tanstack/solid-query";
import { createSignal, Show, onMount } from "solid-js";
import { Header } from "../components/Header";
import { SidebarDrawer } from "../components/SidebarDrawer";
import { Footer } from "../components/Footer";
import { LoadingModal } from "../components/LoadingModal";
import { applyChromeTranslateCookie } from "../lib/translationService";
import { initTheme } from "../lib/theme";

interface MyRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  pendingComponent: () => <LoadingModal isRouterPending={true} />,
  component: RootComponent,
});

function RootComponent() {
  const [isSidebarOpen, setIsSidebarOpen] = createSignal(false);
  const routerState = useRouterState();
  const navigate = useNavigate();

  onMount(() => {
    initTheme();
    try {
      const savedLang = localStorage.getItem("autheria_target_language") || "id";
      if (savedLang && savedLang !== "original") {
        applyChromeTranslateCookie(savedLang);
      }
    } catch {}
  });

  const handleNavigate = (path: string) => {
    navigate({ to: path as any });
  };

  return (
    <div class="min-h-screen flex flex-col bg-[#0f141c] text-[#f1f5f9] relative">
      {/* Sleek Top Progress Bar during Route Transitions (Non-blocking) */}
      <Show when={routerState().isLoading}>
        <div class="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent overflow-hidden pointer-events-none">
          <div class="h-full bg-linear-to-r from-blue-500 via-indigo-500 to-cyan-400 animate-indeterminate shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
        </div>
      </Show>

      {/* Header */}
      <Header
        onToggleSidebar={() => setIsSidebarOpen(true)}
        activePath={routerState().location.pathname}
        onNavigate={handleNavigate}
      />

      {/* Sidebar Drawer */}
      <SidebarDrawer
        isOpen={isSidebarOpen()}
        onClose={() => setIsSidebarOpen(false)}
        activeRoute={routerState().location.pathname}
        onNavigate={handleNavigate}
      />

      {/* Main Content */}
      <main class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />

      {/* Devtools */}
      <TanStackRouterDevtools position="bottom-right" />
      <SolidQueryDevtools buttonPosition="bottom-left" />
    </div>
  );
}
