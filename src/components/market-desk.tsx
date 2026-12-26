import { ArrowDownRight, ArrowUpRight, RefreshCw } from "lucide-react";
import { useLiveDesks, type Desk } from "@/lib/live";
import { COINS, type Coin } from "@/lib/record";
import { fill, useI18n } from "@/lib/i18n";
import { price } from "@/lib/format";
import { RULES, type Side } from "@/lib/strategy";
import { cn } from "@/lib/utils";

function statusWord(desk: Desk, t: ReturnType<typeof useI18n>["t"]): string {
  if (desk.status === "waiting") return t.standBy;
  if (desk.status === "signal") return desk.side === "long" ? t.goLong : t.goShort;
  return desk.side === "long" ? t.inLong : t.inShort;
}

function coinName(coin: Coin, t: ReturnType<typeof useI18n>["t"]): string {
  return coin === "BTC" ? t.bitcoin : t.ethereum;
}

function DeskCard({ coin, desk }: { coin: Coin; desk: Desk }) {
  const { t } = useI18n();
  const active = desk.status !== "waiting";
  const side: Side = desk.side ?? "long";
  const gauge = Number.isFinite(desk.gauge) ? Math.round(desk.gauge) : 0;
  return (
    <article className="panel relative overflow-hidden p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-2xl font-semibold tracking-wide text-foreground">{coin}<span className="ms-2 text-sm font-normal text-muted-foreground">/ USDT</span></p>
          <p className="mt-1 text-sm text-muted-foreground">{coinName(coin, t)}</p>
        </div>
        <span className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]", desk.trendUp ? "border-positive/30 bg-positive/10 text-positive" : "border-destructive/30 bg-destructive/10 text-destructive")}>
          {desk.trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{desk.trendUp ? t.uptrend : t.downtrend}
        </span>
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={cn("font-display text-3xl font-bold tracking-tight sm:text-4xl", active ? "text-accent" : "text-foreground")}>{statusWord(desk, t)}</p>
          <p className="numeric mt-2 text-sm text-muted-foreground"><span className="text-foreground">{price(desk.price)}</span> USDT</p>
        </div>
        <div className="text-end">
          <p className="text-xs text-muted-foreground">{t.rsiGauge}</p>
          <p className="numeric font-display text-2xl text-foreground">{Number.isFinite(desk.gauge) ? gauge : "—"}</p>
        </div>
      </div>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-secondary" aria-label={`${t.rsiGauge}: ${gauge}`}>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(0, Math.min(100, gauge))}%` }} />
      </div>
      {active ? (
        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-4">
          {[{ label: t.entry, value: desk.entry }, { label: t.target, value: desk.target }, { label: t.stop, value: desk.stop }].map((level) => <div key={level.label}><p className="text-[11px] text-muted-foreground">{level.label}</p><p className="numeric mt-1 text-sm text-foreground">{price(level.value ?? 0)}</p></div>)}
        </div>
      ) : <p className="mt-5 text-sm leading-6 text-muted-foreground">{fill(desk.trendUp ? t.waitingUp : t.waitingDown, { low: RULES.rsiLow, high: RULES.rsiHigh, gauge })}</p>}
      <p className="mt-4 text-[11px] text-muted-foreground/70">{side === "long" && active ? t.long : active ? t.short : t.noLevels}</p>
    </article>
  );
}

export function MarketDesk() {
  const { t } = useI18n();
  const live = useLiveDesks();
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-semibold text-foreground">{t.marketDesk}</h2>
            <span className={cn("rounded-full border px-2 py-0.5 text-[10px]", live.source === "live" ? "border-positive/30 text-positive" : "border-accent/30 text-accent")}>{live.source === "live" ? t.live : t.snapshot}</span>
          </div>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{t.marketDeskBody}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {live.updatedAt ? <span>{fill(t.updatedAt, { time: live.updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) })}</span> : <span>{live.loading ? t.checking : t.snapshot}</span>}
          <button type="button" onClick={() => void live.reload()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-foreground transition-colors hover:bg-secondary"><RefreshCw size={13} className={live.loading ? "animate-spin" : ""} />{t.retry}</button>
        </div>
      </div>
      {live.failed ? <p className="mb-4 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">{t.snapshot} · {t.researchOnly}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">{COINS.map((coin) => <DeskCard key={coin} coin={coin} desk={live.desks[coin]} />)}</div>
    </section>
  );
}
