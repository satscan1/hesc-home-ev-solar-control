# Fehlerbehebung

*[English](05-troubleshooting.md) · [Nederlands](05-troubleshooting.nl.md)*

| Was du siehst | Warum | Was tun |
|---|---|---|
| **Vertragsbildschirm grau** oder alle `hesc_contract_*`-Entitäten **unavailable** (behoben in 5.0.0) | Bei einer sauberen Installation ohne alte HESC-Einstellungen wurden die Vertragseinstellungen nicht geladen. Jetzt sind sie innerhalb einer Minute nach dem Start da. | Auf 5.0.0 oder neuer aktualisieren, Home Assistant neu starten und eine Minute warten. |
| **Preise ohne Aufschlag** nach einer sauberen Installation (ab 5.0.0) | Der Vertrag beginnt dann mit neutralen Werten: der reine Preis, ohne Aufschlag. | Trag deinen Vertrag unter **Einstellungen → Basis → Vertrag** ein. |
| **„Konfigurationsfehler“** statt Karten, nach einem Neustart (behoben in 5.0.0) | Nach einem Neustart wurden die Tastenreihe und die Planungskarte zweimal aufgebaut; das schlug fehl. | Auf 5.0.0 oder neuer aktualisieren und neu starten. Immer noch da: Seite neu laden. In der App: **Einstellungen → Companion-App → Fehlerbehebung → Frontend-Cache zurücksetzen** und die App ganz schließen. |
| Prüfkachel **„Hausakku und E-Auto“** mit **Fehlt** (ab 5.0.0 steht dabei, was) | Kickstart ist an, aber Daten fehlen: `home battery level sensors`, `home battery power sensors`, `home battery size`, `start/stop switch (Charge plan)`, `back-to-solar entity (Charge plan)`. | Das Fehlende unter **Einstellungen** (Hausakku) eintragen, oder **Hausspeicher und Auto (Kickstart)** ausschalten. |
| **Nachts aus dem Hausspeicher laden** | EV-Control Pro steuert den Hausspeicher nicht. Er liest nur Stand, Leistung und Größe. | Läuft dein Speicher im Nulleinspeise-Modus und sieht sein Zähler die Wallbox mit, hilft er bis zu seiner eigenen Leistung; der Rest kommt aus dem Netz. |
| **Kein Update gesehen nach HESC 4.x** (behoben in 5.0.0) | Zwischenversionen hatten eine niedrigere Nummer als 4.1.0, deshalb bot der Marketplace sie nicht als Update an. Darum geht die Nummerierung bei 5.0.0 weiter. | Im Marketplace auf 5.0.0 aktualisieren und neu starten. Die Integration nicht entfernen: Einstellungen und Verlauf bleiben. |
| **EV-Control Pro rechnet, schaltet aber nichts** | Nach dem Installieren ist er im **Schattenmodus**. Auch der Hauptschalter kann aus sein. | Den ersten Start abschließen und **Steuern** einschalten. **EV-Control Pro an** unter **Einstellungen → Basis** prüfen. |
| **Ein Auto wird nicht gesteuert** | Das **⏻** bei diesem Auto ist aus. EV-Control Pro plant trotzdem. | ⏻ unter **Einstellungen → Basis** beim Auto einschalten. |
| **Auto lädt nicht mit Sonne** | Der Schattenmodus ist an, oder der Schalter **Laden mit Sonne** ist aus. | **Steuern** und **Laden mit Sonne** einschalten. |
| **Auto lädt nicht mit Sonne**, mit Hausakku | Heute muss mehr Sonne übrig sein, als der Speicher noch braucht, und die aktuelle Prognose muss *Prognoseleistung zum Starten* erreichen. Es gibt höchstens *Kickstarts pro Tag (max.)*, mit mindestens 30 Minuten dazwischen. | Die Solarprognose für heute und auch *Solarprognose jetzt* wählen. Das Tagesmaximum prüfen. |
| **Von Hand gestartetes Laden** wird nicht pausiert | Von Hand einschalten wird respektiert, bis das Auto abgesteckt wird oder bis zur nächsten geplanten Viertelstunde. | Nichts. |
| Meldung, dass **Pausieren oder Fortsetzen nicht klappt** | Die Wallbox hat den Befehl nicht ausgeführt. EV-Control Pro versucht es erneut. | Die Wallbox-Integration in Home Assistant prüfen. |
| **Keine geplante Viertelstunde** direkt nach einem Neustart | Nichts startet, bevor die Preise bis zur Fertig-Zeit bekannt sind. | Auf die Preise warten. Sonst die Preisquelle unter **Einstellungen** prüfen. |
| **Mit EMS verbinden** mit **orangem** oder **rotem** Punkt, oder „blockiert“ | Ein geteilter Wert ist blockiert, fehlt oder meldet einen Fehler, oder es wurde keine andere SatScan-App gefunden. Rot: wegen Fehlern wird nichts geteilt. | Auf den Punkt tippen: dort steht, was fehlt. Ohne andere SatScan-App ist Orange normal. Stand dort, dass die Vertragseinstellungen nicht geladen sind: auf 5.0.0 oder neuer aktualisieren. |
| **Energievertrag von Batterijplan Pro nicht gelesen** | In Batterijplan Pro ist **Mit EMS verbinden** aus. | Auch in Batterijplan Pro einschalten. |
| **Die Übersicht findet drei Schalter nicht** (behoben in 5.0.0) | Auf einer neuen Installation standen EV-Control Pro ein/aus und „EV-Control Pro steuert dieses Auto“ auf aus und waren nicht bedienbar. | Auf 5.0.0 oder neuer aktualisieren und neu starten. |
| **„EV-Control Pro konnte den ersten Start nicht anzeigen“** | Beim Anzeigen des ersten Starts ging etwas schief. Der Text sagt, was. | Unter **Einstellungen → Geräte & Dienste → EV-Control Pro → Konfigurieren** einrichten und den Text melden. |
| **„EV-Control Pro ist noch nicht bereit“** auf einem eigenen Dashboard | Die Integration ist nicht hinzugefügt oder Home Assistant wurde noch nicht neu gestartet. | Aus dem Marketplace installieren, Integration hinzufügen, neu starten und die Seite erneut öffnen. |
| **Unter Einstellungen → Dashboards → Ressourcen steht nichts von EV-Control Pro** | Das ist richtig. Die Integration lädt ihre Karten selbst. | Nichts tun; keine Ressource hinzufügen. |
| **Preise höher als vorher** | Preise werden all-in angezeigt, wie in deinem Vertrag. Nichts wird doppelt gezählt. | Nichts; im Zweifel den Vertrag prüfen. |

Nicht gelöst? Erstelle eine Meldung auf [GitHub Issues](https://github.com/satscan1/ev-control-pro/issues), oder frag auf [Discord](https://discord.gg/eASY4eu7rF).
