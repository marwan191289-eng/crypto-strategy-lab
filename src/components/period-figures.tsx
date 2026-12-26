import { fill, useI18n } from "@/lib/i18n";
import { signedPct } from "@/lib/format";
import type { Stats } from "@/lib/strategy";

export function PeriodFigures({ first, later }: { first: Stats; later: Stats }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <p className="text-xs leading-5 text-muted-foreground">{t.chosenPeriod}</p>
        <p className="numeric mt-2 font-display text-4xl font-semibold text-foreground">{Math.round(first.winRate)}<span className="ms-1 text-lg text-muted-foreground">%</span></p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{fill(t.periodCaption, { wins: first.wins, n: first.trades, net: signedPct(first.netPct, 1) })}</p>
      </div>
      <div className="border-s border-border ps-4">
        <p className="text-xs leading-5 text-muted-foreground">{t.checkedPeriod}</p>
        <p className="numeric mt-2 font-display text-4xl font-semibold text-primary">{Math.round(later.winRate)}<span className="ms-1 text-lg text-muted-foreground">%</span></p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{fill(t.periodCaption, { wins: later.wins, n: later.trades, net: signedPct(later.netPct, 1) })}</p>
      </div>
    </div>
  );
}
