"use client";

import { useState } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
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

        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-[270px] border-0 bg-surface-1 p-0 max-sm:w-[min(84vw,300px)]">
            <AppSidebar onNavigate={() => setMobileNavOpen(false)} className="h-full" />
          </SheetContent>
        </Sheet>

        <div
          className="transition-[padding] duration-200 ease-survey lg:pl-[var(--fg-sidebar-w)]"
          style={{ "--fg-sidebar-w": collapsed ? "0px" : "248px" } as React.CSSProperties}
        >
          <AppHeader
            onMenuClick={() => setMobileNavOpen(true)}
            sidebarCollapsed={collapsed}
            onToggleSidebar={() => {
              setCollapsed((value) => !value);
              setHoverOpen(false);
            }}
          />
          <main className="min-h-[calc(100vh-3.5rem)] max-sm:min-h-[calc(100dvh-3.5rem)]">{children}</main>
        </div>

        <Toaster
          position="bottom-right"
          theme={theme}
          closeButton
          mobileOffset={{ bottom: "max(16px, env(safe-area-inset-bottom))", left: "12px", right: "12px" }}
          toastOptions={{ className: "text-sm" }}
        />
      </div>
    </TooltipProvider>
  );
}
