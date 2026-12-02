# HESC v4.1.0 – "Elevation"

*Smart EV Charging Management* · 01-12-2026

## English

**HESC v4.1.0 – "Elevation"** · Smart EV Charging Management · 01-12-2026

HESC now controls the charger itself, counts with your real energy contract and has new Settings and Costs windows.

**Check before you update**
- With a charger that has a start/stop switch and a solar mode (for example Wallbox), HESC now switches both. Outside charging by HESC the solar mode is off and the charger is paused. HESC releases charging on sun itself, with or without a home battery; the Kickstart switch is not needed for it. The new switch *Charge on sun* (on by default) turns it off. With a home battery this happens at most *Kickstarts per day (max)* times a day (default 1); without one there is no daily maximum. Details: README.
- Costs and planning use the all-in price from your energy contract. Check **Settings › Basic › Contract** once.
- The learned charging power starts again from the first estimate.

**New**
- Switch *Charge on sun* (on by default): turns charging on sun off for a charger whose solar mode HESC switches.
- Charger guard: HESC checks that a pause or resume really worked, retries, and sends a notification when it does not. Never a silent give-up.
- Charging outside the plan is reported on your phone and counted separately in Costs.
- Fixed order for the charger: solar mode first, then start; solar mode off, then pause.
- Energy contract, the same logic as Batterijplan Pro: dynamic or fixed, supplier profiles, feed-in rules. With Batterijplan Pro and the EMS connection switched on in both apps, the contract is entered once, in Pro.
- Connect to EMS (off by default): HESC shares the charge state, energy still needed, value of charging now, charge plan, price per day and price forecast with other SatScan apps. It works directly between the apps; no extra app is needed.
- Calendar: an extra day can have its own ready-by time and battery level (double tap).
- Price country, and more price sources: EPEX Spot, PVPC, OMIE, Energi Data Service, Amber, Zonneplan, Octopus Energy.
- Step-by-step setup for the home battery and other settings; run the first start again; change a car's name and colour; phase overview.

**Improved**
- Button row in the style of Batterijplan Pro: the switch *Steer* (was *Live*) and *Connect to EMS* as two equal pills, then the buttons as outlined pills.
- At night grid charging runs at full current (for example 16 A); following the sun happens only while the sun is up.
- New Costs window in the same style as the earnings window of Batterijplan Pro, with CSV export of the period you see.
- A switch *Connect to EMS* in the button row at the top of the dashboard, next to *Steer*, with a coloured dot that shows whether sharing with other SatScan apps works; tap the dot for the explanation.
- Settings are one tile card in three tabs (Basic, Standard, Expert).
- HESC needs no other app: the tile card and the icons are part of HESC itself.
- Better suggestions for solar, forecast and home battery sensors; easier to use on a phone.
- No plug-in reminder when the car already has enough for its next goal.

**Fixed**
- Following the energy contract of Batterijplan Pro also works when Pro's device is in an area or its entities were renamed.
- Settings: the Contract tile reads "Dynamic" / "Fixed" instead of the Dutch value, and the window has one link to Home Assistant's settings screen.
- Season picture (tap on the logo): the white strip at the edge of the winter and summer picture is cut off.
- **Empty first start and dashboard with a device in an area.** Home Assistant then puts the area in front of the entity id (for example `sensor.washok_hesc_v4_setup`). HESC looked for the fixed id, took the missing one for "setup done" and showed nothing. HESC now looks every one of its own entities up in the entity registry, also when you renamed one; a missing one is never read as done. No entity id is changed.
- **Opportunity price on a new install.** The setting got another id than the one the dashboard names; the dashboard and cards now find it.
- **Two cars.** When HESC filled in the entity ids, the dashboard could show values of the second car under the first; every car now has its own.
- Charging on sun with a start/stop switch and solar mode also works without a home battery and with Kickstart off.
- The Wallbox starting by itself when you plug in no longer counts as switched on by hand.
- No planned quarter starts after a restart before the prices up to the ready-by time are known.
- A night quarter with an expected price was shown twice, once as sun.
- The charger's current is restored even when the first command is refused.
- Taking over from HESC v3 uses the values v3 uses now, and pauses v3.
- A solar or grid sensor you chose yourself is no longer overruled by HPVC.
- Settings, contract tiles: the − and + buttons and the choice arrows count from the current value, also after the first tap.

**Removed**
- The separate "feed-in compensation" is no longer used: the value of the sun comes from your contract.
- The old cost settings block and the old download card.

Manual: README. All changes (Dutch): WIJZIGINGEN-4.1.0.md.

## Nederlands

**HESC v4.1.0 – "Elevation"** · Smart EV Charging Management · 01-12-2026

HESC stuurt de laadpaal nu zelf aan, rekent met je echte energiecontract en heeft nieuwe vensters voor Instellingen en Kosten.

**Controleer dit vóór je bijwerkt**
- Heeft je laadpaal een start/stop-schakelaar en een zonnestand (bijvoorbeeld Wallbox), dan schakelt HESC ze nu beide zelf. Laadt HESC niet, dan staat de zonnestand uit en de paal op pauze. Laden op zon geeft HESC zelf vrij, met of zonder thuisbatterij; de Kickstart-schakelaar is daarvoor niet nodig. Met de nieuwe schakelaar *Laden op zon* (standaard aan) zet je dit uit. Met thuisbatterij gebeurt dit hoogstens *Kickstarts per dag (max)* keer per dag (standaard 1); zonder thuisbatterij is er geen maximum per dag. Meer: README.nl.md.
- Kosten en planning rekenen met de all-in prijs uit je energiecontract. Controleer één keer **Instellingen › Basis › Contract**.
- Het geleerde laadvermogen begint opnieuw bij de eerste schatting.

**Nieuw**
- Schakelaar *Laden op zon* (standaard aan): zet laden op zon uit bij een laadpaal waarvan HESC de zonnestand schakelt.
- Lader-bewaking: HESC controleert of pauzeren of hervatten echt gelukt is, probeert opnieuw en stuurt een melding als het niet lukt. Nooit stil opgeven.
- Laden buiten het plan komt als melding op je telefoon en staat apart in Kosten.
- Vaste volgorde voor de paal: eerst de zonnestand, dan starten; zonnestand uit, dan pauzeren.
- Energiecontract met dezelfde rekenregels als Batterijplan Pro: dynamisch of vast, leveranciersprofielen, terugleverregels. Met Batterijplan Pro en bij beide de EMS-koppeling aan vul je het contract één keer in, in Pro.
- Aansluiten op EMS (standaard uit): HESC deelt laadstatus, nog benodigde energie, waarde van nu laden, laadplan, prijs per dag en prijsverwachting met andere SatScan-apps. Dat werkt rechtstreeks tussen de apps; een extra app is niet nodig.
- Kalender: een extra dag kan een eigen klaar-tijd en accustand krijgen (dubbeltik).
- Prijsland, en meer prijsbronnen: EPEX Spot, PVPC, OMIE, Energi Data Service, Amber, Zonneplan, Octopus Energy.
- Stap voor stap de thuisbatterij en andere instellingen invullen; de eerste start opnieuw doorlopen; naam en kleur van een auto wijzigen; fasen-overzicht.

**Verbeterd**
- Knoppenrij in de stijl van Batterijplan Pro: de schakelaar *Sturen* (heette *Live*) en *Aansluiten op EMS* als twee gelijke pillen, daarna de knoppen als omlijnde pillen.
- 's Nachts laadt HESC van het net op volle stroom (bijvoorbeeld 16 A); de zon volgen gebeurt alleen als de zon op is.
- Nieuw Kosten-venster in dezelfde stijl als het venster Opbrengst van Batterijplan Pro, met CSV-export van de periode die je ziet.
- Een schakelaar *Aansluiten op EMS* in de knoppenrij bovenaan het dashboard, naast *Sturen*, met een gekleurde stip die toont of het delen met andere SatScan-apps werkt; tik op de stip voor de uitleg.
- Instellingen zijn één tegelkaart met drie tabbladen (Basis, Standaard, Expert).
- HESC heeft geen andere app nodig: de tegelkaart en de pictogrammen zitten in HESC zelf.
- Betere voorstellen voor zon-, verwachtings- en thuisbatterijsensoren; handiger op de telefoon.
- Geen aansluitherinnering als de auto al genoeg heeft voor het volgende doel.

**Opgelost**
- Het energiecontract van Batterijplan Pro overnemen werkt ook als Pro in een ruimte staat of zijn entiteiten hernoemd zijn.
- Instellingen: de tegel Contract toont "Dynamisch" / "Vast", en het venster heeft nog één link naar het instelscherm van Home Assistant.
- Seizoensbeeld (tik op het logo): de witte strook aan de rand van het winter- en zomerbeeld is weggesneden.
- **Lege eerste start en leeg dashboard bij een apparaat in een ruimte.** Home Assistant zet dan de ruimtenaam voor de entity-id (bijvoorbeeld `sensor.washok_hesc_v4_setup`). HESC zocht de vaste id, las een ontbrekende als "installatie klaar" en liet niets zien. HESC zoekt nu elke eigen entiteit op in het entiteitenregister, ook als je er een hernoemd hebt; een ontbrekende geldt nooit als klaar. Er wordt geen entity-id gewijzigd.
- **Kansprijs op een nieuwe installatie.** Die instelling kreeg een andere id dan het dashboard noemt; dashboard en kaarten vinden hem nu.
- **Twee auto's.** Bij het invullen van de entity-id's kon het dashboard waarden van de tweede auto bij de eerste tonen; elke auto heeft nu zijn eigen.
- Laden op zon met een start/stop-schakelaar en zonnestand werkt ook zonder thuisbatterij en met Kickstart uit.
- Dat de Wallbox bij inpluggen zelf start, telt niet meer als met de hand aangezet.
- Na een herstart start er geen gepland kwartier voordat de prijzen tot de klaar-tijd bekend zijn.
- Een nachtkwartier met verwachte prijs stond dubbel in beeld, één keer als zon.
- De laadstroom wordt teruggezet, ook als de eerste opdracht wordt geweigerd.
- Overnemen van HESC v3 gebruikt de waarden die v3 nu gebruikt, en zet v3 op pauze.
- Een zon- of netsensor die je zelf koos, wordt niet meer overschreven door HPVC.
- Instellingen, contracttegels: de knoppen − en + en de keuzepijltjes rekenen na elke tik met de waarde van nu, ook na de eerste tik.

**Verwijderd**
- De losse terugleververgoeding wordt niet meer gebruikt: de waarde van de zon komt uit je contract.
- Het oude blok met kosteninstellingen en de oude downloadkaart.

Handleiding: README.nl.md. Alle wijzigingen: WIJZIGINGEN-4.1.0.md.

## Deutsch

**HESC v4.1.0 – "Elevation"** · Smart EV Charging Management · 01-12-2026

HESC steuert die Wallbox jetzt selbst, rechnet mit deinem echten Stromvertrag und hat neue Fenster für Einstellungen und Kosten.

**Bitte vor dem Update prüfen**
- Hat deine Wallbox einen Start/Stopp-Schalter und einen Solarmodus (zum Beispiel Wallbox), schaltet HESC jetzt beides selbst. Lädt HESC nicht, ist der Solarmodus aus und die Wallbox pausiert. Solarladen gibt HESC selbst frei, mit oder ohne Hausspeicher; der Kickstart-Schalter ist dafür nicht nötig. Mit dem neuen Schalter *Laden mit Sonne* (standardmäßig an) schaltest du es aus. Mit Hausspeicher geschieht das höchstens *Kickstarts pro Tag (max.)* mal pro Tag (Standard 1); ohne Hausspeicher gibt es keine Tagesgrenze. Mehr: README.de.md.
- Kosten und Planung rechnen mit dem Endpreis aus deinem Stromvertrag. Prüfe einmal **Einstellungen › Basis › Vertrag**.
- Die gelernte Ladeleistung beginnt wieder beim ersten Schätzwert.

**Neu**
- Schalter *Laden mit Sonne* (standardmäßig an): schaltet das Solarladen bei einer Wallbox aus, deren Solarmodus HESC schaltet.
- Ladewächter: HESC prüft, ob Pausieren oder Fortsetzen wirklich geklappt hat, versucht es erneut und meldet sich, wenn nicht. Nie stilles Aufgeben.
- Laden außerhalb des Plans wird aufs Handy gemeldet und in den Kosten getrennt gezählt.
- Feste Reihenfolge für die Wallbox: erst Solarmodus, dann starten; Solarmodus aus, dann pausieren.
- Stromvertrag mit derselben Rechenlogik wie Batterijplan Pro: dynamisch oder fest, Anbieterprofile, Einspeiseregeln. Mit Batterijplan Pro und in beiden Apps aktiver EMS-Verbindung gibst du den Vertrag nur einmal ein, in Pro.
- Mit EMS verbinden (standardmäßig aus): HESC teilt Ladestatus, benötigte Energie, Wert des Ladens jetzt, Ladeplan, Preis pro Tag und Preisprognose mit anderen SatScan-Apps. Das funktioniert direkt zwischen den Apps; eine zusätzliche App ist nicht nötig.
- Kalender: ein zusätzlicher Tag kann eine eigene Fertig-Zeit und einen eigenen Akkustand bekommen (Doppeltipp).
- Preisland und mehr Preisquellen: EPEX Spot, PVPC, OMIE, Energi Data Service, Amber, Zonneplan, Octopus Energy.
- Hausspeicher und andere Einstellungen Schritt für Schritt; ersten Start wiederholen; Name und Farbe eines Autos ändern; Phasenübersicht.

**Verbessert**
- Knopfleiste im Stil von Batterijplan Pro: der Schalter *Steuern* (hieß *Live*) und *Mit EMS verbinden* als zwei gleiche Pillen, danach die Knöpfe als umrandete Pillen.
- Nachts lädt HESC aus dem Netz mit vollem Strom (zum Beispiel 16 A); der Sonne folgen nur, solange die Sonne scheint.
- Neues Kostenfenster im Stil des Ertragsfensters von Batterijplan Pro, mit CSV-Export des angezeigten Zeitraums.
- Ein Schalter *Mit EMS verbinden* in der Knopfleiste oben im Dashboard, neben *Steuern*, mit einem farbigen Punkt, der zeigt, ob das Teilen mit anderen SatScan-Apps funktioniert; tippe auf den Punkt für die Erklärung.
- Die Einstellungen sind eine Kachelkarte mit drei Reitern (Basis, Standard, Experte).
- HESC braucht keine andere App: die Kachelkarte und die Symbole sind Teil von HESC.
- Bessere Vorschläge für Solar-, Prognose- und Speichersensoren; besser am Handy.
- Keine Ansteck-Erinnerung, wenn das Auto schon genug für das nächste Ziel hat.

**Behoben**
- Das Übernehmen des Stromvertrags aus Batterijplan Pro klappt auch, wenn Pro in einem Bereich steht oder seine Entitäten umbenannt sind.
- Einstellungen: die Kachel Vertrag zeigt "Dynamisch" / "Fest" statt des niederländischen Werts, und das Fenster hat nur noch einen Link zur Einstellungsseite von Home Assistant.
- Jahreszeitenbild (Tippen auf das Logo): der weiße Streifen am Rand des Winter- und Sommerbilds ist abgeschnitten.
- **Leerer erster Start und leeres Dashboard bei einem Gerät in einem Bereich.** Home Assistant setzt dann den Bereichsnamen vor die Entity-ID (zum Beispiel `sensor.washok_hesc_v4_setup`). HESC suchte die feste ID, las eine fehlende als "Einrichtung fertig" und zeigte nichts. HESC sucht jetzt jede eigene Entität im Entitätsregister, auch wenn du eine umbenannt hast; eine fehlende gilt nie als fertig. Keine Entity-ID wird geändert.
- **Gelegenheitspreis bei einer neuen Installation.** Diese Einstellung bekam eine andere ID, als das Dashboard nennt; Dashboard und Karten finden sie jetzt.
- **Zwei Autos.** Beim Eintragen der Entity-IDs konnte das Dashboard Werte des zweiten Autos beim ersten zeigen; jedes Auto hat jetzt seine eigenen.
- Solarladen mit Start/Stopp-Schalter und Solarmodus funktioniert auch ohne Hausspeicher und mit ausgeschaltetem Kickstart.
- Der Selbststart der Wallbox beim Anstecken zählt nicht mehr als von Hand eingeschaltet.
- Nach einem Neustart startet keine geplante Viertelstunde, bevor die Preise bis zur Fertig-Zeit bekannt sind.
- Eine Nacht-Viertelstunde mit erwartetem Preis erschien doppelt, einmal als Sonne.
- Der Ladestrom wird zurückgestellt, auch wenn der erste Befehl abgelehnt wird.
- Die Übernahme von HESC v3 nutzt die Werte, die v3 jetzt verwendet, und pausiert v3.
- Ein selbst gewählter Solar- oder Netzsensor wird nicht mehr von HPVC überschrieben.
- Einstellungen, Vertragskacheln: die Tasten − und + und die Auswahlpfeile rechnen auch nach dem ersten Tippen mit dem aktuellen Wert.

**Entfernt**
- Die separate Einspeisevergütung wird nicht mehr verwendet: der Wert der Sonne kommt aus deinem Vertrag.
- Der alte Block mit Kosteneinstellungen und die alte Download-Karte.

Anleitung: README.de.md. Alle Änderungen (Niederländisch): WIJZIGINGEN-4.1.0.md.
