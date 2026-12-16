"use client";

import React, { useEffect, useState } from "react";
import { BOM_ITEMS, BomItem } from "@/data/hardware";

const CATEGORIES: ("Alle" | BomItem["category"])[] = [
  "Alle",
  "230V Leistung & Schutz",
  "Logik, MCU & Watchdog",
  "VEVOR Auslauf-Sensorik",
  "Gehäuse, Stecker & Kabel",
];

export function BomTable() {
  const [category, setCategory] = useState<"Alle" | BomItem["category"]>("Alle");
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("destille-bom-checked");
      if (raw) setChecked(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem("destille-bom-checked", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filtered = BOM_ITEMS.filter((item) => {
    if (category !== "Alle" && item.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.spec.toLowerCase().includes(q) ||
      item.supplierHint.toLowerCase().includes(q)
    );
  });

  const doneCount = BOM_ITEMS.filter((i) => checked[i.id]).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer"
                style={{
                  backgroundColor: active ? "var(--copper)" : "var(--bg-card)",
                  borderColor: active ? "var(--copper)" : "var(--rule)",
                  color: active ? "#ffffff" : "var(--ink)",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bauteil suchen (z. B. HX711, Finder)…"
            className="w-full rounded-lg border px-3 py-1.5 text-xs sm:w-60"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--rule-strong)",
              color: "var(--ink)",
            }}
          />
          <span
            className="shrink-0 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--rule)",
            }}
          >
            {doneCount}/{BOM_ITEMS.length} da
          </span>
        </div>
      </div>

      <div className="grid gap-3">
        {filtered.map((item) => {
          const isDone = !!checked[item.id];
          return (
            <div
              key={item.id}
              onClick={() => toggle(item.id)}
              className="flex items-start gap-3 rounded-xl border p-3.5 sm:p-4 transition cursor-pointer"
              style={{
                backgroundColor: isDone ? "var(--bg-subtle)" : "var(--bg-card)",
                borderColor: isDone ? "var(--moss)" : "var(--rule)",
                opacity: isDone ? 0.82 : 1,
              }}
            >
              <input
                type="checkbox"
                checked={isDone}
                onChange={() => {}}
                aria-label={item.name}
                className="mt-1 h-4 w-4 shrink-0 accent-emerald-700"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-xs font-bold"
                      style={{
                        backgroundColor: "var(--copper-soft)",
                        color: "var(--copper)",
                      }}
                    >
                      {item.qty}
                    </span>
                    <span
                      className={`text-sm font-semibold sm:text-base ${
                        isDone ? "line-through" : ""
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    ca. {item.priceEst}
                  </span>
                </div>

                <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--ink-muted)" }}>
                  {item.spec}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className="rounded border px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--bg-paper)",
                      borderColor: "var(--rule)",
                      color: "var(--ink)",
                    }}
                  >
                    Bezugsquelle: {item.supplierHint}
                  </span>
                  {item.criticalNote && (
                    <span
                      className="rounded px-2 py-0.5 font-medium"
                      style={{
                        backgroundColor: "var(--amber-soft)",
                        color: "var(--amber)",
                      }}
                    >
                      ⚠ {item.criticalNote}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
