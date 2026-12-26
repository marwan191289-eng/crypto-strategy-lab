import { useEffect, useRef, useState } from "react";
import { Calculator } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { number } from "@/lib/format";
import { loadPreferences, savePreferences, type RiskSettings } from "@/lib/storage";

const defaults: RiskSettings = { accountSize: 10000, riskPct: 1, stopDistancePct: 2, targetDistancePct: 1 };

export function RiskCalculator() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<RiskSettings>(defaults);
  const ready = useRef(false);
  useEffect(() => {
    const saved = loadPreferences().risk;
    setSettings({ ...defaults, ...saved });
    ready.current = true;
  }, []);
  useEffect(() => {
    if (ready.current) savePreferences({ risk: settings });
  }, [settings]);
  const update = (key: keyof RiskSettings, value: number) => setSettings((current) => ({ ...current, [key]: Number.isFinite(value) ? Math.max(0, value) : 0 }));
  const riskAmount = settings.accountSize * settings.riskPct / 100;
  const position = settings.stopDistancePct > 0 ? riskAmount / (settings.stopDistancePct / 100) : 0;
  const reward = position * settings.targetDistancePct / 100;
  const fields: { key: keyof RiskSettings; label: string; step: string }[] = [
    { key: "accountSize", label: t.accountSize, step: "100" },
    { key: "riskPct", label: t.riskPerTrade, step: "0.1" },
    { key: "stopDistancePct", label: t.stopDistance, step: "0.1" },
    { key: "targetDistancePct", label: t.targetDistance, step: "0.1" },
  ];
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-center gap-3"><span className="rounded-lg bg-primary/10 p-2 text-primary"><Calculator size={18} /></span><div><h2 className="font-display text-xl font-semibold">{t.riskCalculator}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{t.riskCalcBody}</p></div></div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {fields.map((field) => <label key={field.key} className="text-xs text-muted-foreground"><span className="mb-1.5 block">{field.label}</span><input type="number" min="0" step={field.step} value={settings[field.key]} onChange={(event) => update(field.key, Number(event.target.value))} className="numeric h-10 w-full rounded-lg border border-input bg-secondary/60 px-3 text-sm text-foreground outline-hidden transition-colors focus:border-primary" /></label>)}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-5">
        <div><p className="text-[11px] leading-4 text-muted-foreground">{t.positionSize}</p><p className="numeric mt-1 font-display text-xl text-foreground">{number(position, 0)}</p></div>
        <div><p className="text-[11px] leading-4 text-muted-foreground">{t.maxLoss}</p><p className="numeric mt-1 font-display text-xl text-destructive">{number(riskAmount, 2)}</p></div>
        <div><p className="text-[11px] leading-4 text-muted-foreground">{t.potentialReward}</p><p className="numeric mt-1 font-display text-xl text-positive">{number(reward, 2)}</p></div>
      </div>
      <p className="mt-4 text-[11px] leading-5 text-muted-foreground">{t.riskDisclaimer}</p>
    </section>
  );
}
