"use client";

import { useState } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { useAppStore } from "@/lib/store/app-store";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useLocalStorage<boolean>("floodguard.sidebar-collapsed.v1", false);
  const [hoverOpen, setHoverOpen] = useState(false);
  const { theme } = useAppStore();

  const showExpanded = !collapsed || hoverOpen;

  return (
    <TooltipProvider delayDuration={250}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Hover strip: reveal the collapsed sidebar by hovering the left edge. */}
        {collapsed && (
          <div
            className="fixed inset-y-0 left-0 z-40 hidden w-2 lg:block"
            onMouseEnter={() => setHoverOpen(true)}
            aria-hidden
          />
        )}

        <aside
          onMouseEnter={() => collapsed && setHoverOpen(true)}
          onMouseLeave={() => setHoverOpen(false)}
          className={cn(
            "fixed inset-y-0 left-0 z-50 hidden overflow-hidden border-r border-border bg-surface-1 transition-[width,transform,opacity,box-shadow] duration-200 ease-survey lg:block",
            showExpanded
              ? "w-[248px] translate-x-0 opacity-100 shadow-float"
              : "w-0 -translate-x-full opacity-0 shadow-none",
          )}
        >
          <div className="h-full w-[248px]">
            <AppSidebar />
          </div>
        </aside>

        <div
          className="transition-[padding] duration-200 ease-survey max-md:pt-[calc(48px+env(safe-area-inset-top))] lg:pl-[var(--fg-sidebar-w)]"
          style={{ "--fg-sidebar-w": collapsed ? "0px" : "248px" } as React.CSSProperties}
        >
          <AppHeader
            onMenuClick={() => setMobileNavOpen((open) => !open)}
            mobileNavOpen={mobileNavOpen}
            onMobileNavOpenChange={setMobileNavOpen}
            sidebarCollapsed={collapsed}
            onToggleSidebar={() => {
              setCollapsed((value) => !value);
              setHoverOpen(false);
            }}
          />
          <main className="min-h-[calc(100vh-3.5rem)] max-md:min-h-[calc(100dvh-48px-env(safe-area-inset-top))]">{children}</main>
        </div>

        <Toaster
          position="bottom-right"
          theme={theme}
          closeButton
          duration={3000}
          mobileOffset={{ bottom: "max(12px, env(safe-area-inset-bottom))", left: "12px", right: "12px" }}
          toastOptions={{ className: "text-sm max-md:text-[13px]" }}
        />
      </div>
    </TooltipProvider>
  );
}
