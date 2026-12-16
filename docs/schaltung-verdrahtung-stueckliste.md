# Schaltung, Verdrahtung, VEVOR-Auslaufmechanik & Stückliste

Ausgelegt für eine **VEVOR 4L / 750–800 W Tischdestille (230 V~, 50 Hz, ohmscher Heizstab)** und ein **ESP32-S3-DevKitC-1 mit Quad-Flash N8** (nicht die Oktal-Variante `N16R8`).

Netz- und Kleinspannungsseite sind im Gehäuse durch eine durchgehende `3,2 mm` PETG-Trennwand getrennt. Der Schutzleiter (`PE`) wird niemals geschaltet. Betrieb ausschließlich an einem Stromkreis mit `30 mA` Fehlerstromschutzschalter (FI/RCD); die originale Übertemperatursicherung im Kesselboden bleibt unverändert aktiv.

## 1. VEVOR Plug-&-Play 230-V-Netzschaltung

Bei der VEVOR-Destille besitzt das Kessel-Unterteil eine Kaltgerätebuchse (Heizstab), während die obere Kühlhaube über ein separates Steckkabel versorgt wird. Mit zwei getrennten Ausgängen am Steuergehäuse muss die VEVOR-Haube **nicht** geöffnet werden:

```text
L 230 V~ ── F1 (5 A träge) ──┬── Mean Well IRM-10-5 (AC/L)
                             ├── Ausgang 2: Kopflüfter Dauer-230V (läuft immer durch!)
                             └── Finder 40.61 (11 → 14 NO) ── Crydom Zero-Cross-SSR (1 → 2) ── Ausgang 1: Heizkessel (C13)
N ─────────────────────────────── WAGO 221 Sammelpunkt an IRM-10-5 (AC/N) und beiden Ausgängen
PE ────────────────────────────── WAGO 221 Sternpunkt an beide Ausgänge + äußere 60×40×4 mm Alu-Kühlplatte (< 0,3 Ω!)
```

- **Kein Phasenanschnitt, kein No-Name-SSR**: Zwingend ein Marken-Nullspannungs-SSR (`Zero-Cross`, `≥ 10 A`, `3–32 V DC`, z. B. `Crydom D2425` oder `Sensata CL240D10`) auf geerdeter Außen-Aluplatte verwenden.
- **Finder 40.61.9.005 (5-V-Spule, 16 A)**: Schaltet die Phase `L` vor dem SSR mechanisch frei und fällt bei `≤ 15,0 % vol`, `STOP`, Sensorfehler oder Watchdog-Reset sofort ab.

## 2. Kleinspannung, BC337-Treiber & STWD100-Watchdog

- `Mean Well IRM-10-5` speist `+5 V` (DevKit Pin `5V`, Relaisspule `A1`, SSR `3+`, Aktivsummer `+`) und `GND`. **Niemals USB und 230-V-Netz gleichzeitig anstecken!**
- Die `3,3 V`-Schiene aus dem DevKit (`3V3`) versorgt `HX711`, `DS18B20`, `SSD1306 OLED` und `STWD100NYWY3F`.
- **Drei identische NPN-Schaltstufen (`BC337-40`, flache Seite vorn: `1=C, 2=B, 3=E`)**:
  - `GPIO1` (SSR), `GPIO2` (Relais), `GPIO12` (Summer) → jeweils über `1 kΩ` an Basis `B` + `100 kΩ` Pulldown von `B` nach `GND`, Emitter `E` an `GND`.
  - Parallel zur Relaisspule (`A1 = +5 V`, `A2 = Q2-C`): Freilaufdiode `1N4007` mit **Kathodenring an `+5 V`**.
- **Hardware-Watchdog `STWD100NYWY3F` (`SOT-23-5`, Gehäusecode `WNY`, `tWD = 1,6 s`, Open-Drain `/WDO`)**:
  - `Pin 5 (VCC)` = `3,3 V` (+ `100 nF` Keramik dicht am IC nach `Pin 2 = GND`).
  - `Pin 4 (WDI)` = `GPIO7` (Firmware toggelt alle `200 ms`).
  - `Pin 1 (/WDO)` = `10 kΩ` Pull-up nach `3,3 V` + `4,7 kΩ` Serienwiderstand an `DevKit RST`.
  - `Pin 3 (/EN)` = `10 kΩ` Pull-up nach `3,3 V` + Verbindung an `GPIO13` + 2-polige Steckbrücke `JP1` nach `GND` (`JP1 geschlossen` = Watchdog scharf & Heizen freigegeben; `JP1 offen` = ruhiges USB-Flashen, Heizen in Software gesperrt).
- **Gesperrte Strap-Pins**: `GPIO 0, 3, 45, 46` bleiben komplett unbeschaltet.

## 3. GX12-5P Sensorverbindung & VEVOR-Auslaufhalterung

- **Vorbereitung am VEVOR-Auslauf**: Aktivkohle-Beutel aus dem Edelstahl-Auslaufblock entfernen. Zuerst `vevor_passtest.stl` drucken und am Edelstahlblock (`36,4 mm` Nennbreite) prüfen.
- **Klemmung & Messung**: `vevor_auslauf_halterung.stl` mit zwei `2 mm` `TPU`-Polstern (`vevor_tpu_polster.stl`) und `M3`-Schrauben auf den Edelstahlblock schieben. Die 100-g-Wägezelle sitzt trocken unter dem Tropfdach; der `0,3 mm`-Edelstahldraht führt mittig und berührungsfrei durch das `Ø 5,5 mm`-Loch von `becherdeckel.stl` zum ~50-ml-Glassenkkörper (`< 80 g`) im 100-ml-Borosilikat-Becherglas (`vevor_ueberlauf_korb.stl`).
- **HX711 an 3,3 V + Schirmung**: Kurze Wägezellen-Litzen (`Rot E+, Schwarz E-, Grün A+, Weiß A-`) an `HX711` (`VCC = 3,3 V`, `RATE = GND`). Über den 5-poligen `GX12`-Stecker und geschirmtes `LiYCY`-Kabel laufen `1: +3,3 V`, `2: GND`, `3: DT → GPIO5`, `4: SCK ← GPIO4`, `5: DS18B20 DQ ↔ GPIO6` (`4,7 kΩ` Pull-up nach `3,3 V` im Gehäuse). **Kabelschirm nur einseitig im Steuergehäuse auf `ESP-GND` auflegen!**

## 4. Übersicht aller 3D-Druckteile (`gehaeuse/stl/`)

| Datei | Material | Maße | Zweck |
|---|---|---|---|
| `vevor_passtest.stl` | PETG / PLA | `60 × 56 × 4 mm` | 5-Minuten-Prüflehre für VEVOR-Edelstahlblock, Röhrchen & 12-mm-Taster |
| `vevor_auslauf_halterung.stl` | PETG | `90 × 56 × 58 mm` | U-Klemmschelle mit Wägezellen-Ausleger, Tropfdach & `Ø 6 mm` Fühlerhülse |
| `vevor_tpu_polster.stl` (2×) | TPU 95A | `40 × 26 × 2 mm` | Vibrationsdämpfung & Kratzschutz am gebürsteten Edelstahl-Auslauf |
| `vevor_ueberlauf_korb.stl` | PETG | `94 × 76 × 80 mm` | Höhenverstellbarer Korb (`X = ±21,2 mm`) für 100-ml-Becherglas + Deckelzentrierung |
| `becherdeckel.stl` | PETG / PP | `78 × 54 × 14,5 mm` | Stützfrei aufrecht druckbarer Auffangtrichter mit `Ø 8 mm` Silikonschlauch-Sitz zum Becherboden |
| `wanne.stl` | PETG | `210 × 146 × 82 mm` | Abgerundetes Zweikammer-Steuergehäuse (`R = 8 mm`) mit DevKit- & `70 × 50 mm`-Platinenwiege |
| `deckel.stl` | PETG | `210 × 146 × 7,2 mm` | Gehäusedeckel mit Dichtfeder, OLED-Scheibentasche & `START`/`STOP`-Prägung |
| `dichtung.stl` | TPU 95A | `203,9 × 139,9 × 2,2 mm` | Umlaufende Deckeldichtung (100 % Infill) |
