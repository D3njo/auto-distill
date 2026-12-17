import React from "react";
import { Callout, Code, Frame, Section, StickyHeader } from "@/components/ui";
import {
  LowVoltageWatchdogSchematic,
  MainsSafetySchematic,
  SensorHarnessSchematic,
  VevorSystemDiagram,
} from "@/components/diagrams";
import { PinExplorer } from "@/components/pin-explorer";
import { BomTable } from "@/components/bom-table";
import { StlViewer } from "@/components/stl-viewer";
import { AssemblyGuide3D } from "@/components/assembly-guide-3d";
import { CommissioningChecklist } from "@/components/checklist";

export default function GuidePage() {
  return (
    <div id="top" className="min-h-screen">
      <StickyHeader />

      <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        {/* Hero / Einleitung */}
        <div className="py-8 sm:py-12">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-medium"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--moss)" }} />
            <span>Ausgelegt für VEVOR 4L / 800 W Tischdestille · ESP32-S3 N8 · Release v1.3.0</span>
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Automatische Auslauf- &amp; Leistungsregelung mit{" "}
            <span style={{ color: "var(--copper)" }}>15-%-Sicherheitsabschaltung</span>
          </h1>

          <p
            className="mt-4 max-w-3xl text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--ink-muted)" }}
          >
            Diese Bauanleitung beschreibt Schritt für Schritt den kompletten Nachbau: eine direkt am
            gebürsteten Edelstahl-Auslauf deiner <strong>VEVOR-Destille</strong> klemmende
            Archimedes-Dichtemessung, ein zweikammriges 230-V-Steuergehäuse mit galvanischem{" "}
            <strong>Finder-Sicherheitsrelais + Nullspannungs-SSR + Hardware-Watchdog</strong> sowie die
            neue <strong>BeerBot-Brick Android-App</strong> (BLE &amp; WLAN gleichzeitig).
          </p>

          {/* 4 kompakte Eckdaten-Kacheln */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: "Messort", v: "Außen am Auslauf", s: "Kein Eingriff in den Kessel" },
              { k: "Regelkurve", v: "800 → 280 → 400 → 480 W", s: "steigt mit fallendem % vol" },
              { k: "Abschaltung", v: "≤ 15,0 % vol (30 s)", s: "Relais fällt verriegelt ab" },
              { k: "VEVOR-Lüfter", v: "Dauer-230V getrennt", s: "Haube bleibt ungeöffnet" },
            ].map((card) => (
              <div
                key={card.k}
                className="rounded-xl border p-3.5"
                style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
              >
                <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-faint)" }}>
                  {card.k}
                </div>
                <div className="mt-1 font-mono text-sm font-bold sm:text-base">{card.v}</div>
                <div className="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                  {card.s}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 01 · VEVOR & Prinzip */}
        <Section
          id="vevor"
          kicker="01"
          title="Anschluss an deine VEVOR-Destille & Messprinzip"
          lead="Auf deiner VEVOR 4L Destille sind Heizkessel (unten per Kaltgerätestecker) und Kühlhauben-Lüfter (oben per separatem Stecker) bereits außen getrennt gesteckt — und vorne sitzt der rechteckige gebürstete Edelstahl-Auslaufblock mit senkrechtem Röhrchen. Genau das nutzen wir steckfertig aus."
        >
          <Callout tone="ok" title="100 % steckfertig & rückbaubar: Kein einziges VEVOR-Kabel abschneiden!">
            An der VEVOR-Destille sind Kessel und Kühlhaube ab Werk bereits über zwei getrennte Steckverbindungen
            getrennt — du musst <strong>weder ein Kabel durchschneiden noch das Gerät öffnen</strong>:
            <ul className="mt-2 space-y-1.5 text-xs sm:text-sm">
              <li>
                • <strong>Rotes/oranges Kabel — Ausgang 1 (Heizkessel 0–800 W, geregelt):</strong> Unten am
                VEVOR-Kessel sitzt eine normale Kaltgerätebuchse (<Code>IEC C14</Code>). Entweder steckst du das{" "}
                <strong>originale VEVOR-Netzkabel</strong> einfach in eine Schuko-Kupplung an <Code>Ausgang 1</Code>,
                oder du führst ein Kabel mit <Code>IEC-C13-Kaltgerätestecker</Code> direkt in die Kesselbuchse.
              </li>
              <li>
                • <strong>Grünes Kabel — Ausgang 2 (Kopflüfter Dauer-230V, ungeregelt):</strong> Oben aus der
                VEVOR-Kühlhaube kommt ab Werk ein kurzes schwarzes Kabel mit Stecker, das normalerweise seitlich im
                Kesselunterteil steckt. Diesen Stecker ziehst du dort einfach ab (Buchse am Kessel bleibt leer!) und
                steckst ihn in die Kupplung von <Code>Ausgang 2</Code> (je nach VEVOR-Charge Kaltgeräte{" "}
                <Code>C13</Code> oder Schuko-Kupplung mit kleinem 2-Pin-US/NEMA-Reiseadapter, falls deine Haube die
                zwei flachen Stifte hat).
              </li>
            </ul>
            So läuft der Kopflüfter ruhig mit 100 % Kühlleistung durch, während unten der Heizkessel sanft geregelt
            wird — und für normales Wasserdestillieren ist alles in 5 Sekunden wieder im Originalzustand zusammengesteckt.
          </Callout>

          <Frame
            badge="PLAN 01"
            title="Systemübersicht: VEVOR-Destille, Auslauf-Klemmhalterung & Zweikammer-Steuerbox"
            subtitle="Alle Baugruppen und Verbindungen auf einen Blick — auf dem Smartphone seitlich wischbar oder per Vollbild-Lupe vergrößerbar."
            minWidth={820}
          >
            <VevorSystemDiagram />
          </Frame>

          <div className="grid gap-4 sm:grid-cols-3">
            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
            >
              <div className="font-mono text-xs font-bold" style={{ color: "var(--copper)" }}>
                1 · Archimedes-Auftrieb
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                Ein geschlossener ~50-ml-Glassenkkörper (<Code>&lt; 80 g</Code>) hängt am{" "}
                <Code>0,3 mm</Code>-Edelstahldraht im 100-ml-Überlaufbecher. Zwischen 60 % vol (
                <Code>0,914 g/cm³</Code>) und 15 % vol (<Code>0,981 g/cm³</Code>) ändert sich der Auftrieb
                um ca. <strong>3,35 g</strong> — für die 100-g-Wägezelle ein riesiges, hochauflösendes Signal!
              </p>
            </div>
            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
            >
              <div className="font-mono text-xs font-bold" style={{ color: "var(--copper)" }}>
                2 · Temperaturkompensiert
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                Der <Code>DS18B20</Code> in geschlossener V2A-Tauchhülse misst laufend die Flüssigkeitstemperatur
                im Becher, rechnet die Dichte auf <Code>20,0 °C</Code> um und verriegelt bei{" "}
                <Code>≥ 85 °C</Code> sofort wegen Lüfter-/Kühlungsausfall.
              </p>
            </div>
            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
            >
              <div className="font-mono text-xs font-bold" style={{ color: "var(--copper)" }}>
                3 · Dreifache Abschaltkette
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                Bei einem 30-Sekunden-Median von <Code>≤ 15,0 % vol</Code> setzt die Firmware das SSR auf{" "}
                <Code>0 W</Code> <strong>und</strong> wirft das mechanische 16-A-Finder-Relais ab. Fällt der
                Prozessor aus, zieht der <Code>STWD100</Code>-Watchdog nach <Code>1,6 s</Code> Hardware-Reset.
              </p>
            </div>
          </div>
        </Section>

        {/* 02 · Echte technische Schaltpläne */}
        <Section
          id="schaltplaene"
          kicker="02"
          title="Vollständige elektrische Schaltpläne (230 V~, Logik & Sensorik)"
          lead="Drei getrennte Pläne mit allen Klemmennummern, Bauteilwerten, Aderquerschnitten und Schutzbeschaltungen — exakt abgestimmt auf die Firmware."
        >
          <Callout tone="danger" title="Arbeiten an 230 V Wechselspannung">
            Die Netzkammer führt tödliche 230 V Netzspannung. Aufbau, Prüfung (Schutzleiterdurchgang{" "}
            <Code>&lt; 0,3 Ω</Code>, Isolationsmessung) und Abnahme dürfen nur spannungsfrei und durch eine
            elektrotechnisch unterwiesene bzw. befähigte Fachkraft erfolgen. USB-Kabel niemals anstecken,
            solange der 230-V-Netzstecker eingesteckt ist!
          </Callout>

          <Frame
            badge="SCHALTPLAN 02-A"
            title="230-V-Leistungs-, Schutzleiter- & Trennwandplan (Netzkammer)"
            subtitle="Sicherung F1 (5 A träge) → Finder 40.61 (11→14) → Crydom Zero-Cross-SSR (1→2) für Heizstab + Dauer-230V für VEVOR-Lüfter."
            minWidth={860}
          >
            <MainsSafetySchematic />
          </Frame>

          <Frame
            badge="SCHALTPLAN 02-B"
            title="BC337-Treiberstufen (Q1..Q3), Freilaufdiode & Hardware-Watchdog STWD100NYWY3F"
            subtitle="Alle drei NPN-Schaltstufen mit 1 kΩ / 100 kΩ, TO-92-Pinfolge (1=C, 2=B, 3=E) sowie SOT-23-5-Watchdog mit Scharfschalt-Brücke JP1."
            minWidth={860}
          >
            <LowVoltageWatchdogSchematic />
          </Frame>

          <Frame
            badge="SCHALTPLAN 02-C"
            title="Auslauf-Sensorik (HX711 an 3,3 V + DS18B20) über GX12-5P & einseitige Schirmung"
            subtitle="Kurze analoge Wägezellen-Litzen am Auslauf, digitale 3,3-V-Übertragung im geschirmten Kabel, Schirm nur im Steuergehäuse auf ESP-GND."
            minWidth={840}
          >
            <SensorHarnessSchematic />
          </Frame>
        </Section>

        {/* 03 · Interaktiver ESP32-S3 Pin-Explorer */}
        <Section
          id="pin-explorer"
          kicker="03"
          title="Interaktiver ESP32-S3-DevKitC-1 N8 Pin-Explorer"
          lead="Wähle oben eine Funktionsgruppe oder tippe direkt auf einen Pin der Platine, um Zielklemme, Vorwiderstand, Kabelfarbe und Multimeter-Prüfwert anzuzeigen."
        >
          <PinExplorer />
        </Section>

        {/* 04 · Interaktive Stückliste */}
        <Section
          id="stueckliste"
          kicker="04"
          title="Stückliste (BOM) mit Bestellhinweisen & Abhakfunktion"
          lead="Alle benötigten Komponenten ohne Platzhalter. Dein Einkaufsstatus wird automatisch lokal in deinem Browser gespeichert."
        >
          <BomTable />
        </Section>

        {/* 05 · Schritt-für-Schritt Löten & Aufbau */}
        <Section
          id="aufbau"
          kicker="05"
          title="Schritt-für-Schritt Lötreihenfolge & Verdrahtung"
          lead="Halte diese Reihenfolge ein: Zuerst entsteht die ungefährliche Kleinspannungs-Platine, danach folgt der Trockentest per USB, und erst ganz zum Schluss die 230-V-Netzkammer."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                step: "Schritt 1",
                title: "STWD100NYWY3F auf SOT-23-5-Adapter auflöten",
                body: (
                  <>
                    Den winzigen 5-Beiner (Gehäusecode <Code>WNY</Code>) mit feiner Spitze und Flussmittel
                    auf die Adapterplatine setzen. Mit dem Multimeter auf Durchgang prüfen, dass keine
                    Nachbarpins gebrückt sind. Danach <Code>100 nF</Code> direkt zwischen{" "}
                    <Code>Pin 5 (3,3 V)</Code> und <Code>Pin 2 (GND)</Code>, je <Code>10 kΩ</Code> von{" "}
                    <Code>Pin 1 (/WDO)</Code> und <Code>Pin 3 (/EN)</Code> nach <Code>3,3 V</Code> sowie{" "}
                    <Code>4,7 kΩ</Code> von <Code>Pin 1</Code> zum Pin <Code>RST</Code> des ESP32-S3 löten.
                  </>
                ),
              },
              {
                step: "Schritt 2",
                title: "Drei BC337-Treiberstufen (Q1 SSR, Q2 Relais, Q3 Summer)",
                body: (
                  <>
                    Flache Gehäuseseite des <Code>BC337-40</Code> zu dir: links <Code>1 = Kollektor</Code>,
                    Mitte <Code>2 = Basis</Code>, rechts <Code>3 = Emitter (GND)</Code>. Jeweils{" "}
                    <Code>1 kΩ</Code> vom GPIO (<Code>GPIO1 / GPIO2 / GPIO12</Code>) an die Basis und{" "}
                    <Code>100 kΩ</Code> von der Basis nach <Code>GND</Code>. Parallel zur Finder-Relaisspule
                    zwingend die Diode <Code>1N4007</Code> (weißer Ring an <Code>+5 V / A1</Code>!) einlöten.
                  </>
                ),
              },
              {
                step: "Schritt 3",
                title: "GX12-Sensorkabel, HX711 (3,3 V!) & DS18B20",
                body: (
                  <>
                    Die 4 kurzen Adern der 100-g-Wägezelle (<Code>Rot E+</Code>, <Code>Schwarz E-</Code>,{" "}
                    <Code>Grün A+</Code>, <Code>Weiß A-</Code>) direkt an das <Code>HX711</Code>-Board löten
                    (<Code>RATE</Code> auf <Code>GND</Code>). Über den 5-poligen <Code>GX12</Code>-Stecker
                    laufen <Code>3,3 V</Code>, <Code>GND</Code>, <Code>DT→GPIO5</Code>,{" "}
                    <Code>SCK←GPIO4</Code> und <Code>DS18B20 DQ↔GPIO6</Code> (mit <Code>4,7 kΩ</Code> Pull-up
                    an <Code>3,3 V</Code> auf der Hauptplatine). Schirmgeflecht nur im Gehäuse auf{" "}
                    <Code>ESP-GND</Code> legen!
                  </>
                ),
              },
              {
                step: "Schritt 4",
                title: "230-V-Netzkammer mit WAGO 221 & geerdeter SSR-Platte",
                body: (
                  <>
                    Alle flexiblen <Code>1,5 mm²</Code>-Netzleitungen mit passenden Aderendhülsen pressen.
                    Phase <Code>L</Code> geht sofort auf den <Code>5-A-träge</Code>-Sicherungshalter, danach
                    per WAGO 221 auf (a) <Code>IRM-10-5 AC/L</Code>, (b) <Code>Kopflüfter-Ausgang L</Code> und
                    (c) <Code>Finder Relais Kontakt 11 → 14 → SSR Klemme 1 → 2 → Heizkessel-Ausgang L</Code>.
                    Die äußere <Code>60×40×4 mm</Code>-Aluplatte mit Ringkabelschuh und Zahnscheibe fest mit
                    dem <Code>PE</Code>-Sternpunkt verbinden!
                  </>
                ),
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-xl border p-4 sm:p-5"
                style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
              >
                <div className="font-mono text-xs font-bold uppercase" style={{ color: "var(--copper)" }}>
                  {s.step}
                </div>
                <h3 className="mt-1 text-base font-bold">{s.title}</h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* 06 · VEVOR-Auslauf-Halterung & 3D-Druck */}
        <Section
          id="gehaeuse-3d"
          kicker="06"
          title="3D-Druck VEVOR-Auslaufhalterung & Zweikammer-Gehäuse"
          lead="Alle acht Druckteile (plus Gesamtbaugruppe) sind als geschlossene 2-Manifold-STLs hinterlegt und können direkt hier in 3D gedreht und heruntergeladen werden."
        >
          <Callout tone="note" title="Tipp vor dem großen Druck: Zuerst den 5-Minuten-Passtest drucken!">
            Drucke als Erstes <Code>vevor_passtest.stl</Code> (nur 3 g Filament, ~6 Minuten) und schiebe die
            Lehre von vorne über den gebürsteten Edelstahl-Auslaufblock deiner VEVOR-Destille. Die inneren
            Tastnasen prüfen das Nennmaß (<Code>36,4 mm</Code>), die äußere U-Weite (<Code>40,4 mm</Code>)
            lässt links und rechts exakt <Code>2,0 mm</Code> Platz für die vibrationsdämpfenden{" "}
            <Code>TPU-Polster</Code>.
          </Callout>

          <StlViewer />
        </Section>

        {/* 07 · Interaktive 3D-Schritt-für-Schritt-Endmontage & VEVOR-Endvorschau */}
        <Section
          id="endmontage-3d"
          kicker="07"
          title="Interaktive 3D-Endmontage & Komplett-Endvorschau an der VEVOR-Destille"
          lead="Sobald alle Druckteile fertig sind und die Platinen gelötet sowie geflasht vorliegen, führt dich dieser 3D-Montageassistent in 11 Schritten durch den kompletten Zusammenbau — inklusive Explosionsregler, Röntgenblick ins geschlossene Gehäuse und der fertigen Gesamtvorschau auf der VEVOR 4L Destille."
        >
          <Callout tone="ok" title="Voraussetzung vor Schritt 1: Druckteile versäubert, ESP32-S3 geflasht & Litzen konfektioniert">
            Entferne eventuelle Druckfäden (Stringing) in der Dichtungsnut und den M3-Mutterntaschen. Stelle
            sicher, dass das <Code>ESP32-S3-DevKitC-1 N8</Code> bereits geflasht und das USB-Kabel abgezogen
            ist, bevor du in Schritt 3 die Watchdog-Steckbrücke <Code>JP1</Code> schließt.
          </Callout>

          <AssemblyGuide3D />
        </Section>

        {/* 08 · Firmware flashen, BeerBot-App & Checkliste */}
        <Section
          id="inbetriebnahme"
          kicker="08"
          title="Firmware flashen, BeerBot-App koppeln & Prüfprotokoll"
          lead="Fertiges Komplett-Image auf Adresse 0x0 aufspielen, Android-App installieren und alle Prüfpunkte der Checkliste abhaken."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div
              className="min-w-0 rounded-xl border p-5"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
            >
              <div className="font-mono text-xs font-bold uppercase" style={{ color: "var(--copper)" }}>
                ESP32-S3-DevKitC-1 N8 Firmware
              </div>
              <h3 className="mt-1 text-lg font-bold">Fertiges Komplett-Abbild flashen</h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                Netzstecker ziehen, Watchdog-Steckbrücke <Code>JP1</Code> abziehen und das DevKit per USB-C
                an den PC stecken. Das kombinierte Image enthält Bootloader, Partitionstabelle und Firmware
                ab Adresse <Code>0x0</Code>. Die Quellen regeln ab v1.3.0
                800 → 280 → 400 → 480 W. Das mitgelieferte Image und der GitHub-Download v1.2.0
                haben noch die fallende Kurve, bis die Firmware neu gebaut ist.
              </p>
              <pre
                className="mt-3 max-w-full overflow-x-auto rounded-lg border p-3 font-mono text-xs"
                style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
              >
                esptool.py --chip esp32s3 write_flash 0x0 destille-flash.bin
              </pre>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href="https://github.com/D3njo/auto-distill/releases/download/v1.2.0/destille-flash.bin"
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg px-3.5 py-2 font-mono text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--copper)" }}
                >
                  ⬇ destille-flash.bin (Release v1.2.0) ↗
                </a>
                <a
                  href="https://espressif.github.io/esptool-js/"
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--rule-strong)",
                  }}
                >
                  Espressif Web-Flasher ↗
                </a>
              </div>
            </div>

            <div
              className="min-w-0 rounded-xl border p-5"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
            >
              <div className="font-mono text-xs font-bold uppercase" style={{ color: "var(--moss)" }}>
                Android Cockpit v1.3.0 (BierBot-Brick UI)
              </div>
              <h3 className="mt-1 text-lg font-bold">App installieren &amp; verbinden</h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                Die Android-App bietet ein helles BierBot-Cockpit mit radialer{" "}
                <Code>% vol</Code>-Kachel, Live-Verlaufsdiagramm, 1-Sekunden-Hold-to-Start-Ring,
                4-Schritt-Kalibrier-Assistent und integriertem <strong>Demo-Simulator</strong>.
                Eine schon installierte v1.2.0-App muss vorher deinstalliert werden: dieses APK ist mit einem neuen Schlüssel signiert.
              </p>
              <ul className="mt-2.5 space-y-1 text-xs sm:text-sm" style={{ color: "var(--ink-muted)" }}>
                <li>
                  • <strong>Bluetooth LE:</strong> Im Tab <em>Verbindung</em> direkt <Code>Destille</Code>{" "}
                  antippen (unterstützt mehrteilige Kalibrierpakete auch bei kleinem BLE-MTU).
                </li>
                <li>
                  • <strong>Direkt-WLAN (ohne Router):</strong> Lokales Regler-WLAN <Code>Destille</Code>{" "}
                  wählen (Standardschlüssel steht beim Start am OLED &amp; in der README) →{" "}
                  <Code>192.168.4.1</Code>.
                </li>
              </ul>
              <div className="mt-4">
                <a
                  href="https://github.com/D3njo/auto-distill/releases/download/v1.3.0/Destille-release.apk"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-lg px-3.5 py-2 font-mono text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--moss)" }}
                >
                  ⬇ Destille-release.apk (GitHub Release v1.3.0) ↗
                </a>
              </div>
            </div>
          </div>

          <CommissioningChecklist />
        </Section>
      </main>

      <footer
        className="border-t py-8 text-center font-mono text-xs"
        style={{ borderColor: "var(--rule)", color: "var(--ink-muted)" }}
      >
        Auto-Distill v1.3.0 · VEVOR 800 W Auslauf-Dichteregelung · Quellcode &amp; CAD auf{" "}
        <a
          href="https://github.com/D3njo/auto-distill"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          github.com/D3njo/auto-distill
        </a>
      </footer>
    </div>
  );
}
