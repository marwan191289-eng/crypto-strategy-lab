import type { Candle } from "../strategy";
import raw from "./candles.json";

export const COINS = ["BTC", "ETH"] as const;
export type Coin = (typeof COINS)[number];

const STEP = 4 * 60 * 60;
const packed = raw as Record<Coin, { start: number; ohlc: number[] }>;

export function bundledCandles(coin: Coin): Candle[] {
  const { start, ohlc } = packed[coin];
  const candles: Candle[] = [];
  for (let i = 0; i < ohlc.length; i += 4) {
    candles.push([
      start + (i / 4) * STEP,
      ohlc[i] ?? 0,
      ohlc[i + 1] ?? 0,
      ohlc[i + 2] ?? 0,
      ohlc[i + 3] ?? 0,
    ]);
  }
  return candles;
}
