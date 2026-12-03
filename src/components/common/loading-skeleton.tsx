import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function LoadingSkeleton({ variant = "card", className }: { variant?: "card" | "table" | "map"; className?: string }) {
  if (variant === "table") {
    return (
      <div className={cn("space-y-2", className)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 rounded-xl border border-border bg-card p-3">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-2.5 w-1/2" /></div>
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === "map") {
    return <Skeleton className={cn("h-full w-full rounded-xl bg-surface-2", className)} />;
  }
  return (
    <div className={cn("space-y-3 rounded-xl border border-border bg-card p-5", className)}>
      <Skeleton className="h-3.5 w-1/3" />
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-2.5 w-2/3" />
    </div>
  );
}
