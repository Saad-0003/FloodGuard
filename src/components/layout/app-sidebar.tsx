"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const GROUPS = ["Workspace", "Analysis", "System"] as const;

interface AppSidebarProps {
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function AppMobileNav({ onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className={cn("flex flex-col gap-1", className)}>
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-0.5 px-3 text-[11px] font-medium uppercase leading-none tracking-wide text-muted-foreground/80">{group}</p>
          <div className="flex flex-col">
            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-surface-3 hover:text-foreground",
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary" : "text-muted-foreground/80")} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AppSidebar({ onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex h-full flex-col bg-surface-1 text-foreground max-md:pb-[env(safe-area-inset-bottom)] max-md:pl-[env(safe-area-inset-left)] max-md:pt-[env(safe-area-inset-top)]", className)}>
      <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
        <Link href="/" onClick={onNavigate} aria-label="FloodGuard AI home" className="max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center max-md:justify-center">
          <Logo tone="light" compact />
        </Link>
      </div>

      <div className="shrink-0 border-b border-border px-4 py-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Flood intelligence for Pakistan
        </p>
      </div>

      <nav className="fg-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-4" aria-label="Main navigation">
        {GROUPS.map((group) => (
          <div key={group} className={cn(group === "System" && "mt-auto")}>
            <p className="mb-1.5 px-3 text-[11px] font-medium text-muted-foreground/70">{group}</p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={item.description}
                    className={cn(
                      "relative flex h-10 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 max-md:h-11",
                      active
                        ? "bg-surface-3 text-foreground"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {active && (
                      <span className="absolute left-0 top-2.5 h-5 w-[2px] rounded-full bg-primary max-md:top-3" aria-hidden />
                    )}
                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground/80")} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border px-4 py-3.5">
        <p className="text-[10px] text-muted-foreground/70">FloodGuard AI · v0.1.0</p>
      </div>
    </div>
  );
}
