<p align="center"><img src="https://raw.githubusercontent.com/satscan1/hesc-home-ev-solar-control/main/docs/images/hesc-v4-logo.png" width="160" alt="HESC v4"></p>

<p align="center"><a href="https://github.com/satscan1/hesc-home-ev-solar-control/releases"><img src="https://img.shields.io/github/v/release/satscan1/hesc-home-ev-solar-control?include_prereleases" alt="Release"></a> <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Default-41BDF5.svg" alt="HACS"></a> <a href="https://github.com/satscan1/hesc-home-ev-solar-control"><img src="https://img.shields.io/github/stars/satscan1/hesc-home-ev-solar-control?style=flat&logo=github" alt="Stars"></a> <a href="https://ko-fi.com/satscan"><img src="https://img.shields.io/badge/Ko--fi-satscan-FF5E5B?logo=kofi&logoColor=white" alt="Support me on Ko-fi"></a></p>

<p align="center"><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=satscan1&repository=hesc-home-ev-solar-control&category=integration"><img src="https://my.home-assistant.io/badges/hacs_repository.svg" alt="Open HESC v4 in HACS"></a></p>

# HESC v4 — Smart EV Charging Management

*Stel je laadplanning in. Thuiskomen, aansluiten en HESC doet de rest.*

*English: [README.md](README.md) · Deutsch: [README.de.md](README.de.md)*

HESC laadt je elektrische auto zoveel mogelijk met je eigen zonnestroom, en van het net op de
goedkoopste momenten als de zon niet genoeg is. HESC v4 is de opvolger van HESC v3: eenvoudiger in
te stellen, met een eigen paneel in Home Assistant en met **twee auto's en twee laadpalen**.

<p align="center"><img src="https://raw.githubusercontent.com/satscan1/hesc-home-ev-solar-control/main/docs/images/infographic-nl.png" width="100%" alt="HESC v4 in één oogopslag"></p>

> **Nieuw in 4.1.0.** HESC schakelt de laadpaal nu zelf. Lees eerst [wat je vóór het bijwerken controleert](RELEASE_NOTES_4.1.0.md#nederlands).

Het paneel volgt de taal van je Home Assistant-profiel: Nederlands, Duits, en Engels voor alle andere talen.

![Overzicht](docs/images/v4/nl/01-overzicht.png)

## Inhoud

1. [Installeren](#1-installeren)
2. [De eerste start](#2-de-eerste-start)
3. [Wat HESC zelf vindt en wat je zelf invult](#3-wat-hesc-zelf-vindt-en-wat-je-zelf-invult)
4. [Eén of twee auto's, één of twee laadpalen](#4-één-of-twee-autos-één-of-twee-laadpalen)
5. [Het paneel](#5-het-paneel)
6. [Planning](#6-planning)
7. [Instellingen](#7-instellingen)
8. [HESC aan, uit en schaduw](#8-hesc-aan-uit-en-schaduw)
9. [Kosten, zonverwachting en rapport](#9-kosten-zonverwachting-en-rapport)
10. [Laadpaalsturing, energiecontract en EMS](#10-laadpaalsturing-energiecontract-en-ems)
11. [Wat nog niet klaar is](#wat-nog-niet-klaar-is)

## 1. Installeren

1. Vanaf Home Assistant 2026.11: **Instellingen → Marketplace**, zoek op **HESC v4** en installeer hem. (Niet gevonden? **Add from link** → `satscan1/hesc-home-ev-solar-control`.) Nog op 2026.10: dezelfde zoekopdracht in HACS. Herstart Home Assistant.
2. *Instellingen → Apparaten & diensten → Integratie toevoegen → HESC v4*.
3. Eén vraag: **HESC v4 installeren?** Heb je HESC v3, dan kun je ook de instellingen van v3 overnemen.
4. In de zijbalk verschijnt **HESC v4**. Daar begint de eerste start.

HESC staat na het installeren in **schaduwmodus**: hij rekent en laat zien wat hij zou doen, maar
schakelt niets. Pas na de eerste start kun je de schaduwmodus uitzetten.

## 2. De eerste start

De eerste start vraagt eerst een paar dingen en daarna alleen wat HESC zelf niet vond.

1. **Hoe laad je thuis?** Eén auto · twee auto's op één laadpaal · twee auto's met elk een eigen laadpaal.
2. **Je huis.** Aansluiting (1 of 3 fasen, ampère), loadbalancer, zonnepanelen, dynamische prijzen, en
   de bevestiging dat je installatie het laden aankan.
3. **Laadpaal.** Kies het merk. Heb je twee laadpalen van hetzelfde merk, dan kies je welke welke is.
4. **Auto.** Naam, kleur en accucapaciteit (die laatste alleen als de auto hem niet zelf meldt).
5. **Wat HESC niet vond.** Bijvoorbeeld de accustand-sensor of de prijzen.

Bij een Wallbox met één auto zijn dat ongeveer 9 tikken.

## 3. Wat HESC zelf vindt en wat je zelf invult

| Onderdeel | Plug-and-play | Zelf invullen |
|---|---|---|
| Laadpaal | Wallbox, Peblar, Alfen, go-e, Wattpilot, SMA, evcc, Ohme | Zappi en Easee vragen iets meer; *Anders* helemaal zelf |
| Zonnestroom, slimme meter | meestal gevonden; HESC doet een **voorstel** | als het voorstel niet klopt |
| Zonverwachting | Solcast en andere verwachtingen worden gevonden | — |
| Prijzen | Grid Clock, EnergyZero/ANWB, EasyEnergy, Tibber, Nord Pool, EPEX Spot, ENTSO-e, Energi Data Service, Octopus Energy, Amber, Zonneplan, PVPC, OMIE | *Prijslijst in een sensor*: kies de sensor |
| Accucapaciteit | als de auto hem meldt | anders typ je hem in |
| Thuisaccu | HESC doet een voorstel | altijd zelf kiezen (per accu, of één totaal-sensor) |
| Weerstation | — | zelf aanzetten en de sensor kiezen |

Bij elke instelling staat een kleine **(i)** met één of twee zinnen uitleg.

## 4. Eén of twee auto's, één of twee laadpalen

- **Eén auto, één laadpaal.** De gewone situatie.
- **Twee auto's, één laadpaal.** HESC plant beide auto's: de eerste vóór het tijdstip waarop je de kabel
  omzet, de andere erna. Het overzicht zegt wanneer je wisselt; een herinnering op je telefoon kan
  (*Instellingen › Standaard › Kabel omzetten*).
- **Twee auto's, twee laadpalen.** Elke auto heeft zijn eigen laadpaal; zelfde merk of verschillend.

Toevoegen en verwijderen doe je in *Instellingen › Basis › Auto's en laadpalen*:
- **+ Auto toevoegen** — een tweede auto, op dezelfde laadpaal of met een eigen.
- **+ Laadpaal toevoegen** — als twee auto's één laadpaal delen, krijgt auto 2 een eigen laadpaal.
- **Verwijderen** — alleen auto 2 en laadpaal 2. HESC laat eerst zien wat er weggaat en vraagt om
  bevestiging. Laadkosten en geschiedenis worden niet gewist maar bewaard.

## 5. Het paneel

Bovenaan een rij knoppen: **Sturen** (schaduwmodus), de planning per auto, **Kosten**,
**Zonverwachting**, **Instellingen**, **Rapport** en **Uitleg**.

**Vandaag en morgen** — links een korte brief per auto (wanneer hij laadt, van zon of net, tot welk
% en wat het kost), rechts de grafiek met zonverwachting, prijs en de laadmomenten per auto.
**Komende week** — per auto de komende zeven dagen; tik een auto of dag aan om de planning te openen.

## 6. Planning

![Planning BYD](docs/images/v4/nl/02-planning-byd.png)
![Planning BMW](docs/images/v4/nl/02-planning-bmw.png)

- **Ritme** — een standaard klaar-tijd en accu-%, per weekdag aan of uit, of met een eigen tijd of %.
- **Alleen deze keer** — de eerstvolgende keer overslaan, een andere tijd of %, of **nu laden**.
- **Kalender** — losse dagen uit of extra, en vakantie (sleep van de eerste naar de laatste dag). Dubbeltik op een dag om een extra dag een eigen tijd of accu-% te geven. Op de telefoon: **+ Vakantie**, daarna de eerste en de laatste dag tikken.
- **Melding: niet aangesloten** — een herinnering als de auto 's avonds niet aan de laadpaal hangt.

**Nu laden is beveiligd.** De pijltjes kiezen alleen het doel. Pas na **Start** en de bevestiging
laadt HESC van het net. Stoppen kan altijd.

## 7. Instellingen

Drie tabbladen, allemaal met tegels; tik op een tegel om hem te openen:

- **Basis** — energiecontract, laadpaal, auto('s), prijzen, HESC aan/uit en *Auto's en laadpalen*. Het labeltje **⏻** bij een auto zet HESC voor die auto aan of uit.
- **Standaard** — Laadpaal 1 (en 2), Goedkope kansen, Kabel omzetten, Zon en net, Thuisbatterij(en), Meldingen en Back-up.
- **Expert** — de fijnere afstelling: Laadpaal, Zon: starten en doorladen (met het weerstation), Tijden en vrijgave, HPVC, Advies, Meldingen (ook: eerste start opnieuw doorlopen) en Contractmodel.

**Sensoren kiezen.** Tik op een sensorvak: je krijgt een korte lijst, met bovenaan wat nu gekozen is en
het **voorstel** van HESC. Na OK slaat HESC het meteen op. De standen van je laadpaal voor *laden op zon* en *geen auto* vink je aan.

![Instellingen als tegels](docs/images/v4/nl/16-instellingen.png)

## 8. HESC aan, uit en schaduw

| Schakelaar | Wat het doet |
|---|---|
| **HESC staat aan** (Basis) | Hoofdschakelaar. Uit = HESC doet niets. |
| **Schaduwmodus** (Basis en *Sturen*) | HESC rekent en laat zien wat hij zou doen, maar stuurt niets. |
| **⏻ per auto** (Basis, bij de auto) | Uit = HESC plant nog voor die auto, maar stuurt die auto en zijn eigen laadpaal niet. Een andere auto gaat gewoon door. |

## 9. Kosten, zonverwachting en rapport

- **Kosten** — wat het laden kostte, per dag, week, maand, kwartaal en jaar, van zon en van het net; bij twee auto's per auto. De maand staat als kalender. De waarde van de zon is de terugleverprijs uit je energiecontract. Laden buiten het plan staat apart. **Exporteren naar spreadsheet (CSV)** downloadt de periode die je ziet.
- **Zonverwachting** — zon verwacht tegen werkelijk, en wanneer de auto met zonne-energie kan laden.
- **Rapport** — het **laadrapport** (hoe ging het laden op zon, per dag, met advies), en **bewaren of
  delen**: volledige back-up (in `/config/hesc_backup/`), anoniem om te delen, of kort voor een bugmelding.

![Kosten](docs/images/v4/nl/15-kosten.png)
![Zonverwachting](docs/images/v4/nl/04-zonverwachting.png)
![Rapport](docs/images/v4/nl/13-rapport.png)

## 10. Laadpaalsturing, energiecontract en EMS

**Laadpaalsturing.** Met een start/stop-schakelaar en een zonnestand schakelt HESC beide in een vaste volgorde: eerst de zonnestand, dan starten; zonnestand uit, dan pauzeren. Netladen gebeurt met de zonnestand uit, 's nachts op volle stroom. Laadt HESC niet, dan staat de paal op pauze. Met de hand aanzetten wordt gerespecteerd tot de auto loskomt of het volgende geplande kwartier. Lukt pauzeren of hervatten niet, dan probeert HESC opnieuw en meldt het op je telefoon.

**Laden op zon** geeft HESC bij zo'n paal zelf vrij; de Kickstart-schakelaar is daarvoor niet nodig. Met de schakelaar *Laden op zon* (standaard aan) zet je dit uit; het plan rekent dan geen zon mee. Met thuisbatterij: als er vandaag meer zon overblijft dan de thuisbatterij nog nodig heeft en de verwachting van nu *Verwacht vermogen om te starten* haalt; hoogstens *Kickstarts per dag (max)* vrijgaven per dag (standaard 1). Zonder thuisbatterij (geen sensoren en geen grootte ingevuld): zodra die verwachting *Verwacht vermogen om te starten* haalt, zonder maximum per dag. Tussen twee vrijgaven zit altijd 30 minuten. Zonder zonverwachting (alle velden voor de verwachting leeg) en zonder thuisbatterij gaat HESC uit van het gemeten zonnevermogen, of van de instraling van je weerstation. Met thuisbatterij is de zonverwachting van vandaag nodig. Koos je een verwachting voor vandaag, kies dan ook *Zonverwachting nu*.

**Energiecontract** (*Basis › Contract*, details in *Expert › Contractmodel*): dynamisch of vast, leveranciersprofielen en terugleverregels. Planning en kosten rekenen met wat je echt betaalt. Met Batterijplan Pro en bij beide de EMS-koppeling aan vul je het contract één keer in, in Pro.

**Aansluiten op EMS** (standaard uit) deelt laadstatus, nog benodigde energie, waarde van nu laden, laadplan, prijs per dag en prijsverwachting met andere SatScan-apps. Dat werkt rechtstreeks tussen de apps; een extra app is niet nodig. De schakelaar staat in de knoppenrij naast *Sturen*. De stip toont of het delen werkt (grijs uit, groen alles in orde, oranje iets geblokkeerd of geen andere SatScan-app gevonden, rood niets gedeeld); houd de muis op de schakelaar of tik op de stip voor de uitleg. Uitzetten vraagt om bevestiging.

![Aansluiten op EMS](docs/images/v4/nl/17-ems-koppeling.png)

## Wat nog niet klaar is

- In het Engels en Duits kunnen nog teksten bijgeschaafd worden; namen van je eigen apparaten komen uit Home Assistant.

Schermafbeeldingen: proefbord met demo-gegevens (verzonnen auto's, prijzen en laadgeschiedenis). Ook in het
[Engels](docs/images/v4/en/) en [Duits](docs/images/v4/de/).

## Steun dit project

Vind je HESC handig? Geef het een ⭐ op GitHub, dan vinden anderen het ook.

Wil je iets meer doen? Steun me via [Ko-fi](https://ko-fi.com/satscan).

## Licentie

[GPL-3.0](LICENSE)
