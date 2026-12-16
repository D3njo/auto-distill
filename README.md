# Auslaufregelung für eine 800-W-Destille

Eigenständiges Steuergerät mit ESP32-S3, Android-App und druckbarem Gehäuse. Die RingPulse-App in diesem Repository bleibt unberührt.

Der Regler sitzt außerhalb der Blase, am Auslaufhahn. Ein Überlaufbecher mit Glas-Senkkörper und Wägezelle misst die Dichte des kondensierten Destillats. Daraus wird der Alkoholgehalt. Die Heizleistung einer 800-W-Wasserdestille an 230 V wird nachgeführt. Bei etwa 15 % vol schaltet die Heizung verriegelt ab.

Geregelt wird die Wirkleistung: ein Nulldurchgangs-SSR taktet den Stab in einem 2-s-Fenster. Der Lüfter bleibt während des Laufs an fester Netzspannung.

## Grenzen

Genauigkeit nach eigener Kalibrierung etwa ±2 bis ±4 % vol. Eine Abschaltung bei 15 % vol entfernt kein Methanol und gibt nichts zum Verzehr frei. Die Temperatur am Hahn ist die Kühltemperatur, kein Alkoholgehalt.

In Deutschland, Österreich und der Schweiz ist das Herstellen von Trinkalkohol ohne Erlaubnis grundsätzlich nicht zulässig. Das hier ist die Heizungs- und Messschaltung.

Die App ist ein Fernbedienpult. Sie ersetzt nicht den FI, die Thermosicherung der Destille und die Watchdog-Brücke. Wegbrechen der App schaltet nicht ab und startet nicht neu.

## Verhalten

- BEREIT: Relais offen. Start 1 s halten, oder in der App Start eine Sekunde halten.
- HEIZEN: 800 W, bis der Becher voll ist und die Temperatur 60 s lang innerhalb von 2 °C bleibt.
- LAUF: über 50 % vol 480 W, von 30 bis 50 % vol 360 W, darunter 240 W. Änderung höchstens 10 Prozentpunkte je 10 s.
- AUS: Median 30 s bei oder unter 15 % vol, verriegelt.
- STOERUNG: Stop, Sensor, Kühlung über 85 °C, 4 h, 40 min ohne Destillat, 15 s leerer Becher, Kennlinie, Watchdog. Ebenfalls verriegelt.
- TEST: ohne Kalibrierung, Start 5 s oder Befehl `test`. Stufen 30, 60, 100, 0.

Nach Netzausfall immer BEREIT. Brücke offen: Heizung gesperrt, Anzeige `Watchdog aus`.

## Flash

Board: ESP32-S3-DevKitC-1 mit Quad-Flash N8, nicht N16R8.

Brücke offen, Netzstecker gezogen, nur USB.

```bash
cd firmware
pio run -t upload
```

Derselbe Lauf schreibt `firmware/dist/destille-flash.bin`. Die Datei wird ab Adresse 0 geschrieben:

```bash
esptool --chip esp32s3 write-flash 0x0 dist/destille-flash.bin
```

Danach Access Point `Destille`, Passwort `auslauf-800`, WebSocket `ws://192.168.4.1:81`, Bluetooth-Name `Destille`. Im Heimnetz zusätzlich `destille.local`, sobald die App ein WLAN gespeichert hat.

Die Regelung ohne Board:

```bash
g++ -std=c++17 -I firmware/src -o /tmp/test_control \
  firmware/test/test_control.cpp firmware/src/control.cpp
/tmp/test_control
```

## App

Eigenes Projekt unter `destille-auslauf/android`, nicht RingPulse.

```bash
cd android
./gradlew assembleRelease
```

Die signierte Release-APK liegt als `android/Destille-release.apk` im Projekt. Bluetooth neben der Destille, WLAN am Access Point oder im Heimnetz. Start verlangt einen gehaltenen Finger, Stop verriegelt, der zweite Stop quittiert.

## Bauanleitung und Gehäuse

```bash
cd anleitung
npm install
npm start
```

Im Browser: Schaltung zum Anklicken, Stückliste mit Haken, Lötfolge, Zusammenbau und die STL-Ansicht.

Druckteile in `destille-auslauf/gehaeuse/stl/`, Quelle `gehaeuse/destille.scad`. PETG, 0,2 mm, vier Wände. Dichtung in TPU. Kein PLA.

Schaltplan und Prüfung stehen zusätzlich in `docs/`.
