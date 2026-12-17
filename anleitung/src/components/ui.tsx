"use client";

import React, { useEffect, useState } from "react";

const NAV_ITEMS = [
  { href: "#vevor", num: "01", label: "VEVOR & Prinzip" },
  { href: "#schaltplaene", num: "02", label: "Schaltpläne" },
  { href: "#pin-explorer", num: "03", label: "Pin-Explorer" },
  { href: "#stueckliste", num: "04", label: "Stückliste" },
  { href: "#aufbau", num: "05", label: "Löten & 230V" },
  { href: "#gehaeuse-3d", num: "06", label: "Auslauf-3D" },
  { href: "#endmontage-3d", num: "07", label: "3D-Montage" },
  { href: "#inbetriebnahme", num: "08", label: "Flash & App" },
];

export function StickyHeader() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [active, setActive] = useState<string>("#vevor");

  useEffect(() => {
    const saved = window.localStorage.getItem("destille-theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  useEffect(() => {
    const ids = NAV_ITEMS.map((i) => i.href.slice(1));
    const onScroll = () => {
      let current = "#vevor";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) {
          current = `#${id}`;
        }
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("destille-theme", next);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-paper) 90%, transparent)",
        borderColor: "var(--rule)",
      }}
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <span
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold text-white"
              style={{ backgroundColor: "var(--copper)" }}
            >
              AD
            </span>
            <div className="truncate">
              <span className="font-semibold tracking-tight text-sm sm:text-base">
                Auto-Distill
              </span>
              <span
                className="ml-2 hidden sm:inline font-mono text-xs"
                style={{ color: "var(--ink-muted)" }}
              >
                VEVOR 800 W · Auslauf-Dichteregelung · v1.3.0
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://github.com/D3njo/auto-distill/releases"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-2.5 py-1 font-mono text-xs font-medium transition hover:opacity-80"
              style={{
                borderColor: "var(--rule-strong)",
                backgroundColor: "var(--bg-card)",
                color: "var(--ink)",
              }}
            >
              <span className="sm:hidden">APK ↗</span>
              <span className="hidden sm:inline">APK &amp; Release ↗</span>
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Darstellung umschalten"
              className="rounded-full border px-2.5 py-1 font-mono text-xs font-medium transition cursor-pointer"
              style={{
                borderColor: "var(--rule-strong)",
                backgroundColor: "var(--bg-card)",
                color: "var(--ink)",
              }}
            >
              {theme === "light" ? "◐ Cockpit" : "☀ Labor"}
            </button>
          </div>
        </div>

        {/* Kompakte horizontal wischbare Pill-Navigation statt riesiger Buttons */}
        <nav
          aria-label="Kapitelnavigation"
          className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 sm:mx-0 sm:px-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition"
                style={{
                  backgroundColor: isActive ? "var(--copper)" : "var(--bg-card)",
                  borderColor: isActive ? "var(--copper)" : "var(--rule)",
                  color: isActive ? "#ffffff" : "var(--ink)",
                }}
              >
                <span
                  className="font-mono text-[11px]"
                  style={{ opacity: isActive ? 0.9 : 0.65 }}
                >
                  {item.num}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function Section({
  id,
  kicker,
  title,
  lead,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-28 border-t py-10 sm:py-14"
      style={{ borderColor: "var(--rule)" }}
    >
      <div className="mb-6 sm:mb-8">
        <div
          className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-widest"
          style={{ color: "var(--copper)" }}
        >
          Kapitel {kicker}
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {lead && (
          <p
            className="mt-2.5 max-w-3xl text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--ink-muted)" }}
          >
            {lead}
          </p>
        )}
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

export function Callout({
  tone = "note",
  title,
  children,
}: {
  tone?: "warn" | "ok" | "note" | "danger";
  title: string;
  children: React.ReactNode;
}) {
  const styles = {
    danger: { bg: "var(--danger-soft)", border: "var(--danger)", badge: "LEBENSGEFAHR · 230 V~" },
    warn: { bg: "var(--amber-soft)", border: "var(--amber)", badge: "WICHTIG" },
    ok: { bg: "var(--moss-soft)", border: "var(--moss)", badge: "PRÜFPUNKT" },
    note: { bg: "var(--cyan-soft)", border: "var(--cyan)", badge: "HINWEIS" },
  }[tone];

  return (
    <div
      className="rounded-xl border-l-4 p-4 sm:p-5"
      style={{
        backgroundColor: styles.bg,
        borderLeftColor: styles.border,
        borderTop: "1px solid var(--rule)",
        borderRight: "1px solid var(--rule)",
        borderBottom: "1px solid var(--rule)",
      }}
    >
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: styles.border }}
        >
          {styles.badge}
        </span>
        <strong className="text-sm font-semibold sm:text-base">{title}</strong>
      </div>
      <div className="text-sm leading-relaxed" style={{ color: "var(--ink)" }}>
        {children}
      </div>
    </div>
  );
}

export function Frame({
  title,
  subtitle,
  badge,
  minWidth = 760,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  minWidth?: number;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  return (
    <>
      <figure
        className="overflow-hidden rounded-xl border shadow-xs"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--rule)",
        }}
      >
        <figcaption
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
          style={{ borderColor: "var(--rule)", backgroundColor: "var(--bg-subtle)" }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {badge && (
                <span
                  className="rounded px-2 py-0.5 font-mono text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--copper-soft)",
                    color: "var(--copper)",
                  }}
                >
                  {badge}
                </span>
              )}
              <span className="text-sm font-semibold sm:text-base">{title}</span>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="rounded-md border px-2.5 py-1 font-mono text-xs font-medium transition hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--rule-strong)",
              color: "var(--ink)",
            }}
          >
            ⤢ Vollbild / Lupe
          </button>
        </figcaption>

        <div
          className="diagram-scroll p-3 sm:p-5"
          style={{ backgroundColor: "var(--bg-diagram)" }}
        >
          <div style={{ minWidth: `${minWidth}px` }}>{children}</div>
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-1.5 font-mono text-[11px] sm:hidden"
          style={{ borderColor: "var(--rule)", color: "var(--ink-faint)" }}
        >
          <span>← Schaltplan seitlich wischen →</span>
          <span>Maßstab 100 % lesbar</span>
        </div>
      </figure>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col p-3 sm:p-6"
          style={{ backgroundColor: "rgba(10, 14, 20, 0.88)" }}
        >
          <div
            className="mb-3 flex items-center justify-between rounded-lg border px-4 py-2.5"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
          >
            <div className="truncate font-semibold text-sm">{title}</div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-md px-3 py-1 font-mono text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--copper)" }}
            >
              ✕ Schließen
            </button>
          </div>
          <div
            className="flex-1 overflow-auto rounded-xl border p-4"
            style={{ backgroundColor: "var(--bg-diagram)", borderColor: "var(--rule)" }}
          >
            <div style={{ minWidth: `${Math.max(Math.round(minWidth * 1.45), 1240)}px` }}>{children}</div>
          </div>
        </div>
      )}
    </>
  );
}

export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code
      className="rounded px-1.5 py-0.5 font-mono text-[0.84em] font-medium"
      style={{
        backgroundColor: "var(--bg-subtle)",
        color: "var(--ink)",
        border: "1px solid var(--rule)",
      }}
    >
      {children}
    </code>
  );
}
