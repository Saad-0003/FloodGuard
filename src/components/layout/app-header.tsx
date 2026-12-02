"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { Bell, ChevronRight, CircleHelp, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LocationSearch } from "@/components/map/location-search";
import { useAppStore } from "@/lib/store/app-store";
import { PAGE_META } from "@/lib/navigation";
import type { SearchResult } from "@/lib/types";
import { relativeTime } from "@/lib/utils";

interface AppHeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ onMenuClick, sidebarCollapsed = false, onToggleSidebar }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notifications, markNotificationsRead } = useAppStore();
  const [today, setToday] = useState("");
  const unread = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[pathname] ?? { title: "Workspace", description: "FloodGuard AI" };

  useEffect(() => {
    setToday(format(new Date(), "EEE, dd MMM yyyy"));
  }, []);

  function handleLocationSelect(result: SearchResult) {
    const params = new URLSearchParams();
    params.set("loc", result.id);
    params.set("lat", String(result.latitude));
    params.set("lng", String(result.longitude));
    params.set("name", result.name);
    params.set("province", result.province);
    router.push(`/risk-map?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="Open navigation">
        <Menu className="h-5 w-5" />
      </Button>

      {onToggleSidebar && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
        </Tooltip>
      )}

      <div className="hidden min-w-0 shrink-0 items-center gap-1.5 text-sm md:flex">
        <Link href="/" className="text-muted-foreground transition-colors hover:text-foreground">FloodGuard AI</Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
        <span className="truncate font-medium text-foreground">{meta.title}</span>
      </div>

      <div className="mx-auto hidden w-full max-w-sm md:block lg:max-w-md">
        <LocationSearch onSelect={handleLocationSelect} placeholder="Search city or district…" compact showOnlineOption />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1 xl:flex">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">Demo data · OSM tiles</span>
        </div>

        <div className="hidden text-right text-xs text-muted-foreground lg:block">
          <p className="font-medium text-foreground">{today || "—"}</p>
          <p className="text-[10px]">Pakistan standard time</p>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-bold text-white">
                  {unread}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Notifications</p>
                <p className="text-[11px] text-muted-foreground">Demo workspace activity</p>
              </div>
              {unread > 0 && (
                <Button variant="link" className="h-auto p-0 text-xs" onClick={markNotificationsRead}>Mark all read</Button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="flex gap-3 border-b border-border/60 px-4 py-3 last:border-0">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-muted-foreground/30" : "bg-brand-500"}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium">{n.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{n.description}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/70">{relativeTime(n.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" className="hidden gap-1.5 bg-card sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> DEMO MODE
            </Badge>
          </TooltipTrigger>
          <TooltipContent>All data in this workspace is illustrative.</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring" aria-label="User menu">
              <Avatar className="h-8 w-8 border border-border">
                <AvatarFallback>FG</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-xs font-semibold">Demo user</p>
              <p className="text-[11px] font-normal text-muted-foreground">frontend@floodguard.demo</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}><UserRound /> Profile (demo)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}><Settings2 /> Preferences</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}><CircleHelp /> About & attribution</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => toast.info("Demo mode", { description: "There is no account or sign-out in this frontend demo." })}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
