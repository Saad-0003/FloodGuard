"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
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
  const [preference, setPreference] = useLocalStorage<boolean>("floodguard.sidebar-collapsed.v1", false);
  const pathname = usePathname();
  const [mapExpanded, setMapExpanded] = useState(false);
  const isMap = pathname === "/risk-map";
  const collapsed = isMap ? !mapExpanded : preference;
  const { theme } = useAppStore();

  return (
    <TooltipProvider delayDuration={250}>
      <div
        className="min-h-screen bg-background text-foreground"
        style={{ "--fg-sidebar-w": collapsed ? "4rem" : "14rem" } as React.CSSProperties}
      >
        <a className="sr-only focus:not-sr-only focus:fixed focus:z-[90] focus:bg-card focus:p-3" href="#workspace">Skip to content</a>
        <aside className="fixed inset-y-0 left-0 z-50 hidden w-[var(--fg-sidebar-w)] overflow-hidden border-r bg-surface-1 transition-[width] duration-200 ease-survey lg:block">
          <AppSidebar collapsed={collapsed} />
        </aside>

        <div
          className="transition-[padding] duration-200 ease-survey max-md:pb-[calc(60px+env(safe-area-inset-bottom))] max-md:pt-[calc(48px+env(safe-area-inset-top))] lg:pl-[var(--fg-sidebar-w)]"
        >
          <AppHeader
            onMenuClick={() => setMobileNavOpen((open) => !open)}
            mobileNavOpen={mobileNavOpen}
            onMobileNavOpenChange={setMobileNavOpen}
            sidebarCollapsed={collapsed}
            onToggleSidebar={() => {
              if (isMap) setMapExpanded(!mapExpanded);
              else setPreference(!preference);
            }}
          />
          <main id="workspace" tabIndex={-1} className="min-h-[calc(100vh-3.5rem)] max-md:min-h-[calc(100dvh-108px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">{children}</main>
        </div>

        <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-surface-1 pb-[env(safe-area-inset-bottom)] text-xs font-medium text-muted-foreground md:hidden">
          {NAV_ITEMS.slice(0, 3).map(({href, icon: Icon}, i) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className="flex h-[59px] flex-col items-center justify-center gap-1 aria-[current=page]:text-primary">
              <Icon size={20} />{["Home", "Map", "Predict"][i]}
            </Link>
          ))}
          <button className={cn("flex flex-col items-center justify-center gap-1", NAV_ITEMS.slice(3).some(item => item.href === pathname) && "text-primary")}
            aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(!mobileNavOpen)}>
            <Ellipsis size={20} />More
          </button>
        </nav>
        <Toaster
          position="bottom-right"
          theme={theme}
          closeButton
          duration={3000}
          mobileOffset={{ bottom: "calc(72px + env(safe-area-inset-bottom))", left: "12px", right: "12px" }}
          toastOptions={{ className: "text-sm max-md:text-[13px]" }}
        />
      </div>
    </TooltipProvider>
  );
}
