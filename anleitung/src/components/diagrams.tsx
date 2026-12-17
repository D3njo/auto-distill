"use client";

import React from "react";

/**
 * 1. VEVOR Plug-&-Play System- & Auslauf-Übersicht
 */
export function VevorSystemDiagram() {
  return (
    <svg viewBox="0 0 960 440" className="w-full select-none font-sans">
      <defs>
        <marker id="arr-copper" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#9a3412" />
        </marker>
        <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#0284c7" />
        </marker>
        <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#1e6b45" />
        </marker>
      </defs>

      {/* Hintergrund-Zonen */}
      <rect x="14" y="16" width="295" height="408" rx="12" fill="#f7f3e8" stroke="#cfc5b2" strokeWidth="1.5" />
      <text x="28" y="40" fontSize="12" fontWeight="700" fill="#575046" letterSpacing="0.06em">
        A · VEVOR 4L DESTILLE (UNVERÄNDERT!)
      </text>

      <rect x="330" y="16" width="295" height="408" rx="12" fill="#eef6f2" stroke="#9ec5b0" strokeWidth="1.5" />
      <text x="344" y="40" fontSize="12" fontWeight="700" fill="#1e6b45" letterSpacing="0.06em">
        B · 3D-DRUCK AUSLAUF-EINHEIT (KLEMMBAR)
      </text>

      <rect x="646" y="16" width="300" height="408" rx="12" fill="#fbf5ef" stroke="#ddb89e" strokeWidth="1.5" />
      <text x="660" y="40" fontSize="12" fontWeight="700" fill="#9a3412" letterSpacing="0.06em">
        C · ZWEIKAMMER-STEUERBOX &amp; APP
      </text>

      {/* VEVOR Gerät */}
      {/* Haube mit Kopflüfter */}
      <rect x="52" y="66" width="176" height="92" rx="14" fill="#26272b" stroke="#111" strokeWidth="2" />
      <text x="140" y="92" textAnchor="middle" fontSize="12" fontWeight="700" fill="#f8fafc">
        VEVOR Kühlhaube
      </text>
      <text x="140" y="111" textAnchor="middle" fontSize="10.5" fill="#cbd5e1">
        Edelstahl-Kondensatorspirale
      </text>
      <rect x="78" y="122" width="124" height="24" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="140" y="138" textAnchor="middle" fontSize="10.5" fontFamily="monospace" fill="#7dd3fc">
        Kopflüfter 230 V~
      </text>

      {/* Gebürsteter Edelstahl-Auslaufblock vorne/rechts */}
      <rect x="218" y="138" width="54" height="58" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
      <line x1="226" y1="150" x2="264" y2="150" stroke="#94a3b8" strokeWidth="1" />
      <line x1="226" y1="162" x2="264" y2="162" stroke="#94a3b8" strokeWidth="1" />
      <text x="245" y="178" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e293b">
        VEVOR
      </text>
      <text x="245" y="189" textAnchor="middle" fontSize="8.5" fill="#334155">
        36×42 mm
      </text>
      {/* Senkrechtes Röhrchen */}
      <rect x="240" y="196" width="10" height="22" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />

      {/* Kessel-Unterteil */}
      <rect x="52" y="164" width="166" height="170" rx="10" fill="#32343a" stroke="#18181b" strokeWidth="2" />
      <text x="135" y="206" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">
        VEVOR 4L Kessel
      </text>
      <text x="135" y="225" textAnchor="middle" fontSize="10.5" fill="#d4d4d8">
        Brenngut innen unberührt
      </text>
      <rect x="70" y="252" width="130" height="36" rx="6" fill="#451a03" stroke="#f59e0b" strokeWidth="1.5" />
      <text x="135" y="274" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="#fde68a">
        Heizstab 750–800 W
      </text>

      {/* Hinweis Kohlebeutel */}
      <rect x="36" y="352" width="252" height="54" rx="8" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
      <text x="48" y="371" fontSize="10.5" fontWeight="700" fill="#92400e">
        Wichtig am VEVOR-Auslaufblock:
      </text>
      <text x="48" y="387" fontSize="10" fill="#78350f">
        Aktivkohle-Beutel komplett herausnehmen!
      </text>
      <text x="48" y="400" fontSize="9.5" fill="#92400e">
        U-Klemmschelle wird mit 2 mm TPU direkt aufgeklemmt.
      </text>

      {/* B: Auslauf-Messeinheit */}
      {/* Klemmbrücke + Tropfdach */}
      <rect x="352" y="96" width="250" height="66" rx="8" fill="#fffcf6" stroke="#1e6b45" strokeWidth="1.8" />
      <text x="366" y="117" fontSize="11.5" fontWeight="700" fill="#14532d">
        PETG-Klemmbrücke + Tropfdach
      </text>
      <text x="366" y="134" fontSize="10" fill="#334155">
        • 100-g-Wägezelle trocken oberhalb gelagert
      </text>
      <text x="366" y="149" fontSize="10" fill="#334155">
        • 2× TPU-Polster entkoppeln Lüftervibration
      </text>

      {/* Verbindung vom VEVOR-Block zur Klemmbrücke */}
      <path d="M 272 166 L 350 132" stroke="#1e6b45" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#arr-green)" />
      <text x="309" y="136" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e6b45">
        klemmt M3
      </text>

      {/* Mini-Papagei / Überlaufbecher */}
      <rect x="372" y="198" width="210" height="134" rx="10" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
      <line x1="444" y1="162" x2="444" y2="250" stroke="#334155" strokeWidth="1.8" />
      {/* DS18B20 Edelstahlhülse (hinter Titel-Banner für saubere Lesbarkeit) */}
      <rect x="514" y="162" width="11" height="128" rx="4" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
      <rect x="380" y="203" width="194" height="20" rx="5" fill="#e0f2fe" />
      <text x="477" y="217" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#0c4a6e">
        100 ml Borosilikat-Becher
      </text>
      <ellipse cx="444" cy="278" rx="30" ry="28" fill="#ffffff" stroke="#0369a1" strokeWidth="2" />
      <text x="444" y="275" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0c4a6e">
        50 ml Glas
      </text>
      <text x="444" y="288" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#0369a1">
        &lt; 80 g
      </text>
      <text x="532" y="255" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0f172a">
        DS18B20
      </text>
      <text x="532" y="268" fontSize="8.5" fill="#334155">
        Ø 6 V2A
      </text>

      {/* Tropfzulauf vom VEVOR-Röhrchen an den Becherboden */}
      <path d="M 245 218 L 245 298 L 372 298" fill="none" stroke="#0284c7" strokeWidth="2.4" markerEnd="url(#arr-blue)" />
      <text x="308" y="290" textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#0369a1">
        Zulauf unten (Silikon Ø 8)
      </text>

      {/* Überlauf ins Sammelglas */}
      <rect x="415" y="358" width="124" height="50" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
      <path d="M 477 332 L 477 355" stroke="#0284c7" strokeWidth="2.2" markerEnd="url(#arr-blue)" />
      <text x="477" y="380" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">
        Dein Sammelglas
      </text>
      <text x="477" y="396" textAnchor="middle" fontSize="9.5" fill="#475569">
        Überlauf ab erstem Tropfen
      </text>

      {/* C: Steuerbox */}
      {/* Netzkammer oben */}
      <rect x="664" y="62" width="264" height="148" rx="9" fill="#fff1eb" stroke="#9a3412" strokeWidth="1.8" />
      <text x="678" y="83" fontSize="11.5" fontWeight="700" fill="#7c2d12">
        Netzkammer 230 V~ (getrennt!)
      </text>
      <rect x="678" y="94" width="236" height="32" rx="6" fill="#ffffff" stroke="#dc2626" strokeWidth="1.4" />
      <text x="796" y="114" textAnchor="middle" fontSize="9.6" fontFamily="monospace" fontWeight="700" fill="#991b1b">
        Ausgang 1: Relais → Zero-Cross SSR
      </text>
      <rect x="678" y="134" width="236" height="30" rx="6" fill="#ffffff" stroke="#0284c7" strokeWidth="1.4" />
      <text x="796" y="153" textAnchor="middle" fontSize="9.6" fontFamily="monospace" fontWeight="700" fill="#075985">
        Ausgang 2: Dauer-230V (Kopflüfter)
      </text>
      <text x="678" y="184" fontSize="10" fill="#7c2d12">
        + Mean Well IRM-10-5 (5 V / 2 A) + Sicherung 5 A T
      </text>
      <text x="678" y="199" fontSize="9.5" fill="#9a3412">
        Kein Aufschneiden der VEVOR-Haube nötig!
      </text>

      {/* Logikkammer Mitte */}
      <rect x="664" y="224" width="264" height="112" rx="9" fill="#fffcf6" stroke="#475569" strokeWidth="1.8" />
      <text x="678" y="245" fontSize="11.5" fontWeight="700" fill="#0f172a">
        Logikkammer · ESP32-S3-DevKitC-1 N8
      </text>
      <text x="678" y="264" fontSize="10" fill="#334155">
        • HX711 (3,3 V, 10 SPS) + DS18B20 Auswertung
      </text>
      <text x="678" y="280" fontSize="10" fill="#334155">
        • Hardware-Watchdog STWD100NYWY3F (1,6 s)
      </text>
      <text x="678" y="296" fontSize="10" fill="#334155">
        • 800 W → 280 W → 400 W → 480 W → AUS ≤ 15,0 %
      </text>
      <text x="678" y="314" fontSize="9.6" fontFamily="monospace" fontWeight="700" fill="#1e6b45">
        GX12-5P Buchse (Schirm einseitig!)
      </text>

      {/* BeerBot Android App unten */}
      <rect x="664" y="350" width="264" height="58" rx="9" fill="#ffffff" stroke="#E6E8EC" strokeWidth="1.8" />
      <text x="796" y="373" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1B2430">
        Android App (BierBot-Brick Cockpit)
      </text>
      <text x="796" y="392" textAnchor="middle" fontSize="9.4" fontFamily="monospace" fill="#2F80ED">
        BLE + WLAN (192.168.4.1) parallel
      </text>

      {/* Verbindungsleitungen zwischen Zonen */}
      {/* GX12 Sensorkabel */}
      <path d="M 602 128 L 634 128 L 634 282 L 662 282" fill="none" stroke="#1e6b45" strokeWidth="2.4" markerEnd="url(#arr-green)" />
      {/* 230V Lüfterleitung */}
      <path d="M 664 149 L 642 149 L 642 54 L 140 54 L 140 64" fill="none" stroke="#0284c7" strokeWidth="2" markerEnd="url(#arr-blue)" />
      <text x="410" y="50" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0369a1">
        230 V~ Dauerstrom an VEVOR-Haubenstecker (Lüfter läuft immer durch)
      </text>
      {/* 230V Heizkessel */}
      <path d="M 664 110 L 650 110 L 650 420 L 135 420 L 135 336" fill="none" stroke="#9a3412" strokeWidth="2.2" markerEnd="url(#arr-copper)" />
      <text x="405" y="434" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#9a3412">
        230 V~ Vollwellen-Pakete (2,0 s Zyklus) an VEVOR-Kaltgerätebuchse (800 W Heizstab)
      </text>
    </svg>
  );
}

/**
 * 2. Echter 230-V-Leistungs- & Sicherheits-Schaltplan (Netzkammer)
 */
export function MainsSafetySchematic() {
  return (
    <svg viewBox="0 0 980 480" className="w-full select-none font-mono">
      {/* Hintergrund Netzkammer links / Schutztrennwand rechts */}
      <rect x="12" y="12" width="760" height="456" rx="10" fill="#fffdf9" stroke="#d9d1c3" strokeWidth="1.5" />
      <rect x="788" y="12" width="180" height="456" rx="10" fill="#f3f8f5" stroke="#9ec5b0" strokeWidth="1.5" />

      {/* 3,2 mm PETG-Schutztrennwand */}
      <line x1="780" y1="12" x2="780" y2="468" stroke="#dc2626" strokeWidth="4" strokeDasharray="10 6" />
      <text x="774" y="458" textAnchor="end" fontSize="10" fontWeight="700" fill="#b91c1c">
        3,2 mm PETG-Trennwand (≥ 8 mm Kriechstrecke)
      </text>

      <text x="28" y="36" fontSize="12" fontWeight="700" fill="#1c1915">
        NETZKAMMER 230 V~ / 50 Hz (alle Netzadern 1,5 mm² mit Aderendhülsen + WAGO 221)
      </text>
      <text x="802" y="36" fontSize="11.5" fontWeight="700" fill="#14532d">
        LOGIKSEITE (5 V DC)
      </text>

      {/* Netzeingang links PG11 */}
      <rect x="24" y="64" width="92" height="148" rx="6" fill="#f5efe2" stroke="#78716c" strokeWidth="1.8" />
      <text x="70" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1c1915">
        NETZ IN
      </text>
      <text x="70" y="99" textAnchor="middle" fontSize="9.5" fill="#575046">
        PG11 · Schuko
      </text>
      <text x="70" y="125" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">
        L (braun)
      </text>
      <text x="70" y="160" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">
        N (blau)
      </text>
      <text x="70" y="195" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803d">
        PE (gn/ge)
      </text>

      {/* Sicherung F1 5A träge in L */}
      <line x1="116" y1="121" x2="152" y2="121" stroke="#92400e" strokeWidth="3" />
      <rect x="152" y="109" width="66" height="24" fill="#ffffff" stroke="#1c1915" strokeWidth="2" />
      <line x1="152" y1="121" x2="218" y2="121" stroke="#92400e" strokeWidth="1.6" />
      <text x="185" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b91c1c">
        F1: 5 A träge
      </text>
      <text x="185" y="147" textAnchor="middle" fontSize="9.5" fill="#575046">
        5×20 mm (H)
      </text>

      {/* WAGO L-Verteiler nach Sicherung */}
      <line x1="218" y1="121" x2="262" y2="121" stroke="#92400e" strokeWidth="3" />
      <circle cx="262" cy="121" r="4.5" fill="#92400e" />
      <text x="262" y="106" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400e">
        WAGO L
      </text>

      {/* N-Schiene durchgehend */}
      <line x1="116" y1="156" x2="660" y2="156" stroke="#0284c7" strokeWidth="3" />
      <circle cx="290" cy="156" r="4.5" fill="#0284c7" />
      <circle cx="430" cy="156" r="4.5" fill="#0284c7" />
      <circle cx="620" cy="156" r="4.5" fill="#0284c7" />

      {/* PE-Schiene durchgehend */}
      <line x1="116" y1="191" x2="660" y2="191" stroke="#16a34a" strokeWidth="3" strokeDasharray="8 3" />
      <circle cx="310" cy="191" r="4.5" fill="#16a34a" />
      <circle cx="536" cy="191" r="4.5" fill="#16a34a" />
      <circle cx="640" cy="191" r="4.5" fill="#16a34a" />

      {/* Zweig 1 (unten links): Mean Well IRM-10-5 */}
      <line x1="262" y1="121" x2="262" y2="352" stroke="#92400e" strokeWidth="2.5" />
      <line x1="262" y1="352" x2="330" y2="352" stroke="#92400e" strokeWidth="2.5" />
      <line x1="290" y1="156" x2="290" y2="384" stroke="#0284c7" strokeWidth="2.5" />
      <line x1="290" y1="384" x2="330" y2="384" stroke="#0284c7" strokeWidth="2.5" />

      <rect x="330" y="330" width="190" height="78" rx="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
      <text x="425" y="353" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f8fafc">
        Mean Well IRM-10-5
      </text>
      <text x="425" y="370" textAnchor="middle" fontSize="9.5" fill="#94a3b8">
        230 V~ → 5,0 V DC / 2,0 A
      </text>
      <text x="340" y="356" fontSize="9.5" fill="#fdba74">AC/L</text>
      <text x="340" y="388" fontSize="9.5" fill="#7dd3fc">AC/N</text>
      <text x="510" y="356" textAnchor="end" fontSize="9.5" fill="#fca5a5">+V</text>
      <text x="510" y="388" textAnchor="end" fontSize="9.5" fill="#cbd5e1">-V</text>

      {/* 5V & GND rüber in die Logikkammer */}
      <line x1="520" y1="352" x2="804" y2="352" stroke="#dc2626" strokeWidth="2.4" />
      <line x1="520" y1="384" x2="804" y2="384" stroke="#334155" strokeWidth="2.4" />
      <rect x="804" y="334" width="150" height="68" rx="6" fill="#ffffff" stroke="#1e6b45" strokeWidth="1.6" />
      <text x="879" y="355" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626">
        +5 V Schiene (ESP 5V)
      </text>
      <text x="879" y="375" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
        Logik-GND (ESP GND)
      </text>
      <text x="879" y="393" textAnchor="middle" fontSize="9" fill="#575046">
        KEINE Verbindung zu PE!
      </text>

      {/* Zweig 2 (unten links/mitte): Ausgang 2 Kopflüfter Dauer-230V */}
      <circle cx="262" cy="264" r="4" fill="#92400e" />
      <line x1="262" y1="264" x2="330" y2="264" stroke="#92400e" strokeWidth="2.5" />
      <line x1="430" y1="156" x2="430" y2="246" stroke="#0284c7" strokeWidth="2.2" />
      <line x1="310" y1="191" x2="310" y2="300" stroke="#16a34a" strokeWidth="2.2" strokeDasharray="6 2" />
      <line x1="310" y1="300" x2="330" y2="300" stroke="#16a34a" strokeWidth="2.2" strokeDasharray="6 2" />

      {/* Sauber freigestellte Beschriftungs-Badges auf den N/PE-Schienen (kein Durchstreichen durch Adern!) */}
      <rect x="316" y="161" width="276" height="15" rx="3" fill="#fffdf9" />
      <text x="320" y="172" fontSize="9" fontWeight="700" fill="#0369a1">
        WAGO-Schiene Neutralleiter N (ungeschaltet)
      </text>
      <rect x="316" y="196" width="218" height="15" rx="3" fill="#fffdf9" />
      <text x="320" y="207" fontSize="9" fontWeight="700" fill="#15803d">
        ⏚ Schutzleiter PE (&lt; 0,3 Ω prüfen!)
      </text>

      <rect x="330" y="246" width="215" height="66" rx="7" fill="#eff8ff" stroke="#0284c7" strokeWidth="1.8" />
      <text x="437" y="266" textAnchor="middle" fontSize="11" fontWeight="700" fill="#075985">
        PG9 / Buchse 2: KOPFLÜFTER
      </text>
      <text x="437" y="283" textAnchor="middle" fontSize="9.5" fill="#0c4a6e">
        Dauer-230V hinter F1 (läuft immer!)
      </text>
      <text x="437" y="300" textAnchor="middle" fontSize="9.5" fill="#0369a1">
        → VEVOR Haubenstecker (Kühlung)
      </text>

      {/* Zweig 3 (Hauptpfad oben): Finder 40.61 Sicherheitsrelais -> Crydom Zero-Cross-SSR -> Heizkessel */}
      <line x1="262" y1="121" x2="336" y2="121" stroke="#92400e" strokeWidth="3" />

      {/* Finder 40.61 Box */}
      <rect x="336" y="56" width="150" height="86" rx="7" fill="#fff1f2" stroke="#dc2626" strokeWidth="2" />
      <text x="411" y="75" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991b1b">
        Finder 40.61 (16A)
      </text>
      {/* Schließer Kontakt Symbol 11 -> 14 */}
      <circle cx="364" cy="121" r="3.5" fill="#92400e" />
      <circle cx="456" cy="121" r="3.5" fill="#92400e" />
      <line x1="336" y1="121" x2="364" y2="121" stroke="#92400e" strokeWidth="2.8" />
      <line x1="364" y1="121" x2="450" y2="103" stroke="#dc2626" strokeWidth="2.8" />
      <line x1="456" y1="121" x2="486" y2="121" stroke="#dc2626" strokeWidth="2.8" />
      <text x="364" y="135" textAnchor="middle" fontSize="9.5" fill="#7f1d1d">11</text>
      <text x="456" y="135" textAnchor="middle" fontSize="9.5" fill="#7f1d1d">14 (NO)</text>
      <text x="411" y="95" textAnchor="middle" fontSize="9.5" fill="#991b1b">
        Spule A1/A2 = 5 V DC
      </text>

      {/* Verbindung Relais 14 -> SSR Klemme 1 */}
      <line x1="486" y1="121" x2="520" y2="121" stroke="#dc2626" strokeWidth="3" />

      {/* Crydom Zero-Cross SSR auf geerdeter Alu-Kühlplatte */}
      <rect x="514" y="48" width="154" height="100" rx="8" fill="#e2e8f0" stroke="#475569" strokeWidth="2.2" />
      <text x="591" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803d">
        Aluplatte 60×40×4 (auf PE!)
      </text>
      <rect x="526" y="70" width="130" height="68" rx="6" fill="#ffffff" stroke="#d97706" strokeWidth="2" />
      <text x="591" y="88" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#9a3412">
        Zero-Cross SSR
      </text>
      <text x="591" y="102" textAnchor="middle" fontSize="9" fill="#575046">
        Crydom ≥10A (Opto-Triac)
      </text>
      <text x="538" y="124" fontSize="9.5" fontWeight="700" fill="#991b1b">1~</text>
      <text x="634" y="124" fontSize="9.5" fontWeight="700" fill="#991b1b">2~</text>
      <line x1="554" y1="121" x2="628" y2="121" stroke="#d97706" strokeWidth="2.4" strokeDasharray="4 2" />

      {/* Erdung der Alu-Kühlplatte auf PE */}
      <line x1="536" y1="148" x2="536" y2="191" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="5 2" />

      {/* Ausgang 1: Heizkessel (C13 für VEVOR-Basis) */}
      <line x1="656" y1="121" x2="690" y2="121" stroke="#dc2626" strokeWidth="3" />
      <line x1="690" y1="121" x2="690" y2="246" stroke="#dc2626" strokeWidth="3" />
      <line x1="620" y1="156" x2="620" y2="246" stroke="#0284c7" strokeWidth="2.4" />
      <line x1="640" y1="191" x2="640" y2="246" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="6 2" />

      <rect x="576" y="246" width="184" height="72" rx="7" fill="#fff7ed" stroke="#9a3412" strokeWidth="2" />
      <text x="668" y="266" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#7c2d12">
        PG9 / Buchse 1: HEIZKESSEL
      </text>
      <text x="668" y="283" textAnchor="middle" fontSize="9.5" fill="#9a3412">
        VEVOR C13 Basis (800 W / 3,5 A)
      </text>
      <text x="668" y="300" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b91c1c">
        Bei 15 % vol allphasig L-getrennt!
      </text>

      {/* Steuerleitungen (5 V Kleinspannung) oberhalb des SSR-Kühlblechs durch den Trennwand-Schlitz */}
      <path d="M 460 56 L 460 40 L 804 40 L 804 82" fill="none" stroke="#dc2626" strokeWidth="1.8" />
      <text x="879" y="63" textAnchor="middle" fontSize="9" fontWeight="700" fill="#991b1b">
        Spule A1 (+5V) / A2 (Q2-C)
      </text>
      <rect x="804" y="70" width="150" height="46" rx="6" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
      <text x="879" y="89" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991b1b">
        Q2 (BC337) ← GPIO2
      </text>
      <text x="879" y="105" textAnchor="middle" fontSize="9" fill="#575046">
        + 1N4007 Ring an +5 V!
      </text>

      <path d="M 656 96 L 748 96 L 748 159 L 804 159" fill="none" stroke="#d97706" strokeWidth="1.8" />
      <rect x="804" y="136" width="150" height="46" rx="6" fill="#ffffff" stroke="#d97706" strokeWidth="1.5" />
      <text x="879" y="155" textAnchor="middle" fontSize="10" fontWeight="700" fill="#9a3412">
        Q1 (BC337) ← GPIO1
      </text>
      <text x="879" y="171" textAnchor="middle" fontSize="9" fill="#575046">
        SSR 3(+) = +5V, 4(-) = Q1-C
      </text>
    </svg>
  );
}

/**
 * 3. Echter Kleinspannungs-, BC337-Treiber- & STWD100-Watchdog-Schaltplan
 */
export function LowVoltageWatchdogSchematic() {
  return (
    <svg viewBox="0 0 980 510" className="w-full select-none font-mono">
      {/* Zwei Hauptspalten: Links 3x BC337 Treiberstufen + TO-92 Hilfe, Rechts STWD100 Watchdog + Flash-Brücke */}
      <rect x="12" y="12" width="500" height="486" rx="10" fill="#fffdf9" stroke="#d9d1c3" strokeWidth="1.5" />
      <rect x="526" y="12" width="442" height="486" rx="10" fill="#faf7ff" stroke="#c4b5fd" strokeWidth="1.5" />

      <text x="28" y="36" fontSize="12" fontWeight="700" fill="#1c1915">
        A · NPN-SCHALTSTUFEN Q1..Q3 (BC337-40 AN +5 V)
      </text>
      <text x="542" y="36" fontSize="12" fontWeight="700" fill="#5b21b6">
        B · HARDWARE-WATCHDOG STWD100NYWY3F (SOT-23-5)
      </text>

      {/* +5V Schiene oben links */}
      <line x1="36" y1="62" x2="488" y2="62" stroke="#dc2626" strokeWidth="2.8" />
      <text x="40" y="54" fontSize="10.5" fontWeight="700" fill="#dc2626">
        +5,0 V DC (vom Mean Well IRM-10-5)
      </text>

      {/* Detaillierte Stufe Q2 (Finder-Relais + Freilaufdiode 1N4007) */}
      {/* Relaisspule A1/A2 */}
      <line x1="250" y1="62" x2="250" y2="86" stroke="#dc2626" strokeWidth="2.2" />
      <rect x="218" y="86" width="64" height="52" rx="4" fill="#fff1f2" stroke="#dc2626" strokeWidth="2" />
      <text x="250" y="108" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991b1b">
        Finder
      </text>
      <text x="250" y="123" textAnchor="middle" fontSize="9.5" fill="#7f1d1d">
        A1 / A2
      </text>
      <text x="208" y="92" textAnchor="end" fontSize="9" fill="#dc2626">A1(+)</text>
      <text x="208" y="138" textAnchor="end" fontSize="9" fill="#334155">A2(-)</text>

      {/* Parallel dazu: Freilaufdiode D1 = 1N4007 (Kathodenring oben an +5V!) */}
      <line x1="250" y1="74" x2="334" y2="74" stroke="#dc2626" strokeWidth="1.8" />
      <line x1="334" y1="74" x2="334" y2="152" stroke="#334155" strokeWidth="1.8" />
      <line x1="250" y1="152" x2="334" y2="152" stroke="#334155" strokeWidth="1.8" />
      {/* Diodensymbol (zeigt nach oben zu +5V!) */}
      <polygon points="334,98 322,122 346,122" fill="#1c1915" />
      <line x1="320" y1="96" x2="348" y2="96" stroke="#dc2626" strokeWidth="3.2" />
      <text x="356" y="103" fontSize="9.5" fontWeight="700" fill="#b91c1c">
        D1: 1N4007
      </text>
      <text x="356" y="117" fontSize="9" fill="#575046">
        Ring zwingend an +5V!
      </text>

      {/* Kollektorleitung nach unten in NPN Q2 */}
      <line x1="250" y1="138" x2="250" y2="192" stroke="#334155" strokeWidth="2.2" />
      {/* NPN-Kreis Q2 */}
      <circle cx="236" cy="214" r="24" fill="#ffffff" stroke="#1c1915" strokeWidth="2" />
      <line x1="224" y1="198" x2="224" y2="230" stroke="#1c1915" strokeWidth="3" />
      <line x1="224" y1="206" x2="250" y2="192" stroke="#1c1915" strokeWidth="2" />
      <line x1="224" y1="222" x2="250" y2="236" stroke="#1c1915" strokeWidth="2" />
      {/* NPN Emitterpfeil */}
      <polygon points="250,236 240,235 245,227" fill="#1c1915" />
      <text x="270" y="212" fontSize="10.5" fontWeight="700" fill="#1c1915">
        Q2: BC337-40
      </text>
      <text x="270" y="226" fontSize="9" fill="#575046">
        C=Pin1 · B=Pin2 · E=Pin3
      </text>

      {/* Basiswiderstand R_B = 1 kΩ + Pulldown R_PD = 100 kΩ */}
      <line x1="44" y1="214" x2="104" y2="214" stroke="#dc2626" strokeWidth="2" />
      <text x="44" y="204" fontSize="10.5" fontWeight="700" fill="#991b1b">
        GPIO2 (Relais)
      </text>
      <rect x="104" y="205" width="54" height="18" fill="#ffffff" stroke="#1c1915" strokeWidth="1.8" />
      <text x="131" y="218" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1c1915">
        1 kΩ
      </text>
      <line x1="158" y1="214" x2="212" y2="214" stroke="#1c1915" strokeWidth="2" />
      <circle cx="184" cy="214" r="3.5" fill="#1c1915" />

      {/* 100 kΩ Basis-Pulldown nach GND */}
      <line x1="184" y1="214" x2="184" y2="244" stroke="#334155" strokeWidth="1.8" />
      <rect x="175" y="244" width="18" height="46" fill="#ffffff" stroke="#1c1915" strokeWidth="1.8" />
      <text x="166" y="271" textAnchor="end" fontSize="9.5" fontWeight="700" fill="#334155">
        100 kΩ
      </text>
      <line x1="184" y1="290" x2="184" y2="314" stroke="#334155" strokeWidth="1.8" />

      {/* Emitter Q2 auf GND */}
      <line x1="250" y1="236" x2="250" y2="314" stroke="#334155" strokeWidth="2.2" />
      <line x1="140" y1="314" x2="480" y2="314" stroke="#334155" strokeWidth="2.8" />
      <text x="315" y="330" fontSize="10" fontWeight="700" fill="#334155">
        ⏚ Gemeinsame Logikmasse GND
      </text>

      {/* Tabelle für Q1 (SSR) & Q3 (Summer) + TO-92 Gehäuseansicht unten links */}
      <rect x="24" y="346" width="302" height="136" rx="8" fill="#f7f3e8" stroke="#cfc5b2" strokeWidth="1.4" />
      <text x="34" y="366" fontSize="10" fontWeight="700" fill="#1c1915">
        Baugleiche Stufen Q1 &amp; Q3 (gleiches Schema):
      </text>
      <text x="34" y="386" fontSize="9.2" fill="#9a3412">
        • Q1 (SSR): GPIO1 → 1 kΩ / 100 kΩ → BC337
      </text>
      <text x="44" y="401" fontSize="8.8" fill="#575046">
        SSR 3(+) an +5V, 4(-) an Q1-C (ohne Diode)
      </text>
      <text x="34" y="421" fontSize="9.2" fill="#b45309">
        • Q3 (Summer): GPIO12 → 1 kΩ / 100 kΩ → BC337
      </text>
      <text x="44" y="436" fontSize="8.8" fill="#575046">
        5V-Summer (+) an +5V, (-) an Q3-Kollektor
      </text>
      <text x="34" y="460" fontSize="8.8" fontWeight="700" fill="#1e6b45">
        Diodentest BC337: B(+)→C / B(+)→E ≈ 0,65 V
      </text>

      {/* TO-92 Pinbelegungs-Zeichnung */}
      <rect x="336" y="346" width="162" height="136" rx="8" fill="#ffffff" stroke="#bfb4a0" strokeWidth="1.4" />
      <text x="417" y="365" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#1c1915">
        BC337 TO-92 (flach vorn)
      </text>
      <path d="M 379 382 L 455 382 L 455 416 L 379 416 Z" fill="#334155" />
      <text x="417" y="403" textAnchor="middle" fontSize="10" fontWeight="700" fill="#f8fafc">
        BC337
      </text>
      <line x1="393" y1="416" x2="393" y2="452" stroke="#64748b" strokeWidth="3" />
      <line x1="417" y1="416" x2="417" y2="452" stroke="#64748b" strokeWidth="3" />
      <line x1="441" y1="416" x2="441" y2="452" stroke="#64748b" strokeWidth="3" />
      <text x="393" y="468" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#991b1b">1:C</text>
      <text x="417" y="468" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1c1915">2:B</text>
      <text x="441" y="468" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">3:E</text>

      {/* RECHTE SEITE: STWD100NYWY3F Watchdog + Flash-Jumper JP1 */}
      {/* +3,3V Schiene oben rechts */}
      <line x1="548" y1="62" x2="946" y2="62" stroke="#d97706" strokeWidth="2.8" />
      <text x="552" y="54" fontSize="10.5" fontWeight="700" fill="#b45309">
        +3,3 V Schiene (vom ESP32-S3 Pin 3V3)
      </text>

      {/* IC Gehäuse SOT-23-5 in der Mitte (Pin-Namen außen für null Überlappung!) */}
      <rect x="702" y="166" width="144" height="126" rx="8" fill="#2e1065" stroke="#5b21b6" strokeWidth="2.2" />
      <circle cx="716" cy="180" r="3.5" fill="#ddd6fe" />
      <text x="774" y="208" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
        STWD100NYWY3F
      </text>
      <text x="774" y="226" textAnchor="middle" fontSize="9" fill="#ddd6fe">
        SOT-23-5 · Code &quot;WNY&quot;
      </text>
      <text x="774" y="244" textAnchor="middle" fontSize="8.4" fill="#c4b5fd">
        1,6 s · Open-Drain
      </text>
      <text x="696" y="189" textAnchor="end" fontSize="8.6" fontWeight="700" fill="#5b21b6">1:/WDO</text>
      <text x="696" y="227" textAnchor="end" fontSize="8.6" fontWeight="700" fill="#334155">2:GND</text>
      <text x="696" y="267" textAnchor="end" fontSize="8.6" fontWeight="700" fill="#15803d">3:/EN</text>
      <text x="852" y="257" fontSize="8.6" fontWeight="700" fill="#1d4ed8">4:WDI</text>
      <text x="852" y="189" fontSize="8.6" fontWeight="700" fill="#b45309">5:VCC</text>

      {/* Pin 5 VCC an 3,3V + 100nF Abblockkondensator */}
      <line x1="846" y1="194" x2="892" y2="194" stroke="#d97706" strokeWidth="2" />
      <line x1="892" y1="62" x2="892" y2="194" stroke="#d97706" strokeWidth="2" />
      {/* 100nF nach GND */}
      <line x1="918" y1="194" x2="918" y2="222" stroke="#334155" strokeWidth="1.8" />
      <line x1="892" y1="194" x2="918" y2="194" stroke="#d97706" strokeWidth="1.8" />
      <line x1="908" y1="222" x2="928" y2="222" stroke="#1c1915" strokeWidth="2.5" />
      <line x1="908" y1="229" x2="928" y2="229" stroke="#1c1915" strokeWidth="2.5" />
      <line x1="918" y1="229" x2="918" y2="390" stroke="#334155" strokeWidth="1.8" />
      <text x="932" y="228" fontSize="9" fill="#334155">100nF</text>

      {/* Pin 4 WDI <- GPIO7 */}
      <line x1="846" y1="262" x2="956" y2="262" stroke="#2563eb" strokeWidth="2.2" />
      <text x="956" y="276" textAnchor="end" fontSize="9.2" fontWeight="700" fill="#1d4ed8">
        ← GPIO7 (200 ms)
      </text>

      {/* Pin 1 /WDO -> 10k Pull-up nach 3,3V UND über 4,7k an ESP32 RST */}
      <line x1="650" y1="194" x2="702" y2="194" stroke="#7c3aed" strokeWidth="2.2" />
      {/* 10k Pullup an 3,3V */}
      <line x1="650" y1="62" x2="650" y2="96" stroke="#d97706" strokeWidth="1.8" />
      <rect x="641" y="96" width="18" height="44" fill="#ffffff" stroke="#1c1915" strokeWidth="1.8" />
      <text x="635" y="122" textAnchor="end" fontSize="9.5" fontWeight="700" fill="#1c1915">10 kΩ</text>
      <line x1="650" y1="140" x2="650" y2="194" stroke="#7c3aed" strokeWidth="1.8" />
      <circle cx="650" cy="194" r="3.5" fill="#7c3aed" />
      {/* 4,7k in Serie zu DevKit RST */}
      <rect x="582" y="185" width="48" height="18" fill="#ffffff" stroke="#1c1915" strokeWidth="1.8" />
      <text x="606" y="198" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1c1915">4,7 kΩ</text>
      <line x1="630" y1="194" x2="650" y2="194" stroke="#7c3aed" strokeWidth="2" />
      <line x1="544" y1="194" x2="582" y2="194" stroke="#7c3aed" strokeWidth="2.2" />
      <text x="544" y="180" fontSize="10" fontWeight="700" fill="#6d28d9">
        → DevKit RST
      </text>

      {/* Pin 2 GND (links von 3:/EN nach unten geführt, damit kein Draht durch den Text läuft!) */}
      <line x1="654" y1="232" x2="702" y2="232" stroke="#334155" strokeWidth="2" />
      <line x1="654" y1="232" x2="654" y2="390" stroke="#334155" strokeWidth="2" />

      {/* Pin 3 /EN -> 10k Pull-up + GPIO13 + Steckbrücke JP1 nach GND */}
      <line x1="618" y1="272" x2="702" y2="272" stroke="#16a34a" strokeWidth="2.2" />
      {/* 10k Pullup von 3,3V */}
      <line x1="560" y1="62" x2="560" y2="272" stroke="#d97706" strokeWidth="1.6" strokeDasharray="4 2" />
      <rect x="574" y="263" width="44" height="18" fill="#ffffff" stroke="#1c1915" strokeWidth="1.8" />
      <text x="596" y="276" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1c1915">10 kΩ</text>
      <line x1="560" y1="272" x2="574" y2="272" stroke="#d97706" strokeWidth="1.8" />
      <circle cx="640" cy="272" r="3.5" fill="#16a34a" />

      {/* Abzweig zu GPIO13 + Jumper JP1 nach GND */}
      <line x1="640" y1="272" x2="640" y2="334" stroke="#16a34a" strokeWidth="2.2" />
      <line x1="546" y1="316" x2="640" y2="316" stroke="#16a34a" strokeWidth="2" />
      <text x="546" y="309" fontSize="10" fontWeight="700" fill="#15803d">
        → GPIO13 (Sense)
      </text>

      {/* Jumper JP1 Box */}
      <rect x="614" y="334" width="52" height="36" rx="5" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
      <text x="640" y="350" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#14532d">
        JP1
      </text>
      <text x="640" y="363" textAnchor="middle" fontSize="8.5" fill="#166534">
        SCHARF
      </text>
      <line x1="640" y1="370" x2="640" y2="390" stroke="#334155" strokeWidth="2.2" />

      {/* GND Bus rechts */}
      <line x1="548" y1="390" x2="946" y2="390" stroke="#334155" strokeWidth="2.8" />
      <text x="748" y="407" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
        ⏚ Logikmasse GND
      </text>

      {/* Erklärkasten Flash-/Scharf-Logik */}
      <rect x="538" y="418" width="420" height="66" rx="7" fill="#ffffff" stroke="#8b5cf6" strokeWidth="1.5" />
      <text x="550" y="437" fontSize="9.8" fontWeight="700" fill="#5b21b6">
        So schützt die Steckbrücke JP1 doppelt:
      </text>
      <text x="550" y="454" fontSize="8.6" fill="#1e6b45">
        • ZU (GND): Watchdog aktiv (1,6 s Reset) + Heizen freigegeben.
      </text>
      <text x="550" y="471" fontSize="8.6" fill="#b91c1c">
        • OFFEN (3,3 V): Ruhe fürs USB-Flashen; Heizen gesperrt!
      </text>
    </svg>
  );
}

/**
 * 4. Auslauf-Sensorik, HX711, DS18B20 & GX12-5-Pol-Schirmung
 */
export function SensorHarnessSchematic() {
  return (
    <svg viewBox="0 0 960 400" className="w-full select-none font-mono">
      {/* Links Auslaufkopf, Mitte geschirmtes Kabel + GX12-5P, Rechts Logikkammer */}
      <rect x="14" y="14" width="330" height="372" rx="10" fill="#eef6f2" stroke="#9ec5b0" strokeWidth="1.5" />
      <text x="28" y="38" fontSize="11.5" fontWeight="700" fill="#14532d">
        VEVOR AUSLAUF-SENSORKOPF
      </text>

      <rect x="616" y="14" width="330" height="372" rx="10" fill="#fffdf9" stroke="#d9d1c3" strokeWidth="1.5" />
      <text x="630" y="38" fontSize="11.5" fontWeight="700" fill="#1c1915">
        LOGIKKAMMER (ESP32-S3 + GX12-5P BUCHSE)
      </text>

      {/* 100g Wägezelle + HX711 Hinweis: HX711 sitzt im trockenen Steuergehäuse direkt hinter GX12 (oder geschützt) -> Moment: 5-poliger GX12! */}
      {/* Prüfen wir die 5 Adern: Wenn HX711 im trockenen Tropfdach ODER im Gehäuse sitzt:
          Mit HX711 direkt unter dem Tropfdach (oder im Gehäuse):
          Schauen wir: 5-polig GX12 = 1:+3,3V, 2:GND, 3:HX711_DT, 4:HX711_SCK, 5:DS18B20_DQ!
          DAS ist genial störfest, weil über das 1,5-m-Kabel nur digitale 3,3-V-Signale laufen statt Mikrovolt-Brückenspannung! */}
      <rect x="28" y="56" width="136" height="122" rx="7" fill="#ffffff" stroke="#059669" strokeWidth="1.8" />
      <text x="96" y="76" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065f46">
        100g Wägezelle
      </text>
      <text x="96" y="92" textAnchor="middle" fontSize="9" fill="#475569">
        Vollbrücke (kurze Litzen!)
      </text>
      <text x="40" y="114" fontSize="9.5" fill="#dc2626">Rot   → E+</text>
      <text x="40" y="130" fontSize="9.5" fill="#1c1915">Schw. → E-</text>
      <text x="40" y="146" fontSize="9.5" fill="#16a34a">Grün  → A+</text>
      <text x="40" y="162" fontSize="9.5" fill="#64748b">Weiß  → A-</text>

      {/* Kompaktes HX711 Modul direkt im trockenen Ausleger / Kopfkappe */}
      <rect x="190" y="56" width="140" height="122" rx="7" fill="#ecfdf5" stroke="#059669" strokeWidth="2" />
      <text x="260" y="76" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065f46">
        HX711 Modul
      </text>
      <text x="260" y="92" textAnchor="middle" fontSize="9" fontWeight="700" fill="#b91c1c">
        VCC = 3,3 V (NIE 5V!)
      </text>
      <text x="260" y="108" textAnchor="middle" fontSize="9" fill="#047857">
        RATE = GND (10 SPS)
      </text>
      <text x="260" y="132" textAnchor="middle" fontSize="9" fill="#334155">
        Kurze &lt;8 cm Adern zur
      </text>
      <text x="260" y="146" textAnchor="middle" fontSize="9" fill="#334155">
        Wägezelle (rauscharm!)
      </text>

      <line x1="164" y1="112" x2="190" y2="112" stroke="#dc2626" strokeWidth="1.8" />
      <line x1="164" y1="128" x2="190" y2="128" stroke="#1c1915" strokeWidth="1.8" />
      <line x1="164" y1="144" x2="190" y2="144" stroke="#16a34a" strokeWidth="1.8" />
      <line x1="164" y1="160" x2="190" y2="160" stroke="#94a3b8" strokeWidth="1.8" />

      {/* DS18B20 Edelstahlfühler unten links */}
      <rect x="28" y="210" width="302" height="86" rx="7" fill="#eff8ff" stroke="#0284c7" strokeWidth="1.8" />
      <text x="42" y="232" fontSize="10.5" fontWeight="700" fill="#075985">
        DS18B20 in geschlossener V2A-Hülse (Ø 6 mm)
      </text>
      <text x="42" y="252" fontSize="9.5" fill="#dc2626">• Rot: VCC (+3,3 V gemeinsam mit HX711)</text>
      <text x="42" y="268" fontSize="9.5" fill="#1c1915">• Schwarz: GND (gemeinsam mit HX711)</text>
      <text x="42" y="284" fontSize="9.5" fill="#0284c7">• Gelb/Weiß: DQ (OneWire Datenleitung)</text>

      {/* Schirm-Hinweis links */}
      <rect x="28" y="314" width="302" height="54" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.3" />
      <text x="40" y="334" fontSize="9.5" fontWeight="700" fill="#92400e">
        Kabelschirm am Auslaufkopf OFFEN lassen!
      </text>
      <text x="40" y="352" fontSize="9" fill="#78350f">
        Mit Schrumpfschlauch isolieren → verhindert Masseschleifen.
      </text>

      {/* Mitte: Geschirmtes LiYCY Kabel + GX12 5-Pol Steckerbild */}
      <rect x="372" y="84" width="216" height="196" rx="12" fill="#f8fafc" stroke="#64748b" strokeWidth="2" strokeDasharray="7 4" />
      <text x="480" y="106" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
        LiYCY geschirmt + GX12-5P
      </text>

      {/* 5 durchgehende Adern */}
      <line x1="330" y1="126" x2="672" y2="126" stroke="#d97706" strokeWidth="2.4" />
      <text x="480" y="121" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309">
        Pin 1: +3,3 V DC
      </text>

      <line x1="330" y1="158" x2="672" y2="158" stroke="#334155" strokeWidth="2.4" />
      <text x="480" y="153" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e293b">
        Pin 2: Logik-GND
      </text>

      <line x1="330" y1="190" x2="672" y2="190" stroke="#059669" strokeWidth="2.2" />
      <text x="480" y="185" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#047857">
        Pin 3: HX711 DT → GPIO5
      </text>

      <line x1="330" y1="222" x2="672" y2="222" stroke="#ca8a04" strokeWidth="2.2" />
      <text x="480" y="217" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#a16207">
        Pin 4: HX711 SCK ← GPIO4
      </text>

      <line x1="330" y1="254" x2="672" y2="254" stroke="#0284c7" strokeWidth="2.2" />
      <text x="480" y="249" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369a1">
        Pin 5: DS18B20 DQ ↔ GPIO6
      </text>

      {/* Einseitige Schirmanbindung ans Steuergehäuse-GND */}
      <line x1="588" y1="268" x2="652" y2="268" stroke="#475569" strokeWidth="2.2" strokeDasharray="4 2" />
      <line x1="652" y1="158" x2="652" y2="268" stroke="#475569" strokeWidth="2.2" />
      <circle cx="652" cy="158" r="4" fill="#334155" />
      <text x="480" y="302" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e6b45">
        Schirmgeflecht NUR rechts auf ESP-GND!
      </text>

      {/* GX12-5P Lötseiten-Skizze unten Mitte */}
      <circle cx="480" cy="350" r="32" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
      <circle cx="480" cy="328" r="4.5" fill="#d97706" />
      <circle cx="501" cy="342" r="4.5" fill="#334155" />
      <circle cx="493" cy="366" r="4.5" fill="#059669" />
      <circle cx="467" cy="366" r="4.5" fill="#ca8a04" />
      <circle cx="459" cy="342" r="4.5" fill="#0284c7" />
      <text x="520" y="346" fontSize="9" fontWeight="700" fill="#334155">GX12-5P</text>
      <text x="520" y="359" fontSize="8.5" fill="#64748b">Pin 1..5</text>

      {/* Rechte Seite: ESP32-S3 Eingänge (links) + klar getrennter 4,7 kΩ OneWire-Pull-up (rechts außen!) */}
      <rect x="672" y="96" width="210" height="184" rx="8" fill="#ffffff" stroke="#475569" strokeWidth="1.8" />
      <text x="684" y="114" fontSize="10" fontWeight="700" fill="#0f172a">
        ESP32-S3-DevKitC-1
      </text>
      <text x="684" y="131" fontSize="9" fill="#b45309">• 3V3 (Sensor + Pull-up)</text>
      <text x="684" y="162" fontSize="9" fill="#1e293b">• GND (+ Kabelschirm)</text>
      <text x="684" y="194" fontSize="9" fill="#047857">• GPIO5 ← HX711 DT</text>
      <text x="684" y="226" fontSize="9" fill="#a16207">• GPIO4 → HX711 SCK</text>
      <text x="684" y="258" fontSize="9" fill="#0369a1">• GPIO6 ↔ DS18B20 DQ</text>

      {/* 4,7 kΩ OneWire-Pull-up rechts außerhalb der Textbox zwischen 3V3 (y=126) und GPIO6/DQ (y=254) */}
      <line x1="882" y1="126" x2="914" y2="126" stroke="#d97706" strokeWidth="2" />
      <line x1="882" y1="254" x2="914" y2="254" stroke="#0284c7" strokeWidth="2" />
      <circle cx="914" cy="126" r="3.5" fill="#d97706" />
      <circle cx="914" cy="254" r="3.5" fill="#0284c7" />
      <line x1="914" y1="126" x2="914" y2="164" stroke="#d97706" strokeWidth="2" />
      <rect x="904" y="164" width="20" height="52" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
      <line x1="914" y1="216" x2="914" y2="254" stroke="#0284c7" strokeWidth="2" />
      <text x="914" y="84" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#b45309">
        OneWire
      </text>
      <text x="914" y="96" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#b45309">
        4,7 kΩ
      </text>
      <text x="914" y="272" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0369a1">
        DQ→3V3
      </text>

      {/* OLED + Taster Box unten rechts */}
      <rect x="630" y="294" width="300" height="76" rx="8" fill="#f8fafc" stroke="#0d9488" strokeWidth="1.6" />
      <text x="644" y="314" fontSize="10" fontWeight="700" fill="#0f766e">
        Frontdeckel im Steuergehäuse:
      </text>
      <text x="644" y="332" fontSize="9.3" fill="#334155">
        • OLED 0,96&quot; (3,3V, GND, SDA=GPIO8, SCL=GPIO9)
      </text>
      <text x="644" y="349" fontSize="9.3" fill="#334155">
        • Taster START: GPIO10 → GND | STOP: GPIO11 → GND
      </text>
    </svg>
  );
}
