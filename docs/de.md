# Helen / Oomi

Finnische Strom-Spotpreise für Helen- / Oomi-Spotverträge: der Preis der aktuellen Stunde (oder Viertelstunde), die Tagesstatistik und Szenen, die auf günstigen oder teuren Strom reagieren.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Helen / Oomi** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Preise stammen aus den öffentlichen finnischen Marktdaten (Nord Pool Day-Ahead, über porssisahko.net, inklusive Mehrwertsteuer). Weder Konto noch API-Schlüssel sind nötig, die Integration braucht aber Internetzugang (Cloud) und ist nur in Finnland sinnvoll.

- **Vertragsmarge (c/kWh)**: die Marge Ihres Vertrags, auf den Marktpreis aufgeschlagen (inklusive Mehrwertsteuer).
- **Günstiger Preis bis** / **Teurer Preis ab** (c/kWh): die Schwellen der drei Niveaus _günstig_, _normal_ und _teuer_.
- **Aktualisierungsintervall (s)**: wie oft die Preise gelesen werden (mindestens eine Minute).

Die Schaltfläche **Preisdienst testen** prüft die Verbindung.

## Verwendung

Fügen Sie im Tab Erkennung das Gerät **Helen / Oomi spot price** hinzu. Es liefert den aktuellen Preis, den Durchschnitt, den niedrigsten und den höchsten Preis des Tages (c/kWh, inklusive Marge) und einen Marker „Preis jetzt günstig“.

## Szenen und Dashboards

- **Auslöser „Preisniveau geändert“**: wird ausgelöst, wenn der Preis das Niveau wechselt. Filtern Sie nach dem neuen Niveau; die Variablen sind `level`, `previous_level` und `price`.
- **Aktion „Spotpreise aktualisieren“**: liest die Preise sofort. Ausgaben: `price`, `level`, `next_price` (-1, wenn unbekannt).
- **Aktion „Günstigsten Zeitraum finden“**: findet die günstigste Spanne von N Stunden unter den bekannten Preisen (die Preise für morgen erscheinen am Nachmittag). Ausgaben: `found`, `is_now`, `start`, `end`, `average_price`. Praktisch, um Spülmaschine oder Warmwasserbereiter zum besten Zeitpunkt zu starten.
- **Widget „Spotpreise“**: Preiskurve mit aktueller Zeit, aktuellem und mittlerem Preis, Niveau, nächstem Slot und einer Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-helen-oomi/issues).
