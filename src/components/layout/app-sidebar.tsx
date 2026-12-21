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
                    "flex h-11 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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

export function AppSidebar({ collapsed, onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex h-full flex-col bg-surface-1 text-foreground max-md:pb-[env(safe-area-inset-bottom)] max-md:pl-[env(safe-area-inset-left)] max-md:pt-[env(safe-area-inset-top)]", className)}>
      <Link href="/" aria-label="FloodGuard AI home" className="flex h-14 shrink-0 items-center border-b px-4">
        <Logo compact showText={!collapsed} />
      </Link>
      <nav aria-label="Workspace" className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-5">
        {NAV_ITEMS.map(({href, icon: Icon, label, group}) => (
          <Link key={href} href={href} onClick={onNavigate} title={collapsed ? label : undefined}
            aria-label={label} aria-current={pathname === href ? "page" : undefined}
            className={cn("flex min-h-11 items-center gap-3 rounded-lg text-sm font-medium transition-colors",
              collapsed ? "justify-center" : "px-3",
              group === "System" && "mt-auto",
              pathname === href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-surface-3 hover:text-foreground")}>
            <Icon size={19} />{!collapsed && label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
