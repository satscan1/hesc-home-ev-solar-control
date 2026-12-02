# HESC v4.1.0 – "Elevation": wijzigingen sinds v4.0.0-beta.1

*Smart EV Charging Management*

Basis: bestand voor bestand vergeleken met de publieke stand van `satscan1/hesc-home-ev-solar-control` (tag `v4.0.0-beta.1`, 08-11-2026). Build 4.1.0 van 01-12-2026.

## Nieuw

### Lader-bewaking
- Wat: na pauzeren of hervatten wacht HESC 2 minuten, leest status en echt laadvermogen na en probeert opnieuw. Na 5 minuten zonder resultaat volgt een melding; daarna elke 5 minuten een poging en elke 30 minuten een nieuwe melding zolang de auto laadt. Staat de paal al goed, dan wordt er niets gestuurd.
- Waarom: cloud-laadpalen geven soms een fout terwijl de opdracht lukt, of voeren hem laat uit. De oude regeling gaf na 90 seconden stil op.
- Gebruiker merkt: een melding "Laadpaal pauzeert niet" of "Laadpaal hervat niet"; geen ongemerkt doorladen.
- Bestanden: `charger_guard.py` (nieuw), `coordinator.py`, `charge_plan.py`, `texts.py`.

### Vaste volgorde voor de laadpaal
- Wat: alleen HESC schakelt de paal. Laden op zon: eerst zonnestand aan, nalezen, dan starten. Netladen (plan, "nu laden"): zonnestand uit, dag en nacht. Stoppen: zonnestand uit, dan pauzeren, ook zonder plan. Met de hand aanzetten wordt gerespecteerd tot de auto loskomt of het volgende geplande kwartier. Lukt de stand niet binnen 5 minuten, dan volgt een melding. In schaduwmodus gebeurt niets.
- Waarom: de paal ging zelf van het net laden, ook buiten het plan.
- Gebruiker merkt: de paal beslist niet meer zelf. Laden op zon loopt via de zonvrijgave hieronder.
- Bestanden: `charger_order.py` (nieuw), `coordinator.py`, `charge_plan.py`.

### Zonvrijgave in plaats van kickstart
- Wat: schakelt HESC de zonnestand zelf, dan beslist de zonvrijgave of er nu op zon geladen mag worden. Die hangt niet af van de Kickstart-schakelaar. Met thuisbatterij: als de resterende zon duidelijk meer is dan de thuisbatterij nog nodig heeft en de verwachting van nu de startdrempel haalt; hoogstens "Kickstarts per dag (max)" keer per dag (standaard 1). Zonder thuisbatterij (geen batterijsensoren en geen grootte ingevuld): zodra de verwachting van nu de startdrempel haalt, zonder maximum per dag. Tussen twee vrijgaven zit altijd 30 minuten. Hij stopt bij een lange zondip, na zonsondergang, bij een volle of losse auto of als het laadplan de paal neemt; met thuisbatterij ook als de zon alleen nog genoeg is voor de thuisbatterij. Een half ingestelde thuisbatterij of een weggevallen niveausensor houdt de vrijgave tegen.
- Zonverwachting: zonder enige verwachting (alle velden leeg) en zonder thuisbatterij gaat HESC uit van het gemeten zonnevermogen, of van de instraling als het weerstation in gebruik is. Met thuisbatterij is de verwachting van vandaag nodig. Wie een verwachting voor vandaag koos, kiest ook "Zonverwachting nu". De uitleg bij dat veld is in drie talen aangepast.
- Waarom: één partij stuurt de paal.
- Gebruiker merkt: status "Zonneladen vrijgegeven". De Kickstart-schakelaar doet bij zo'n paal niets meer; hij blijft voor het kickstart-gedrag bij andere palen.
- Bestanden: `kickstart.py`, `texts.py`, `strings.json`, vertalingen.

### Schakelaar "Laden op zon"
- Wat: nieuwe schakelaar in de tegel HESC (Basis), standaard aan. Uit: HESC begint niet met laden op zon, een lopende vrijgave stopt en het laadplan rekent geen zon mee, ook niet bij een goedkope kans.
- Waarom: bij een paal waarvan HESC de zonnestand schakelt was laden op zon niet uit te zetten.
- Gebruiker merkt: werkt alleen bij zo'n paal; andere palen beslissen zelf. De schermen met de zonverwachting blijven de verwachting tonen.
- Bestanden: `plan_settings.py`, `kickstart.py`, `plan.py`, `charge_plan.py`, dashboards, `strings.json`, vertalingen, `frontend/hesc-v4-panel.js`.

### Waarschuwing en kosten voor laden buiten het plan
- Wat: laadt de paal van het net zonder plankwartier, handbediening of zonnestand, dan staat dat direct in de status en na 5 minuten in een melding. De energie en kosten worden apart geteld en zitten niet in de gewone totalen.
- Waarom: onverwacht laden moet zichtbaar zijn.
- Gebruiker merkt: oranje regel "Geladen buiten plan" in Kosten; twee extra kolommen in de export.
- Bestanden: `charge_plan.py`, `costs.py`, `coordinator.py`, `sensor.py`, `frontend/hesc-cards.js`.

### Energiecontract
- Wat: dynamisch of vast, enkel of dubbel tarief, land, btw, energiebelasting, nettarief, terugleverregels met bonus en bodem, Vlaams capaciteitstarief, Duitse vergoeding en 23 leveranciersprofielen. Bij de eerste keer worden de waarden gemaakt uit de oude opslag en btw, zodat de prijs gelijk blijft.
- Waarom: plannen en rekenen met wat je echt betaalt, met dezelfde regels als Batterijplan Pro.
- Gebruiker merkt: tegel Contract (Basis), Contractmodel (Expert), veel nieuwe `contract_*`-entiteiten en de sensor Contractbron.
- Bestanden: `contract/` (9 bestanden, nieuw), `contract_config.py`, `contract_entities.py`, `contract_price.py`, `contract_store.py`, `number.py`, `select.py`, `switch.py`, `text.py`, `sensor.py`, vertalingen.

### Uitleg bij het energiecontract
- De uitleg bij de contractvelden spreekt over HESC. Bij teruglevering staat nu dat HESC die niet zelf telt.
- Bestanden: dashboards, `translations/`.

### Contract volgt Batterijplan Pro
- Wat: draait Batterijplan Pro en staat "Aansluiten op EMS" aan bij HESC én bij Pro, dan neemt HESC het contract van Pro over; wat je dan in HESC wijzigt, gaat naar Pro. Staat een van beide schakelaars uit, of valt Pro weg, dan neemt HESC niets over en rekent het verder met de laatste waarden.
- Gebruiker merkt: contract op één plek invullen.
- Bestanden: `contract_store.py`.

### Aansluiten op het EMS
- Wat: schakelaar "Connect to EMS", standaard uit. Deelt zes waarden met elk een gezondheidssensor: auto laadt, nog benodigde energie, waarde van nu laden, laadplan 24 uur, laadprijs per dag, prijsverwachting. Prijzen in ct/kWh, all-in.
- Waarom: andere SatScan-apps kunnen hiermee rekenen. Dat werkt rechtstreeks tussen de apps; een extra app is niet nodig.
- Schakelaar **Aansluiten op EMS** in de knoppenrij bovenaan het dashboard, naast **Sturen**: pil met schakelaar, "aan"/"uit" en een gekleurde stip, in dezelfde vorm en kleuren als de schakelaar Sturen; woorden, uitleg en gedrag als in Marstek Capacity Monitor. Grijs = uit; groen = delen aan, alle eigen controles in orde en een andere SatScan-app (Batterijplan Pro of Marstek Capacity Monitor) gevonden; oranje = iets geblokkeerd of ontbrekend, een fout, of geen andere app; rood = aan maar niets gedeeld door fouten. Muis erop of tik op de stip: uitleg met wat HESC deelt, welke apps gevonden zijn, wat niet in orde is en of het energiecontract van Batterijplan Pro gelezen wordt. Aanzetten kan direct, uitzetten vraagt bevestiging. NL, EN en DE.
- Rechts in de knoppenrij staat klein de bouwdatum met de code van het schermbestand.
- Gebruiker merkt: de schakelaar naast "Sturen". Met de schakelaar uit deelt HESC niets en zijn er geen extra sensoren.
- Bestanden: `ems.py` (nieuw), `switch.py`, `sensor.py`, `frontend/hesc-v4-panel.js`.

### Kalender: eigen tijd en doel per extra dag
- Wat: een extra dag kan een eigen klaar-tijd en accustand krijgen; ook via de actie `calendar_day` (velden `time`, `goal`).
- Gebruiker merkt: dubbeltik op een dag. Op de telefoon: "+ Vakantie" en dan eerste en laatste dag tikken.
- Bestanden: `planning.py`, `services.py`, `services.yaml`, `strings.json`, `frontend/hesc-v4-panel.js`.

### Prijsland en meer prijsbronnen
- Wat: eerst het land kiezen, dan alleen de bronnen van dat land; valuta volgt het land. Nieuw herkend: EPEX Spot, PVPC, OMIE, Energi Data Service, Amber Electric, Zonneplan, Octopus Energy; Nord Pool en ENTSO-e met hun eigen naam.
- Bestanden: `plan_settings.py`, `finders.py`, `prices.py`, `frontend/hesc-v4-panel.js`, `frontend/hesc-first-start.js`.

### Instellen stap voor stap en extra schermen
- Wat: thuisbatterij en andere onderdelen stap voor stap (ook direct na de eerste start); eerste start opnieuw doorlopen (Expert › Meldingen); naam en kleur van een auto wijzigen; fasen-overzicht met uren tekort per fase en "gelijk verdeeld" (Expert › Advies); "Openen op" de planning op de telefoon; seizoensbeeld bij tik op het logo.
- Bestanden: `frontend/hesc-v4-panel.js`, `frontend/hesc-first-start.js`, `phase_advice.py`, `coordinator.py`.

## Verbeterd

- **Knoppenrij** in de stijl van Batterijplan Pro: links de schakelaar **Sturen** ("HESC stuurt de laadpaal"; uit: **Schaduw**, "rekent mee, stuurt niet"; heette "Live"), daarnaast **Aansluiten op EMS** in precies dezelfde pil, een streep en de knoppen als grijze omlijnde pillen; rechts de bouwdatum. `frontend/hesc-v4-panel.js`, dashboards.
- **'s Nachts volle stroom.** Netladen met de zon onder gaat op het maximum van de paal (bijvoorbeeld 16 A), daarna terug naar de oude waarde. Waarom: anders bleef de paal op het minimum. Gebruiker merkt: sneller klaar. `current.py`.
- **Laadvermogen leren.** Alleen bij volle stroom, niet in zonnestand of met verlaagde stroom. Oude metingen vervallen één keer. Waarom: lage metingen maakten het plan te ruim. `learn.py`, `coordinator.py`.
- **Kosten-venster.** Periodeknoppen over de breedte, totalen in één rij, maand als kalender, pijltjes duurder/goedkoper, export (CSV) van precies de gekozen periode. `frontend/hesc-cards.js`, dashboards.
- **Waarde van zon** komt uit de terugleverprijs van het contract, per ronde opgeslagen. `costs.py`, `morning.py`.
- **All-in prijs overal**: planning, twee auto's, kosten, ochtendbericht, export. De prijs voor een goedkope kans is één keer omgerekend naar all-in; het plan verandert daardoor niet. `plan.py`, `fleet.py`, `charge_plan.py`, `contract_store.py`.
- **Instellingen** als één tegelkaart (Basis, Standaard, Expert), gelijk aan de andere SatScan-apps. De bestaande onderdelen zijn tegels geworden. "Thuisaccu" heet nu "Thuisbatterij(en)". `frontend/hesc-v4-tegelkaart.js`, dashboards.
- **Voorstellen voor sensoren**: zonnesensor met voorstel in de eerste start; dagverwachting met halfuurwaarden eerst; plannen, huisverbruik, demo- en capaciteitssensoren zijn geen thuisbatterij; regelwaarden zijn geen zonnestroom. `sources.py`, `finders.py`, `setup_wizard.py`.
- **Aansluitherinnering** blijft weg als de accustand (jonger dan 60 minuten) al op het doel is. `coordinator.py`.
- **Volledige back-up** staat in `/config/hesc_backup/` en blijft bestaan als HESC wordt verwijderd. Een oudere back-up wordt nog gelezen. `coordinator.py`.
- **Telefoon en bediening**: één kolom per pagina, ingedrukt houden van + en − telt door, lege kolommen verdwijnen, waarden leesbaar afgerond. `frontend/hesc-v4-panel.js`.
- **Zonverwachting-grafiek** met gevulde vlakken en vaste kleuren. `frontend/hesc-cards.js`.

## Opgelost

- **Batterijplan Pro in een ruimte:** HESC las Pro's contractvelden en Pro's schakelaar "EMS aansluiten" met vaste entity-id's. Nu zoekt HESC ze in het entiteitenregister op Pro's unieke id, en volgt het een latere wijziging van een id. `contract_store.py`.
- **Tegel Contract** toonde in Engels en Duits het Nederlandse "dynamisch"; de tegel gebruikt nu dezelfde benaming als het venster. `dashboard/`.
- **Venster Instellingen** had twee links naar het instelscherm van Home Assistant; de link van de tegelkaart blijft, gelijk aan Batterijplan Pro. `dashboard/`.
- **Seizoensbeeld** (tik op het logo): winter- en zomerbeeld hadden een witte strook aan de rand (winter ook boven, met een reepje van een ander beeld). Alleen bijgesneden (winter 34 beeldpunten links en 11 boven, zomer 10 links); verder niets aan de beelden veranderd. `frontend/seizoen/hesc-seizoen-winter.webp`, `hesc-seizoen-zomer.webp`; adres van het beeld opgehoogd (`?v=2`) in paneel en dashboards.
- **Lege eerste start en leeg dashboard bij een apparaat in een ruimte** (melding van een gebruiker). Home Assistant zet de ruimtenaam voor de entity-id (`sensor.washok_hesc_v4_setup`). De eerste start zocht `sensor.hesc_v4_setup`, las "niet gevonden" als "klaar" en verborg zich; het dashboard wachtte op diezelfde eerste start en bleef dus leeg. Nu: één opzoektabel uit het entiteitenregister, op unieke id (`ids.py`; voor de kaarten via de websocket `hesc_v4/ids` en `frontend/hesc-ids.js`). Hij geldt voor het meegeleverde dashboard, alle HESC-kaarten, de EMS-waarden, de contractkeuze, de schrijfbewaking en de sensorvoorstellen. "Klaar" alleen als HESC dat zegt. Hernoemde entiteiten werken ook. Geen entity-id wordt gewijzigd; met standaard-id's verandert er niets. `ids.py`, `frontend/hesc-ids.js`, `frontend/hesc-first-start.js`, `frontend/hesc-v4-panel.js`, `frontend/hesc-cards.js`, `frontend/hesc-v4-tegelkaart.js`, `ems.py`, `contract_store.py`, `safety.py`, `sources.py`, `panel.py`, `coordinator.py`, `__init__.py`.
- **Instellingen niet te wijzigen bij een ruimtenaam** in de tegels, en eigen instellingen die HESC als vreemd weigerde: opgelost met dezelfde opzoektabel.
- **Kansprijs op een nieuwe installatie** kreeg door een latere naamswijziging een andere id (`…_opportunity_price_all_in`) dan dashboard en kaarten noemen; die verwijzing komt nu uit bij de goede entiteit.
- **Twee auto's:** het invullen van entity-id's in het dashboard zocht op naam zonder de auto, waardoor een verwijzing voor auto 1 op auto 2 kon uitkomen. Nu op unieke id, per auto. Gevonden bij het onderzoek, niet gemeld.
- **Laden op zon zonder thuisbatterij of met Kickstart uit** (paal met start/stop en zonnestand): HESC gaf nooit vrij en hield de paal op pauze. Nu volgt de vrijgave ook zonder thuisbatterij en los van de Kickstart-schakelaar. Gebruiker merkt: de auto laadt op zon. De fout zat in de nieuwe vaste volgorde; beta.1 had die niet. `kickstart.py`.
- **Zon zonder zonnestand.** HESC hervatte of "gaf terug" terwijl de zonnestand uit stond, wat vol netladen was. Nu blijft de paal op pauze. `charge_plan.py`, `coordinator.py`.
- **Zelfstart bij inpluggen** telt de eerste 5 minuten niet als handbediening. `coordinator.py`.
- **Late opdracht van de cloud** (tot 10 minuten na hervatten) telt niet als handbediening. `coordinator.py`.
- **Status "gepauzeerd"** telt als gepauzeerd, ook als de schakelaar nog "aan" meldt. `charge_plan.py`.
- **Kwartier na herstart** start niet zolang de prijzen niet tot de klaar-tijd reiken. `charge_plan.py`.
- **Bijladen onder het doel** alleen nog bij een goedkope kans die de zon niet dekt. `charge_plan.py`.
- **Dubbele plantekst**: kwartieren met verwachte prijs stonden ook als zon in beeld. Nu "(prijs nog verwacht)". `frontend/hesc-v4-panel.js`.
- **Laadstroom terugzetten**: de oude waarde wordt pas vergeten als de paal hem weer toont. `current.py`.
- **Overnemen van v3** (fout in beta.1): de actuele waarden van v3 tellen; v3 wordt daarna op pauze gezet zodat er maar één HESC stuurt. `config_flow.py`, `__init__.py`, `switch_v3.py`.
- **Eigen sensorkeuze wint van HPVC**; HPVC vult alleen lege velden. `inputs.py`, `coordinator.py`, `setup_wizard.py`.
- **Dashboardwijzigingen** zijn zichtbaar na herladen van HESC. `panel.py`.
- **Knoppen − en + en keuzepijltjes** in de gedeelde tegelkaart (contractinstellingen) rekenden na de eerste tik met de oude waarde. Nu telt bij elke tik de waarde van nu. Gebruiker merkt: verder tellen en terug naar 0 werkt. De fout zat in de nieuwe tegelkaart; beta.1 had die kaart niet. `frontend/hesc-v4-tegelkaart.js`.

## Verwijderd

- De losse **terugleververgoeding** als rekenwaarde en op het dashboard.
- Blok **Instellen** in Kosten, de downloadkaart "Laadkosten downloaden" en de schakelaar voor kosteninstellingen op het dashboard.
- De oude vensters **Standaard** en **Expert** (vervangen door tegels).
- De keuze "Don't know" in de vertaling van het aantal fasen.

## Technisch

- Websocket-opdracht om terug te gaan naar v3 (`switch_v3.py`) aanwezig, zonder knop in het paneel.
- Versie `4.1.0` in `manifest.json` en `const.py`; bouwdatum 01-12-2026.
- `recorder` toegevoegd aan `after_dependencies`.
- Subapparaten verwijzen met `via_device_id` (klaar voor Home Assistant 2027.8). `entity.py`, `__init__.py`.
- Grote lijsten `outside_days` en `outside_months` niet in de recorder. `sensor.py`.
- Nieuwe tegelkaart `custom:hesc-v4t-tegels` in `frontend/hesc-v4-tegelkaart.js`: de gedeelde huisstijlcode onder eigen onderdeelnamen, met eigen pictogrammen in `frontend/img/`. HESC heeft geen andere app nodig.
- Het meegekopieerde contractonderdeel (`contract/const.py`) noemt de map en de kaart van HESC (`/hesc_v4_frontend`, `hesc-v4-tegelkaart.js`) in plaats van die van Batterijplan Pro. HESC gebruikt deze twee waarden nergens; de rekenregels zijn niet gewijzigd.
- Alle verwijzingen naar de projectpagina (uitleg en foutmeldingen in `manifest.json`, de kaartkiezer, de dashboards en het wijzigingsoverzicht) wijzen naar `https://github.com/satscan1/hesc-home-ev-solar-control`.
- Fase-advies bewaart minuten tekort per fase.
- Namen voor de netvermogensensoren per fase toegevoegd aan de bronnenlijst.
- Commentaar in de code opgeschoond voor publicatie.
- Verouderde schermafbeeldingen (kosten en instellingen) verwijderd.
- Nieuwe schermafbeeldingen in NL, EN en DE (Kosten-venster, instellingen als tegels, uitleg bij de schakelaar Aansluiten op EMS): de echte kaarten van 4.1.0 met verzonnen gegevens, buiten Home Assistant getekend.

## Bestanden ten opzichte van beta.1

### Toegevoegd (37)

- `RELEASE_NOTES_4.1.0.md`
- `WIJZIGINGEN-4.1.0.md`
- `custom_components/hesc_v4/charger_guard.py`
- `custom_components/hesc_v4/charger_order.py`
- `custom_components/hesc_v4/contract/__init__.py`
- `custom_components/hesc_v4/contract/const.py`
- `custom_components/hesc_v4/contract/contractmodel.py`
- `custom_components/hesc_v4/contract/daluren.py`
- `custom_components/hesc_v4/contract/leveranciers.py`
- `custom_components/hesc_v4/contract/prices.py`
- `custom_components/hesc_v4/contract/pricesrc.py`
- `custom_components/hesc_v4/contract/settings.py`
- `custom_components/hesc_v4/contract/sunlight.py`
- `custom_components/hesc_v4/contract_config.py`
- `custom_components/hesc_v4/contract_entities.py`
- `custom_components/hesc_v4/contract_price.py`
- `custom_components/hesc_v4/contract_store.py`
- `custom_components/hesc_v4/ems.py`
- `custom_components/hesc_v4/frontend/hesc-ids.js`
- `custom_components/hesc_v4/frontend/hesc-logo-neon-ademend.webp`
- `custom_components/hesc_v4/frontend/hesc-v4-tegelkaart.js`
- `custom_components/hesc_v4/frontend/img/bliksem.svg`
- `custom_components/hesc_v4/frontend/img/info.svg`
- `custom_components/hesc_v4/frontend/img/schuifregelaars.svg`
- `custom_components/hesc_v4/frontend/img/staafdiagram.svg`
- `custom_components/hesc_v4/frontend/img/thuisbatterij.svg`
- `custom_components/hesc_v4/ids.py`
- `custom_components/hesc_v4/switch_v3.py`
- `docs/images/v4/de/de-15-kosten.jpg`
- `docs/images/v4/de/de-16-einstellungen.jpg`
- `docs/images/v4/de/de-17-ems-verbindung.jpg`
- `docs/images/v4/en/en-15-costs.jpg`
- `docs/images/v4/en/en-16-settings.jpg`
- `docs/images/v4/en/en-17-ems-connection.jpg`
- `docs/images/v4/nl/15-kosten.jpg`
- `docs/images/v4/nl/16-instellingen.jpg`
- `docs/images/v4/nl/17-ems-koppeling.jpg`

### Gewijzigd (50)

- `CHANGELOG.md`
- `LICENSE-ICONS.md`
- `README.de.md`
- `README.md`
- `README.nl.md`
- `custom_components/hesc_v4/__init__.py`
- `custom_components/hesc_v4/charge_plan.py`
- `custom_components/hesc_v4/config_flow.py`
- `custom_components/hesc_v4/const.py`
- `custom_components/hesc_v4/coordinator.py`
- `custom_components/hesc_v4/costs.py`
- `custom_components/hesc_v4/current.py`
- `custom_components/hesc_v4/dashboard/hesc_v4_dashboard.de.yaml`
- `custom_components/hesc_v4/dashboard/hesc_v4_dashboard.nl.yaml`
- `custom_components/hesc_v4/dashboard/hesc_v4_dashboard.yaml`
- `custom_components/hesc_v4/entity.py`
- `custom_components/hesc_v4/finders.py`
- `custom_components/hesc_v4/fleet.py`
- `custom_components/hesc_v4/frontend/hesc-cards.js`
- `custom_components/hesc_v4/frontend/hesc-first-start.js`
- `custom_components/hesc_v4/frontend/hesc-v4-panel.js`
- `custom_components/hesc_v4/frontend/seizoen/hesc-seizoen-winter.webp`
- `custom_components/hesc_v4/frontend/seizoen/hesc-seizoen-zomer.webp`
- `custom_components/hesc_v4/inputs.py`
- `custom_components/hesc_v4/kickstart.py`
- `custom_components/hesc_v4/learn.py`
- `custom_components/hesc_v4/manifest.json`
- `custom_components/hesc_v4/model.py`
- `custom_components/hesc_v4/morning.py`
- `custom_components/hesc_v4/number.py`
- `custom_components/hesc_v4/panel.py`
- `custom_components/hesc_v4/phase_advice.py`
- `custom_components/hesc_v4/plan.py`
- `custom_components/hesc_v4/plan_settings.py`
- `custom_components/hesc_v4/planning.py`
- `custom_components/hesc_v4/prices.py`
- `custom_components/hesc_v4/safety.py`
- `custom_components/hesc_v4/select.py`
- `custom_components/hesc_v4/sensor.py`
- `custom_components/hesc_v4/services.py`
- `custom_components/hesc_v4/services.yaml`
- `custom_components/hesc_v4/setup_wizard.py`
- `custom_components/hesc_v4/sources.py`
- `custom_components/hesc_v4/strings.json`
- `custom_components/hesc_v4/switch.py`
- `custom_components/hesc_v4/text.py`
- `custom_components/hesc_v4/texts.py`
- `custom_components/hesc_v4/translations/de.json`
- `custom_components/hesc_v4/translations/en.json`
- `custom_components/hesc_v4/translations/nl.json`

### Verwijderd (14)

- `docs/images/v4/de/de-03-kosten.jpg`
- `docs/images/v4/de/de-05-einstellungen-basis.jpg`
- `docs/images/v4/de/de-06-einstellungen-standard.jpg`
- `docs/images/v4/en/en-03-costs.jpg`
- `docs/images/v4/en/en-05-settings-basic.jpg`
- `docs/images/v4/en/en-06-settings-standard.jpg`
- `docs/images/v4/nl/05-kosten-per-dag.jpg`
- `docs/images/v4/nl/06-kosten-per-week.jpg`
- `docs/images/v4/nl/07-instellingen-basis.jpg`
- `docs/images/v4/nl/08-basis-auto-uitzetten.jpg`
- `docs/images/v4/nl/09-basis-auto-verwijderen.jpg`
- `docs/images/v4/nl/10-instellingen-standaard.jpg`
- `docs/images/v4/nl/11-tegel-zon-en-net.jpg`
- `docs/images/v4/nl/12-instellingen-expert.jpg`

Ongewijzigd: 57 bestanden.
