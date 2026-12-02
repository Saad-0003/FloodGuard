"use client";

import { useState } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useLocalStorage<boolean>("floodguard.sidebar-collapsed.v1", false);
  const [hoverOpen, setHoverOpen] = useState(false);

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
          "fixed inset-y-0 left-0 z-50 hidden overflow-hidden transition-[width,transform,opacity,box-shadow] duration-300 ease-out lg:block",
          showExpanded
            ? "w-[248px] translate-x-0 opacity-100 shadow-float"
            : "w-0 -translate-x-full opacity-0 shadow-none",
          collapsed && "border-r border-border/60 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1a29]/90",
        )}
      >
        <div className="h-full w-[248px]">
          <AppSidebar
            collapsed={collapsed}
            onToggle={() => {
              if (collapsed) {
                setCollapsed(false);
                setHoverOpen(false);
              } else {
                setCollapsed(true);
              }
            }}
          />
        </div>
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[270px] border-0 bg-white p-0 dark:bg-[#0b1a29]">
          <AppSidebar onNavigate={() => setMobileNavOpen(false)} className="h-full" />
        </SheetContent>
      </Sheet>

      <div
        className="transition-[padding] duration-300 ease-out lg:pl-[var(--fg-sidebar-w)]"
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
        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
      </div>

      <Toaster
        position="bottom-right"
        theme="system"
        richColors
        closeButton
        toastOptions={{ className: "text-sm" }}
      />
    </div>
    </TooltipProvider>
  );
}
