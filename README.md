# Auto-Distill · Auslauf- & Leistungsregelung für VEVOR 800-W-Destillen (v1.1.0)

Eigenständiges Steuergerät mit **ESP32-S3-DevKitC-1 N8**, **BeerBot-Brick Android-App**, **interaktiver Next.js-Bauanleitung** und **passgenauer 3D-Druck-Sensorhalterung für den Edelstahl-Auslauf der VEVOR 4L Destille**. Die RingPulse-App in diesem Repository bleibt vollständig unberührt.

Der Regler misst den Alkoholgehalt **außerhalb des Kessels direkt am Auslaufhahn**: Ein hängender 100-ml-Borosilikat-Überlaufbecher („Mini-Papagei“) mit ~50-ml-Glassenkkörper, trockener 100-g-Wägezelle (`HX711` an `3,3 V`) und `DS18B20`-Edelstahlfühler erfasst laufend die temperaturkompensierte Dichte des Destillats. Daraus regelt ein **Nullspannungs-SSR (Zero-Cross)** hinter einem galvanischen **Finder-40.61-Sicherheitsrelais** den 800-W-Heizstab in 2-Sekunden-Vollwellenpaketen — und schaltet bei **≤ 15,0 % vol** verriegelt ab.

## Wichtige Neuerungen in v1.1.0

1. **VEVOR-Auslauf-Klemmhalterung & Zweikammer-Gehäuse (`gehaeuse/destille.scad`)**
   - `vevor_passtest.stl`: 5-Minuten-Prüflehre für den gebürsteten rechteckigen Edelstahl-Auslaufblock (`36,4 mm` Nennmaß, `40,4 mm` mit `2× 2 mm` TPU) und das senkrechte Auslaufröhrchen (`Ø 9,5 mm`).
   - `vevor_auslauf_halterung.stl` + `vevor_tpu_polster.stl`: Vibrationsentkoppelte U-Klemmschelle mit trockenem Cantilever-Ausleger und Tropfdach für die 100-g-Wägezelle sowie Klemmführung für die `Ø 6 mm` V2A-Tauchhülse.
   - `vevor_ueberlauf_korb.stl` + `becherdeckel.stl`: Höhenverstellbarer Korb für ein 100-ml-Borosilikat-Becherglas (hohe Form) mit seitlichem Auffangtrichter unter dem VEVOR-Röhrchen und Boden-Zulauf.
   - `wanne.stl`, `deckel.stl`, `dichtung.stl`: Abgerundetes Zweikammer-Steuergehäuse (`210 × 146 × 82 mm`, `R = 8 mm`) mit DevKit-/HX711-Wiege, `GX12-5P`-Sensorbuchse, geerdetem SSR-Alufenster und `PG11 + 2× PG9` (Heizkessel & Kopflüfter getrennt, kein Aufschneiden der VEVOR-Haube nötig!).
2. **Interaktive Next.js-Bauanleitung (`anleitung/`)**
   - Gestaltet im Labor-Handbuch-Stil (`IBM Plex Sans` & `IBM Plex Mono`, Hell-/Dunkel-Umschalter, kompakte horizontale Smartphone-Pill-Navigation).
   - Fünf echte technische SVG-Schaltpläne inkl. interaktivem **ESP32-S3-DevKitC-1 N8 Pin-Explorer**, abhakbarer Stückliste, Prüfcheckliste und eingebettetem **Three.js 3D-STL-Viewer**.
3. **Android-App im BeerBot-Brick-Design (`android/`, v1.1.0)**
   - Dunkles Cockpit mit radialem `% vol`-Bogen bis zur `15,0 %`-Schwelle, 2-s-SSR-Tastverhältnis-Anzeige, **1-Sekunden-Hold-to-Start-Ring** mit Vibrationsfeedback und kontextsensitiver **Not-Aus / Quittieren**-Taste.
   - Großes Zweiachsen-Verlaufsdiagramm (`% vol` + `Watt` + gestrichelte `15 %`-Linie + Touch-Fadenkreuz), geführter 4-Schritt-Kalibrier-Assistent sowie integrierter **VEVOR-Demo-Simulator**.

## Sicherheits- & Rechtsgrenzen

- Genauigkeit nach sorgfältiger Kalibrierung ca. `±2 bis ±4 % vol`. Eine Abschaltung bei `15 % vol` trennt keinen Vorlauf/Methanol ab und gibt kein Destillat zum Verzehr frei.
- In Deutschland, Österreich und der Schweiz ist die Gewinnung bzw. Reinigung von Alkohol ohne Erlaubnis/Anmeldung gesetzlich geregelt bzw. unzulässig; beachte zwingend die örtlichen Gesetze.
- Arbeiten an der 230-V-Netzkammer nur spannungsfrei und mit abschließender Schutzleiter- (`< 0,3 Ω`) und Isolationsprüfung an einem `30 mA` FI/RCD.

## Schnellstart

### 1. Firmware flashen (`ESP32-S3-DevKitC-1` mit Quad-Flash `N8`, nicht `N16R8`)

Netzstecker ziehen, Watchdog-Steckbrücke `JP1` abziehen, Board per USB-C verbinden:

```bash
esptool.py --chip esp32s3 write_flash 0x0 firmware/dist/destille-flash.bin
```

Regelungs-Tests auf dem PC ausführen:

```bash
g++ -std=c++17 -I firmware/src -o /tmp/test_control \
  firmware/test/test_control.cpp firmware/src/control.cpp && /tmp/test_control
```

### 2. Android-App bauen (`android/Destille-release.apk`)

```bash
cd android
./gradlew assembleRelease
```

### 3. Interaktive Bauanleitung starten (`anleitung/`)

```bash
cd anleitung
npm install
npm run build
npm run start
```
