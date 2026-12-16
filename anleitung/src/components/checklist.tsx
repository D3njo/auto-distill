"use client";

import React, { useEffect, useState } from "react";
import { CHECKLIST_GROUPS } from "@/data/hardware";

export function CommissioningChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("destille-build-checklist");
      if (saved) setDone(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const toggle = (id: string) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem("destille-build-checklist", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetAll = () => {
    setDone({});
    try {
      window.localStorage.removeItem("destille-build-checklist");
    } catch {
      // ignore
    }
  };

  const total = CHECKLIST_GROUPS.reduce((acc, g) => acc + g.items.length, 0);
  const completed = CHECKLIST_GROUPS.reduce(
    (acc, g) => acc + g.items.filter((i) => done[i.id]).length,
    0
  );
  const pct = Math.round((completed / total) * 100);

  return (
    <div className="space-y-5">
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
        style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
      >
        <div className="min-w-[200px] flex-1">
          <div className="flex items-center justify-between font-mono text-xs font-semibold">
            <span>Bau- &amp; Prüf-Fortschritt (wird im Browser gespeichert)</span>
            <span>
              {completed}/{total} ({pct} %)
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--bg-subtle)" }}
          >
            <div
              className="h-full transition-all"
              style={{
                width: `${pct}%`,
                backgroundColor: pct === 100 ? "var(--moss)" : "var(--copper)",
              }}
            />
          </div>
        </div>

        {completed > 0 && (
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg border px-3 py-1.5 font-mono text-xs cursor-pointer"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--rule-strong)",
              color: "var(--ink)",
            }}
          >
            Zurücksetzen
          </button>
        )}
      </div>

      <div className="grid gap-4">
        {CHECKLIST_GROUPS.map((group) => (
          <div
            key={group.id}
            className="rounded-xl border p-4 sm:p-5"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
          >
            <h3 className="text-base font-bold">{group.title}</h3>
            <p className="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
              {group.subtitle}
            </p>

            <div className="mt-3.5 space-y-2.5">
              {group.items.map((item) => {
                const isChecked = !!done[item.id];
                return (
                  <label
                    key={item.id}
                    onClick={() => toggle(item.id)}
                    className="flex items-start gap-3 rounded-lg border p-3 transition cursor-pointer"
                    style={{
                      backgroundColor: isChecked ? "var(--moss-soft)" : "var(--bg-subtle)",
                      borderColor: isChecked ? "var(--moss)" : "var(--rule)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
                    />
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isChecked ? "line-through opacity-80" : ""
                        }`}
                      >
                        {item.label}
                      </div>
                      <p
                        className="mt-0.5 text-xs leading-relaxed"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {item.detail}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
