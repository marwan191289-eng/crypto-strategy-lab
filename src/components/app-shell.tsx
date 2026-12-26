import { Activity, FlaskConical, ListOrdered, ShieldCheck } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", labelKey: "navDashboard", icon: Activity },
  { to: "/lab", labelKey: "navLab", icon: FlaskConical },
  { to: "/trades", labelKey: "navTrades", icon: ListOrdered },
  { to: "/rules", labelKey: "navRules", icon: ShieldCheck },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, dir } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <div dir={dir} className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-4">
            <Link to="/" className="group flex shrink-0 items-center gap-3" aria-label={t.appName}>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 font-display text-xl font-bold text-primary">W</span>
              <span className="hidden sm:block">
                <span className="block font-display text-lg font-bold tracking-[0.18em] text-foreground">{t.appName}</span>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{t.appTag}</span>
              </span>
            </Link>
            <nav className="hidden items-center gap-1 lg:flex" aria-label={t.appName}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                return <Link key={item.to} to={item.to} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors", active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}><Icon size={16} />{t[item.labelKey]}</Link>;
              })}
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-2 text-xs text-muted-foreground xl:flex"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{t.researchOnly}</span>
              <div className="flex rounded-lg border border-border bg-card p-1" aria-label={t.language}>
                {LANGUAGES.map((language) => <button key={language.value} type="button" onClick={() => setLang(language.value)} className={cn("rounded-md px-2 py-1 text-[11px] transition-colors", lang === language.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{language.label === "العربية" ? "ع" : language.label === "English" ? "EN" : "TR"}</button>)}
              </div>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto pb-3 lg:hidden" aria-label={t.appName}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return <Link key={item.to} to={item.to} className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs", active ? "bg-secondary text-foreground" : "text-muted-foreground")}><Icon size={14} />{t[item.labelKey]}</Link>;
            })}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-border/80">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-3 px-4 py-6 text-xs leading-5 text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>{t.disclaimer}</p>
          <p className="font-display tracking-[0.16em] text-foreground/60">WARROOM / RESEARCH TERMINAL</p>
        </div>
      </footer>
    </div>
  );
}
