import { bundledCandles, COINS, type Coin } from "./data/candles";
import { byPeriod, byYear, equityCurve, run, stats, type EquityPoint, type Stats, type StrategyConfig, type Trade } from "./strategy";

export { COINS, type Coin };

export interface CoinRecord {
  coin: Coin;
  trades: Trade[];
  all: Stats;
  first: Stats;
  later: Stats;
  years: { year: number; trades: Trade[]; stats: Stats }[];
  typicalWinPct: number;
  equity: EquityPoint[];
}

const cache: Partial<Record<Coin, CoinRecord>> = {};

export function buildRecord(coin: Coin, config: Partial<StrategyConfig> = {}): CoinRecord {
  const trades = run(bundledCandles(coin), config).trades;
  const periods = byPeriod(trades);
  const all = stats(trades);
  return {
    coin,
    trades,
    all,
    first: stats(periods.first),
    later: stats(periods.later),
    years: byYear(trades).map((year) => ({ ...year, stats: stats(year.trades) })),
    typicalWinPct: all.avgWinPct,
    equity: equityCurve(trades),
  };
}

export function recordFor(coin: Coin): CoinRecord {
  const cached = cache[coin];
  if (cached) return cached;
  const record = buildRecord(coin);
  cache[coin] = record;
  return record;
}

export function isCoin(value: unknown): value is Coin {
  return value === "BTC" || value === "ETH";
}
