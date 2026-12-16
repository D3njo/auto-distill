# Schaltung, Verdrahtung, Stückliste

Annahme: Destille 230 V, 50 Hz, 800 W, Heizstab ohmsch. Steuerboard ist ein ESP32-S3-DevKitC-1 mit Quad-Flash N8. Die Oktal-Variante N16R8 belegt GPIO 35–37 und wird nicht verwendet.

Netz und Kleinspannung liegen im Gehäuse getrennt. Der Schutzleiter wird nicht geschaltet. Die Destille bleibt an einem FI 30 mA. Die Trockengehsicherung der Destille bleibt in Serie zum Heizstab.

## Netz

```text
L 230 V ── 5 A träge ──┬── Mean Well IRM-10-5 L
                       └── Relais NO ──┬── Ausgang Lüfter L
                                       └── SSR Nulldurchgang ── Ausgang Heizung L
N ──────────────────────────────────────── N an IRM-10-5 und beiden Ausgängen
PE ─────────────────────────────────────── PE durchgehend, plus Aluminiumplatte des SSR
```

Die Sicherung sitzt vor Netzteil, Relais und SSR. Das Netzteil bleibt versorgt, wenn das Relais abfällt. Nur die Phase wird geschaltet. Der Lüfter darf nicht im 2-s-Takt mitlaufen, deshalb zwei Ausgänge. Ohne Lüfter bleibt der zweite Ausgang unbenutzt.

Kein No-Name-SSR mit aufgedruckten 25 A. Marken-SSR, zero-cross, mindestens 10 A, Steuerung 3–32 V, zum Beispiel Crydom D2425. Bei 3,5 A fallen etwa 4 W an. Kühlkörper höchstens 4 K/W, Rippen außen.

Finder 40.61, Spule 5 V: vor dem Einbau messen. Ohne Spulenspannung ist der Schließer offen. Üblich sind 11 gemeinsam, 14 Schließer, 12 Öffner. In die Phase kommt der Schließer.

## Kleinspannung

IRM-10-5 an 5 V des DevKits (Stift 5V) und an GND. Nicht gleichzeitig USB und Netzteil. 3,3 V kommen aus dem Stift 3V3 des DevKits: OLED, HX711, DS18B20, STWD100.

Alle drei BC337 schalten gegen GND. GPIO über 1 kΩ an die Basis, 100 kΩ von der Basis nach GND, Emitter an GND, Last am Kollektor nach 5 V. Der Pulldown ist Pflicht. Die Pinbelegung von BC337 vor dem Löten mit dem Diodentest prüfen, sie ist herstellerabhängig.

Freilaufdiode 1N4007: Ring an +5 V.

GPIO, aufgedruckte Nummern, nicht die Stiftposition:

- GPIO1 SSR, GPIO2 Relais, GPIO12 Summer
- GPIO4 SCK, GPIO5 DT, HX711 an 3,3 V, RATE an GND
- GPIO6 DS18B20, 4,7 kΩ nach 3,3 V, dreiadrig
- GPIO7 WDI des STWD100
- GPIO8 SDA, GPIO9 SCL, OLED an 3,3 V, Adresse 0x3C
- GPIO10 Start, GPIO11 Stop, jeweils gegen GND, interner Pull-up
- GPIO13 Sense der Watchdog-Brücke, interner Pull-up, low heißt scharf

Strap-Pins 0, 3, 45 und 46 bleiben frei.

### Watchdog STWD100NYWY3F

Aufdruck WNY. Andere Suffixe haben Millisekunden und setzen das Board dauernd zurück.

```text
        +-----+
 WDO  1 |     | 5  VCC  3,3 V
 GND  2 |     | 4  WDI  GPIO7
 EN   3 |     |
        +-----+

3,3 V ── 10 kΩ ── EN ── GPIO13
                 └── Brücke nach GND = Überwachung ein

WDO ── 10 kΩ nach 3,3 V
WDO ── 4,7 kΩ ── Stift RST des DevKits
```

WDO ist nur etwa 140 bis 280 ms low. Der Impuls setzt den ESP über RST neu. Danach sind die Ausgänge aus und das Programm steht in BEREIT. WDO nicht an die Relaisbasis hängen. Brücke offen lässt sich flashen, ohne dass der Baustein alle 1,6 s zurücksetzt, und die Heizung bleibt gesperrt.

## Destille

Heizstab kalt etwa 60 bis 70 Ω, hinter der Thermosicherung mit Silikonleitung 2× 1,5 mm² an den Heizungs-Ausgang. Lüfter an den anderen Ausgang. PVC nur fern der heißen Haube.

## Becher

Silikonschlauch, platinvernetzt, vom Hahn auf den Boden eines 250-ml-Bechers. Überlauf auf fester Höhe. Senkkörper etwa 50 ml und unter 80 g, also ein Hohlkörper. Edelstahldraht 0,3 mm frei durch den Sensorkopf. Wägezelle trocken unter dem Dach. Fühler in einer geschlossenen Hülse. Schirm der Leitung nur an GND des ESP, nicht an PE.

Medienberührend nur Glas, Edelstahl, PTFE oder platinvernetzter Silikon. Kein PLA, kein Aluminium, kein Messing im Destillat.

## Gehäuse

STL in `gehaeuse/stl/`, Quelle `gehaeuse/destille.scad`. PETG, vier Wände, 0,2 mm. Dichtung TPU.

- Wanne 200 × 140 × 80 mm, Wand 3 mm. Netz links, Logik rechts, Rippe bei 70 mm mit einer Durchführung für die zwei Steuerleitungen.
- Kurze linke Stirnseite: PG11 und zwei PG9. Front der Netzkammer: Fenster 60 × 40 mm für die Aluminiumplatte, Kühlkörper außen, Platte an PE. Die Logikkammer hat keine Schlitze.
- Deckel mit Nut, OLED-Fenster 30 × 18 mm, zwei Bohrungen 12,2 mm. Polycarbonat 2 mm von innen einkleben.
- Sensorkopf und Becherdeckel getrennt. Der Kopf ist spritzgeschützt, nicht zum Untertauchen.
- Kupfertape innen auf dem Deckel über der Logik, eine Stelle an GND.

## Stückliste

Die interaktive Liste mit Haken steht in der Bauanleitung (`anleitung`, `npm start`). Gegenüber einem Pico-Aufbau zusätzlich: DevKitC-1 N8, drei PG-Verschraubungen, Aluminiumplatte, Silikonfolie, Polycarbonatfenster, zwei wasserdichte 12-mm-Taster, vier M4-Einsätze, TPU-Dichtung, PETG, Kupfertape. Grober Aufpreis 25 bis 40 Euro, gesamt etwa 170 bis 210 Euro.
