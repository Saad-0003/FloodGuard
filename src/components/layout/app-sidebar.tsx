"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Database } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { IS_DEMO_MODE } from "@/lib/api";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const GROUPS = ["Workspace", "Analysis", "System"] as const;

interface AppSidebarProps {
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function AppSidebar({ onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex h-full flex-col bg-surface-1 text-foreground", className)}>
      <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
        <Link href="/" onClick={onNavigate} aria-label="FloodGuard AI home">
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
                      "relative flex h-10 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150",
                      active
                        ? "bg-surface-3 text-foreground"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {active && (
                      <span className="absolute left-0 top-2.5 h-5 w-[2px] rounded-full bg-primary" aria-hidden />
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
        <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-[11px] text-muted-foreground">
          <Database className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {IS_DEMO_MODE ? "Demo data · Tehsil model demo" : "Model live · other data demo"}
          </span>
        </div>
        <div className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Basemap</span>
            <span className="text-foreground/80">OpenStreetMap</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Data</span>
            <span className="text-foreground/80">{IS_DEMO_MODE ? "Local demo" : "Model + demo"}</span>
          </div>
        </div>
        <p className="mt-3 border-t border-border pt-2.5 text-[10px] text-muted-foreground/70">FloodGuard AI · v0.1.0</p>
      </div>
    </div>
  );
}
