import { cn } from "@/lib/utils";
import { useI18n, fill } from "@/lib/i18n";
import { LATER_PERIOD_START, type Trade } from "@/lib/strategy";

export function TradeTally({ trades, className }: { trades: Trade[]; className?: string }) {
  const { t } = useI18n();
  const wins = trades.filter((trade) => trade.net > 0).length;
  const firstLater = trades.findIndex((trade) => trade.entryTime >= LATER_PERIOD_START);
  return (
    <div aria-label={fill(t.periodCaption, { wins, n: trades.length, net: "" })} className={cn("flex flex-wrap items-end gap-[3px]", className)}>
      {trades.map((trade, index) => (
        <span
          key={`${trade.entryTime}-${index}`}
          className={cn("w-[4px] rounded-full", trade.net > 0 ? "h-4 bg-positive" : "h-6 bg-destructive", index === firstLater && index > 0 && "ms-3")}
          title={`${trade.net > 0 ? "+" : "−"}${Math.abs(trade.net * 100).toFixed(2)}%`}
        />
      ))}
    </div>
  );
}
