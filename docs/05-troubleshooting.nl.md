# Problemen oplossen

*[English](05-troubleshooting.md) · [Deutsch](05-troubleshooting.de.md)*

| Wat je ziet | Waarom | Wat te doen |
|---|---|---|
| **Contract-scherm grijs** of alle `hesc_contract_*`-entiteiten **unavailable** (opgelost in 5.0.0) | Bij een schone installatie zonder oude HESC-instellingen laadden de contractinstellingen niet. Nu zijn ze binnen een minuut na het opstarten beschikbaar. | Werk bij naar 5.0.0 of nieuwer, herstart Home Assistant en wacht een minuut. |
| **Prijzen zonder opslag** na een schone installatie (vanaf 5.0.0) | Het contract begint dan met neutrale waarden: de kale prijs, zonder opslag. | Vul je eigen contract in bij **Instellingen → Basis → Contract**. |
| **"Configuratiefout"** in plaats van kaarten, na een herstart (opgelost in 5.0.0) | Na een herstart werden de knoppenrij en de planningskaart twee keer opgebouwd; dat mislukte. | Werk bij naar 5.0.0 of nieuwer en herstart. Zie je het toch: herlaad de pagina. In de app: **Instellingen → Companion-app → Problemen oplossen → Frontend-cache resetten** en de app helemaal afsluiten. |
| Controletegel **"Thuisbatterij en EV"** met **Ontbreekt** (vanaf 5.0.0 staat erbij wat) | Kickstart staat aan, maar mist gegevens: `home battery level sensors`, `home battery power sensors`, `home battery size`, `start/stop switch (Charge plan)`, `back-to-solar entity (Charge plan)`. | Vul het ontbrekende in bij **Instellingen** (Thuisbatterij(en)), of zet de schakelaar **Thuisbatterij en auto (kickstart)** uit. |
| **'s Nachts uit de thuisbatterij laden** | EV-Control Pro stuurt de thuisbatterij niet. Hij leest alleen het niveau, het vermogen en de grootte. | Staat je batterij op nul-op-de-meter en ziet zijn meter de laadpaal mee, dan helpt hij mee tot zijn eigen vermogen; de rest komt van het net. Dit geldt niet als Batterijplan Pro de batterij stuurt: Pro houdt de batterij dan standaard tegen zolang de auto laadt. |
| **Geen update gezien na HESC 4.x** (opgelost in 5.0.0) | Tussenversies hadden een lager nummer dan 4.1.0, dus de Marketplace bood ze niet als update aan. Daarom gaat de nummering verder bij 5.0.0. | Werk bij naar 5.0.0 in de Marketplace en herstart. Verwijder de integratie niet: je instellingen en geschiedenis blijven. |
| **EV-Control Pro rekent, maar schakelt niets** | Na het installeren staat hij in **schaduwmodus**. Ook de hoofdschakelaar kan uit staan. | Rond de eerste start af en zet **Sturen** aan. Controleer **EV-Control Pro aan** bij **Instellingen → Basis**. |
| **Eén auto wordt niet gestuurd** | De **⏻** bij die auto staat uit. EV-Control Pro plant nog wel. | Zet ⏻ aan bij **Instellingen → Basis**, bij de auto. |
| **Auto laadt niet op zon** | Schaduwmodus staat aan, of de schakelaar **Laden op zon** staat uit. | Zet **Sturen** aan en **Laden op zon** aan. |
| **Auto laadt niet op zon**, met thuisbatterij | Er moet vandaag meer zon overblijven dan de batterij nog nodig heeft, en de verwachting van nu moet *Verwacht vermogen om te starten* halen. Er is een maximum van *Kickstarts per dag (max)*, met minstens 30 minuten ertussen. | Kies de zonverwachting van vandaag en ook *Zonverwachting nu*. Controleer het maximum per dag. |
| **Met de hand gestart laden** wordt niet gepauzeerd | Met de hand aanzetten wordt gerespecteerd tot de auto loskomt of tot het volgende geplande kwartier. | Niets. |
| Melding dat **pauzeren of hervatten niet lukt** | De laadpaal voerde de opdracht niet uit. EV-Control Pro probeert opnieuw. | Controleer de koppeling van de laadpaal in Home Assistant. |
| **Geen gepland kwartier** direct na een herstart | Er start niets voordat de prijzen tot de klaar-tijd bekend zijn. | Wacht tot de prijzen binnen zijn. Controleer anders de prijsbron bij **Instellingen**. |
| **Aansluiten op EMS** met een **oranje** of **rode** stip, of "geblokkeerd" | Een gedeelde waarde is geblokkeerd, ontbreekt of geeft een fout, of er is geen andere SatScan-app gevonden. Rood: door fouten wordt niets gedeeld. | Tik op de stip: daar staat wat er mist. Zonder andere SatScan-app is oranje normaal. Stond er dat de contractinstellingen niet geladen zijn: werk bij naar 5.0.0 of nieuwer. |
| **"Energiecontract van Batterijplan Pro — niet gelezen"** | In Batterijplan Pro staat **Aansluiten op EMS** niet aan. | Zet het ook in Batterijplan Pro aan. |
| **Het Overzicht vindt drie schakelaars niet** (opgelost in 5.0.0) | Op een nieuwe installatie stonden EV-Control Pro aan/uit en "EV-Control Pro stuurt deze auto" op uit en waren niet te bedienen. | Werk bij naar 5.0.0 of nieuwer en herstart. |
| **"EV-Control Pro kon de eerste start niet tonen"** | Er ging iets mis bij het tonen van de eerste start. De tekst noemt wat. | Stel in via **Instellingen → Apparaten en diensten → EV-Control Pro → Configureren** en meld de tekst. |
| **"EV-Control Pro is nog niet klaar"** op een eigen dashboard | De integratie is niet toegevoegd of Home Assistant is nog niet herstart. | Installeer via de Marketplace, voeg de integratie toe, herstart en open de pagina opnieuw. |
| **Onder Instellingen → Dashboards → Bronnen staat niets van EV-Control Pro** | Dat is goed. De integratie laadt zijn kaarten zelf. | Niets doen; geen bron toevoegen. |
| **Prijzen hoger dan voorheen** | Prijzen worden all-in getoond, gelijk aan je contract. Er wordt niets dubbel geteld. | Niets; controleer eventueel je contract. |

Niet opgelost? Maak een melding aan op [GitHub Issues](https://github.com/satscan1/ev-control-pro/issues), of vraag het op [Discord](https://discord.gg/eASY4eu7rF).
