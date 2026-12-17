export type AssemblyPhaseId = "box" | "spout" | "complete";

export interface AssemblyStepMeta {
  step: number;
  id: string;
  phase: AssemblyPhaseId;
  phaseLabel: string;
  shortTitle: string;
  title: string;
  summary: string;
  partsUsed: string[];
  fastenersAndTools: string[];
  directionHint: string;
  checkPoint: string;
  safetyNote?: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export const ASSEMBLY_PHASES: {
  id: AssemblyPhaseId;
  label: string;
  rangeLabel: string;
  firstStep: number;
}[] = [
  {
    id: "box",
    label: "Teil A · Steuergehäuse",
    rangeLabel: "Schritte 1–5",
    firstStep: 1,
  },
  {
    id: "spout",
    label: "Teil B · VEVOR-Auslaufkopf",
    rangeLabel: "Schritte 6–10",
    firstStep: 6,
  },
  {
    id: "complete",
    label: "Endvorschau an der Destille",
    rangeLabel: "Schritt 11",
    firstStep: 11,
  },
];

export const ASSEMBLY_STEPS: AssemblyStepMeta[] = [
  {
    step: 1,
    id: "box-shell-ssr",
    phase: "box",
    phaseLabel: "Teil A · Zweikammer-Steuergehäuse",
    shortTitle: "1 · Wanne, Buchsen & SSR",
    title: "Wanne vorbereiten: M4-Einschmelzgewinde, Verschraubungen & SSR-Kühlplatte",
    summary:
      "In die vier Eckdome von wanne.stl werden bündig M4-Messinggewinde eingeschmolzen. Links kommen PG11 (Zuleitung) und 2x PG9 (Heizkessel & Kopflüfter), rechts die 5-polige GX12-Buchse und vorne das Nullspannungs-SSR samt außenliegender Alu-Kühlplatte hinein.",
    partsUsed: [
      "wanne.stl (210 x 146 x 82 mm, PETG)",
      "Alu-Kühlplatte 60 x 40 x 4 mm + Wärmeleitpad",
      "Zero-Cross-SSR (Crydom D2425 / CL240D10)",
      "PG11 + 2x PG9 Kabelverschraubung + GX12-5P Einbaubuchse",
    ],
    fastenersAndTools: [
      "4x M4-Einschmelzgewinde (Lötkolben ~220 °C)",
      "4x M3x12 + Zahnscheibe + M4-Ringkabelschuh (PE an Aluplatte)",
    ],
    directionHint:
      "M4-Inserts senkrecht von oben in die Eckpfosten; Aluplatte von außen vor das 52x34-mm-Fenster, SSR von innen dagegen verschrauben.",
    checkPoint:
      "Multimeter-Durchgang von der äußeren Alu-Kühlplatte zur PE-Klemme messen: zwingend < 0,3 Ohm.",
    cameraPos: [255, 165, 215],
    cameraTarget: [105, 42, -68],
  },
  {
    step: 2,
    id: "box-mains",
    phase: "box",
    phaseLabel: "Teil A · Zweikammer-Steuergehäuse",
    shortTitle: "2 · 230V-Netzkammer",
    title: "230-V-Netzkammer bestücken (IRM-10-5, Sicherung, Finder-Relais & WAGO)",
    summary:
      "Das gekapselte 5-V-Printnetzteil Mean Well IRM-10-5 rastet zwischen den beiden Bodenstegen ein. Daneben sitzen der 5-A-träge-Sicherungshalter, das Finder-40.61-Sicherheitsrelais und die WAGO-221-Sammelklemmen für L, N und den PE-Sternpunkt.",
    partsUsed: [
      "Mean Well IRM-10-5 (5 V / 2 A)",
      "Feinsicherung 5 A träge im Berührungsschutz-Halter",
      "Finder 40.61.9.005 auf Fassung + 3x WAGO 221-415",
    ],
    fastenersAndTools: [
      "Aderendhülsen 1,5 mm² + Crimpzange",
      "Kabelbinder zur Zugentlastung vor den PG-Verschraubungen",
    ],
    directionHint:
      "Alle 230-V-Leitungen bleiben strikt links der 3,2-mm-Trennwand (X < 78 mm). Nur 5V/GND und das verdrillte Steuerpaar für Relais & SSR laufen durch die obere Trennwand-Kerbe.",
    checkPoint:
      "Bei offenem Relais darf zwischen Netzeingang L und Heizkessel-Ausgang L kein Durchgang bestehen; der Kopflüfter-Ausgang erhält Dauer-230V hinter F1.",
    safetyNote: "Netzstecker während der gesamten Montage ausgesteckt lassen.",
    cameraPos: [15, 190, 165],
    cameraTarget: [48, 35, -72],
  },
  {
    step: 3,
    id: "box-logic-jp1",
    phase: "box",
    phaseLabel: "Teil A · Zweikammer-Steuergehäuse",
    shortTitle: "3 · Logik & Brücke JP1",
    title: "ESP32-S3 & 70x50-Treiberplatine einsetzen und Watchdog-Brücke JP1 schließen",
    summary:
      "Das fertig geflashte ESP32-S3-DevKitC-1 N8 kommt in die vordere Wiege, die gelötete 70x50-mm-Lochrasterplatine (3x BC337, 1N4007, STWD100, Piezosummer) in die hintere Wiege. Danach GX12-Innenlitzen anstecken und die Steckbrücke JP1 aufsetzen.",
    partsUsed: [
      "ESP32-S3-DevKitC-1 N8 (fertig geflasht, USB abgezogen)",
      "Gelötete 70x50-mm-Treiber- & Watchdog-Platine",
      "2-poliger Kurzschluss-Jumper JP1 (GPIO13 -> GND)",
    ],
    fastenersAndTools: [
      "Schmaler Kabelbinder durch den Bodentunnel unter der DevKit-Wiege",
      "Seitenschneider (Überstand bündig kürzen)",
    ],
    directionHint:
      "Platinen von oben in die Taschen (X = 98..188 mm) legen; Kabelschirm der GX12-Buchse nur hier einseitig auf ESP-GND auflegen.",
    checkPoint:
      "USB-Kabel ist abgezogen, Steckbrücke JP1 steckt fest auf der Stiftleiste (ohne JP1 meldet das OLED später 'Watchdog aus' und sperrt das Heizen).",
    cameraPos: [235, 195, 155],
    cameraTarget: [145, 32, -74],
  },
  {
    step: 4,
    id: "box-lid-prep",
    phase: "box",
    phaseLabel: "Teil A · Zweikammer-Steuergehäuse",
    shortTitle: "4 · Deckel, OLED & Taster",
    title: "Deckel vormontieren: Sichtscheibe einkleben, OLED & IP65-Taster verschrauben",
    summary:
      "In die Innentasche von deckel.stl wird die klare 2-mm-Polycarbonatscheibe eingeklebt, darunter sitzt das 0,96-Zoll-OLED. Anschließend werden die beiden wasserdichten 12-mm-Taster in die Bohrungen START und STOP geschraubt und mit der Logikplatine verbunden.",
    partsUsed: [
      "deckel.stl (210 x 146 x 7,2 mm, PETG)",
      "Polycarbonatscheibe 40 x 28 x 2 mm + 0,96\" OLED SSD1306",
      "2x IP65-Einbautaster Ø 12 mm (START grün / STOP rot)",
    ],
    fastenersAndTools: [
      "Neutralvernetzendes Silikon (dünne Raupe in der Scheibentasche)",
      "Beiliegende Überwurfmuttern & Gummidichtringe der 12-mm-Taster",
    ],
    directionHint:
      "Gummidichtring der Taster gehört nach außen auf die Deckeloberseite, Überwurfmutter von innen handfest gegenziehen.",
    checkPoint:
      "START auf GPIO10 und STOP auf GPIO11 gegen GND prüfen; Tasterleitungen so ablängen, dass sich der Deckel seitlich aufklappen lässt.",
    cameraPos: [215, 195, 185],
    cameraTarget: [125, 95, -73],
  },
  {
    step: 5,
    id: "box-close",
    phase: "box",
    phaseLabel: "Teil A · Zweikammer-Steuergehäuse",
    shortTitle: "5 · Dichtung & Schließen",
    title: "Umlaufende TPU-Dichtung einlegen und Deckel mit 4x M4x16 verschrauben",
    summary:
      "Die gedruckte TPU-Dichtung (dichtung.stl) wird ohne Langziehen in die umlaufende Nut des Wannenrands gedrückt. Danach setzt sich die Dichtfeder des Deckels genau auf das TPU und vier M4x16-Inbusschrauben verschließen beide Kammern dampfdicht.",
    partsUsed: [
      "dichtung.stl (203,9 x 139,9 x 2,2 mm, TPU 95A, 100 % Infill)",
      "Vormontierter Gehäusedeckel",
    ],
    fastenersAndTools: [
      "4x Zylinderkopfschraube M4x16 Edelstahl (ISO 4762)",
      "Inbusschlüssel 3,0 mm (über Kreuz gleichmäßig anziehen)",
    ],
    directionHint:
      "Dichtung zuerst an den vier abgerundeten Ecken eindrücken, dann die Geraden ausstreichen; Deckel senkrecht absenken, keine Litze auf der Trennwand einklemmen.",
    checkPoint:
      "Spaltmaß rundum gleichmäßig (~0,5 mm Kompression auf dem TPU); Steuergehäuse ist damit fertig geschlossen.",
    cameraPos: [245, 175, 215],
    cameraTarget: [105, 52, -73],
  },
  {
    step: 6,
    id: "spout-clamp",
    phase: "spout",
    phaseLabel: "Teil B · VEVOR-Auslauf-Sensorkopf",
    shortTitle: "6 · Kohle raus & Klemme",
    title: "Aktivkohle-Beutel entfernen und Klemmhalterung mit 2x TPU-Polstern montieren",
    summary:
      "Zuerst den weißen Aktivkohle-Beutel komplett aus dem silbernen VEVOR-Edelstahl-Auslauf nehmen. Vier M3-Muttern in die Taschen von vevor_auslauf_halterung.stl drücken, links und rechts die 2-mm-TPU-Polster einlegen und die Schelle von unten auf den Edelstahlblock schieben.",
    partsUsed: [
      "vevor_auslauf_halterung.stl (PETG)",
      "2x vevor_tpu_polster.stl (40 x 26 x 2,0 mm, TPU 95A)",
      "VEVOR Edelstahl-Auslaufblock (ohne Aktivkohle-Beutel)",
    ],
    fastenersAndTools: [
      "4x M3-Sechskantmutter + 4x M3x12 Zylinderschraube (V2A)",
      "Inbusschlüssel 2,5 mm",
    ],
    directionHint:
      "Von unten senkrecht über das Auslaufröhrchen bis zum Anschlag der Zentrierbrücke schieben; die 4x M3-Schrauben drücken über das TPU sanft auf die Edelstahlflanken.",
    checkPoint:
      "Das senkrechte VEVOR-Auslaufröhrchen steht mittig und berührungsfrei in der Ø-14-mm-Öffnung; die Schelle sitzt spielfrei, ohne das Blech einzudellen.",
    cameraPos: [-135, 88, 155],
    cameraTarget: [-15, 12, 5],
  },
  {
    step: 7,
    id: "spout-loadcell",
    phase: "spout",
    phaseLabel: "Teil B · VEVOR-Auslauf-Sensorkopf",
    shortTitle: "7 · Wägezelle & HX711",
    title: "100-g-Wägezelle am Ausleger verschrauben & HX711 trocken unterm Tropfdach sichern",
    summary:
      "Der Aluminium-Biegebalken (100 g) wird mit seinem festen Ende in der Ausleger-Tasche verschraubt, sodass das freie Messende frei über der Drahtbohrung schwebt. Das kurz angebundene HX711-Board (VCC = 3,3 V, RATE = GND) sitzt dampfgeschützt unter der Tropfdach-Schürze.",
    partsUsed: [
      "100-g-Feinwägezelle (TAL221) mit kurzen Anschlusslitzen",
      "HX711 AD-Wandlerplatine (vorverdrahtet an GX12-Kabel)",
    ],
    fastenersAndTools: [
      "2x M3x12 Schraube (festes Ende der Wägezelle)",
      "Dünne Unterlegscheibe falls nötig für freien Biegespalt",
    ],
    directionHint:
      "Pfeilaufdruck der Wägezelle am freien Ende zeigt nach unten; das bewegliche Ende darf weder das Tropfdach noch die DS18B20-Hülse berühren.",
    checkPoint:
      "Leichter Fingerdruck am freien Ende federt frei; der Rohwert in der App reagiert sofort ohne Nachkriechen.",
    cameraPos: [-155, 78, 128],
    cameraTarget: [-38, 18, 16],
  },
  {
    step: 8,
    id: "spout-basket-cup",
    phase: "spout",
    phaseLabel: "Teil B · VEVOR-Auslauf-Sensorkopf",
    shortTitle: "8 · Überlaufkorb & Becher",
    title: "Überlaufkorb an den hinteren Tragschienen (X = +-21,2 mm) verschrauben & Becher einsetzen",
    summary:
      "Vier M3-Muttern gleiten in die verdrehsicheren Führungen der hinteren Tragschienen. Daran wird vevor_ueberlauf_korb.stl über die Langlöcher angeschraubt und anschließend das 100-ml-Borosilikat-Becherglas (hohe Form) von oben eingestellt.",
    partsUsed: [
      "vevor_ueberlauf_korb.stl (PETG)",
      "100-ml-Borosilikat-Becherglas (hohe Form, Ø ~50 mm, mit Ausguss)",
    ],
    fastenersAndTools: [
      "4x M3-Mutter (in den Schienenführungen) + 4x M3x16 Schraube",
      "Inbusschlüssel 2,5 mm",
    ],
    directionHint:
      "Korb von hinten/unten an die Tragschienen setzen; die Ausgussnase des Becherglases muss nach vorne (+Y) exakt in die Überlauf-Aussparung des oberen Korbrings zeigen.",
    checkPoint:
      "Zwischen Unterkante des VEVOR-Röhrchens und dem oberen Becherrand bleiben rund 15 mm Luft für den Auffangtrichter.",
    cameraPos: [-165, 25, 175],
    cameraTarget: [-24, -38, 12],
  },
  {
    step: 9,
    id: "spout-lid-tube",
    phase: "spout",
    phaseLabel: "Teil B · VEVOR-Auslauf-Sensorkopf",
    shortTitle: "9 · Deckel & Bodenzulauf",
    title: "Silikonschlauch in den Becherdeckel stecken und Trichter unter das Röhrchen legen",
    summary:
      "Das ~52 mm lange Stück lebensmittelechter Silikonschlauch (Ø 8 mm außen / 6 mm innen) wird von unten in den Klemmsitz von becherdeckel.stl gedrückt. Aufgelegt zentriert sich der Deckel im Korbring und fängt jeden Tropfen direkt unter dem VEVOR-Röhrchen auf.",
    partsUsed: [
      "becherdeckel.stl (PETG / PP, stützfrei gedruckt)",
      "Platinvernetzter Silikonschlauch Ø 8/6 mm (~52 mm lang, unten schräg angeschnitten)",
    ],
    fastenersAndTools: [
      "Scharfes Messer / Schere zum 45°-Anschnitt des unteren Schlauchendes",
    ],
    directionHint:
      "Schlauch 5 mm tief von unten in die Buchse stecken; Deckel von oben auf den Glasrand legen, Überlaufkerbe nach vorne zum Becher-Ausguss.",
    checkPoint:
      "Frisches Destillat wird durch den Schlauch bis kurz über den Becherboden geleitet — dadurch schichtet sich kein leichter Alkohol oben auf.",
    cameraPos: [-135, 38, 150],
    cameraTarget: [-22, -32, 16],
  },
  {
    step: 10,
    id: "spout-plummet-probe",
    phase: "spout",
    phaseLabel: "Teil B · VEVOR-Auslauf-Sensorkopf",
    shortTitle: "10 · Senkkörper & DS18B20",
    title: "50-ml-Glassenkkörper am 0,3-mm-Draht einhängen & DS18B20-Edelstahlfühler einschieben",
    summary:
      "Der geschlossene Glassenkkörper (< 80 g) hängt im Becherglas am 0,3-mm-Edelstahldraht, der reibungsfrei durch das Ø-5,5-mm-Mittelloch des Deckels ans freie Ende der 100-g-Wägezelle führt. Seitlich taucht die geschlossene Ø-6-mm-DS18B20-Hülse ins Destillat.",
    partsUsed: [
      "Geschlossener ~50-ml-Glassenkkörper (60–78 g) + 0,3-mm-V2A-Draht",
      "DS18B20 in geschlossener V2A-Edelstahlhülse Ø 6 x 50 mm",
    ],
    fastenersAndTools: [
      "Kleine Rundzange für die obere Drahtöse am M3-Schraubenkopf der Wägezelle",
    ],
    directionHint:
      "Drahtlänge so abstimmen, dass der Senkkörper im vollen Becher vollständig untergetaucht ist, aber ~6 mm über dem Glasboden frei schwebt; DS18B20 von oben durch Klemmhülse und Deckel schieben.",
    checkPoint:
      "Wichtigste Kontrolle am ganzen Gerät: Der 0,3-mm-Draht muss absolut frei in der Mitte des Ø-5,5-mm-Lochs hängen und darf weder Deckel, Becherwand, Fühler noch Silikonschlauch berühren.",
    cameraPos: [-148, 22, 148],
    cameraTarget: [-36, -34, 18],
  },
  {
    step: 11,
    id: "full-vevor-preview",
    phase: "complete",
    phaseLabel: "Endvorschau · Komplett montiert an der VEVOR 4L Destille",
    shortTitle: "11 · Komplett an der VEVOR",
    title: "Endvorschau: Fertig montiertes Gesamtsystem an der VEVOR 4L Destille",
    summary:
      "Alles ist 100 % rückbaubar zusammengesteckt — kein einziges VEVOR-Kabel wird abgeschnitten: Ausgang 1 (orange) geht per Kaltgerätestecker/Schuko-Kupplung unten an den Kessel; für Ausgang 2 (grün) wird einfach der originale VEVOR-Haubenstecker aus dem Kesselunterteil gezogen und per Kupplung/Steckadapter auf Dauer-230V gesteckt.",
    partsUsed: [
      "VEVOR 4L / 800 W Tischdestille (alle Originalkabel bleiben ungeschnitten!)",
      "Fertig montierter Auslauf-Sensorkopf + Sammelglas darunter",
      "Zweikammer-Steuerbox + Kupplungsleitungen (C13/Schuko + Hauben-Gegenkupplung)",
    ],
    fastenersAndTools: [
      "30-mA-FI/RCD-Steckdose, ggf. passiver 2-Pin-NEMA/C13-Adapter fürs Haubenkabel, BierBot-Cockpit-App",
    ],
    directionHint:
      "GX12-5P rechts an der Steuerbox verriegeln; Ausgang 1 unten in die originale VEVOR-Kesselbuchse stecken; kurzes schwarzes VEVOR-Haubenkabel vom Kessel abziehen und in die Kupplung von Ausgang 2 stecken.",
    checkPoint:
      "Sobald der Netzstecker steckt, läuft der VEVOR-Kopflüfter ruhig durch, das OLED zeigt 'BEREIT' und du kannst mit Kapitel 08 (Prüfprotokoll & Kalibrierung) starten.",
    safetyNote:
      "Vor dem ersten Einschalten Kessel mit Wasser füllen und niemals USB gleichzeitig mit eingestecktem 230-V-Netz verbinden.",
    cameraPos: [-110, 145, 430],
    cameraTarget: [-95, -55, -15],
  },
];
