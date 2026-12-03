import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  iconClassName?: string;
  showText?: boolean;
  compact?: boolean;
  tone?: "light" | "dark";
}

/** Water waves inside a shield — reusable brand mark. Pure SVG, no image assets. */
export function Logo({
  className,
  iconClassName,
  showText = true,
  compact = false,
  tone = "dark",
}: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-lg",
          tone === "light" ? "bg-surface-3 ring-1 ring-line-strong" : "bg-primary/15 ring-1 ring-primary/25",
          compact ? "h-8 w-8" : "h-10 w-10",
          iconClassName,
        )}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={compact ? "h-5 w-5" : "h-6 w-6"}
          aria-hidden="true"
        >
          <path
            d="M20 2.5 34.5 8v11.2c0 9.1-6 14.9-14.5 18.3C11.5 34.1 5.5 28.3 5.5 19.2V8L20 2.5Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
            className="text-foreground"
          />
          <path
            d="M10.5 21.8c2.2-2.3 4.3-2.3 6.5 0s4.3 2.3 6.5 0 4.3-2.3 6 0"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            className="text-primary"
          />
          <path
            d="M10.5 27c2.2-2.3 4.3-2.3 6.5 0s4.3 2.3 6.5 0 4.3-2.3 6 0"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            className="text-primary/70"
          />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className={cn("font-semibold tracking-tight", compact ? "text-[14px]" : "text-base", tone === "light" ? "text-foreground" : "text-foreground")}>
            FloodGuard <span className="text-primary">AI</span>
          </div>
          {!compact && (
            <div className="mt-0.5 text-[10px] font-medium text-muted-foreground">
              Flood intelligence
            </div>
          )}
        </div>
      )}
    </div>
  );
}
