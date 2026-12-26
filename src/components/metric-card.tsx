import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, detail, tone = "neutral", icon }: { label: string; value: string; detail?: string; tone?: "neutral" | "positive" | "negative" | "warning"; icon?: ReactNode }) {
  return (
    <div className="panel group relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        {icon ? <span className="text-muted-foreground transition-colors group-hover:text-primary">{icon}</span> : null}
      </div>
      <p className={cn("numeric mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl", tone === "positive" && "text-positive", tone === "negative" && "text-destructive", tone === "warning" && "text-accent", tone === "neutral" && "text-foreground")}>{value}</p>
      {detail ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p> : null}
    </div>
  );
}
