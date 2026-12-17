export type PinGroup =
  | "ssr"
  | "relay"
  | "watchdog"
  | "hx711"
  | "ds18b20"
  | "oled"
  | "buttons"
  | "buzzer"
  | "power"
  | "strap"
  | "unused";

export interface DevKitPin {
  header: "left" | "right";
  index: number; // 1..22 von oben (Antenne) nach unten (USB-C)
  label: string;
  gpio: number | null;
  group: PinGroup;
  signal?: string;
  target?: string;
  resistor?: string;
  wireColor?: string;
  voltage?: string;
  testHint?: string;
}

export const PIN_GROUPS: { id: PinGroup | "all"; label: string; color: string; desc: string }[] = [
  { id: "all", label: "Alle Signale", color: "#9a3412", desc: "Gesamtbelegung des ESP32-S3-DevKitC-1 (Quad-Flash N8) im Überblick." },
  { id: "ssr", label: "SSR Heizpuls (GPIO1)", color: "#d97706", desc: "2-Sekunden-Vollwellenpaket über BC337 (Q1) an Crydom Zero-Cross-SSR Klemme 4 (-)." },
  { id: "relay", label: "Sicherheitsrelais (GPIO2)", color: "#dc2626", desc: "Hauptfreigabe der 230V-Phase über BC337 (Q2) + 1N4007 Freilaufdiode an Finder 40.61 (A2)." },
  { id: "watchdog", label: "Watchdog STWD100 (GPIO7/13 + RST)", color: "#7c3aed", desc: "Hardware-Überwachung (1,6 s): GPIO7 füttert WDI, /WDO zieht RST auf LOW, GPIO13 liest Flash-/Scharf-Brücke." },
  { id: "hx711", label: "Wägezelle HX711 (GPIO4/5)", color: "#059669", desc: "Archimedes-Auftriebsmessung an 3,3 V (10 SPS, RATE = GND): SCK auf GPIO4, DT auf GPIO5." },
  { id: "ds18b20", label: "Temperatur DS18B20 (GPIO6)", color: "#0284c7", desc: "Auslauf-Temperaturkompensation & 85-°C-Kühlwächter mit 4,7 kΩ Pull-up an 3,3 V." },
  { id: "oled", label: "OLED Display (GPIO8/9)", color: "#0d9488", desc: "0,96\" SSD1306 I2C-Anzeige (0x3C) an 3,3 V: SDA = GPIO8, SCL = GPIO9." },
  { id: "buttons", label: "Start / Stop Taster (GPIO10/11)", color: "#2563eb", desc: "Wasserdichte 12-mm-Fronttaster schalten gegen GND (interner Pull-up aktiv)." },
  { id: "buzzer", label: "Summer (GPIO12)", color: "#ca8a04", desc: "Aktiver 5-V-Piezosummer über BC337 (Q3) für 15-%-Ende und Störungsalarm." },
  { id: "strap", label: "Gesperrte Strap-Pins", color: "#991b1b", desc: "GPIO 0, 3, 45, 46 NIEMALS beschalten — beeinflussen Bootmodus und Flash-Spannung beim Einschalten!" },
];

// Offizielles Pinout ESP32-S3-DevKitC-1 (J1 links, J3 rechts, Antenne oben, USB unten)
export const DEVKIT_PINS: DevKitPin[] = [
  // Linke Stiftleiste J1 (1..22)
  { header: "left", index: 1, label: "3V3", gpio: null, group: "power", signal: "3,3 V Logikschiene", target: "HX711 VCC, DS18B20 VCC, OLED VCC, STWD100 Pin 5 + Pull-ups", voltage: "3,30 V DC", wireColor: "Orange" },
  { header: "left", index: 2, label: "3V3", gpio: null, group: "power", signal: "3,3 V Reserve", target: "Intern mit Pin 1 verbunden", voltage: "3,30 V DC", wireColor: "Orange" },
  { header: "left", index: 3, label: "RST", gpio: null, group: "watchdog", signal: "Hardware-Reset (aktiv LOW)", target: "Über 4,7 kΩ an STWD100 Pin 1 (/WDO)", resistor: "4,7 kΩ in Serie + 10 kΩ Pull-up an /WDO", voltage: "3,3 V (Ruhe) / 0 V Puls bei Timeout", wireColor: "Violett", testHint: "Muss bei gesteckter Brücke auf 3,3 V stehen; fällt bei Firmware-Stopp alle 1,6 s kurz ab." },
  { header: "left", index: 4, label: "GPIO4", gpio: 4, group: "hx711", signal: "PIN_HX711_SCK", target: "HX711 Pin SCK (GX12 Pin 4)", resistor: "Direkt (3,3 V Logik)", voltage: "0 V Ruhezustand, kurze Taktpulse", wireColor: "Gelb", testHint: "HX711 zwingend mit 3,3 V versorgen (nicht 5 V!)." },
  { header: "left", index: 5, label: "GPIO5", gpio: 5, group: "hx711", signal: "PIN_HX711_DT", target: "HX711 Pin DT (GX12 Pin 3)", resistor: "Direkt (da HX711 an 3,3 V läuft)", voltage: "10 Hz Wechsel 3,3 V / 0 V", wireColor: "Grün", testHint: "Steht dauerhaft auf HIGH, wenn Wägezelle/HX711 fehlt." },
  { header: "left", index: 6, label: "GPIO6", gpio: 6, group: "ds18b20", signal: "PIN_ONEWIRE (DQ)", target: "DS18B20 Datenleitung (GX12 Pin 5)", resistor: "4,7 kΩ Pull-up nach 3,3 V", voltage: "~3,3 V mit 1-Hz-Datenpaketen", wireColor: "Blau", testHint: "Ohne 4,7-kΩ-Widerstand meldet der Sensor -127 °C / Ausfall." },
  { header: "left", index: 7, label: "GPIO7", gpio: 7, group: "watchdog", signal: "PIN_WDI (Herzschlag)", target: "STWD100NYWY3F Pin 4 (WDI)", resistor: "Direkt an Pin 4", voltage: "Wechselt alle 200 ms zwischen 0 V und 3,3 V (~1,65 V Mittelwert)", wireColor: "Weiß/Violett", testHint: "Mit Multimeter misst man im Lauf stabil ca. 1,65 V DC." },
  { header: "left", index: 8, label: "GPIO15", gpio: 15, group: "unused", signal: "Frei" },
  { header: "left", index: 9, label: "GPIO16", gpio: 16, group: "unused", signal: "Frei" },
  { header: "left", index: 10, label: "GPIO17", gpio: 17, group: "unused", signal: "Frei" },
  { header: "left", index: 11, label: "GPIO18", gpio: 18, group: "unused", signal: "Frei" },
  { header: "left", index: 12, label: "GPIO8", gpio: 8, group: "oled", signal: "PIN_OLED_SDA", target: "0,96\" OLED SSD1306 Pin SDA", resistor: "Pull-up auf OLED-Modul vorhanden", voltage: "3,3 V I2C", wireColor: "Türkis" },
  { header: "left", index: 13, label: "GPIO3", gpio: 3, group: "strap", signal: "GESPERRT (JTAG Strap)", target: "Unbeschaltet lassen!", testHint: "Darf beim Einschalten durch kein Bauteil gezogen werden." },
  { header: "left", index: 14, label: "GPIO46", gpio: 46, group: "strap", signal: "GESPERRT (Boot-Log Strap)", target: "Unbeschaltet lassen!", testHint: "Verändert sonst Bootverhalten des ESP32-S3." },
  { header: "left", index: 15, label: "GPIO9", gpio: 9, group: "oled", signal: "PIN_OLED_SCL", target: "0,96\" OLED SSD1306 Pin SCL", resistor: "Pull-up auf OLED-Modul vorhanden", voltage: "3,3 V I2C (400 kHz)", wireColor: "Grau" },
  { header: "left", index: 16, label: "GPIO10", gpio: 10, group: "buttons", signal: "PIN_START_BTN", target: "Fronttaster START -> anderes Bein an GND", resistor: "Interner INPUT_PULLUP", voltage: "3,3 V offen / 0,0 V gedrückt", wireColor: "Grün/Weiß", testHint: "Startet im Gehäuse erst nach 1 Sekunde Halten." },
  { header: "left", index: 17, label: "GPIO11", gpio: 11, group: "buttons", signal: "PIN_STOP_BTN", target: "Fronttaster STOP -> anderes Bein an GND", resistor: "Interner INPUT_PULLUP", voltage: "3,3 V offen / 0,0 V gedrückt", wireColor: "Rot/Weiß", testHint: "Stoppt sofort bzw. quittiert nach 0,5 s eine Verriegelung." },
  { header: "left", index: 18, label: "GPIO12", gpio: 12, group: "buzzer", signal: "PIN_BUZZER", target: "Über 1 kΩ an Basis Q3 (BC337) -> 5V-Summer (-)", resistor: "1 kΩ Basis + 100 kΩ Basis-GND", voltage: "0 V Ruhe / 3,3 V Ton", wireColor: "Gelb/Schwarz" },
  { header: "left", index: 19, label: "GPIO13", gpio: 13, group: "watchdog", signal: "PIN_WD_ARMED (/EN-Sense)", target: "STWD100 Pin 3 (/EN) + Steckbrücke JP1 nach GND", resistor: "10 kΩ Pull-up an 3,3 V", voltage: "0,0 V = Scharf (Brücke zu) / 3,3 V = Flash-Sperre (offen)", wireColor: "Braun/Weiß", testHint: "Heizung startet NUR wenn GPIO13 = 0 V (Brücke gesteckt)!" },
  { header: "left", index: 20, label: "GPIO14", gpio: 14, group: "unused", signal: "Frei" },
  { header: "left", index: 21, label: "5V", gpio: null, group: "power", signal: "+5 V Einspeisung", target: "Mean Well IRM-10-5 (+V), Relais A1 (+1N4007 Ring), SSR 3+, Summer +", voltage: "5,00 V DC", wireColor: "Rot", testHint: "USB-Kabel NIEMALS gleichzeitig mit aktivem 230V-Netz einstecken!" },
  { header: "left", index: 22, label: "GND", gpio: null, group: "power", signal: "Bezugsmasse Logik", target: "IRM-10-5 (-V), Emitter Q1..Q3, HX711/OLED/DS18B20 GND, Kabelschirm (einseitig!)", voltage: "0,00 V", wireColor: "Schwarz" },

  // Rechte Stiftleiste J3 (1..22)
  { header: "right", index: 1, label: "GND", gpio: null, group: "power", signal: "Masse oben", target: "Gemeinsamer Massebus", voltage: "0,00 V", wireColor: "Schwarz" },
  { header: "right", index: 2, label: "GPIO43", gpio: 43, group: "unused", signal: "UART0 TX (USB-Bridge)" },
  { header: "right", index: 3, label: "GPIO44", gpio: 44, group: "unused", signal: "UART0 RX (USB-Bridge)" },
  { header: "right", index: 4, label: "GPIO1", gpio: 1, group: "ssr", signal: "PIN_SSR (2s Vollwellenpaket)", target: "Über 1 kΩ an Basis Q1 (BC337) -> Kollektor an SSR Klemme 4 (-)", resistor: "1 kΩ Basis + 100 kΩ Basis-GND", voltage: "0 V Aus / 3,3 V Ein-Fenster", wireColor: "Orange/Schwarz", testHint: "Bei 60 % (480 W) exakt 1,20 s HIGH und 0,80 s LOW pro 2,00 s." },
  { header: "right", index: 5, label: "GPIO2", gpio: 2, group: "relay", signal: "PIN_RELAY (Hauptfreigabe)", target: "Über 1 kΩ an Basis Q2 (BC337) -> Finder 40.61 Spule A2", resistor: "1 kΩ Basis + 100 kΩ Basis-GND + 1N4007 an Spule", voltage: "0 V Sicher Aus / 3,3 V Freigabe", wireColor: "Rot/Schwarz", testHint: "Fällt bei 15 % vol, Stop, Sensorfehler oder Watchdog-Reset sofort auf 0 V." },
  { header: "right", index: 6, label: "GPIO42", gpio: 42, group: "unused", signal: "Frei" },
  { header: "right", index: 7, label: "GPIO41", gpio: 41, group: "unused", signal: "Frei" },
  { header: "right", index: 8, label: "GPIO40", gpio: 40, group: "unused", signal: "Frei" },
  { header: "right", index: 9, label: "GPIO39", gpio: 39, group: "unused", signal: "Frei" },
  { header: "right", index: 10, label: "GPIO38", gpio: 38, group: "unused", signal: "Frei (Onboard RGB)" },
  { header: "right", index: 11, label: "GPIO37", gpio: 37, group: "unused", signal: "Frei (Quad-Flash N8)" },
  { header: "right", index: 12, label: "GPIO36", gpio: 36, group: "unused", signal: "Frei (Quad-Flash N8)" },
  { header: "right", index: 13, label: "GPIO35", gpio: 35, group: "unused", signal: "Frei (Quad-Flash N8)" },
  { header: "right", index: 14, label: "GPIO0", gpio: 0, group: "strap", signal: "GESPERRT (BOOT Strap)", target: "Unbeschaltet lassen!", testHint: "Zieht man GPIO0 beim Start auf GND, hängt der Chip im Download-Modus." },
  { header: "right", index: 15, label: "GPIO45", gpio: 45, group: "strap", signal: "GESPERRT (VDD_SPI Strap)", target: "Unbeschaltet lassen!", testHint: "Schaltet sonst die interne Flash-Spannung auf 1,8 V um -> Boot-Fehler!" },
  { header: "right", index: 16, label: "GPIO48", gpio: 48, group: "unused", signal: "Frei" },
  { header: "right", index: 17, label: "GPIO47", gpio: 47, group: "unused", signal: "Frei" },
  { header: "right", index: 18, label: "GPIO21", gpio: 21, group: "unused", signal: "Frei" },
  { header: "right", index: 19, label: "GPIO20", gpio: 20, group: "unused", signal: "USB D+ (nativ)" },
  { header: "right", index: 20, label: "GPIO19", gpio: 19, group: "unused", signal: "USB D- (nativ)" },
  { header: "right", index: 21, label: "GND", gpio: null, group: "power", signal: "Masse unten rechts", target: "Gemeinsamer Massebus", voltage: "0,00 V", wireColor: "Schwarz" },
  { header: "right", index: 22, label: "GND", gpio: null, group: "power", signal: "Masse Ecke", target: "Gemeinsamer Massebus", voltage: "0,00 V", wireColor: "Schwarz" },
];

export interface BomItem {
  id: string;
  category: "230V Leistung & Schutz" | "Logik, MCU & Watchdog" | "VEVOR Auslauf-Sensorik" | "Gehäuse, Stecker & Kabel";
  qty: string;
  name: string;
  spec: string;
  supplierHint: string;
  priceEst: string;
  criticalNote?: string;
}

export const BOM_ITEMS: BomItem[] = [
  // 230V Leistung & Schutz
  {
    id: "ssr-zc",
    category: "230V Leistung & Schutz",
    qty: "1×",
    name: "Nullspannungs-SSR (Zero-Cross) ≥ 10 A / 240 V~",
    spec: "Crydom D2425 oder Sensata CL240D10, Steuereingang 3–32 V DC",
    supplierHint: "Reichelt / Mouser: CL240D10 / D2425 (KEIN billiges Fotek-Fake!)",
    priceEst: "26,00 €",
    criticalNote: "Zwingend Zero-Cross (-Z), kein Phasenanschnitt-Dimmer!",
  },
  {
    id: "alu-plate",
    category: "230V Leistung & Schutz",
    qty: "1×",
    name: "Alu-Kühlplatte 60 × 40 × 4 mm + Wärmeleitfolie",
    spec: "Außen am Netzkammer-Fenster verschraubt, über M4-Ringkabelschuh + Zahnscheibe auf PE geerdet",
    supplierHint: "Alublech Zuschnitt + Kerafol Wärmeleitpad",
    priceEst: "4,50 €",
  },
  {
    id: "relay-finder",
    category: "230V Leistung & Schutz",
    qty: "1×",
    name: "Sicherheitsrelais Finder 40.61.9.005 + Printfassung 95.15.2",
    spec: "Spule 5 V DC (~100 mA), Kontakt 16 A / 250 V~ Schließer (11 -> 14) vor dem SSR in Phase L",
    supplierHint: "Reichelt: FIN 40.61.9 5V",
    priceEst: "6,20 €",
    criticalNote: "Trennt bei 15 % vol, Stop oder Fehler die 230V-Phase galvanisch.",
  },
  {
    id: "psu-irm",
    category: "230V Leistung & Schutz",
    qty: "1×",
    name: "Printnetzteil Mean Well IRM-10-5",
    spec: "85–264 V~ -> 5 V DC / 2,0 A (10 W), gekapselt, Klasse II",
    supplierHint: "Reichelt: MW IRM-10-5",
    priceEst: "8,90 €",
  },
  {
    id: "fuse-5a",
    category: "230V Leistung & Schutz",
    qty: "1×",
    name: "Sicherungshalter + Feinsicherung 5 A träge (5 × 20 mm)",
    spec: "Ausschaltvermögen H (1500 A) oder keramisch 250 V~, direkt am L-Eingang",
    supplierHint: "Reichelt: PL 122000 + T 5,0A",
    priceEst: "2,40 €",
  },
  {
    id: "iec-outlets",
    category: "230V Leistung & Schutz",
    qty: "1 Satz",
    name: "VEVOR Plug-&-Play Netzsatz (2× Schuko-/Kaltgerätekupplung, kein Schneiden!)",
    spec: "1× Zuleitung H05VV-F 3G1,5 + Ausgang 1 (Schuko-Kupplung fürs originale VEVOR-Kesselkabel oder direkt IEC C13) + Ausgang 2 (Kupplung + ggf. passiver 2-Pin-NEMA/C13-Steckadapter für den originalen VEVOR-Haubenstecker)",
    supplierHint: "Reichelt: 2× SCHUKO-KUPPLUNG GUMMI (oder C13) + passender Steckadapter zum Haubenkabel",
    priceEst: "11,50 €",
    criticalNote: "Kein einziges VEVOR-Kabel abschneiden — beide Originalstecker werden nur umgesteckt (100 % rückbaubar)!",
  },

  // Logik, MCU & Watchdog
  {
    id: "esp32-s3",
    category: "Logik, MCU & Watchdog",
    qty: "1×",
    name: "ESP32-S3-DevKitC-1-N8 (Quad-Flash, ohne Octal-PSRAM)",
    spec: "8 MB Quad-SPI Flash, BLE 5.0 + 2,4 GHz WLAN",
    supplierHint: "BerryBase / Mouser: ESP32-S3-DEVKITC-1-N8 (NICHT N16R8!)",
    priceEst: "11,90 €",
    criticalNote: "Quad-Flash N8 passend zur fertigen Firmware destille-flash.bin.",
  },
  {
    id: "watchdog-ic",
    category: "Logik, MCU & Watchdog",
    qty: "1×",
    name: "Hardware-Watchdog STWD100NYWY3F + SOT-23-5 Adapterplatine",
    spec: "Timeout 1,6 s, Open-Drain /WDO (Gehäuse-Aufdruck WNY), 2,7–5,5 V",
    supplierHint: "Mouser / DigiKey: STWD100NYWY3F + SOT23-5 DIP-Adapter",
    priceEst: "2,80 €",
    criticalNote: "KEINE Push-Pull-Variante (-P) verwenden — /WDO muss Open-Drain sein!",
  },
  {
    id: "npn-pack",
    category: "Logik, MCU & Watchdog",
    qty: "3×",
    name: "NPN-Schalttransistor BC337-40 + Diode 1N4007 + Widerstandssatz",
    spec: "3× BC337-40 (TO-92), 1× 1N4007 (Freilauf Relais), 3× 1 kΩ, 3× 100 kΩ, 2× 4,7 kΩ, 2× 10 kΩ, 2× 100 nF Keramik",
    supplierHint: "Reichelt: BC 337-40, 1N 4007, Metallschicht 1/4 W 1 %",
    priceEst: "2,90 €",
  },
  {
    id: "oled-buzzer",
    category: "Logik, MCU & Watchdog",
    qty: "1 Satz",
    name: "0,96\" OLED SSD1306 (I2C, weiß) + aktiver 5-V-Piezosummer + Lochraster",
    spec: "128 × 64 px (Adresse 0x3C an 3,3 V), Epoxid-Punktrasterplatine 70 × 50 mm, 2-poliger Jumper JP1",
    supplierHint: "BerryBase / Reichelt: SSD1306 0.96 I2C + SUMMER TDB 05",
    priceEst: "7,80 €",
  },

  // VEVOR Auslauf-Sensorik
  {
    id: "loadcell-100g",
    category: "VEVOR Auslauf-Sensorik",
    qty: "1×",
    name: "Mini-Biegebalken-Wägezelle 100 g + HX711 AD-Modul",
    spec: "Aluminium-Feinwägezelle 0–100 g (M3-Gewinde) + HX711 auf 10 SPS (RATE = GND) an 3,3 V",
    supplierHint: "BerryBase: TAL221 100g Wägezelle + HX711 Breakout",
    priceEst: "9,50 €",
    criticalNote: "Keine 1-kg- oder 5-kg-Küchenzelle nehmen — zu geringe Auflösung für 8 g Dichtehub!",
  },
  {
    id: "plummet-glass",
    category: "VEVOR Auslauf-Sensorik",
    qty: "1×",
    name: "Geschlossener Glas-Senkkörper ~50 ml (< 80 g) + 0,3 mm Edelstahldraht",
    spec: "Reibungsfrei aufgehängter Verdrängungskörper (z. B. Mohr-Westphal-Senkkörper oder abgeschmolzene 50-ml-Glaskugel) an 1.4301 Draht Ø 0,3 mm",
    supplierHint: "Laborbedarf / Glasbläser + V2A-Feindraht 0,25–0,30 mm",
    priceEst: "14,90 €",
    criticalNote: "Muss in reinem Wasser sicher untergehen (Masse ca. 60–78 g bei 50 ml Volumen).",
  },
  {
    id: "borosilicate-cup",
    category: "VEVOR Auslauf-Sensorik",
    qty: "1×",
    name: "Borosilikat-Becherglas 100 ml (hohe Form, Ø ~50 mm) + Silikonschlauch",
    spec: "100 ml Duran/Simax hohe Form mit Ausguss + 10 cm platinvernetzter Silikonschlauch Ø 8 mm außen / 6 mm innen (lebensmittelecht, alkoholfest)",
    supplierHint: "Laborhandel: Becherglas DIN 12331 hohe Form 100 ml",
    priceEst: "5,40 €",
  },
  {
    id: "ds18b20-probe",
    category: "VEVOR Auslauf-Sensorik",
    qty: "1×",
    name: "DS18B20 Temperaturfühler in geschlossener V2A/V4A-Edelstahlhülse Ø 6 × 50 mm",
    spec: "Wasserdicht verpresste Edelstahlhülse, 3-Draht-Betrieb an 3,3 V",
    supplierHint: "BerryBase / Reichelt: DS18B20 Edelstahl wasserdicht",
    priceEst: "4,20 €",
  },

  // Gehäuse, Stecker & Kabel
  {
    id: "gx12-cable",
    category: "Gehäuse, Stecker & Kabel",
    qty: "1 Satz",
    name: "GX12 5-polig Luftfahrtstecker + 1,5 m geschirmte Steuerleitung LiYCY",
    spec: "Trennbarer Sensoranschluss am Gehäuse; Schirmgeflecht NUR einseitig auf ESP-GND!",
    supplierHint: "Reichelt: GX12-5P Einbaustecker + Kupplung + LiYCY 4x0,25",
    priceEst: "6,50 €",
  },
  {
    id: "ip65-buttons",
    category: "Gehäuse, Stecker & Kabel",
    qty: "2×",
    name: "Wasserdichte 12-mm-Einbautaster IP65 + Polycarbonatscheibe 40 × 28 × 2 mm",
    spec: "Schließer (tastend) für START & STOP im Gehäusedeckel + neutrales Silikon fürs Sichtfenster",
    supplierHint: "Reichelt: Einbautaster Ø 12 mm IP65",
    priceEst: "6,80 €",
  },
  {
    id: "filament-screws",
    category: "Gehäuse, Stecker & Kabel",
    qty: "1 Satz",
    name: "PETG-Filament (~280 g), etwas TPU 95A (~15 g) + M3/M4 Edelstahlschrauben",
    spec: "4× M4-Einschmelzgewinde + M4×16 Inbus, 10× M3×12/16 + M3-Muttern für VEVOR-Klemme & Wägezelle",
    supplierHint: "Prusament / Extrudr PETG + TPU 95A",
    priceEst: "9,00 €",
  },
];

export interface StlPartMeta {
  id: string;
  title: string;
  file: string;
  material: string;
  dims: string;
  printTime: string;
  colorHex: string;
  orientation: string;
  purpose: string;
}

export const STL_PARTS: StlPartMeta[] = [
  {
    id: "baugruppe_auslauf",
    title: "Gesamt-Baugruppe am VEVOR-Auslauf (Vorschau)",
    file: "/stl/baugruppe_auslauf.stl",
    material: "Vorschau (nicht als 1 Stück drucken)",
    dims: "94 × 76 × 124 mm",
    printTime: "Nur Ansicht",
    colorHex: "#c26d2d",
    orientation: "Zeigt das Zusammenspiel aus VEVOR-Edelstahlblock, Klemmschelle, Wägezellen-Ausleger, aufrechtem Deckeltrichter und Überlaufkorb.",
    purpose: "Gesamtansicht direkt am gebürsteten Edelstahl-Auslauf deiner VEVOR-Destille.",
  },
  {
    id: "vevor_passtest",
    title: "1. VEVOR 5-Minuten-Passtest (zuerst drucken!)",
    file: "/stl/vevor_passtest.stl",
    material: "PETG / PLA (3 g)",
    dims: "60 × 56 × 4 mm",
    printTime: "~6 Min",
    colorHex: "#1e6b45",
    orientation: "Flach auf das Druckbett legen, 0,2 mm Schichthöhe, keine Stützen.",
    purpose: "Prüft in 5 Minuten die exakte Breite deines VEVOR-Edelstahlblocks (36,4 mm Tastnasen / 40,4 mm mit TPU), das Ø-10-mm-Röhrchen und den Ø-12,2-mm-Taster.",
  },
  {
    id: "vevor_auslauf_halterung",
    title: "2. VEVOR-Auslauf-Klemmhalterung + Tropfdach",
    file: "/stl/vevor_auslauf_halterung.stl",
    material: "PETG (4 Wandlinien, 35 % Infill)",
    dims: "90 × 56 × 58 mm",
    printTime: "~1 h 25 Min",
    colorHex: "#9a3412",
    orientation: "Auf der Oberseite des Tropfdachs (kopfüber) oder mit leichter Baumstütze unter dem Ausleger drucken.",
    purpose: "Schiebt sich von vorne auf den VEVOR-Edelstahlblock, klemmt per 4× M3 + TPU vibrationsfrei und trägt trocken die 100-g-Wägezelle + Ø-6-mm-DS18B20-Hülse.",
  },
  {
    id: "vevor_tpu_polster",
    title: "3. TPU-Vibrationspolster (2× drucken)",
    file: "/stl/vevor_tpu_polster.stl",
    material: "TPU 95A (30 % Gyroid)",
    dims: "40 × 26 × 2,0 mm",
    printTime: "~8 Min (2 Stück)",
    colorHex: "#334155",
    orientation: "Flach liegend, ohne Stützen.",
    purpose: "Liegt links und rechts zwischen PETG-Klemme und gebürstetem VEVOR-Edelstahlblock: schützt die Oberfläche und entkoppelt das Lüfterbrummen von der Wägezelle.",
  },
  {
    id: "vevor_ueberlauf_korb",
    title: "4. Hängender Überlaufbecher-Korb (Mini-Papagei)",
    file: "/stl/vevor_ueberlauf_korb.stl",
    material: "PETG (4 Wandlinien, 35 % Infill)",
    dims: "94 × 76 × 80 mm",
    printTime: "~1 h 20 Min",
    colorHex: "#b45309",
    orientation: "Stehend auf dem Korbboden drucken — komplett ohne Stützstruktur konstruiert!",
    purpose: "Wird auf X = ±21,2 mm fluchtend hinter den Tragschienen der Klemme verschraubt und zentriert sowohl das 100-ml-Becherglas als auch den Becherdeckel.",
  },
  {
    id: "becherdeckel",
    title: "5. Becherdeckel mit offenem Einlauftrichter",
    file: "/stl/becherdeckel.stl",
    material: "PETG / PP (lebensmittelecht, Boden-Zulauf über Silikonschlauch)",
    dims: "78 × 54 × 14,5 mm",
    printTime: "~32 Min",
    colorHex: "#0369a1",
    orientation: "Aufrecht auf der 100 % ebenen Unterseite (Z = 0) drucken — keine Stützen, Drucklage = Einbaulage!",
    purpose: "Fängt das Destillat exakt unter dem VEVOR-Röhrchen (0, 0) auf, leitet es in einen von unten eingesteckten Ø-8-mm-Silikonschlauch zum Becherboden und hält das Ø-5,5-mm-Drahtloch mittig frei.",
  },
  {
    id: "wanne",
    title: "6. Zweikammer-Steuergehäuse Wanne",
    file: "/stl/wanne.stl",
    material: "PETG (4 Wandlinien, 25 % Infill)",
    dims: "210 × 146 × 82 mm",
    printTime: "~4 h 30 Min",
    colorHex: "#475569",
    orientation: "Stehend auf dem Gehäuseboden drucken; der obere Dichtkragen hat einen 45°-Unterzug und braucht nur am SSR-Fenster minimale Stütze.",
    purpose: "Trennt 230V-Netzkammer (PG11 + 2× PG9 + geerdetes SSR-Alufenster) durch eine 3,2-mm-Wand strikt von der Logikkammer (mit DevKit- & 70×50-mm-Treiberplatinen-Wiege + GX12-Buchse).",
  },
  {
    id: "deckel",
    title: "7. Steuergehäuse-Deckel (mit Nut & Beschriftung)",
    file: "/stl/deckel.stl",
    material: "PETG (4 Wandlinien, 30 % Infill)",
    dims: "210 × 146 × 7,2 mm",
    printTime: "~2 h 10 Min",
    colorHex: "#64748b",
    orientation: "Auf der beschrifteten Sichtseite flach liegend drucken (Dichtfeder zeigt nach oben) -> null Stützen, perfekte Frontfläche!",
    purpose: "Trägt das eingeklebte OLED-Polycarbonatfenster, die beiden IP65-Taster (START / STOP) und drückt mit umlaufender Feder auf die TPU-Dichtung.",
  },
  {
    id: "dichtung",
    title: "8. Umlaufende Deckeldichtung",
    file: "/stl/dichtung.stl",
    material: "TPU 95A (100 % Infill)",
    dims: "203,9 × 139,9 × 2,2 mm",
    printTime: "~18 Min",
    colorHex: "#0f766e",
    orientation: "Flach auf dem Druckbett.",
    purpose: "Wird in die Deckelnut der Wanne eingelegt und dichtet die Elektronik rundum gegen Dampf und Wasserspritzer ab.",
  },
];

export interface ChecklistGroup {
  id: string;
  title: string;
  subtitle: string;
  items: { id: string; label: string; detail: string }[];
}

export const CHECKLIST_GROUPS: ChecklistGroup[] = [
  {
    id: "prep-vevor",
    title: "Phase A · VEVOR-Auslauf & Mechanik vorbereiten",
    subtitle: "Vor dem Löten einmal trocken am Gerät anpassen.",
    items: [
      {
        id: "chk-carbon",
        label: "Aktivkohle-Beutel aus dem VEVOR-Edelstahl-Auslauf entfernen",
        detail: "Aktivkohle verfälscht Aromen, staut bei höherem Durchfluss zurück und wird bei der Destillation nicht verwendet.",
      },
      {
        id: "chk-passtest",
        label: "5-Minuten-Passtest (vevor_passtest.stl) drucken und am Edelstahlblock anhalten",
        detail: "Sitzt das Maul mit leichtem Spiel (ca. 2 mm je Seite für das TPU-Polster)? Falls dein Sondermodell abweicht, oben in destille.scad spout_block_w anpassen.",
      },
      {
        id: "chk-mount-plummet",
        label: "Klemmhalterung + TPU-Polster montieren & freien Lauf des Senkkörper-Drahts prüfen",
        detail: "Der 0,3-mm-Draht muss mittig durch das Ø-5,5-mm-Loch hängen, ohne Deckel oder Becherwand irgendwo zu berühren.",
      },
    ],
  },
  {
    id: "solder-logic",
    title: "Phase B · Logikplatine & STWD100-Watchdog löten",
    subtitle: "Zuerst komplett ohne 230 V am Laborplatz aufbauen.",
    items: [
      {
        id: "chk-bc337",
        label: "Drei BC337-Treiberstufen (Q1 SSR, Q2 Relais, Q3 Summer) mit 1 kΩ + 100 kΩ aufbauen",
        detail: "Flache Seite nach vorn: Links C (1), Mitte B (2), Rechts E (3 = GND). An der Finder-Relaisspule zwingend 1N4007 mit weißem Ring an +5 V einlöten!",
      },
      {
        id: "chk-stwd100",
        label: "STWD100NYWY3F auf SOT-23-5-Adapter prüfen (keine Lötbrücken!) und JP1 einbauen",
        detail: "Pin 1 (/WDO) mit 10 kΩ an 3,3 V und über 4,7 kΩ an RST; Pin 3 (/EN) mit 10 kΩ an 3,3 V, an GPIO13 und auf die 2-polige Steckbrücke JP1 nach GND.",
      },
      {
        id: "chk-hx711-3v3",
        label: "HX711 an 3,3 V (NICHT 5 V!) anschließen und Kabelschirm nur einseitig erden",
        detail: "RATE-Pin am HX711 auf GND (10 SPS). Schirmgeflecht des GX12-Sensorkabels nur im Steuergehäuse auf ESP-GND legen, am Sensorkopf isolieren.",
      },
    ],
  },
  {
    id: "dry-flash",
    title: "Phase C · Trockentest & Firmware flashen (230 V ausgesteckt!)",
    subtitle: "Erst flashen und testen, bevor die Netzkammer verdrahtet wird.",
    items: [
      {
        id: "chk-flash",
        label: "Steckbrücke JP1 abziehen, destille-flash.bin auf Adresse 0x0 flashen, USB abziehen",
        detail: "Im Web-Flasher oder per esptool.py write_flash 0x0 destille-flash.bin aufspielen. OLED zeigt sofort den Startbildschirm.",
      },
      {
        id: "chk-wd-trip",
        label: "Watchdog- und Verriegelungstest ohne Netzspannung bestehen",
        detail: "Mit abgezogener Brücke JP1 darf 'Start' NICHT freigeben (Meldung 'Watchdog'). Brücke stecken -> Test-Stufen ('Test') schaltet 30 % → 60 % → 100 % → 0 % sauber durch.",
      },
    ],
  },
  {
    id: "mains-safety",
    title: "Phase D · 230V-Netzkammer, PE-Messung & Kalibrierung",
    subtitle: "Arbeiten an 230 V nur spannungsfrei und nach VDE-Prüfung!",
    items: [
      {
        id: "chk-pe-ohm",
        label: "Schutzleiter-Durchgang (< 0,3 Ω) an Alu-Kühlplatte, Heizkessel-PE und Lüfter-PE messen",
        detail: "Außerdem Isolationsmessung: zwischen L/N und der gesamten Logikmasse (ESP-GND) muss unendlicher Widerstand (OL) herrschen.",
      },
      {
        id: "chk-fan-separate",
        label: "VEVOR-Kopflüfter an Dauer-230V-Buchse prüfen (darf NICHT mit dem SSR pulsen!)",
        detail: "Sobald der Netzstecker steckt, läuft der Kopflüfter gleichmäßig durch, auch wenn das Heiz-Relais noch offen ist.",
      },
      {
        id: "chk-cal-app",
        label: "In der BeerBot-Android-App Luftwert, Wasserwert & 15-%-Stützstelle aufnehmen und scharfschalten",
        detail: "Erst trockenen Senkkörper ('Luft'), dann Becher mit 20 °C Wasser ('Wasser'), Stützstellen prüfen (inkl. 15,0 % vol Testlösung!) und 'Scharfschalten'.",
      },
    ],
  },
];
