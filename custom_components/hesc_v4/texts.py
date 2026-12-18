"""Dutch and German for the texts HESC makes itself (since 3.1.0).

HESC's logic keeps working in English: the status sensors, the history and every comparison in
HESC and in a user's own automations stay exactly as they were. Only what a person reads is
translated:

- the status sensors get the attributes ``nl`` and ``de`` (the dashboard in that language shows them);
- notifications, the morning summary and the one-line phone summary follow the language of Home
  Assistant (`translate(text, hass.config.language)`).

A text is cut into parts at " · " and every part is looked up in RULES (a whole-part match).
A part without a rule stays English, so a new or unknown text is never lost, only untranslated
(tests/test_texts.py lists every text the scenarios produce and checks each has a translation).
Day names before a date or time ("Sat 31-10", "Tue 07:00") and decimal points follow the language.
"""
from __future__ import annotations

import re
from collections.abc import Callable

LANGS = ("nl", "de")
SEP = " · "

# Part of a text (whole match) -> Dutch, German. In a translation {1}, {2}, ... are the matched
# groups as they are; {t1}, {t2}, ... are the groups translated as a part themselves.
_R: list[tuple[str, str, str]] = [
    # ---- solar charging and the HPVC release (state, reason, last action) ----
    (r"Idle", "Rust", "Ruhe"),
    (r"Disabled", "Uit", "Aus"),
    (r"Release requested, waiting for HPVC", "Vrijgave gevraagd, wacht op HPVC", "Freigabe angefragt, warte auf HPVC"),
    (r"Release — waiting for EV", "Vrijgave — wacht op de auto", "Freigabe — warte auf das Auto"),
    (r"Release — EV charging", "Vrijgave — auto laadt", "Freigabe — Auto lädt"),
    (r"Release ended: (.+)", "Vrijgave beëindigd: {t1}", "Freigabe beendet: {t1}"),
    (r"EV-Control Pro disabled", "EV-Control Pro staat uit", "EV-Control Pro ist aus"),
    (r"standalone mode switched on", "zelfstandige stand aangezet", "Standalone-Modus eingeschaltet"),
    (r"inputs unavailable", "gegevens niet beschikbaar", "Eingangswerte nicht verfügbar"),
    (r"EV disconnected or charger not in solar mode", "auto losgekoppeld of laadpaal niet in zonnestand",
     "Auto abgesteckt oder Wallbox nicht im Solarmodus"),
    (r"sunset", "zonsondergang", "Sonnenuntergang"),
    (r"HPVC busy \((.*)\), no release confirmation within (\S+) min, request withdrawn",
     "HPVC bezig ({1}), geen bevestiging binnen {2} min, verzoek ingetrokken",
     "HPVC beschäftigt ({1}), keine Bestätigung innerhalb von {2} Min, Anfrage zurückgezogen"),
    (r"EV full", "auto vol", "Auto voll"),
    (r"EV did not start within (\S+) min", "auto startte niet binnen {1} min", "Auto hat nicht innerhalb von {1} Min gestartet"),
    (r"EV stopped charging", "auto stopte met laden", "Auto hat aufgehört zu laden"),
    (r"solar below hold threshold", "zon onder de doorlaadgrens", "Sonne unter der Halteschwelle"),
    (r"maximum release duration", "maximale duur van de vrijgave", "maximale Freigabedauer"),
    (r"Release requested: EV-Control Pro asked HPVC for full PV, waiting for HPVC to confirm",
     "Vrijgave gevraagd: EV-Control Pro vroeg HPVC om volle zonnestroom, wacht op bevestiging van HPVC",
     "Freigabe angefragt: EV-Control Pro hat HPVC um volle PV-Leistung gebeten, warte auf die Bestätigung von HPVC"),
    (r"Release requested: EV-Control Pro would ask HPVC for full PV, waiting for HPVC to confirm",
     "Vrijgave gevraagd: EV-Control Pro zou HPVC om volle zonnestroom vragen, wacht op bevestiging van HPVC",
     "Freigabe angefragt: EV-Control Pro würde HPVC um volle PV-Leistung bitten, warte auf die Bestätigung von HPVC"),
    (r"Conditions met, confirming \((\S+)/(\S+) min\)", "Voorwaarden in orde, even bevestigen ({1}/{2} min)",
     "Bedingungen erfüllt, kurz bestätigen ({1}/{2} Min)"),
    (r"Waiting for inputs: (.+)", "Wacht op gegevens: {t1}", "Warte auf Eingangswerte: {t1}"),
    (r"forecast now", "verwachting nu", "Prognose jetzt"),
    (r"forecast \+30m", "verwachting +30 min", "Prognose +30 Min"),
    (r"PV power", "zonnestroom", "PV-Leistung"),
    (r"EV power", "laadvermogen auto", "Ladeleistung Auto"),
    (r"EV connected", "auto aangesloten", "Auto angeschlossen"),
    (r"charger mode", "stand laadpaal", "Modus der Wallbox"),
    (r"HPVC enabled", "HPVC aan", "HPVC an"),
    (r"Night", "Nacht", "Nacht"),
    (r"No EV connected", "Geen auto aangesloten", "Kein Auto angeschlossen"),
    (r"Charger not in solar mode", "Laadpaal niet in zonnestand", "Wallbox nicht im Solarmodus"),
    # BUG-2026-11-24: HESC switches the solar mode itself (kickstart.py release, charger_order.py)
    (r"Solar release: charging on sun", "Zonneladen vrijgegeven: laadt op zon", "Solarladen freigegeben: lädt mit Sonne"),
    (r"Solar release: solar mode on, then the charger on", "Zonneladen vrijgegeven: eerst de zonnestand aan, dan de laadpaal aan",
     "Solarladen freigegeben: erst den Solarmodus an, dann die Wallbox an"),
    (r"Charger solar mode does not switch", "Zonnestand laadpaal schakelt niet", "Solarmodus der Wallbox schaltet nicht"),
    (r"EV-Control Pro asked the charger to set its solar mode to (\S+) but it still shows (\S+)\. EV-Control Pro keeps trying\. "
     r"The charger stays paused meanwhile\. Please check the charger\.",
     "EV-Control Pro vroeg de laadpaal de zonnestand op {1} te zetten, maar hij staat nog op {2}. EV-Control Pro blijft het proberen. "
     "De laadpaal blijft intussen op pauze. Kijk even bij de laadpaal.",
     "EV-Control Pro hat die Wallbox gebeten, den Solarmodus auf {1} zu stellen, sie zeigt aber noch {2}. EV-Control Pro versucht es weiter. "
     "Die Wallbox bleibt solange pausiert. Schau bitte nach der Wallbox."),
    (r"EV-Control Pro asked the charger to set its solar mode to (\S+) but it still shows (\S+)\. EV-Control Pro keeps trying\. "
     r"The charger may charge from the grid meanwhile\. Please check the charger\.",
     "EV-Control Pro vroeg de laadpaal de zonnestand op {1} te zetten, maar hij staat nog op {2}. EV-Control Pro blijft het proberen. "
     "De laadpaal kan intussen van het net laden. Kijk even bij de laadpaal.",
     "EV-Control Pro hat die Wallbox gebeten, den Solarmodus auf {1} zu stellen, sie zeigt aber noch {2}. EV-Control Pro versucht es weiter. "
     "Die Wallbox kann solange aus dem Netz laden. Schau bitte nach der Wallbox."),
    (r"EV is charging", "Auto laadt", "Auto lädt"),
    (r"Standalone \(no HPVC\): the charger starts on solar by itself",
     "Zelfstandig (zonder HPVC): de laadpaal start zelf op zon", "Standalone (ohne HPVC): die Wallbox startet selbst mit Sonne"),
    (r"HPVC is not limiting PV — nothing to release", "HPVC begrenst de panelen niet — niets vrij te geven",
     "HPVC begrenzt die Paneele nicht — nichts freizugeben"),
    (r"HPVC has no external release interface \(needs HPVC 1\.5\.1 or newer\)",
     "HPVC heeft geen koppeling voor vrijgave (HPVC 1.5.1 of nieuwer nodig)",
     "HPVC hat keine Schnittstelle für die Freigabe (HPVC 1.5.1 oder neuer nötig)"),
    (r"EV already full, no release needed", "Auto al vol, geen vrijgave nodig", "Auto schon voll, keine Freigabe nötig"),
    (r"Forecast too low \(< (\S+) W\)", "Verwachting te laag (< {1} W)", "Prognose zu niedrig (< {1} W)"),
    (r"Irradiance too low \(< (\S+) W/m²\)", "Zonlicht te zwak (< {1} W/m²)", "Einstrahlung zu niedrig (< {1} W/m²)"),
    (r"Cooldown until (\S+)", "Pauze tot {1}", "Pause bis {1}"),
    (r"Maximum release attempts reached today", "Maximaal aantal vrijgaves voor vandaag bereikt",
     "Maximale Zahl an Freigaben für heute erreicht"),
    (r"Release: HPVC confirmed full PV, the charger can start in solar mode",
     "Vrijgave: HPVC bevestigde volle zonnestroom, de laadpaal kan starten in zijn zonnestand",
     "Freigabe: HPVC hat volle PV-Leistung bestätigt, die Wallbox kann im Solarmodus starten"),
    (r"Release: HPVC would confirm full PV, the charger can start in solar mode",
     "Vrijgave: HPVC zou volle zonnestroom bevestigen, de laadpaal kan starten in zijn zonnestand",
     "Freigabe: HPVC würde volle PV-Leistung bestätigen, die Wallbox kann im Solarmodus starten"),
    (r"Waiting for HPVC to confirm the release \((\S+)/(\S+) min, HPVC: (.*)\)",
     "Wacht op bevestiging van de vrijgave door HPVC ({1}/{2} min, HPVC: {3})",
     "Warte auf die Bestätigung der Freigabe durch HPVC ({1}/{2} Min, HPVC: {3})"),
    (r"EV started charging on solar", "Auto begon te laden op zon", "Auto hat mit Sonne zu laden begonnen"),
    (r"Waiting for the charger to start in solar mode \((\S+)/(\S+) min\)",
     "Wacht tot de laadpaal start in zijn zonnestand ({1}/{2} min)", "Warte, bis die Wallbox im Solarmodus startet ({1}/{2} Min)"),
    (r"Release active — EV charging on solar", "Vrijgave actief — auto laadt op zon", "Freigabe aktiv — Auto lädt mit Sonne"),
    # ---- charge plan ----
    (r"Grid charging", "Laden van het net", "Laden aus dem Netz"),
    (r"Grid charging not set up \(Settings → Charge plan\)", "Laden van het net niet ingesteld (Instellingen → Laadplan)",
     "Laden aus dem Netz nicht eingerichtet (Einstellungen → Ladeplan)"),
    (r"Nothing to charge", "Niets te laden", "Nichts zu laden"),
    (r"No active plan", "Geen actief plan", "Kein aktiver Plan"),
    (r"Within (\S+)% of goal \((\S+)%, charges below (\S+)%\)", "Binnen {1}% van het doel ({2}%, laadt onder {3}%)",
     "Innerhalb von {1}% vom Ziel ({2}%, lädt unter {3}%)"),
    (r"Goal reached \((\S+)%\)", "Doel bereikt ({1}%)", "Ziel erreicht ({1}%)"),
    (r"Planned quarter", "Gepland kwartier", "Geplante Viertelstunde"),
    (r"Safety net: only just enough time left", "Vangnet: nog net genoeg tijd", "Sicherheitsnetz: gerade noch genug Zeit"),
    (r"Final check: below goal, charging to goal", "Eindcontrole: onder het doel, laadt tot het doel",
     "Schlusskontrolle: unter dem Ziel, lädt bis zum Ziel"),
    (r"Cheap chance skipped: enough sun today \(~(\S+) kWh for (\S+) kWh\)",
     "Goedkope kans overgeslagen: genoeg zon vandaag (~{1} kWh voor {2} kWh)",
     "Günstige Gelegenheit ausgelassen: genug Sonne heute (~{1} kWh für {2} kWh)"),
    (r"Cheap chance \((\S+) (\S+) ≤ (\S+) (\S+)\)", "Goedkope kans ({1} {2} ≤ {3} {4})", "Günstige Gelegenheit ({1} {2} ≤ {3} {4})"),
    (r"Waiting for the next planned quarter", "Wacht op het volgende geplande kwartier", "Warte auf die nächste geplante Viertelstunde"),
    (r"Charger charges outside the plan \(from the grid\)", "Laadpaal laadt buiten het plan (van het net)",
     "Wallbox lädt außerhalb des Plans (aus dem Netz)"),
    (r"Minimum charge: below (\S+)%, charging \(ready by (\S+)\)", "Minimumlading: onder {1}%, laadt (klaar om {2})",
     "Mindestladung: unter {1}%, lädt (fertig um {2})"),
    (r"Minimum charge: below (\S+)%, waiting for the cheapest quarter \((\S+)\), ready by (\S+)",
     "Minimumlading: onder {1}%, wacht op het goedkoopste kwartier ({2}), klaar om {3}",
     "Mindestladung: unter {1}%, warte auf die günstigste Viertelstunde ({2}), fertig um {3}"),
    (r"Minimum charge: below (\S+)%, waiting for the cheapest quarter, ready by (\S+)",
     "Minimumlading: onder {1}%, wacht op het goedkoopste kwartier, klaar om {2}",
     "Mindestladung: unter {1}%, warte auf die günstigste Viertelstunde, fertig um {2}"),
    (r"Finished, charger stopped by itself", "Klaar, laadpaal stopte zelf", "Fertig, die Wallbox hat selbst gestoppt"),
    (r"Charger refused to start (\S+) times, no more starts for this plan",
     "Laadpaal weigerde {1} keer te starten, geen nieuwe pogingen voor dit plan",
     "Wallbox hat {1}-mal den Start verweigert, keine weiteren Versuche für diesen Plan"),
    (r"Final check: one more try after refused starts", "Eindcontrole: nog één poging na geweigerde starts",
     "Schlusskontrolle: noch ein Versuch nach verweigerten Starts"),
    (r"EV already charging, left alone", "Auto laadt al, EV-Control Pro laat hem met rust", "Auto lädt schon, EV-Control Pro lässt es in Ruhe"),
    (r"charger back in its own solar mode \(grid top-up below (\S+)%\)",
     "laadpaal terug in zijn eigen zonnestand (bijladen van het net onder {1}%)",
     "Wallbox zurück in ihrem eigenen Solarmodus (Nachladen aus dem Netz unter {1}%)"),
    (r"pause refused 3x \(charger stays as it is\)", "pauzeren 3x geweigerd (laadpaal blijft zoals hij is)",
     "Pause 3x verweigert (Wallbox bleibt, wie sie ist)"),
    (r"charger paused by EV-Control Pro \(on again with sun, below (\S+)% or a plan\)",
     "laadpaal gepauzeerd door EV-Control Pro (weer aan bij zon, onder {1}% of bij een plan)",
     "Wallbox von EV-Control Pro pausiert (wieder an bei Sonne, unter {1}% oder bei einem Plan)"),
    (r"Planned: waiting for the first planned quarter", "Gepland: wacht op het eerste geplande kwartier",
     "Geplant: warte auf die erste geplante Viertelstunde"),
    # ---- home battery and EV (kickstart) ----
    (r"Kickstart: charger started, waiting until the home battery control sees the EV",
     "Kickstart: laadpaal gestart, wacht tot de batterijregeling de auto ziet",
     "Kickstart: Wallbox gestartet, warte, bis die Speichersteuerung das Auto sieht"),
    (r"Kickstart: charger paused, back to solar mode in a moment", "Kickstart: laadpaal gepauzeerd, zo terug naar de zonnestand",
     "Kickstart: Wallbox pausiert, gleich zurück in den Solarmodus"),
    (r"Kickstart: waiting for the charger to start on sun", "Kickstart: wacht tot de laadpaal start op zon",
     "Kickstart: warte, bis die Wallbox mit Sonne startet"),
    (r"Kickstart: charger started", "Kickstart: laadpaal gestart", "Kickstart: Wallbox gestartet"),
    (r"Home batteries first: EV paused, charger back to waiting for sun",
     "Eerst de thuisbatterijen: auto gepauzeerd, laadpaal wacht weer op zon",
     "Erst die Hausspeicher: Auto pausiert, Wallbox wartet wieder auf Sonne"),
    (r"Home batteries first: EV paused", "Eerst de thuisbatterijen: auto gepauzeerd", "Erst die Hausspeicher: Auto pausiert"),
    (r"Home batteries first for the rest of today", "Eerst de thuisbatterijen, de rest van vandaag",
     "Erst die Hausspeicher, für den Rest des Tages"),
    (r"Off", "Uit", "Aus"),
    (r"Off: needs a solar forecast \(sun left today\)", "Uit: heeft een zonverwachting nodig (zon over vandaag)",
     "Aus: braucht eine Solarprognose (Sonne übrig heute)"),
    (r"Not set up: start/stop switch and back-to-solar entity needed",
     "Niet ingesteld: start/stop-schakelaar en terug-naar-zon-entiteit nodig",
     "Nicht eingerichtet: Start/Stopp-Schalter und Zurück-zu-Solar-Entität nötig"),
    (r"Not set up: home battery size and level sensors needed", "Niet ingesteld: grootte en laadstand van de thuisbatterij nodig",
     "Nicht eingerichtet: Größe und Ladestand des Hausspeichers nötig"),
    (r"Charge plan has the charger", "Het laadplan heeft de laadpaal", "Der Ladeplan hat die Wallbox"),
    (r"HPVC release running", "HPVC-vrijgave loopt", "HPVC-Freigabe läuft"),
    (r"Sun down", "Zon onder", "Sonne untergegangen"),
    (r"Charging on sun is switched off", "Laden op zon staat uit", "Laden mit Sonne ist ausgeschaltet"),
    (r"Waiting: irradiance (\S+) W/m², start at (\S+) W/m²", "Wacht: instraling {1} W/m², start bij {2} W/m²",
     "Warte: Einstrahlung {1} W/m², Start bei {2} W/m²"),
    (r"EV charging", "Auto laadt", "Auto lädt"),
    (r"sun left (\S+) kWh, home batteries need (\S+) kWh", "zon over {1} kWh, thuisbatterijen hebben {2} kWh nodig",
     "Sonne übrig {1} kWh, Hausspeicher brauchen {2} kWh"),
    (r"sun left (\S+) kWh, home batteries need (\S+) kWh \(plan needs the EV charge\)",
     "zon over {1} kWh, thuisbatterijen hebben {2} kWh nodig (het plan heeft de lading nodig)",
     "Sonne übrig {1} kWh, Hausspeicher brauchen {2} kWh (der Plan braucht die Ladung)"),
    (r"EV full \((\S+)%\)", "Auto vol ({1}%)", "Auto voll ({1}%)"),
    (r"Sun left today for the home batteries \((\S+) kWh left, (\S+) kWh needed\)",
     "De zon van vandaag is voor de thuisbatterijen ({1} kWh over, {2} kWh nodig)",
     "Die Sonne von heute ist für die Hausspeicher ({1} kWh übrig, {2} kWh nötig)"),
    (r"Waiting: forecast now (\S+) W, start at (\S+) W", "Wacht: verwachting nu {1} W, start bij {2} W",
     "Warte: Prognose jetzt {1} W, Start bei {2} W"),
    (r"Waiting: home batteries not taking the sun", "Wacht: thuisbatterijen nemen de zon niet",
     "Warte: Hausspeicher nehmen die Sonne nicht"),
    (r"Waiting: home batteries charging, check again in (\S+) min", "Wacht: thuisbatterijen laden, opnieuw kijken over {1} min",
     "Warte: Hausspeicher laden, erneut prüfen in {1} Min"),
    (r"Waiting until (\S+) \(30 min between kickstarts\)", "Wacht tot {1} (30 min tussen kickstarts)",
     "Warte bis {1} (30 Min zwischen Kickstarts)"),
    (r"Waiting", "Wacht", "Warte"),
    (r"today (\S+) of (\S+)", "vandaag {1} van {2}", "heute {1} von {2}"),
    # ---- charging current ----
    (r"Off: the charger does not let EV-Control Pro set its current", "Uit: de laadpaal laat EV-Control Pro zijn laadstroom niet instellen",
     "Aus: die Wallbox lässt EV-Control Pro den Ladestrom nicht einstellen"),
    (r"Measuring the charger's phases", "Meet de fasen van de laadpaal", "Misst die Phasen der Wallbox"),
    (r"Waiting: only while the charge plan charges from the grid", "Wacht: alleen als het laadplan van het net laadt",
     "Warte: nur, wenn der Ladeplan aus dem Netz lädt"),
    (r"Waiting: car not charging", "Wacht: auto laadt niet", "Warte: Auto lädt nicht"),
    (r"Waiting for inputs \(grid power, charging current\)", "Wacht op gegevens (netvermogen, laadstroom)",
     "Warte auf Eingangswerte (Netzleistung, Ladestrom)"),
    (r"(\S+) A", "{1} A", "{1} A"),
    (r"following the sun", "volgt de zon", "folgt der Sonne"),
    (r"full current: (.+)", "volle stroom: {t1}", "voller Strom: {t1}"),
    (r"no plan deadline", "geen klaar-tijdstip", "keine Fertig-Zeit"),
    (r"plan is short of time", "het plan heeft te weinig tijd", "der Plan hat zu wenig Zeit"),
    (r"time tight \((\S+) min left, (\S+) min needed at full power\)", "krap in de tijd ({1} min over, {2} min nodig op vol vermogen)",
     "knapp in der Zeit ({1} Min übrig, {2} Min nötig bei voller Leistung)"),
    (r"back to the current from before", "terug naar de stroom van daarvoor", "zurück zum Strom von vorher"),
    (r"next change after (\S+) s", "volgende wijziging na {1} s", "nächste Änderung nach {1} s"),
    (r"putting back EV-Control Pro's own change", "zet de eigen wijziging van EV-Control Pro terug", "nimmt die eigene Änderung von EV-Control Pro zurück"),
    (r"would set (\S+) A", "zou {1} A instellen", "würde {1} A einstellen"),
    # ---- notices, notifications ----
    (r"Battery level from (.+) \((.+) missing\)", "Accustand van {1} ({2} ontbreekt)", "Akkustand von {1} ({2} fehlt)"),
    (r"Battery level estimated \(no sensor value\)", "Accustand geschat (geen sensorwaarde)", "Akkustand geschätzt (kein Sensorwert)"),
    (r"Battery level estimated from usual level \(no sensor value\)", "Accustand geschat uit de gebruikelijke stand (geen sensorwaarde)",
     "Akkustand aus dem üblichen Stand geschätzt (kein Sensorwert)"),
    (r"Battery level unknown: plan waits", "Accustand onbekend: het plan wacht", "Akkustand unbekannt: der Plan wartet"),
    (r"Start threshold (.+) → (.+) \(from your history\)", "Startdrempel {1} → {2} (uit je geschiedenis)",
     "Startschwelle {1} → {2} (aus deinem Verlauf)"),
    (r"(EV goal not confirmed|EV goal missed|Charger refuses to start|Charger fault|EV charges outside the plan): (.+)", "{t1}: {t2}", "{t1}: {t2}"),
    (r"(\S+ \S+): battery level unknown, (\S+)% not confirmed\. Check the car\.",
     "{1}: accustand onbekend, {2}% niet bevestigd. Kijk even bij de auto.",
     "{1}: Akkustand unbekannt, {2}% nicht bestätigt. Schau bitte nach dem Auto."),
    (r"(\S+ \S+): (\S+)% instead of (\S+)%\. Check the car\.", "{1}: {2}% in plaats van {3}%. Kijk even bij de auto.",
     "{1}: {2}% statt {3}%. Schau bitte nach dem Auto."),
    (r"The charger did not start 3 times\. EV-Control Pro stops trying for this plan\. Check the car and the charger\.",
     "De laadpaal startte 3 keer niet. EV-Control Pro probeert het niet meer voor dit plan. Kijk bij de auto en de laadpaal.",
     "Die Wallbox hat 3-mal nicht gestartet. EV-Control Pro versucht es für diesen Plan nicht mehr. Schau nach dem Auto und der Wallbox."),
    (r"EV-Control Pro could not switch the charger back on after 3 attempts \((.*)\)\. The EV may not charge as planned\. "
     r"Please check the charger\.",
     "EV-Control Pro kon de laadpaal na 3 pogingen niet weer aanzetten ({1}). De auto laadt misschien niet zoals gepland. "
     "Kijk even bij de laadpaal.",
     "EV-Control Pro konnte die Wallbox nach 3 Versuchen nicht wieder einschalten ({1}). Das Auto lädt vielleicht nicht wie geplant. "
     "Schau bitte nach der Wallbox."),
    (r"EV-Control Pro P(\d) · (EV goal not confirmed|EV goal missed|Charger refuses to start|Charger fault|Charger does not pause|"
     r"Charger does not resume|EV charges outside the plan|Charger solar mode does not switch)", "EV-Control Pro P{1} · {t2}", "EV-Control Pro P{1} · {t2}"),
    # 13-11-2026 (charger_guard.py): a pause or resume that does not work; the push goes out at once
    (r"Charger does not pause", "Laadpaal pauzeert niet", "Wallbox pausiert nicht"),
    (r"Charger does not resume", "Laadpaal hervat niet", "Wallbox setzt das Laden nicht fort"),
    (r"EV-Control Pro asked the charger to pause (\S+) times but it still charges (\S+) W \(status: (.+)\)\. "
     r"Last error: (.+)\. Charging may continue outside the plan\. Please check the charger\.",
     "EV-Control Pro vroeg de laadpaal {1} keer te pauzeren, maar hij laadt nog steeds {2} W (status: {3}). Laatste fout: {4}. "
     "Het laden kan buiten het plan doorgaan. Kijk even bij de laadpaal.",
     "EV-Control Pro hat die Wallbox {1}-mal um eine Pause gebeten, sie lädt aber weiter mit {2} W (Status: {3}). Letzter Fehler: {4}. "
     "Das Laden kann außerhalb des Plans weiterlaufen. Schau bitte nach der Wallbox."),
    (r"EV-Control Pro asked the charger to resume (\S+) times but it is still paused \(status: (.+)\)\. "
     r"Last error: (.+)\. The car may not charge as planned\. Please check the charger\.",
     "EV-Control Pro vroeg de laadpaal {1} keer te hervatten, maar hij staat nog op pauze (status: {2}). Laatste fout: {3}. "
     "De auto laadt misschien niet zoals gepland. Kijk even bij de laadpaal.",
     "EV-Control Pro hat die Wallbox {1}-mal gebeten, das Laden fortzusetzen, sie ist aber noch pausiert (Status: {2}). Letzter Fehler: {3}. "
     "Das Auto lädt vielleicht nicht wie geplant. Schau bitte nach der Wallbox."),
    (r"EV goal not confirmed", "Doel niet bevestigd", "Ziel nicht bestätigt"),
    (r"EV goal missed", "Doel niet gehaald", "Ziel verfehlt"),
    (r"Charger refuses to start", "Laadpaal weigert te starten", "Wallbox verweigert den Start"),
    # BUG-2026-11-24: the charger charges outside the plan
    (r"EV charges outside the plan", "Auto laadt buiten het plan", "Auto lädt außerhalb des Plans"),
    (r"The charger charges (\S+) W from the grid outside the plan \(not by hand, not in solar mode\)\. EV-Control Pro tries to pause it\. "
     r"Check the charger and the car\.",
     "De laadpaal laadt {1} W van het net buiten het plan (niet met de hand, niet in zonnestand). EV-Control Pro probeert hem te pauzeren. "
     "Kijk even bij de laadpaal en de auto.",
     "Die Wallbox lädt {1} W aus dem Netz außerhalb des Plans (nicht von Hand, nicht im Solarmodus). EV-Control Pro versucht, sie zu pausieren. "
     "Schau bitte nach der Wallbox und dem Auto."),
    (r"The charger charges (\S+) W from the grid outside the plan \(not by hand, not in solar mode\)\. No plan holds it: EV-Control Pro "
     r"does not pause it\. Check the charger and the car\.",
     "De laadpaal laadt {1} W van het net buiten het plan (niet met de hand, niet in zonnestand). Er is geen plan dat hem vasthoudt: "
     "EV-Control Pro pauzeert hem niet. Kijk even bij de laadpaal en de auto.",
     "Die Wallbox lädt {1} W aus dem Netz außerhalb des Plans (nicht von Hand, nicht im Solarmodus). Kein Plan hält sie an: "
     "EV-Control Pro pausiert sie nicht. Schau bitte nach der Wallbox und dem Auto."),
    # v4 step 3: two cars on one charger, reminder at the cable swap time (decision 32)
    (r"Move the cable", "Kabel omzetten", "Kabel umstecken"),
    (r"Time to move the cable to (.+)\.", "Tijd om de kabel om te zetten naar {1}.", "Zeit, das Kabel auf {1} umzustecken."),
    # v4 step 6: "car not plugged in" reminder per car (decisions 27, 33)
    (r"Plug in the car", "Auto aansluiten", "Auto anschließen"),
    (r"Don't forget to plug in (.+): there is a charge plan for (\d\d:\d\d) on (\d\d-\d\d)\.",
     "Vergeet de {1} niet aan te sluiten: er staat een laadplan voor {2} op {3}.",
     "Vergiss nicht, {1} anzuschließen: es gibt einen Ladeplan für {2} am {3}."),
    # v4 08-11 (opmaakchat, beta.1 nr 9): the advice summary (Expert > Advice) and the costs export line
    (r"Collecting data: (\d+) of (\d+) solar sessions, (\d+) of (\d+) days",
     "Gegevens verzamelen: {1} van {2} zonnesessies, {3} van {4} dagen",
     "Daten sammeln: {1} von {2} Solarsitzungen, {3} von {4} Tagen"),
    (r"Collecting data: (\d+) solar sessions, (\d+) of (\d+) days",
     "Gegevens verzamelen: {1} zonnesessies, {2} van {3} dagen",
     "Daten sammeln: {1} Solarsitzungen, {2} von {3} Tagen"),
    (r"last (\d+) days", "laatste {1} dagen", "letzte {1} Tage"),
    (r"Start threshold fits \((.+)\): (\d+) of (\d+) sessions kept charging",
     "Startdrempel past ({1}): {2} van {3} sessies bleven laden",
     "Startschwelle passt ({1}): {2} von {3} Sitzungen luden weiter"),
    (r"Start (.+) \(now (.+)\): (\d+) of (\d+) sessions kept charging",
     "Start {1} (nu {2}): {3} van {4} sessies bleven laden",
     "Start {1} (jetzt {2}): {3} von {4} Sitzungen luden weiter"),
    (r"No start threshold advice without HPVC", "Geen advies voor de startdrempel zonder HPVC",
     "Keine Empfehlung zur Startschwelle ohne HPVC"),
    (r"Export (\d\d-\d\d \d\d:\d\d)", "Export {1}", "Export {1}"),
    (r"(\d+) days, 1 month", "{1} dagen, 1 maand", "{1} Tage, 1 Monat"),
    (r"(\d+) days, (\d+) months", "{1} dagen, {2} maanden", "{1} Tage, {2} Monate"),
    (r"in (\S+): (\S+) and (\S+)", "in {1}: {2} en {3}", "in {1}: {2} und {3}"),
    # v4 08-11: after a Home Assistant restart HESC controls the car according to the plan again
    (r"EV-Control Pro controls the charger again", "EV-Control Pro regelt de laadpaal weer", "EV-Control Pro steuert die Wallbox wieder"),
    (r"Home Assistant restarted", "Home Assistant is herstart", "Home Assistant wurde neu gestartet"),
    (r"EV-Control Pro controls (.+) according to the plan again \(next charging moment (\d\d:\d\d)\)\.",
     "EV-Control Pro regelt {1} weer volgens plan (volgende laadmoment {2}).",
     "EV-Control Pro steuert {1} wieder nach Plan (nächster Ladezeitpunkt {2})."),
    (r"EV-Control Pro controls (.+) according to the plan again \(next charging moment none planned\)\.",
     "EV-Control Pro regelt {1} weer volgens plan (geen laadmoment gepland).",
     "EV-Control Pro steuert {1} wieder nach Plan (kein Ladezeitpunkt geplant)."),
    (r"Charger fault", "Storing laadpaal", "Störung der Wallbox"),
    (r"EV-Control Pro P2 · EV battery level", "EV-Control Pro P2 · Accustand auto", "EV-Control Pro P2 · Akkustand Auto"),
    (r"EV-Control Pro test", "EV-Control Pro-test", "EV-Control Pro-Test"),
    (r"No phone chosen yet: EV-Control Pro notifications only appear inside Home Assistant\.",
     "Nog geen telefoon gekozen: meldingen van EV-Control Pro verschijnen alleen in Home Assistant.",
     "Noch kein Telefon gewählt: Meldungen von EV-Control Pro erscheinen nur in Home Assistant."),
    (r"This phone gets the notifications from EV-Control Pro\.",
     "Deze telefoon krijgt de meldingen van EV-Control Pro.",
     "Dieses Telefon bekommt die Meldungen von EV-Control Pro."),
    # ---- morning summary ----
    (r"EV-Control Pro · Morning summary", "EV-Control Pro · Ochtendoverzicht", "EV-Control Pro · Morgenübersicht"),
    (r"EV level unknown", "Auto: accustand onbekend", "Auto: Akkustand unbekannt"),
    (r"EV (\S+) %", "Auto {1} %", "Auto {1} %"),
    (r"EV (\S+) % \(estimated\)", "Auto {1} % (geschat)", "Auto {1} % (geschätzt)"),
    (r"plugged in", "aangesloten", "angeschlossen"),
    (r"not plugged in", "niet aangesloten", "nicht angeschlossen"),
    (r"Plan (\S+ \S+ \S+) → (\S+) %", "Plan {1} → {2} %", "Plan {1} → {2} %"),
    (r"needs (\S+) kWh, (\S+) from grid", "nog {1} kWh nodig, {2} van het net", "braucht {1} kWh, {2} aus dem Netz"),
    (r"needs (\S+) kWh, all from sun", "nog {1} kWh nodig, alles van de zon", "braucht {1} kWh, alles aus der Sonne"),
    (r"already reached", "al bereikt", "schon erreicht"),
    (r"No charge plan", "Geen laadplan", "Kein Ladeplan"),
    (r"Holiday mode on", "Vakantiestand aan", "Urlaubsmodus an"),
    (r"week plan paused", "weekplan gepauzeerd", "Wochenplan pausiert"),
    (r"week plan paused until (\S+)", "weekplan gepauzeerd tot {1}", "Wochenplan pausiert bis {1}"),
    (r"Sun today ± (\S+) kWh", "Zon vandaag ± {1} kWh", "Sonne heute ± {1} kWh"),
    (r"Yesterday (\S+) kWh", "Gisteren {1} kWh", "Gestern {1} kWh"),
    (r"(\S+) % sun", "{1} % zon", "{1} % Sonne"),
    (r"Yesterday not charged", "Gisteren niet geladen", "Gestern nicht geladen"),
    (r"Goal yesterday reached \((\S+) % of (\S+) %\)", "Doel gisteren gehaald ({1} % van {2} %)", "Ziel gestern erreicht ({1} % von {2} %)"),
    (r"Goal yesterday missed \((\S+) % of (\S+) %\)", "Doel gisteren niet gehaald ({1} % van {2} %)",
     "Ziel gestern verfehlt ({1} % von {2} %)"),
    (r"Goal yesterday not confirmed \(no battery level\)", "Doel gisteren niet bevestigd (geen accustand)",
     "Ziel gestern nicht bestätigt (kein Akkustand)"),
    # ---- phone summary (widget, Apple Watch) ----
    (r"EV (\S+)%", "Auto {1}%", "Auto {1}%"),
    (r"EV (\S+)% → (\S+)%", "Auto {1}% → {2}%", "Auto {1}% → {2}%"),
    (r"EV (\S+)% → (\S+)% now", "Auto {1}% → {2}% nu", "Auto {1}% → {2}% jetzt"),
    (r"EV (\S+)% → (\S+)% by (\S+ \S+ \S+)", "Auto {1}% → {2}% om {3}", "Auto {1}% → {2}% bis {3}"),
    (r"grid (\S+ \S+)", "net {1}", "Netz {1}"),
    (r"Charging on sun", "Laadt op zon", "Lädt mit Sonne"),
    # ---- the report's advice (advisor.py, advice.py), 18-12-2026 ----
    (r"Start and hold threshold", "Start- en vasthouddrempel", "Start- und Haltegrenze"),
    (r"Wait for the charger to start", "Wachten tot de laadpaal start", "Warten, bis die Wallbox startet"),
    (r"Releases without charging", "Vrijgaven zonder laden", "Freigaben ohne Laden"),
    (r"How good is the forecast\?", "Hoe goed is de verwachting?", "Wie gut ist die Prognose?"),
    (r"Weather station thresholds", "Drempels van het weerstation", "Schwellen der Wetterstation"),
    (r"standalone", "zelfstandig", "eigenständig"),
    (r"with HPVC", "met HPVC", "mit HPVC"),
    (r"started while HPVC limited", "gestart terwijl HPVC begrensde", "gestartet, während HPVC begrenzte"),
    (r"Standalone \(no HPVC\)\.", "Zelfstandig (zonder HPVC).", "Eigenständig (ohne HPVC)."),
    (r"(\S+) solar sessions on (\S+) days \((.+)\)\. (\S+) of (\S+) kept charging for (\S+) minutes or more\. At (\d[\d,.]* W), (\S+) short sessions would not have started, but also (\S+) good ones\.",
     "{1} zonnesessies op {2} dagen ({t3}). {4} van {5} bleven {6} minuten of langer laden. Bij {7} waren {8} korte sessies niet gestart, maar ook {9} goede.",
     "{1} Solarsitzungen an {2} Tagen ({t3}). {4} von {5} luden {6} Minuten oder länger weiter. Bei {7} wären {8} kurze Sitzungen nicht gestartet, aber auch {9} gute."),
    (r"(\S+) solar sessions on (\S+) days \((.+)\)\. (\S+) of (\S+) kept charging for (\S+) minutes or more\.",
     "{1} zonnesessies op {2} dagen ({t3}). {4} van {5} bleven {6} minuten of langer laden.",
     "{1} Solarsitzungen an {2} Tagen ({t3}). {4} von {5} luden {6} Minuten oder länger weiter."),
    (r"(\S+) solar sessions \(enough\), on (\S+) of (\S+) days \((.+)\)\.", "{1} zonnesessies (genoeg), op {2} van {3} dagen ({t4}).", "{1} Solarsitzungen (genug), an {2} von {3} Tagen ({t4})."),
    (r"(\S+) of (\S+) solar sessions, on (\S+) of (\S+) days \((.+)\)\.", "{1} van {2} zonnesessies, op {3} van {4} dagen ({t5}).", "{1} von {2} Solarsitzungen, an {3} von {4} Tagen ({t5})."),
    (r"Keep the start threshold at (\d[\d,.]* W)\.", "Houd de startdrempel op {1}.", "Behalte die Startgrenze bei {1}."),
    (r"Set the start threshold to (\d[\d,.]* W) and the hold threshold to (\d[\d,.]* W) \(now (\d[\d,.]* W) / (\d[\d,.]* W)\)\.",
     "Zet de startdrempel op {1} en de vasthouddrempel op {2} (nu {3} / {4}).", "Setze die Startgrenze auf {1} und die Haltegrenze auf {2} (jetzt {3} / {4})."),
    (r"No advice without HPVC: the start threshold only decides when HPVC limits your panels\.",
     "Geen advies zonder HPVC: de startdrempel bepaalt alleen wanneer HPVC je panelen begrenst.", "Keine Empfehlung ohne HPVC: Die Startgrenze entscheidet nur, wann HPVC deine Module begrenzt."),
    (r"No advice yet\. EV-Control Pro learns from the solar sessions that started while HPVC limited your panels, because only then does the start threshold decide anything; advice appears once enough of them, on enough different days, are collected\.",
     "Nog geen advies. EV-Control Pro leert van de zonnesessies die startten terwijl HPVC je panelen begrensde, want alleen dan bepaalt de startdrempel iets; het advies verschijnt zodra er genoeg zijn, verdeeld over genoeg verschillende dagen.",
     "Noch keine Empfehlung. EV-Control Pro lernt aus den Solarsitzungen, die starteten, während HPVC deine Module begrenzte, denn nur dann entscheidet die Startgrenze etwas; die Empfehlung erscheint, sobald genug davon an genug verschiedenen Tagen vorliegen."),
    (r"No advice yet\. EV-Control Pro learns from the solar sessions of the way you work now; advice appears once enough of them, on enough different days, are collected\.",
     "Nog geen advies. EV-Control Pro leert van de zonnesessies van de manier waarop je nu werkt; het advies verschijnt zodra er genoeg zijn, verdeeld over genoeg verschillende dagen.",
     "Noch keine Empfehlung. EV-Control Pro lernt aus den Solarsitzungen deiner jetzigen Arbeitsweise; die Empfehlung erscheint, sobald genug davon an genug verschiedenen Tagen vorliegen."),
    (r"No advice yet\.", "Nog geen advies.", "Noch keine Empfehlung."),
    (r"No change needed\.", "Geen wijziging nodig.", "Keine Änderung nötig."),
    (r"After (\S+) releases the charger started within (\S+) minutes in 9 of 10 cases\.", "Na {1} vrijgaven startte de laadpaal in 9 van de 10 gevallen binnen {2} minuten.",
     "Nach {1} Freigaben startete die Wallbox in 9 von 10 Fällen innerhalb von {2} Minuten."),
    (r"(\S+) releases with a measured start so far\.", "Tot nu toe {1} vrijgaven met een gemeten start.", "Bisher {1} Freigaben mit gemessenem Start."),
    (r"Only measurable with shadow mode off \(real releases\)\.", "Alleen meetbaar met schaduwmodus uit (echte vrijgaven).", "Nur messbar bei ausgeschaltetem Schattenmodus (echte Freigaben)."),
    (r"Keep (\S+) minutes\.", "Houd {1} minuten aan.", "Behalte {1} Minuten bei."),
    (r"Set the wait time to (\S+) minutes \(now (\S+)\)\.", "Zet de wachttijd op {1} minuten (nu {2}).", "Setze die Wartezeit auf {1} Minuten (jetzt {2})."),
    (r"Only (\S+) of (\S+) releases led to charging\.", "Slechts {1} van {2} vrijgaven leidden tot laden.", "Nur {1} von {2} Freigaben führten zum Laden."),
    (r"(\S+) of (\S+) releases led to charging\.", "{1} van {2} vrijgaven leidden tot laden.", "{1} von {2} Freigaben führten zum Laden."),
    (r"Raise the start threshold to (\d[\d,.]* W)\.", "Verhoog de startdrempel naar {1}.", "Erhöhe die Startgrenze auf {1}."),
    (r"Actual solar power was on average (\S+)% of the forecast \((\S+) hours of daylight measured\)\.", "De gemeten zonnestroom was gemiddeld {1}% van de verwachting ({2} uur daglicht gemeten).",
     "Die gemessene Solarleistung lag im Schnitt bei {1}% der Prognose ({2} Stunden Tageslicht gemessen)."),
    (r"(\S+) of (\S+) hours of daylight measured\.", "{1} van {2} uur daglicht gemeten.", "{1} von {2} Stunden Tageslicht gemessen."),
    (r"The forecast fits well\. No change needed\.", "De verwachting klopt goed. Geen wijziging nodig.", "Die Prognose passt gut. Keine Änderung nötig."),
    (r"The forecast is on the optimistic side here\. Keep deciding on the cautious estimate \(estimate10\); the threshold advice above is already based on it\.",
     "De verwachting is hier aan de optimistische kant. Blijf beslissen op de voorzichtige schatting (estimate10); het drempeladvies hierboven is er al op gebaseerd.",
     "Die Prognose ist hier eher optimistisch. Entscheide weiter nach der vorsichtigen Schätzung (estimate10); die Empfehlung zur Schwelle oben beruht schon darauf."),
    (r"The forecast is on the pessimistic side here\. The threshold advice above already takes this into account\.",
     "De verwachting is hier aan de pessimistische kant. Het drempeladvies hierboven houdt hier al rekening mee.", "Die Prognose ist hier eher pessimistisch. Die Empfehlung zur Schwelle oben berücksichtigt das bereits."),
    (r"Most lasting solar sessions started with (\S+) W/m² or more\.", "De meeste blijvende zonnesessies startten met {1} W/m² of meer.", "Die meisten dauerhaften Solarsitzungen starteten mit {1} W/m² oder mehr."),
    (r"Keep (\S+) W/m²\.", "Houd {1} W/m² aan.", "Behalte {1} W/m² bei."),
    (r"Set irradiance to start to (\S+) W/m² and to hold to (\S+) W/m² \(now (\S+) / (\S+)\)\.", "Zet de instraling voor starten op {1} W/m² en voor vasthouden op {2} W/m² (nu {3} / {4}).",
     "Setze die Einstrahlung zum Starten auf {1} W/m² und zum Halten auf {2} W/m² (jetzt {3} / {4})."),
    (r"(\S+) of (\S+) solar sessions with irradiance collected\.", "{1} van {2} zonnesessies met instraling verzameld.", "{1} von {2} Solarsitzungen mit Einstrahlung erfasst."),
    (r"The start threshold advice moved from (\d[\d,.]* W) to (\d[\d,.]* W) on (.+)\. This is normal when the season changes\.",
     "Het advies voor de startdrempel verschoof van {1} naar {2} op {3}. Dat is normaal als het seizoen verandert.", "Die Empfehlung für die Startgrenze hat sich von {1} auf {2} am {3} verschoben. Das ist normal, wenn die Jahreszeit wechselt."),
    (r"No start threshold advice without HPVC", "Geen advies voor de startdrempel zonder HPVC", "Keine Empfehlung zur Startgrenze ohne HPVC"),
    (r"Start threshold fits \((\d[\d,.]* W)\): (\S+) of (\S+) sessions kept charging", "Startdrempel past ({1}): {2} van {3} sessies bleven laden", "Startgrenze passt ({1}): {2} von {3} Sitzungen luden weiter"),
    (r"Start (\d[\d,.]* W) \(now (\d[\d,.]* W)\): (\S+) of (\S+) sessions kept charging", "Start {1} (nu {2}): {3} van {4} sessies bleven laden", "Start {1} (jetzt {2}): {3} von {4} Sitzungen luden weiter"),
    (r"Collecting data: (\S+) of (\S+) solar sessions, (\S+) of (\S+) days", "Gegevens verzamelen: {1} van {2} zonnesessies, {3} van {4} dagen", "Daten sammeln: {1} von {2} Solarsitzungen, {3} von {4} Tagen"),
    (r"Collecting data: (\S+) solar sessions, (\S+) of (\S+) days", "Gegevens verzamelen: {1} zonnesessies, {2} van {3} dagen", "Daten sammeln: {1} Solarsitzungen, {2} von {3} Tagen"),
    (r"Collecting: (\S+) of (\S+) good solar sessions that started while HPVC limited your panels, on (\S+) of (\S+) days\. Only those say something about the start threshold\.",
     "Verzamelen: {1} van {2} goede zonnesessies die startten terwijl HPVC je panelen begrensde, op {3} van {4} dagen. Alleen die zeggen iets over de startdrempel.",
     "Sammeln: {1} von {2} guten Solarsitzungen, die starteten, während HPVC deine Module begrenzte, an {3} von {4} Tagen. Nur diese sagen etwas über die Startgrenze."),
    (r"Collecting: (\S+) of (\S+) good solar sessions, on (\S+) of (\S+) days\.", "Verzamelen: {1} van {2} goede zonnesessies, op {3} van {4} dagen.", "Sammeln: {1} von {2} guten Solarsitzungen, an {3} von {4} Tagen."),
    (r"Your start threshold fits your own history\.", "Je startdrempel past bij je eigen geschiedenis.", "Deine Startgrenze passt zu deiner eigenen Historie."),
    (r"Advice: (raise|lower) the start threshold to (\d[\d,.]* W)\. You decide \(auto is off\)\. Not lower: your charger only starts from (\d[\d,.]* W)\.",
     "Advies: de startdrempel {t1} naar {2}. Jij beslist (automatisch staat uit). Niet lager: je laadpaal start pas vanaf {3}.", "Empfehlung: die Startgrenze {t1} auf {2}. Du entscheidest (Automatik ist aus). Nicht niedriger: deine Wallbox startet erst ab {3}."),
    (r"Advice: (raise|lower) the start threshold to (\d[\d,.]* W)\. You decide \(auto is off\)\.",
     "Advies: de startdrempel {t1} naar {2}. Jij beslist (automatisch staat uit).", "Empfehlung: die Startgrenze {t1} auf {2}. Du entscheidest (Automatik ist aus)."),
    (r"raise", "verhogen", "erhöhen"),
    (r"lower", "verlagen", "senken"),
    (r"Next step \((\d[\d,.]* W) → (\d[\d,.]* W)\) from (.+)\.", "Volgende stap ({1} → {2}) vanaf {3}.", "Nächster Schritt ({1} → {2}) ab {3}."),
    (r"Changed now: (\d[\d,.]* W) → (\d[\d,.]* W) \(hold (\d[\d,.]* W)\)\.", "Nu aangepast: {1} → {2} (vasthouden {3}).", "Jetzt geändert: {1} → {2} (Halten {3})."),
    (r"Start threshold (\d[\d,.]* W) → (\d[\d,.]* W) \(from your history\)", "Startdrempel {1} → {2} (uit je geschiedenis)", "Startgrenze {1} → {2} (aus deiner Historie)"),
]

_DAYS = {"nl": dict(zip(("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"), ("ma", "di", "wo", "do", "vr", "za", "zo"))),
         "de": dict(zip(("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"), ("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So")))}
_DAY_RE = re.compile(r"\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?= \d)")
_DEC_RE = re.compile(r"(?<![\d.])(-?\d+)\.(\d+)(?![\d.])")
_SHADOW = {"nl": "[schaduw] ", "de": "[Schatten] "}
_HHMM = re.compile(r"^(\d{1,2}:\d{2}) (.+)$", re.S)
_GROUP = re.compile(r"\{(t?)(\d)\}")

RULES: list[tuple[re.Pattern[str], dict[str, str]]] = [
    (re.compile(en + r"\Z", re.S), {"nl": nl, "de": de}) for en, nl, de in _R
]


def lang_of(code: str | None) -> str | None:
    """'nl' or 'de' for a language code HESC translates to ('nl-NL', 'de_AT', ...), else None."""
    c = (code or "").replace("_", "-").split("-")[0].lower()
    return c if c in LANGS else None


def _part(text: str, lang: str) -> str | None:
    for rx, tr in RULES:
        m = rx.match(text)
        if m is None:
            continue
        groups = m.groups()

        def fill(g: re.Match[str], groups: tuple[str | None, ...] = groups) -> str:
            v = groups[int(g.group(2)) - 1] or ""
            return _translate(v, lang) if g.group(1) else v
        return _GROUP.sub(fill, tr[lang])
    return None


def _translate(text: str, lang: str) -> str:
    whole = _part(text, lang)  # a whole text first (some contain " · " themselves)
    if whole is not None:
        return whole
    parts = text.split(SEP)
    if len(parts) > 1:
        return SEP.join(_translate(p, lang) for p in parts)
    items = text.split(", ")  # a list such as "forecast now, forecast +30m"
    if len(items) > 1 and all(_part(x, lang) is not None for x in items):
        return ", ".join(_part(x, lang) or x for x in items)
    return text


def translate(text: str | None, lang: str | None) -> str | None:
    """`text` in `lang` ('nl', 'de' or a code like 'nl-NL'); English and unknown languages unchanged."""
    code = lang_of(lang)
    if not text or code is None:
        return text
    out_lines = []
    for line in str(text).split("\n"):
        shadow = line.startswith("[shadow] ")
        body = line[len("[shadow] "):] if shadow else line
        m = _HHMM.match(body)
        if m and _part(m.group(2), code) is not None or (m and SEP in m.group(2)):
            body = m.group(1) + " " + _translate(m.group(2), code)
        else:
            body = _translate(body, code)
        body = _DAY_RE.sub(lambda d: _DAYS[code][d.group(1)], body)
        body = _DEC_RE.sub(r"\1,\2", body)
        out_lines.append((_SHADOW[code] if shadow else "") + body)
    return "\n".join(out_lines)


def translated(text: str | None) -> dict[str, str | None]:
    """The attributes `nl` and `de` for a status text."""
    return {lang: translate(text, lang) for lang in LANGS}


def is_translated(text: str, lang: str) -> bool:
    """True when every part of `text` has a rule (for the tests)."""
    def ok(t: str) -> bool:
        if _part(t, lang) is not None:
            return True
        parts = t.split(SEP)
        if len(parts) > 1:
            return all(ok(p) for p in parts)
        items = t.split(", ")
        return len(items) > 1 and all(_part(x, lang) is not None for x in items)
    for line in text.split("\n"):
        body = line[len("[shadow] "):] if line.startswith("[shadow] ") else line
        m = _HHMM.match(body)
        if not (ok(body) or (m is not None and ok(m.group(2)))):
            return False
    return True


TranslateFn = Callable[[str | None], str | None]
