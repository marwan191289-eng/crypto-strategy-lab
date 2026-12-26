/** The only browser-persistence module in the frontend-only build. */
const STORAGE_KEY = "warroom.web.preferences.v1";

export interface RiskSettings {
  accountSize: number;
  riskPct: number;
  stopDistancePct: number;
  targetDistancePct: number;
}

export interface StoredPreferences {
  language?: string;
  priority?: string;
  risk?: Partial<RiskSettings>;
}

function read(): StoredPreferences {
  if (typeof window === "undefined") return {};
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) return {};
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" ? (parsed as StoredPreferences) : {};
  } catch {
    return {};
  }
}

export function loadPreferences(): StoredPreferences {
  return read();
}

export function savePreferences(patch: Partial<StoredPreferences>): void {
  if (typeof window === "undefined") return;
  try {
    const current = read();
    const next: StoredPreferences = {
      ...current,
      ...patch,
      ...(patch.risk ? { risk: { ...current.risk, ...patch.risk } } : {}),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing and storage quotas must not break the research screen.
  }
}
