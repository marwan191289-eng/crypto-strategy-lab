const LRM = "\u200E";

export function price(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const fixed = value >= 10000 ? Math.round(value).toString() : value.toFixed(2);
  const [whole = "0", cents] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return cents ? `${grouped}.${cents}` : grouped;
}

export function signedPct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${LRM}${sign}${Math.abs(value).toFixed(digits)}%${LRM}`;
}

export function pct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "∞";
  return `${LRM}${Math.abs(value).toFixed(digits)}%${LRM}`;
}

export function number(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "∞";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}

export function day(seconds: number, months: readonly string[]): string {
  const date = new Date(seconds * 1000);
  return `${date.getUTCDate()} ${months[date.getUTCMonth()] ?? ""} ${date.getUTCFullYear()}`;
}

export function clock(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
