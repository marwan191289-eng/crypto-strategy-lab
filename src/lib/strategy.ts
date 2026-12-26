/** Pure four-hour pullback research logic. No browser, React or network dependencies. */
export type Candle = [time: number, open: number, high: number, low: number, close: number];
export type Side = "long" | "short";
export type ExitReason = "TARGET" | "STOP" | "TIME";
export type OptimizationPriority = "balanced" | "profit" | "drawdown" | "winRate";

export interface StrategyConfig {
  rsiLength: number;
  rsiLow: number;
  rsiHigh: number;
  trendLength: number;
  atrLength: number;
  targetAtr: number;
  stopAtr: number;
  maxBars: number;
  /** Fee per side, in percent of the position. */
  feePct: number;
  /** Slippage per market fill, in basis points. */
  slippageBps: number;
}

export const DEFAULT_RULES: StrategyConfig = {
  rsiLength: 2,
  rsiLow: 5,
  rsiHigh: 95,
  trendLength: 100,
  atrLength: 14,
  targetAtr: 0.35,
  stopAtr: 10,
  maxBars: 36,
  feePct: 0.05,
  slippageBps: 2,
};

/** Backwards-compatible name used by the original app. */
export const RULES = DEFAULT_RULES;
export const WIN_RATE_TARGET = 80;
export const LATER_PERIOD_START = Date.UTC(2026, 0, 1) / 1000;

export interface Trade {
  entryTime: number;
  exitTime: number;
  side: Side;
  entry: number;
  exit: number;
  reason: ExitReason;
  /** Net return on the position after fees and slippage, as a fraction. */
  net: number;
}

export interface OpenTrade {
  side: Side;
  entryTime: number;
  entry: number;
  target: number;
  stop: number;
}

export interface Signal {
  side: Side;
  atr: number;
}

export interface Run {
  trades: Trade[];
  open: OpenTrade | null;
  signal: Signal | null;
  rsi: number;
  trendUp: boolean;
  close: number;
}

export interface Stats {
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  profitFactor: number;
  /** Sum of position returns, kept compatible with the original research. */
  netPct: number;
  /** Compounded full-position return, shown separately from netPct. */
  compoundedPct: number;
  /** Deepest fall from a running high of the additive return stream. */
  drawdownPct: number;
  worstPct: number;
  expectancyPct: number;
  avgWinPct: number;
  avgLossPct: number;
  payoffRatio: number;
  maxConsecutiveLosses: number;
}

function ewm(values: number[], alpha: number, minPeriods: number): number[] {
  const out = new Array<number>(values.length).fill(NaN);
  let prev = NaN;
  let seen = 0;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value === undefined || !Number.isFinite(value)) continue;
    prev = Number.isFinite(prev) ? prev + alpha * (value - prev) : value;
    seen++;
    if (seen >= minPeriods) out[i] = prev;
  }
  return out;
}

export function indicators(candles: Candle[], overrides: Partial<StrategyConfig> = {}) {
  const config = { ...DEFAULT_RULES, ...overrides };
  const close = candles.map((candle) => candle[4]);
  const up: number[] = [NaN];
  const down: number[] = [NaN];
  const range: number[] = [];
  for (let i = 0; i < candles.length; i++) {
    const candle = candles[i];
    if (!candle) continue;
    const [, , high, low] = candle;
    if (i === 0) {
      range.push(high - low);
      continue;
    }
    const previousClose = close[i - 1] ?? candle[4];
    const change = candle[4] - previousClose;
    up.push(Math.max(change, 0));
    down.push(Math.max(-change, 0));
    range.push(Math.max(high - low, Math.abs(high - previousClose), Math.abs(low - previousClose)));
  }
  const avgUp = ewm(up, 1 / config.rsiLength, config.rsiLength);
  const avgDown = ewm(down, 1 / config.rsiLength, config.rsiLength);
  const rsi = avgUp.map((value, i) => {
    const downValue = avgDown[i] ?? NaN;
    return value + downValue > 0 ? (100 * value) / (value + downValue) : NaN;
  });
  const atr = ewm(range, 1 / config.atrLength, config.atrLength);
  const trend = ewm(close, 2 / (config.trendLength + 1), config.trendLength);
  return { rsi, atr, trend };
}

/** A signal on one candle is entered at the next candle's open. */
export function run(candles: Candle[], overrides: Partial<StrategyConfig> = {}): Run {
  const config = { ...DEFAULT_RULES, ...overrides };
  const { rsi, atr, trend } = indicators(candles, config);
  const n = candles.length;
  if (n === 0) return { trades: [], open: null, signal: null, rsi: NaN, trendUp: false, close: 0 };
  const slip = config.slippageBps / 10000;
  const fee = config.feePct / 100;
  const signalAt = (i: number): Side | null => {
    const candle = candles[i];
    const trendValue = trend[i];
    const rsiValue = rsi[i];
    const atrValue = atr[i];
    if (!candle || trendValue === undefined || rsiValue === undefined || atrValue === undefined) return null;
    if (!Number.isFinite(trendValue) || !Number.isFinite(rsiValue) || !Number.isFinite(atrValue)) return null;
    if (rsiValue < config.rsiLow && candle[4] > trendValue) return "long";
    if (rsiValue > config.rsiHigh && candle[4] < trendValue) return "short";
    return null;
  };

  const trades: Trade[] = [];
  let open: OpenTrade | null = null;
  let i = 0;
  while (i < n - 1) {
    const side = signalAt(i);
    if (!side) {
      i++;
      continue;
    }
    const dir = side === "long" ? 1 : -1;
    const first = i + 1;
    const firstCandle = candles[first];
    if (!firstCandle) break;
    const entry = firstCandle[1] * (1 + dir * slip);
    const target = entry + dir * config.targetAtr * (atr[i] ?? 0);
    const stop = entry - dir * config.stopAtr * (atr[i] ?? 0);
    let exit: number | null = null;
    let reason: ExitReason = "TIME";
    let k = first;
    for (; k < n; k++) {
      const candle = candles[k];
      if (!candle) continue;
      const [, openPrice, high, low, close] = candle;
      // Conservative ambiguity handling: when one candle touches both, count the stop first.
      if (dir === 1 ? low <= stop : high >= stop) {
        exit = (dir === 1 ? Math.min(openPrice, stop) : Math.max(openPrice, stop)) * (1 - dir * slip);
        reason = "STOP";
        break;
      }
      if (dir === 1 ? high >= target : low <= target) {
        exit = target;
        reason = "TARGET";
        break;
      }
      if (k - first + 1 >= config.maxBars) {
        exit = close * (1 - dir * slip);
        reason = "TIME";
        break;
      }
    }
    if (exit === null) {
      open = { side, entryTime: firstCandle[0], entry, target, stop };
      i = n;
      break;
    }
    const exitCandle = candles[k];
    if (!exitCandle) break;
    trades.push({
      entryTime: firstCandle[0],
      exitTime: exitCandle[0],
      side,
      entry,
      exit,
      reason,
      net: (dir * (exit - entry)) / entry - 2 * fee,
    });
    i = k + 1;
  }

  const last = n - 1;
  const lastCandle = candles[last];
  const lastSide = !open && i === last ? signalAt(last) : null;
  return {
    trades,
    open,
    signal: lastSide ? { side: lastSide, atr: atr[last] ?? 0 } : null,
    rsi: rsi[last] ?? NaN,
    trendUp: lastCandle ? lastCandle[4] > (trend[last] ?? NaN) : false,
    close: lastCandle?.[4] ?? 0,
  };
}

export function stats(trades: Trade[]): Stats {
  let wins = 0;
  let losses = 0;
  let gain = 0;
  let loss = 0;
  let sum = 0;
  let peak = 0;
  let drawdown = 0;
  let worst = 0;
  let equity = 1;
  let consecutiveLosses = 0;
  let maxConsecutiveLosses = 0;
  for (const trade of trades) {
    if (trade.net > 0) {
      wins++;
      gain += trade.net;
      consecutiveLosses = 0;
    } else {
      losses++;
      loss -= trade.net;
      consecutiveLosses++;
      maxConsecutiveLosses = Math.max(maxConsecutiveLosses, consecutiveLosses);
    }
    sum += trade.net;
    peak = Math.max(peak, sum);
    drawdown = Math.max(drawdown, peak - sum);
    worst = Math.min(worst, trade.net);
    equity *= 1 + trade.net;
  }
  return {
    trades: trades.length,
    wins,
    losses,
    winRate: trades.length ? (100 * wins) / trades.length : 0,
    profitFactor: loss > 0 ? gain / loss : Infinity,
    netPct: 100 * sum,
    compoundedPct: 100 * (equity - 1),
    drawdownPct: 100 * drawdown,
    worstPct: 100 * worst,
    expectancyPct: trades.length ? (100 * sum) / trades.length : 0,
    avgWinPct: wins ? (100 * gain) / wins : 0,
    avgLossPct: losses ? (100 * loss) / losses : 0,
    payoffRatio: losses && gain > 0 ? gain / wins / (loss / losses) : Infinity,
    maxConsecutiveLosses,
  };
}

export function byPeriod(trades: Trade[]): { first: Trade[]; later: Trade[] } {
  return {
    first: trades.filter((trade) => trade.entryTime < LATER_PERIOD_START),
    later: trades.filter((trade) => trade.entryTime >= LATER_PERIOD_START),
  };
}

export function byYear(trades: Trade[]): { year: number; trades: Trade[] }[] {
  const years = new Map<number, Trade[]>();
  for (const trade of trades) {
    const year = new Date(trade.entryTime * 1000).getUTCFullYear();
    const list = years.get(year);
    if (list) list.push(trade);
    else years.set(year, [trade]);
  }
  return [...years.entries()].sort((a, b) => a[0] - b[0]).map(([year, list]) => ({ year, trades: list }));
}

export interface EquityPoint {
  time: number;
  equity: number;
  drawdown: number;
}

/** Full-position compounded research curve, starting at 100. */
export function equityCurve(trades: Trade[]): EquityPoint[] {
  const first = trades[0];
  if (!first) return [];
  let equity = 100;
  let peak = 100;
  const points: EquityPoint[] = [{ time: first.entryTime, equity, drawdown: 0 }];
  for (const trade of trades) {
    equity *= 1 + trade.net;
    peak = Math.max(peak, equity);
    points.push({ time: trade.exitTime, equity, drawdown: 100 * ((peak - equity) / peak) });
  }
  return points;
}
