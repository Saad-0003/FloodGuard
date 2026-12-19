"use client";

import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface HistoricalOfflineNoticeProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Dismissible dark surface modal shown when the public archive cannot be
 * reached (offline, timeout, request failure) and bundled sample records are used.
 */
export function HistoricalOfflineNotice({ open, onOpenChange }: HistoricalOfflineNoticeProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-line-strong bg-surface-2">
        <DialogHeader className="gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong bg-surface-3 text-primary">
            <WifiOff className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle>Archive unavailable</DialogTitle>
            <DialogDescription className="mt-1">
              The public historical flood archive could not be reached, so this page is using its bundled sample records.
            </DialogDescription>
          </div>
        </DialogHeader>
        <p
          id="historical-offline-message"
          className="rounded-lg border border-border bg-surface-3 px-3 py-2.5 text-[13px] font-medium leading-relaxed text-foreground"
        >
          Sample data — the live archive is unavailable right now, so these are bundled sample records.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Dismiss
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
