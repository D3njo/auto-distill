"use client";

import React, { useState } from "react";
import { DEVKIT_PINS, DevKitPin, PIN_GROUPS, PinGroup } from "@/data/hardware";

const GROUP_COLOR: Record<PinGroup, string> = {
  ssr: "#d97706",
  relay: "#dc2626",
  watchdog: "#7c3aed",
  hx711: "#059669",
  ds18b20: "#0284c7",
  oled: "#0d9488",
  buttons: "#2563eb",
  buzzer: "#ca8a04",
  power: "#475569",
  strap: "#991b1b",
  unused: "#94a3b8",
};

export function PinExplorer() {
  const [selectedGroup, setSelectedGroup] = useState<PinGroup | "all">("all");
  const [selectedPin, setSelectedPin] = useState<DevKitPin>(
    DEVKIT_PINS.find((p) => p.gpio === 1) ?? DEVKIT_PINS[0]
  );

  const leftPins = DEVKIT_PINS.filter((p) => p.header === "left");
  const rightPins = DEVKIT_PINS.filter((p) => p.header === "right");

  const isHighlighted = (pin: DevKitPin) => {
    if (selectedGroup === "all") return pin.group !== "unused";
    return pin.group === selectedGroup;
  };

  const activeGroupMeta =
    PIN_GROUPS.find((g) => g.id === selectedGroup) ?? PIN_GROUPS[0];

  const shortSilkscreen = (pin: DevKitPin, side: "left" | "right") => {
    if (pin.group === "strap") {
      return side === "left" ? `✕ ${pin.label}` : `${pin.label} ✕`;
    }
    if (pin.signal && pin.group !== "unused" && pin.group !== "power") {
      const cleanSig = pin.signal
        .replace(/^PIN_/, "")
        .replace(/\s*\([^)]*\)/g, "")
        .replace("Hardware-Reset", "RESET")
        .trim();
      if (cleanSig.toUpperCase() === pin.label.toUpperCase()) return pin.label;
      return side === "left" ? `${cleanSig} · ${pin.label}` : `${pin.label} · ${cleanSig}`;
    }
    return pin.label;
  };

  return (
    <div className="space-y-4">
      {/* Gruppen-Filter-Pills */}
      <div className="flex flex-wrap gap-1.5">
        {PIN_GROUPS.map((g) => {
          const active = selectedGroup === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGroup(g.id);
                if (g.id !== "all") {
                  const first = DEVKIT_PINS.find((p) => p.group === g.id);
                  if (first) setSelectedPin(first);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer"
              style={{
                backgroundColor: active ? g.color : "var(--bg-card)",
                borderColor: active ? g.color : "var(--rule)",
                color: active ? "#ffffff" : "var(--ink)",
              }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? "#ffffff" : g.color }}
              />
              <span>{g.label}</span>
            </button>
          );
        })}
      </div>

      {/* Aktive Gruppen-Erklärung */}
      <div
        className="rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--rule)",
          color: "var(--ink)",
        }}
      >
        <strong style={{ color: activeGroupMeta.color }}>{activeGroupMeta.label}:</strong>{" "}
        {activeGroupMeta.desc}
      </div>

      {/* Board-SVG + Live-Inspektor nebeneinander ab Desktop, mobil untereinander mit Scroll */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div
          className="diagram-scroll rounded-xl border p-3 sm:p-4"
          style={{
            backgroundColor: "var(--bg-diagram)",
            borderColor: "var(--rule)",
          }}
        >
          <div style={{ minWidth: "480px" }}>
            <svg viewBox="-55 0 730 630" className="w-full select-none font-mono">
              {/* PCB Grundkörper ESP32-S3-DevKitC-1 N8 */}
              <rect
                x="175"
                y="20"
                width="270"
                height="586"
                rx="14"
                fill="#18222f"
                stroke="#334155"
                strokeWidth="2.5"
              />

              {/* PCB Antennenbereich oben */}
              <rect
                x="220"
                y="26"
                width="180"
                height="48"
                rx="6"
                fill="#0f172a"
                stroke="#475569"
                strokeWidth="1.5"
              />
              <path
                d="M 245 62 L 245 38 L 265 38 L 265 56 L 285 56 L 285 38 L 305 38 L 305 56 L 325 56 L 325 38 L 365 38"
                fill="none"
                stroke="#d97706"
                strokeWidth="2.4"
              />

              {/* Metall-Schirmkappe ESP32-S3-WROOM-1 N8 */}
              <rect
                x="222"
                y="82"
                width="176"
                height="132"
                rx="8"
                fill="#cbd5e1"
                stroke="#64748b"
                strokeWidth="2"
              />
              <text
                x="310"
                y="132"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="#0f172a"
              >
                ESP32-S3
              </text>
              <text
                x="310"
                y="150"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="#9a3412"
              >
                WROOM-1 · N8
              </text>
              <text x="310" y="168" textAnchor="middle" fontSize="9.5" fill="#334155">
                Quad-Flash (kein Octal!)
              </text>
              <text x="310" y="196" textAnchor="middle" fontSize="9" fill="#475569">
                Klicke auf einen Pin!
              </text>

              {/* Stiftleisten-Beschriftung */}
              <text x="196" y="96" fontSize="10" fontWeight="700" fill="#94a3b8">
                J1
              </text>
              <text x="412" y="96" fontSize="10" fontWeight="700" fill="#94a3b8">
                J3
              </text>

              {/* Linke Stiftleiste (1..22) */}
              {leftPins.map((pin, idx) => {
                const y = 114 + idx * 21;
                const hi = isHighlighted(pin);
                const sel =
                  selectedPin.header === pin.header && selectedPin.index === pin.index;
                const col = GROUP_COLOR[pin.group];

                return (
                  <g
                    key={`L-${pin.index}`}
                    onClick={() => setSelectedPin(pin)}
                    className="cursor-pointer"
                    opacity={hi || sel ? 1 : 0.34}
                  >
                    {sel && (
                      <rect
                        x="-20"
                        y={y - 9.5}
                        width="224"
                        height="19"
                        rx="5"
                        fill={col}
                        fillOpacity="0.16"
                        stroke={col}
                        strokeWidth="1.4"
                      />
                    )}
                    <line
                      x1="142"
                      y1={y}
                      x2="194"
                      y2={y}
                      stroke={col}
                      strokeWidth={hi ? 2.2 : 1}
                    />
                    <circle
                      cx="194"
                      cy={y}
                      r={sel ? 6.2 : 4.8}
                      fill={pin.group === "unused" ? "#334155" : col}
                      stroke="#f8fafc"
                      strokeWidth={sel ? 2 : 1}
                    />
                    <text
                      x="135"
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fontWeight={hi ? "700" : "500"}
                      fill={pin.group === "strap" ? "var(--danger)" : "var(--ink)"}
                    >
                      {shortSilkscreen(pin, "left")}
                    </text>
                  </g>
                );
              })}

              {/* Rechte Stiftleiste (1..22) */}
              {rightPins.map((pin, idx) => {
                const y = 114 + idx * 21;
                const hi = isHighlighted(pin);
                const sel =
                  selectedPin.header === pin.header && selectedPin.index === pin.index;
                const col = GROUP_COLOR[pin.group];

                return (
                  <g
                    key={`R-${pin.index}`}
                    onClick={() => setSelectedPin(pin)}
                    className="cursor-pointer"
                    opacity={hi || sel ? 1 : 0.34}
                  >
                    {sel && (
                      <rect
                        x="416"
                        y={y - 9.5}
                        width="224"
                        height="19"
                        rx="5"
                        fill={col}
                        fillOpacity="0.16"
                        stroke={col}
                        strokeWidth="1.4"
                      />
                    )}
                    <line
                      x1="426"
                      y1={y}
                      x2="478"
                      y2={y}
                      stroke={col}
                      strokeWidth={hi ? 2.2 : 1}
                    />
                    <circle
                      cx="426"
                      cy={y}
                      r={sel ? 6.2 : 4.8}
                      fill={pin.group === "unused" ? "#334155" : col}
                      stroke="#f8fafc"
                      strokeWidth={sel ? 2 : 1}
                    />
                    <text
                      x="485"
                      y={y + 3.5}
                      fontSize="10"
                      fontWeight={hi ? "700" : "500"}
                      fill={pin.group === "strap" ? "var(--danger)" : "var(--ink)"}
                    >
                      {shortSilkscreen(pin, "right")}
                    </text>
                  </g>
                );
              })}

              {/* BOOT / RST Taster & 2x USB-C Buchsen unten auf dem DevKit */}
              <rect x="226" y="528" width="38" height="24" rx="4" fill="#475569" />
              <text x="245" y="544" textAnchor="middle" fontSize="9" fill="#ffffff">
                BOOT
              </text>
              <rect x="356" y="528" width="38" height="24" rx="4" fill="#475569" />
              <text x="375" y="544" textAnchor="middle" fontSize="9" fill="#ffffff">
                RST
              </text>

              <rect x="218" y="572" width="68" height="38" rx="6" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
              <text x="252" y="595" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                USB-OTG
              </text>
              <rect x="334" y="572" width="68" height="38" rx="6" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
              <text x="368" y="595" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                UART/FLASH
              </text>
            </svg>
          </div>
        </div>

        {/* Detail-Karte für den angeklickten Pin */}
        <div
          className="flex flex-col justify-between rounded-xl border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--rule)",
          }}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--rule)" }}>
              <div>
                <div className="font-mono text-xs uppercase" style={{ color: "var(--ink-muted)" }}>
                  {selectedPin.header === "left" ? "Linke Leiste J1" : "Rechte Leiste J3"} · Pin {selectedPin.index}
                </div>
                <h3 className="mt-0.5 font-mono text-xl font-bold">
                  {selectedPin.label}
                </h3>
              </div>
              <span
                className="rounded-full px-3 py-1 font-mono text-xs font-bold text-white"
                style={{ backgroundColor: GROUP_COLOR[selectedPin.group] }}
              >
                {selectedPin.signal ?? "Frei"}
              </span>
            </div>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-mono text-xs uppercase" style={{ color: "var(--ink-faint)" }}>
                  Ziel / Beschaltung
                </dt>
                <dd className="mt-0.5 font-medium">
                  {selectedPin.target ?? "Unbenutzt — frei lassen."}
                </dd>
              </div>

              {selectedPin.resistor && (
                <div>
                  <dt className="font-mono text-xs uppercase" style={{ color: "var(--ink-faint)" }}>
                    Zwingende Widerstände / Schutzbauteile
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold" style={{ color: "var(--copper)" }}>
                    {selectedPin.resistor}
                  </dd>
                </div>
              )}

              {selectedPin.voltage && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div
                    className="rounded-lg border p-2.5"
                    style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
                  >
                    <div className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      Soll-Pegel (Multimeter)
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold">
                      {selectedPin.voltage}
                    </div>
                  </div>
                  <div
                    className="rounded-lg border p-2.5"
                    style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
                  >
                    <div className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      Empf. Aderfarbe
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold">
                      {selectedPin.wireColor ?? "—"}
                    </div>
                  </div>
                </div>
              )}

              {selectedPin.testHint && (
                <div
                  className="rounded-lg border p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor:
                      selectedPin.group === "strap" ? "var(--danger-soft)" : "var(--moss-soft)",
                    borderColor:
                      selectedPin.group === "strap" ? "var(--danger)" : "var(--moss)",
                  }}
                >
                  <strong>Prüf-Tipp:</strong> {selectedPin.testHint}
                </div>
              )}
            </dl>
          </div>

          {/* Schnellauswahl aller aktiv genutzten Firmware-Pins */}
          <div className="mt-6 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
            <div className="mb-2 font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
              Direktwahl belegter Pins (Firmware pins.hpp)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEVKIT_PINS.filter(
                (p) => p.group !== "unused" && p.group !== "power" && p.group !== "strap"
              ).map((p) => {
                const active =
                  selectedPin.header === p.header && selectedPin.index === p.index;
                return (
                  <button
                    key={`${p.header}-${p.index}`}
                    type="button"
                    onClick={() => setSelectedPin(p)}
                    className="rounded border px-2 py-1 font-mono text-xs font-semibold transition cursor-pointer"
                    style={{
                      backgroundColor: active ? GROUP_COLOR[p.group] : "var(--bg-subtle)",
                      borderColor: active ? GROUP_COLOR[p.group] : "var(--rule)",
                      color: active ? "#ffffff" : "var(--ink)",
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
