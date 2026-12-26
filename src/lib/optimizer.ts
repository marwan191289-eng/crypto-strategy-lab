import { bundledCandles, type Coin } from "./data/candles";
import { byPeriod, run, stats, DEFAULT_RULES, type Stats, type StrategyConfig, type OptimizationPriority } from "./strategy";

export interface OptimizationResult {
  config: StrategyConfig;
  score: number;
  all: Stats;
  first: Stats;
  later: Stats;
  stressLater: Stats;
}

interface BaseResult {
  config: StrategyConfig;
  score: number;
  all: Stats;
  first: Stats;
  later: Stats;
}

function score(priority: OptimizationPriority, first: Stats, later: Stats): number {
  const stabilityPenalty = Math.abs(first.winRate - later.winRate) * 0.05;
  if (priority === "profit") return later.netPct + first.netPct * 0.35 - later.drawdownPct * 0.35 - stabilityPenalty;
  if (priority === "drawdown") return later.netPct * 0.3 + first.netPct * 0.1 - later.drawdownPct * 2 - stabilityPenalty;
  if (priority === "winRate") return later.winRate + first.winRate * 0.1 - later.drawdownPct * 0.2 + Math.min(later.netPct, 20) * 0.05 - stabilityPenalty;
  return later.netPct + first.netPct * 0.2 - later.drawdownPct * 1.8 - stabilityPenalty;
}

export function stressTest(coin: Coin, config: StrategyConfig): Stats {
  const stressed = run(bundledCandles(coin), {
    ...config,
    feePct: config.feePct * 2,
    slippageBps: config.slippageBps * 3,
  });
  return stats(byPeriod(stressed.trades).later);
}

/**
 * A deterministic, small walk-forward grid. It is research, not a claim that the
 * highest-ranked historical candidate will remain profitable.
 */
export function optimize(coin: Coin, priority: OptimizationPriority): OptimizationResult[] {
  const candles = bundledCandles(coin);
  const candidates: BaseResult[] = [];
  for (const trendLength of [50, 100, 150]) {
    for (const rsiLow of [3, 5, 8]) {
      for (const targetAtr of [0.25, 0.35, 0.5]) {
        for (const stopAtr of [6, 10, 14]) {
          for (const maxBars of [24, 36]) {
            const config: StrategyConfig = {
              ...DEFAULT_RULES,
              trendLength,
              rsiLow,
              rsiHigh: 100 - rsiLow,
              targetAtr,
              stopAtr,
              maxBars,
            };
            const trades = run(candles, config).trades;
            const periods = byPeriod(trades);
            const first = stats(periods.first);
            const later = stats(periods.later);
            if (first.trades < 30 || later.trades < 8) continue;
            candidates.push({ config, score: score(priority, first, later), all: stats(trades), first, later });
          }
        }
      }
    }
  }
  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((result) => ({ ...result, stressLater: stressTest(coin, result.config) }));
}

export const OPTIMIZATION_VARIATIONS = 162;
