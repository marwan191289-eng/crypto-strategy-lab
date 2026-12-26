import { useCallback, useEffect, useRef, useState } from "react";
import { bundledCandles, COINS, type Coin } from "./data/candles";
import { run, RULES, type Candle, type Side } from "./strategy";

export interface Desk {
  status: "waiting" | "signal" | "open";
  side?: Side;
  entry?: number;
  target?: number;
  stop?: number;
  price: number;
  gauge: number;
  trendUp: boolean;
}

type Kline = [openTime: number, open: string, high: string, low: string, close: string, volume: string, closeTime: number];

function deskFromRun(coin: Coin, candles: Candle[], current?: { price: number; open: number }): Desk {
  const result = run(candles);
  const base = { price: current?.price ?? result.close, gauge: result.rsi, trendUp: result.trendUp };
  if (result.open) {
    const { side, entry, target, stop } = result.open;
    return { ...base, status: "open", side, entry, target, stop };
  }
  if (result.signal) {
    const dir = result.signal.side === "long" ? 1 : -1;
    const entry = (current?.open ?? result.close) * (1 + (dir * RULES.slippageBps) / 10000);
    return {
      ...base,
      status: "signal",
      side: result.signal.side,
      entry,
      target: entry + dir * RULES.targetAtr * result.signal.atr,
      stop: entry - dir * RULES.stopAtr * result.signal.atr,
    };
  }
  return { ...base, status: "waiting" };
}

function snapshotDesks(): Record<Coin, Desk> {
  return {
    BTC: deskFromRun("BTC", bundledCandles("BTC")),
    ETH: deskFromRun("ETH", bundledCandles("ETH")),
  };
}

async function loadDesk(coin: Coin): Promise<Desk> {
  const response = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${coin}USDT&interval=4h&limit=1000`);
  if (!response.ok) throw new Error("prices unavailable");
  const rows = (await response.json()) as Kline[];
  const now = Date.now();
  const closed = rows.filter((row) => row[6] < now);
  const current = rows.find((row) => row[6] >= now);
  if (closed.length < RULES.trendLength + 1) throw new Error("not enough history");
  const candles = closed.map((row): Candle => [row[0] / 1000, +row[1], +row[2], +row[3], +row[4]]);
  return deskFromRun(coin, candles, current ? { price: +current[4], open: +current[1] } : undefined);
}

export interface LiveDesks {
  desks: Record<Coin, Desk>;
  loading: boolean;
  failed: boolean;
  source: "live" | "snapshot";
  updatedAt: Date | null;
  reload: () => Promise<void>;
}

export function useLiveDesks(): LiveDesks {
  const [desks, setDesks] = useState<Record<Coin, Desk>>(snapshotDesks);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState<"live" | "snapshot">("snapshot");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const mounted = useRef(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [btc, eth] = await Promise.all(COINS.map(loadDesk));
      if (!btc || !eth || !mounted.current) return;
      setDesks({ BTC: btc, ETH: eth });
      setUpdatedAt(new Date());
      setSource("live");
      setFailed(false);
    } catch {
      if (mounted.current) setFailed(true);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
    };
  }, [reload]);

  return { desks, loading, failed, source, updatedAt, reload };
}
