# Auto-Distill · Auslauf- & Leistungsregelung für VEVOR 800-W-Destillen (v1.3.0)

Eigenständiges Steuergerät mit **ESP32-S3-DevKitC-1 N8**, **BeerBot-Brick Android-App**, **interaktiver Next.js-Bauanleitung** und **passgenauer 3D-Druck-Sensorhalterung für den Edelstahl-Auslauf der VEVOR 4L Destille**. Die RingPulse-App in diesem Repository bleibt vollständig unberührt.

Der Regler misst den Alkoholgehalt **außerhalb des Kessels direkt am Auslaufhahn**: Ein hängender 100-ml-Borosilikat-Überlaufbecher („Mini-Papagei“) mit ~50-ml-Glassenkkörper, trockener 100-g-Wägezelle (`HX711` an `3,3 V`) und `DS18B20`-Edelstahlfühler erfasst laufend die temperaturkompensierte Dichte des Destillats. Daraus regelt ein **Nullspannungs-SSR (Zero-Cross)** hinter einem galvanischen **Finder-40.61-Sicherheitsrelais** den 800-W-Heizstab in 2-Sekunden-Vollwellenpaketen — und schaltet bei **≤ 15,0 % vol** verriegelt ab.

## Wichtige Neuerungen in v1.3.0

1. **Steigende Laufkurve** (`firmware/src/control.cpp`)
   - Aufheizen bleibt 800 W, bis der Becher voll und die Temperatur stabil ist.
   - Danach steigt die Leistung mit fallendem Auslaufgehalt: über 55 % vol **280 W** (Soll ~300 W), 25–55 % **400 W** (Soll ~380 W), 15–25 % **480 W** (Soll ~500 W). Ohne gültigen Messwert bleibt die sanfte erste Stufe.
   - Abschaltung bei ≤ 15,0 % vol, Slew und die Teststufen 30/60/100 % sind unverändert. Das SSR kann nur 40-W-Pakete; 280/400/480 W sind die nächsten Stufen zu 140/160/180 V an einem 800-W-Stab.
   - `firmware/dist/destille-flash.bin` ist noch das Image von v1.2.0 mit der fallenden Kurve. PlatformIO liegt in dieser Umgebung nicht, das Binary muss lokal neu gebaut und geflasht werden, bevor der Regler die neue Kurve fährt.
2. **Helles BierBot-Brick-Cockpit** (`android/`, v1.3.0)
   - Weiße Karten auf hellgrauem Grund, blaue Aktionen, orange Marke. Kein dunkles Kupfer-Theme mehr.
   - Signiertes APK: [Destille-release.apk auf GitHub v1.3.0](https://github.com/D3njo/auto-distill/releases/tag/v1.3.0). Eine schon installierte v1.2.0-App muss vorher deinstalliert werden, der alte Signierschlüssel liegt hier nicht vor.

## Wichtige Neuerungen & Fehlerbehebungen in v1.2.0

1. **Firmware-Härtung (`firmware/`, ESP32-S3-DevKitC-1 N8)**
   - **BLE-Chunking & MTU 517**: Große Kalibrier-JSON-Pakete (`cal` mit mehreren Stützstellen) werden sauber in `\n`-terminierte BLE-Fragmente zerlegt und in der App wieder zusammengesetzt — kein Abschneiden mehr bei `MTU < 400`.
   - **ISR-sicheres HX711-Timing & DS18B20-POR-Filter**: Kritische Sektion um die 25 `PD_SCK`-Takte verhindert versehentlichen HX711-Power-Down durch WLAN/BLE-Interrupts; der bekannte `DS18B20`-Einschaltwert `+85,0 °C` (`0x0550`) löst keinen Fehl-Kühlungsalarm mehr aus.
   - **Getrenntes `stop` / `quit` & Sperre im Lauf**: Doppeltes Drücken auf `STOP` kann eine frisch ausgelöste Verriegelung nicht mehr versehentlich quittieren; `disarm` während des Betriebs verriegelt sofort die Heizung, und Kalibrierbefehle (`air`, `water`, `point`, `clear`, `ref`) sind nur in `BEREIT` erlaubt.
2. **Exakt fluchtende VEVOR-Auslauf-CAD (`gehaeuse/destille.scad`)**
   - M3-Langlöcher der Tragschienen (`vevor_auslauf_halterung.stl`, inkl. verdrehsicherer Mutternführung) und Befestigungslaschen von `vevor_ueberlauf_korb.stl` fluchten exakt auf `X = ±21,2 mm`.
   - `becherdeckel.stl` besitzt eine 100 % ebene `Z = 0`-Unterseite (stützfrei in Einbaulage druckbar), zentriert sich im oberen Korbring und fängt das VEVOR-Röhrchen exakt bei `(0, 0)` in einen `Ø 8 mm` Silikonschlauch zum Becherboden auf.
   - `wanne.stl` bietet passgenaue Wiegen für `ESP32-S3-DevKitC-1 N8` und die `70 × 50 mm` Lochraster-Treiberplatine (`3× BC337 + STWD100`).
3. **Android-App v1.2.0 (`android/`, BeerBot-Brick UI) & Next.js-Bauanleitung (`anleitung/`)**
   - BLE-Zeilenpufferung, zuverlässiger `show`-Abruf nach CCCD-Aktivierung, `TEST`-Zustandsanzeige in der Hold-to-Start-Leiste, `Punkte löschen`-Funktion im Kalibrier-Assistenten und optimiertes Banner-Layout für schmale Smartphones.
   - Durchgängig abgeglichene `GX12-5P`-Pinnummern (`1..5`), dunkles Kontrast-Tuning im Pin-Explorer und direkter Release-Download von `destille-flash.bin` & `Destille-release.apk`.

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
