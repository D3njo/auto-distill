# Prüfung und Kalibrierung

Reihenfolge einhalten. Die Kennlinie darf die Heizung erst freigeben, wenn der Wassertest und die Gegenprobe am Glas-Alkoholometer gemacht sind. `arm` ist dieser Schritt und kein Startknopf.

Brücke offen und Netzstecker gezogen lassen, bis ein Schritt sie ausdrücklich schließt. Die Destille nie trocken heizen. Der Heizstab einer Wasserdestille sitzt im Boden und muss von Wasser bedeckt sein.

## Kalt, ohne 230 V an den Ausgängen

1. Schutzleiter vom Eingang zu beiden Ausgängen durchklingeln. Neutral ebenfalls. Phase bei offenem Relais nicht.
2. Zwischen 5 V und Phase keine Verbindung.
3. Basis jedes BC337 hat 100 kΩ nach GND. Freilaufdiode: Ring an +5 V.
4. STWD100: Aufdruck WNY, VCC an 3,3 V, EN über die Brücke, WDO nur über 4,7 kΩ an RUN, nicht an die Relaisbasis.
5. HX711 an 3,3 V. RATE an GND.
6. Senkkörper hängt frei, Draht streift den Deckel nicht, Wägezelle bleibt trocken.

## Programm und Brücke

Firmware wie in der README flashen, Brücke dabei offen, nur USB, Netzstecker gezogen. Nach dem Reset zeigt das Display `Watchdog aus` und abwechselnd `AP auslauf-800`. Start eine Sekunde halten: es bleibt BEREIT. Start fünf Sekunden halten: es bleibt ebenfalls aus. Das ist die Sperre, falls die Brücke später vergessen wird. Dieselben Befehle kann die App schicken, sobald Bluetooth oder `ws://192.168.4.1:81` steht. Die Heizung geben sie ohne geschlossene Brücke nicht frei.

Erst jetzt USB ziehen, Brücke schließen, das 5-V-Netzteil zuschalten. Nicht USB und Netzteil gleichzeitig. Das Display darf nicht mehr `Watchdog aus` zeigen. Ohne Kalibrierung steht dort `Kalibrierung fehlt` oder `Luft/Wasser fehlt`. Ein normaler Start heizt noch nicht. Der fünfsekündige Start geht in TEST, sobald die Brücke zu ist. Dafür die Ausgänge noch nicht an die Destille hängen.

## Stufen an einer Lampe

An den Heizungs-Ausgang eine Glühlampe oder den Leistungsmesser, nicht den blanken Stab. Lüfter-Ausgang getrennt mit einer zweiten Lampe, falls er benutzt wird.

Start fünf Sekunden halten, bis `TEST` und `Stufe 30` erscheinen. Die Heizlampe taktet im 2-s-Fenster und flackert. Das ist der Nulldurchgangs-Betrieb, kein Fehler. Der Leistungsmesser zeigt etwa 240 W, wenn später der 800-W-Stab hängt; an einer schwächeren Lampe entsprechend 30 % von deren Nennwert. Die Lampe am Lüfter-Ausgang brennt in dieser Stufe ruhig und flackert nicht.

Start kurz drücken und loslassen: Stufe 60, etwa 480 W am Stab. Noch einmal: Stufe 100, Dauerlicht, 800 W. Noch einmal: Stufe 0, Heizlampe aus, Lüfterlampe aus, weil das Relais öffnet. Ein weiteres kurzes Start geht wieder auf 30 %.

Stop, allein: `STOERUNG` und `Stop`, beide Ausgänge aus, drei Töne. Noch einmal Stop: zurück nach BEREIT. Start während der Störung tut nichts.

Netzstecker ziehen und wieder einstecken. Es muss BEREIT sein, Ausgänge aus, kein selbständiger Weiterlauf.

## Fühler und Watchdog

Test erneut starten, Brücke bleibt zu, Destille weiter nicht heiß. Datenleitung des DS18B20 abziehen. Innerhalb von etwa 10 s muss `DS18B20` stehen und das Relais abfallen. Stop quittiert erst nach dem zweiten Druck. Fühler wieder anschließen, zurück nach BEREIT, Anzeige der Temperatur abwarten.

Dieselbe Probe mit abgezogenem HX711: Grund `HX711`.

Watchdog, nur im Test: Start fünf Sekunden, loslassen. Dann Start gedrückt halten und Stop dazunehmen, drei Sekunden. Die Software füttert den STWD100 nicht mehr und setzt sich nach etwa 2 s selbst neu. Das Relais fällt innerhalb von etwa 2,5 s, das Board steht wieder in BEREIT. Nur Stop, ohne Start, ist die normale Verriegelung und prüft den Baustein nicht.

Zieht man im Heiz- oder Testbetrieb die Brücke, fällt das Relais sofort und der Grund ist `Watchdog`. Die Brücke danach wieder schließen.

Der Test endet von selbst nach 30 Minuten (`Testzeit`), der echte Lauf nach 4 Stunden (`Zeit`).

## Heißtest mit Wasser

Destille mit Wasser füllen, Kühlung wie vom Hersteller vorgesehen anschließen, Auslauf in den Becher, Überlauf in ein Auffanggefäß. Noch immer nicht `arm` setzen. Test starten und die Stufen nur so lange laufen lassen, dass der Stab bedeckt bleibt. Stop muss auch unter Last abschalten. Becher über 85 °C ist Kühlungsausfall und muss mit `Kuehlung` abschalten; das lässt sich mit abgestellter Kühlung prüfen, danach sofort stoppen, falls die Schwelle nicht kommt. Nicht bis zur Trockene gehen. Die eigene Thermosicherung der Destille ist die letzte Stufe und wird für diese Probe nicht überbrückt.

40 Minuten ohne Flüssigkeit im Becher, im echten Heizbetrieb nach der Kalibrierung, enden mit `Kein Destillat`. Diesen Fall nicht erzwingen, solange der Stab trockenfallen könnte.

## Kalibrierung

Bezug ist die Temperatur, für die das Glas-Alkoholometer gebaut ist, meist 20 °C. `ref 20` ist die Voreinstellung. Die Flüssigkeit im Becher auf diese Temperatur bringen. Heißes Destillat direkt als Stützstelle zu nehmen, überlässt der Näherung für die Wärmeausdehnung zu viel. Die Näherung korrigiert später den Lauf, die Absolutwerte kommen aus dieser Kennlinie.

1. Senkkörper in Luft, frei hängend, fünf Sekunden warten, bis `raw` steht. Befehl `air`.
2. Becher mit destilliertem Wasser füllen, bis es überläuft. Temperatur ablesen, `water` senden. Die Firmware nimmt die Wasserdichte bei dieser Temperatur aus der Kell-Formel, nicht als 1,000.
3. Mischungen aus Ethanol bekannter Konzentration und Wasser ansetzen. Das Glas-Alkoholometer im selben Becher ist der Messwert, nicht die rechnerische Mischung: Ethanol und Wasser ziehen sich zusammen. Pflichtpunkte sind 0 %, 10 %, 15 %, 20 %, 40 % und 60 % vol. Liegt der Auslauf am Anfang höher, weitere Punkte setzen, sonst kommt später `Kennlinie` und die Heizung geht aus.
4. Bei jedem Punkt Temperatur nahe der Bezugstemperatur, `point 15` beziehungsweise die gelesene Volumenprozentzahl. Oder die angezeigte Dichte notieren und `point 15 0.9750` von Hand setzen. `show` listet die Punkte.
5. Den 15-%-Punkt ausdrücklich gegen das Glas-Alkoholometer prüfen. Ein paar Grad Fehler täuschen mehrere Volumenprozent vor.
6. `arm` nur, wenn diese Gegenprobe stimmt. Der Befehl verlangt mindestens vier monotone Stützstellen, darunter eine von 0 bis 5 %, eine von 12 bis 18 % und eine bei mindestens 60 %. Die Punkte 10, 20 und 40 trotzdem aufnehmen, sonst wird dazwischen nur gerade verbunden. `calibrated` in der JSON-Datei von Hand auf true zu setzen umgeht diese Prüfung nicht: fehlende Stützstellen blockieren den Start trotzdem. Monoton heißt: höhere Dichte, niedrigerer Alkoholgehalt.

`disarm` sperrt den nächsten Start. Ein schon laufender Heizvorgang endet damit nicht.

## Was der erste echte Start tut

Start eine Sekunde halten und loslassen. Es wird mit 800 W geheizt, bis der Becher voll ist und seine Temperatur eine Minute lang innerhalb von 2 °C bleibt. Dann beginnt die Rampe auf die Kennlinie. Unter 15 % vol, als Median über 30 s, fällt das Relais, der Grund ist `15%`, und nichts startet von allein. Quittieren mit Stop, ein neuer Lauf erst mit Start.

Liegt die Dichte außerhalb der gespeicherten Punkte, wird nicht auf einen höheren Gehalt geraten. Nach wenigen Sekunden kommt `Kennlinie`. Die Tabelle muss den Bereich des Laufs abdecken.

Blasen und ein kurz leerer Becher werden vom Median und von der Flüssigkeitserkennung abgefangen. Bleibt der Becher 15 s leer, ist der Grund `Becher leer`.

Die Abschaltung bei 15 % vol ist keine Freigabe zum Verzehr.
