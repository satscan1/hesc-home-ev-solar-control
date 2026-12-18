// EV-Control Pro's own dashboard cards (since 3.0.0): no button-card, apexcharts-card, card-mod or kiosk-mode
// needed. Loaded by the integration on every page (`/hesc_v4_frontend/hesc-cards.js?v=<version>`), so
// the cards are in the card picker after a restart and a new version is loaded right after an update.
//
//   custom:hesc-solar-chart        Solar forecast vs actual · EV (last 12 h)
//   custom:hesc-solar-forecast     Solar charging forecast (today + tomorrow, per half hour)
//   custom:hesc-price-chart        Day-ahead prices per quarter, with the plan, sun and cheap chances
//   custom:hesc-expected-solar     Expected solar charging (bars per day)
//   custom:hesc-costs              Charging costs: totals or tiles per period
//   custom:hesc-option-button      One option of a select as a button (the Costs period)
//   custom:hesc-style              Any card with a little extra CSS (what card-mod did for this dashboard)
//   custom:hesc-auto-batterij      Experiment window: the car at night from the home battery (what Batterijplan Pro releases next to the charge plan)
//
// Entity ids: every card takes `entities:` (EV-Control Pro's own ids); missing ones fall back to EV-Control Pro's default
// ids. EV-Control Pro's built-in dashboard fills in the ids your installation really uses.
(() => {
const boot = () => {
  if (customElements.get("hesc-solar-chart")) return;

  const DEFAULTS = {
    setup: "sensor.hesc_v4_setup",
    forecast_diag: "sensor.hesc_v4_forecast_power_diagnostic",
    pv_diag: "sensor.hesc_v4_pv_power_diagnostic",
    ev_diag: "sensor.hesc_v4_charging_power_diagnostic",
    p_start: "number.hesc_v4_charger1_forecast_power_to_start",
    p_hold: "number.hesc_v4_charger1_forecast_power_to_hold",
    prices: "sensor.hesc_v4_prices",
    plan: "sensor.hesc_v4_ev1_charge_plan",
    price_forecast: "sensor.hesc_v4_price_forecast",
    cheap_on: "switch.hesc_v4_charge_plan_take_cheap_chances",
    cheap_price: "number.hesc_v4_charge_plan_opportunity_price",
    ev_full: "number.hesc_v4_ev1_ev_full_at_battery_level",
    ev_kwh: "number.hesc_v4_ev1_ev_usable_battery_capacity",
    plan_kw: "number.hesc_v4_ev1_charge_plan_grid_charging_power",
    costs: "sensor.hesc_v4_ev1_charging_costs",
    costs_all_in: "switch.hesc_v4_costs_price_is_all_in",
    costs_markup: "number.hesc_v4_costs_mark_up_per_kwh_energy_tax_supplier",
    costs_vat: "number.hesc_v4_costs_vat",
    feed_in: "number.hesc_v4_feed_in_compensation",
    costs_period: "select.hesc_v4_charging_costs_period",
    solar_series: "sensor.hesc_v4_solar_series",
    ems_laadplan: "sensor.hesc_ems_laadplan",
    auto_exp: "switch.hesc_v4_experiment_auto_thuisbatterij",
    shadow: "switch.hesc_v4_shadow_mode",
  };

  // Texts in the user's language (Home Assistant profile). English is the key; a missing text stays English.
  const TEXTS = {
    nl: {
      "Now": "Nu", "Solar": "Zon", "Forecast": "Verwachting", "EV": "Auto", "PV actual": "Zonnestroom", "EV charging": "Auto laadt",
      "Start threshold": "Startdrempel", "Keep-charging threshold": "Doorlaaddrempel",
      "EV can start on solar": "Auto kan starten op zon", "Enough to keep charging, not to start": "Genoeg om door te laden, niet om te starten",
      "Not enough sun": "Niet genoeg zon", "Used for control (bar)": "Gebruikt voor de regeling (balk)", "Normal forecast": "Normale verwachting",
      "Price": "Prijs", "Expected price": "Verwachte prijs", "Sun: start": "Zon: starten", "Sun: keep charging": "Zon: doorladen",
      "Grid plan": "Netplan", "Cheap chance": "Goedkope kans",
      "No prices yet. Choose your price source on EV-Control Pro's Settings page.": "Nog geen prijzen. Kies je prijsbron op de pagina Instellingen van EV-Control Pro.",
      "can start": "kan starten", "keeps charging": "laadt door", "kW forecast": "kW verwacht",
      "h solar charging": "u laden op zon", "no solar charging expected": "geen laden op zon verwacht",
      "Expected solar charging": "Verwacht laden op zon", "Today": "Vandaag", "Tomorrow": "Morgen",
      "not charged": "niet geladen", "no data yet": "nog geen gegevens",
      "No data yet. EV-Control Pro starts counting as soon as the EV charges.": "Nog geen gegevens. EV-Control Pro begint te tellen zodra de auto laadt.",
      "Week": "Week", "this month": "deze maand", "last 12 weeks": "laatste 12 weken", "last 12 months": "laatste 12 maanden",
      "last 4 quarters": "laatste 4 kwartalen", "this year": "dit jaar", "Totals": "Totalen", "counting since": "geteld sinds",
      "Charged": "Geladen", "Charged outside the plan": "Geladen buiten plan", "not in the totals above": "niet in de totalen hierboven", "From sun": "Van de zon", "From grid": "Van het net", "Grid cost": "Kosten net",
      "Solar value (feed-in)": "Waarde zon (teruglevering)", "Average": "Gemiddeld",
      "price as given by the price source (all-in)": "prijs zoals de prijsbron hem geeft (all-in)", "mark-up": "opslag", "VAT": "btw",
      "Grid": "Net", "sun": "zon",
      "kWh from the grid without a known price (counted without energy price)": "kWh van het net zonder bekende prijs (geteld zonder energieprijs)",
      "Days": "Dagen", "Weeks": "Weken", "Months": "Maanden", "Quarters": "Kwartalen", "Year": "Jaar",
      "Costs": "Kosten", "Bar: green = sun, grey = grid.": "Balk: groen = zon, grijs = net.",
      "▲ more expensive than the period before · ▼ cheaper · = about the same. Bar: kWh compared with the biggest period shown.": "▲ duurder dan de periode ervoor · ▼ goedkoper · = ongeveer gelijk. Balk: kWh vergeleken met de grootste getoonde periode.",
      "Export to spreadsheet (CSV)": "Exporteren naar spreadsheet (CSV)", "One line per day, the last 100 days. Downloaded to this device.": "Eén regel per dag, de laatste 100 dagen. Wordt gedownload naar dit apparaat.",
      "Downloaded:": "Gedownload:", "Date": "Datum", "Sun kWh": "Zon kWh", "Grid kWh": "Net kWh", "Sun value": "Waarde zon",
      "Outside the plan kWh": "Buiten plan kWh", "Outside the plan cost": "Buiten plan kosten",
      "Period": "Periode", "lines": "regels", "feed-in price of the contract": "terugleverprijs van het contract", "Exports what you see above:": "Exporteert wat hierboven staat:",
      "Downloaded to this device.": "Wordt gedownload naar dit apparaat.", "One line per day of this month": "Eén regel per dag van deze maand",
      "One line per week, the last 12 weeks": "Eén regel per week, de laatste 12 weken", "One line per month, the last 12 months": "Eén regel per maand, de laatste 12 maanden",
      "One line per quarter, the last 4 quarters": "Eén regel per kwartaal, de laatste 4 kwartalen", "One line per year": "Eén regel per jaar",
      "EV-Control Pro is not ready": "EV-Control Pro is nog niet klaar",
      "This dashboard comes from the EV-Control Pro integration. Install EV-Control Pro (HACS → EV-Control Pro), add it under *Settings → Devices & services*, restart Home Assistant and open this page again.":
        "Dit dashboard komt uit de integratie EV-Control Pro. Installeer EV-Control Pro (HACS → EV-Control Pro), voeg het toe bij *Instellingen → Apparaten & diensten*, herstart Home Assistant en open deze pagina opnieuw.",
    },
  };
  TEXTS.de = {
    "Now": "Jetzt", "Solar": "Sonne", "Forecast": "Prognose", "EV": "Auto", "PV actual": "Solarleistung", "EV charging": "Auto lädt",
    "Start threshold": "Startschwelle", "Keep-charging threshold": "Weiterladeschwelle",
    "EV can start on solar": "Auto kann mit Sonne starten", "Enough to keep charging, not to start": "Genug zum Weiterladen, nicht zum Starten",
    "Not enough sun": "Nicht genug Sonne", "Used for control (bar)": "Für die Regelung verwendet (Balken)", "Normal forecast": "Normale Prognose",
    "Price": "Preis", "Expected price": "Erwarteter Preis", "Sun: start": "Sonne: starten", "Sun: keep charging": "Sonne: weiterladen",
    "Grid plan": "Netzplan", "Cheap chance": "Günstige Gelegenheit",
    "No prices yet. Choose your price source on EV-Control Pro's Settings page.": "Noch keine Preise. Wähle deine Preisquelle auf der Seite Einstellungen von EV-Control Pro.",
    "can start": "kann starten", "keeps charging": "lädt weiter", "kW forecast": "kW Prognose",
    "h solar charging": "h Solarladen", "no solar charging expected": "kein Solarladen erwartet",
    "Expected solar charging": "Erwartetes Solarladen", "Today": "Heute", "Tomorrow": "Morgen",
    "not charged": "nicht geladen", "no data yet": "noch keine Daten",
    "No data yet. EV-Control Pro starts counting as soon as the EV charges.": "Noch keine Daten. EV-Control Pro beginnt zu zählen, sobald das Auto lädt.",
    "Week": "Woche", "this month": "dieser Monat", "last 12 weeks": "letzte 12 Wochen", "last 12 months": "letzte 12 Monate",
    "last 4 quarters": "letzte 4 Quartale", "this year": "dieses Jahr", "Totals": "Summen", "counting since": "gezählt seit",
    "Charged": "Geladen", "Charged outside the plan": "Außerhalb des Plans geladen", "not in the totals above": "nicht in den Summen oben", "From sun": "Von der Sonne", "From grid": "Aus dem Netz", "Grid cost": "Kosten Netz",
    "Solar value (feed-in)": "Wert Sonne (Einspeisung)", "Average": "Durchschnitt",
    "price as given by the price source (all-in)": "Preis, wie ihn die Preisquelle liefert (Endpreis)", "mark-up": "Aufschlag", "VAT": "MwSt.",
    "Grid": "Netz", "sun": "Sonne",
    "kWh from the grid without a known price (counted without energy price)": "kWh aus dem Netz ohne bekannten Preis (ohne Strompreis gezählt)",
    "Days": "Tage", "Weeks": "Wochen", "Months": "Monate", "Quarters": "Quartale", "Year": "Jahr",
    "Costs": "Kosten", "Bar: green = sun, grey = grid.": "Balken: grün = Sonne, grau = Netz.",
    "▲ more expensive than the period before · ▼ cheaper · = about the same. Bar: kWh compared with the biggest period shown.": "▲ teurer als der Zeitraum davor · ▼ günstiger · = etwa gleich. Balken: kWh im Vergleich zum größten gezeigten Zeitraum.",
    "Export to spreadsheet (CSV)": "In Tabelle exportieren (CSV)", "One line per day, the last 100 days. Downloaded to this device.": "Eine Zeile pro Tag, die letzten 100 Tage. Wird auf dieses Gerät heruntergeladen.",
    "Downloaded:": "Heruntergeladen:", "Date": "Datum", "Sun kWh": "Sonne kWh", "Grid kWh": "Netz kWh", "Sun value": "Wert Sonne",
    "Outside the plan kWh": "Außerhalb des Plans kWh", "Outside the plan cost": "Außerhalb des Plans Kosten",
    "Period": "Zeitraum", "lines": "Zeilen", "feed-in price of the contract": "Einspeisepreis des Vertrags", "Exports what you see above:": "Exportiert, was oben steht:",
    "Downloaded to this device.": "Wird auf dieses Gerät heruntergeladen.", "One line per day of this month": "Eine Zeile pro Tag dieses Monats",
    "One line per week, the last 12 weeks": "Eine Zeile pro Woche, die letzten 12 Wochen", "One line per month, the last 12 months": "Eine Zeile pro Monat, die letzten 12 Monate",
    "One line per quarter, the last 4 quarters": "Eine Zeile pro Quartal, die letzten 4 Quartale", "One line per year": "Eine Zeile pro Jahr",
    "EV-Control Pro is not ready": "EV-Control Pro ist noch nicht bereit",
    "This dashboard comes from the EV-Control Pro integration. Install EV-Control Pro (HACS → EV-Control Pro), add it under *Settings → Devices & services*, restart Home Assistant and open this page again.":
      "Dieses Dashboard kommt aus der Integration EV-Control Pro. Installiere EV-Control Pro (HACS → EV-Control Pro), füge es unter *Einstellungen → Geräte & Dienste* hinzu, starte Home Assistant neu und öffne diese Seite erneut.",
  };
  // 17-12-2026: texts of the experiment window "Auto uit thuisbatterij" (card hesc-auto-batterij)
  Object.assign(TEXTS.nl, {
    "Tonight the car charges {kwh} kWh from the home battery ({van}-{tot}, up to {kw} kW), the rest from the grid.": "Vannacht laadt de auto {kwh} kWh uit de thuisbatterij ({van}-{tot}, tot {kw} kW), de rest van het net.",
    "That pays off because grid power is then more expensive than {prijs} ct.": "Dat loont omdat stroom van het net dan duurder is dan {prijs} ct.",
    "All quarters": "Alle kwartieren", "Status: on - Batterijplan Pro controls the home battery(ies).": "Status: aan - Batterijplan Pro stuurt de thuisbatterij(en) aan.",
    "Tonight not from the home battery: {reden}. The car charges from the grid.": "Vannacht niet uit de thuisbatterij: {reden}. De auto laadt van het net.",
    "Status: shadow mode - Batterijplan Pro calculates along, but does not steer the home battery yet.": "Status: schaduwmodus - Batterijplan Pro rekent mee, maar stuurt de thuisbatterij nog niet aan.",
    "Status: shadow mode - EV-Control Pro does not steer the charger yet, this is only a calculation.": "Status: schaduwmodus - EV-Control Pro stuurt de lader nog niet aan, dit is alleen een berekening.",
    "Status: the experiment is off - the car charges as always.": "Status: het experiment staat uit - de auto laadt zoals altijd.",
    "the experiment is off": "het experiment staat uit",
    "Batterijplan Pro is not found": "Batterijplan Pro is niet gevonden",
    "Batterijplan Pro shares no value yet": "Batterijplan Pro deelt nog geen waarde",
    "the value of Batterijplan Pro is not current": "de waarde van Batterijplan Pro is niet actueel",
    "the value of Batterijplan Pro is not healthy": "de waarde van Batterijplan Pro is niet gezond",
    "the value of Batterijplan Pro is older than 30 minutes": "de waarde van Batterijplan Pro is ouder dan 30 minuten",
    "too little is left, the house goes first": "er blijft te weinig over, het huis gaat voor",
    "it is not worthwhile, keeping it is better": "het is niet voordelig, bewaren is beter",
    "there is no solar forecast yet": "er is nog geen zonverwachting",
    "tomorrow's sun is too low to fill it again": "de zon van morgen is te laag om hem weer te vullen",
    "selling later earns more than the car saves": "later verkopen levert meer op dan de auto bespaart",
    "Batterijplan Pro is waiting for the prices of the night": "Batterijplan Pro wacht op de prijzen van de nacht",
    "the electricity price is not filled in completely": "de stroomprijs is niet volledig ingevuld",
    "it does not fit in the charge plan": "het past niet in het laadplan",
    "the reason is not known": "de reden is niet bekend",
    "Car from home battery": "Auto uit thuisbatterij", "experiment": "experiment",
    "No data yet. Batterijplan Pro must be installed and “Connect to EMS” must be on in the settings of EV-Control Pro.":
      "Nog geen gegevens. Batterijplan Pro moet geïnstalleerd zijn en “Aansluiten op EMS” moet aan staan in de instellingen van EV-Control Pro.",
    "Free for the car": "Vrij voor de auto", "Time": "Tijd", "Highest power": "Hoogste vermogen", "Worthwhile above": "Voordelig boven",
    "Quality": "Kwaliteit", "Health": "Gezondheid", "Age": "Leeftijd", "min": "min",
    "current": "actueel", "not current": "niet actueel", "healthy": "gezond", "blocked": "geblokkeerd", "failed": "mislukt",
    "Reason": "Reden", "Per quarter (Batterijplan Pro)": "Per kwartier (Batterijplan Pro)", "Charge plan of EV-Control Pro": "Laadplan van EV-Control Pro",
    "Source": "Bron", "grid": "net", "home battery": "thuisbatterij", "From the home battery": "Uit de thuisbatterij", "From the grid": "Uit het net",
    "In use": "In gebruik", "Not used": "Niet gebruikt", "No charging quarters in the plan.": "Geen laadkwartieren in het plan.",
    "Something is free.": "Er is iets vrij.", "Too little left: the house goes first.": "Te weinig over: het huis gaat voor.",
    "Not worthwhile: keeping it is better.": "Niet voordelig: bewaren is beter.", "No solar forecast: Pro releases nothing.": "Geen zonverwachting: Pro geeft niets vrij.",
    "Selling later earns at least 2 cents per kWh more than the car saves.": "Later verkopen levert minstens 2 cent per kWh meer op dan de auto bespaart.",
    "Pro is waiting for the prices of the night.": "Pro wacht op de prijzen van de nacht.",
    "The electricity price is not filled in completely (tax, mark-up or VAT): Pro releases nothing.": "De stroomprijs is niet volledig ingevuld (belasting, opslag of btw): Pro geeft niets vrij.",
    "The experiment is off: the plan is all grid, as before.": "Het experiment staat uit: het plan is overal net, zoals voorheen.",
    "Batterijplan Pro is not found.": "Batterijplan Pro is niet gevonden.", "Batterijplan Pro shares no value yet.": "Batterijplan Pro deelt nog geen waarde.",
    "The value of Batterijplan Pro is not current.": "De waarde van Batterijplan Pro is niet actueel.",
    "The health of the value of Batterijplan Pro is not ok.": "De gezondheid van de waarde van Batterijplan Pro is niet in orde.",
    "The value of Batterijplan Pro is older than 30 minutes.": "De waarde van Batterijplan Pro is ouder dan 30 minuten.",
  });
  Object.assign(TEXTS.de, {
    "Tonight the car charges {kwh} kWh from the home battery ({van}-{tot}, up to {kw} kW), the rest from the grid.": "Heute Nacht lädt das Auto {kwh} kWh aus dem Heimspeicher ({van}-{tot}, bis {kw} kW), den Rest aus dem Netz.",
    "That pays off because grid power is then more expensive than {prijs} ct.": "Das lohnt sich, weil Netzstrom dann teurer ist als {prijs} ct.",
    "All quarters": "Alle Viertelstunden", "Status: on - Batterijplan Pro controls the home battery(ies).": "Status: an - Batterijplan Pro steuert den Heimspeicher bzw. die Heimspeicher an.",
    "Tonight not from the home battery: {reden}. The car charges from the grid.": "Heute Nacht nicht aus dem Heimspeicher: {reden}. Das Auto lädt aus dem Netz.",
    "Status: shadow mode - Batterijplan Pro calculates along, but does not steer the home battery yet.": "Status: Schattenmodus - Batterijplan Pro rechnet mit, steuert den Heimspeicher aber noch nicht.",
    "Status: shadow mode - EV-Control Pro does not steer the charger yet, this is only a calculation.": "Status: Schattenmodus - EV-Control Pro steuert die Ladestation noch nicht, das ist nur eine Berechnung.",
    "Status: the experiment is off - the car charges as always.": "Status: Das Experiment ist aus - das Auto lädt wie immer.",
    "the experiment is off": "das Experiment ist aus",
    "Batterijplan Pro is not found": "Batterijplan Pro wurde nicht gefunden",
    "Batterijplan Pro shares no value yet": "Batterijplan Pro teilt noch keinen Wert",
    "the value of Batterijplan Pro is not current": "der Wert von Batterijplan Pro ist nicht aktuell",
    "the value of Batterijplan Pro is not healthy": "der Wert von Batterijplan Pro ist nicht gesund",
    "the value of Batterijplan Pro is older than 30 minutes": "der Wert von Batterijplan Pro ist älter als 30 Minuten",
    "too little is left, the house goes first": "es bleibt zu wenig übrig, das Haus hat Vorrang",
    "it is not worthwhile, keeping it is better": "es lohnt sich nicht, Behalten ist besser",
    "there is no solar forecast yet": "es gibt noch keine Solarprognose",
    "tomorrow's sun is too low to fill it again": "die Sonne von morgen reicht nicht, um ihn wieder zu füllen",
    "selling later earns more than the car saves": "späteres Verkaufen bringt mehr, als das Auto spart",
    "Batterijplan Pro is waiting for the prices of the night": "Batterijplan Pro wartet auf die Preise der Nacht",
    "the electricity price is not filled in completely": "der Strompreis ist nicht vollständig ausgefüllt",
    "it does not fit in the charge plan": "es passt nicht in den Ladeplan",
    "the reason is not known": "der Grund ist nicht bekannt",
    "Car from home battery": "Auto aus Heimspeicher", "experiment": "Experiment",
    "No data yet. Batterijplan Pro must be installed and “Connect to EMS” must be on in the settings of EV-Control Pro.":
      "Noch keine Daten. Batterijplan Pro muss installiert sein und „Mit EMS verbinden“ muss in den Einstellungen von EV-Control Pro an sein.",
    "Free for the car": "Frei für das Auto", "Time": "Zeit", "Highest power": "Höchste Leistung", "Worthwhile above": "Lohnt sich ab",
    "Quality": "Qualität", "Health": "Zustand", "Age": "Alter", "min": "Min.",
    "current": "aktuell", "not current": "nicht aktuell", "healthy": "gesund", "blocked": "blockiert", "failed": "fehlgeschlagen",
    "Reason": "Grund", "Per quarter (Batterijplan Pro)": "Pro Viertelstunde (Batterijplan Pro)", "Charge plan of EV-Control Pro": "Ladeplan von EV-Control Pro",
    "Source": "Quelle", "grid": "Netz", "home battery": "Heimspeicher", "From the home battery": "Aus dem Heimspeicher", "From the grid": "Aus dem Netz",
    "In use": "In Gebrauch", "Not used": "Nicht verwendet", "No charging quarters in the plan.": "Keine Ladeviertelstunden im Plan.",
    "Something is free.": "Es ist etwas frei.", "Too little left: the house goes first.": "Zu wenig übrig: das Haus geht vor.",
    "Not worthwhile: keeping it is better.": "Lohnt sich nicht: Behalten ist besser.", "No solar forecast: Pro releases nothing.": "Keine Solarprognose: Pro gibt nichts frei.",
    "Selling later earns at least 2 cents per kWh more than the car saves.": "Späteres Verkaufen bringt mindestens 2 Cent pro kWh mehr, als das Auto spart.",
    "Pro is waiting for the prices of the night.": "Pro wartet auf die Preise der Nacht.",
    "The electricity price is not filled in completely (tax, mark-up or VAT): Pro releases nothing.": "Der Strompreis ist nicht vollständig angegeben (Steuer, Aufschlag oder MwSt.): Pro gibt nichts frei.",
    "The experiment is off: the plan is all grid, as before.": "Das Experiment ist aus: Der Plan ist überall Netz, wie bisher.",
    "Batterijplan Pro is not found.": "Batterijplan Pro wurde nicht gefunden.", "Batterijplan Pro shares no value yet.": "Batterijplan Pro teilt noch keinen Wert.",
    "The value of Batterijplan Pro is not current.": "Der Wert von Batterijplan Pro ist nicht aktuell.",
    "The health of the value of Batterijplan Pro is not ok.": "Der Zustand des Werts von Batterijplan Pro ist nicht in Ordnung.",
    "The value of Batterijplan Pro is older than 30 minutes.": "Der Wert von Batterijplan Pro ist älter als 30 Minuten.",
  });
  const WEEKDAYS = { en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], nl: ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"], de: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] };
  const MONTH_NAMES = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    nl: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
    de: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] };
  let LANG = "en";
  const lc = (t) => (LANG === "de" ? t : t.toLowerCase()); // German nouns keep their capital (Sonne, Netz, Preis)
  const langOf = (hass) => String((hass && ((hass.locale && hass.locale.language) || hass.language)) || "en").split("-")[0].toLowerCase();
  const tr = (s) => (TEXTS[LANG] && TEXTS[LANG][s]) || s;
  const weekdays = () => WEEKDAYS[LANG] || WEEKDAYS.en;
  const monthNames = () => MONTH_NAMES[LANG] || MONTH_NAMES.en;
  const dayShort = (d) => weekdays()[(d.getDay() + 6) % 7];

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  // 18-12-2026: "charging on sun" has one green everywhere: the house green of Batterijplan Pro (--bp-groen)
  const SUN_GREEN = "var(--bp-groen,#66bb6a)";
  const hm = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
  const fmtW = (v) => (Number.isFinite(v) ? Math.round(v).toLocaleString(LANG) + " W" : "—");
  const forecastKey = (setup) =>
    ({ estimate: "pv_estimate", estimate10: "pv_estimate10", estimate90: "pv_estimate90" })[
      String(((setup || {}).attributes || {}).hesc_forecast_attribute || "").trim()] || "pv_estimate10";

  // ---------------------------------------------------------------------------------------------
  // Base card: ha-card, an optional title with a house-style icon, re-render on relevant changes.
  class HescBase extends HTMLElement {
    setConfig(config) {
      this._config = Object.assign({}, config || {});
      this._ids = Object.assign({}, DEFAULTS, this._config.entities || {});
      this._last = null;
      if (this._hass) this._render(true);
    }
    set hass(raw) {
      const hass = window.hescHass ? window.hescHass(raw) : raw;  // EV-Control Pro's own entities under another id (hesc-ids.js)
      this._hass = hass;
      LANG = langOf(hass);
      const key = LANG + "|" + this._watch().map((id) => (hass.states[id] || {}).last_updated || "").join("|");
      if (key !== this._last) { this._last = key; this._render(false); }
    }
    get hass() { return this._hass; }
    id(name) { return this._ids[name]; }
    st(name) { return this._hass && this._hass.states[this.id(name)]; }
    num(name, fallback) { const v = Number((this.st(name) || {}).state); return Number.isFinite(v) ? v : fallback; }
    source(attr) {
      // a source the dashboard names (EV-Control Pro fills in the one chosen in its setup), else the setup sensor
      const key = { hesc_solar_today_sensor: "solar_today", hesc_solar_tomorrow_sensor: "solar_tomorrow" }[attr];
      const named = key && (this._config.entities || {})[key];
      return named || String(((this.st("setup") || {}).attributes || {})[attr] || "").trim();
    }
    _watch() { return []; }
    getCardSize() { return 3; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    _shell(extraCss) {
      if (this._card) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const title = this._config.title;
      const icon = this._config.icon;
      this.shadowRoot.innerHTML =
        "<style>:host{display:block;height:100%}ha-card{height:100%;box-sizing:border-box;overflow:hidden}" +
        ".hdr{display:flex;flex-direction:column;gap:10px;padding:16px 16px 0}" +
        ".title{font-size:20px;font-weight:700;line-height:normal;color:var(--primary-text-color);display:flex;align-items:center;gap:8px}" +
        ".title ha-icon{--mdc-icon-size:24px}" +
        ".chips{display:flex;gap:16px;flex-wrap:wrap;justify-content:space-between}.chips:empty{display:none}" +
        ".chip{display:flex;flex-direction:column;align-items:flex-start}" +
        ".chip .v{font-size:24px;font-weight:400;line-height:1.2}.chip .u{font-size:15px;margin-left:2px;opacity:.9}" +
        ".chip .n{font-size:12px;color:var(--secondary-text-color)}" +
        ".body{position:relative}.tip{position:absolute;pointer-events:none;z-index:2;display:none}" +
        (extraCss || "") + "</style><ha-card>" +
        (title ? '<div class="hdr"><div class="title">' + (icon ? '<ha-icon icon="' + esc(icon) + '"></ha-icon>' : "") +
          '<span class="txt">' + esc(title) + '</span></div><div class="chips"></div></div>' : "") +
        '<div class="body"></div></ha-card>';
      this._card = this.shadowRoot.querySelector("ha-card");
      this._body = this.shadowRoot.querySelector(".body");
      this._chips = this.shadowRoot.querySelector(".chips");
    }
    _setChips(list) {
      if (!this._chips) return;
      this._chips.innerHTML = list.map((c) =>
        '<div class="chip"><span class="v" style="color:' + c.color + '">' + esc(String(c.value).replace(/ W$/, "")) +
        (/ W$/.test(String(c.value)) ? '<span class="u">W</span>' : "") + "</span>" +
        (c.name ? '<span class="n">' + esc(c.name) + "</span>" : "") + "</div>").join("");
    }
  }

  // ---------------------------------------------------------------------------------------------
  // A small SVG chart: time on x, areas / lines / columns, "Now" line, gridlines, tooltip.
  const monotonePath = (pts) => {
    // monotone cubic through the points (no overshoot), like a "smooth" line
    const n = pts.length;
    if (n < 2) return n ? "M" + pts[0][0] + "," + pts[0][1] : "";
    const dx = [], dy = [], m = [];
    for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); dy.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1)); }
    m.push(dy[0]);
    for (let i = 1; i < n - 1; i++) m.push(dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2);
    m.push(dy[n - 2]);
    for (let i = 0; i < n - 1; i++) {
      if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / dy[i], b = m[i + 1] / dy[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
    }
    let d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += "C" + (pts[i][0] + h).toFixed(1) + "," + (pts[i][1] + m[i] * h).toFixed(1) + " " +
        (pts[i + 1][0] - h).toFixed(1) + "," + (pts[i + 1][1] - m[i + 1] * h).toFixed(1) + " " +
        pts[i + 1][0].toFixed(1) + "," + pts[i + 1][1].toFixed(1);
    }
    return d;
  };
  const segments = (points) => {
    // split [[t, v|null], ...] into runs without nulls
    const out = []; let cur = [];
    points.forEach((p) => { if (p[1] === null || !Number.isFinite(p[1])) { if (cur.length) out.push(cur); cur = []; } else cur.push(p); });
    if (cur.length) out.push(cur);
    return out;
  };
  const niceStep = (span, target) => {
    const raw = span / Math.max(target, 1), p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  };

  function drawChart(opt) {
    // opt: {width, height, x0, x1, series, yMin, yMax, yTitle, nowLine, hourStep, rotateLabels, zeroLine, patterns}
    const W = Math.max(opt.width, 200), H = opt.height;
    const L = 46, R = 10, T = 10, B = opt.rotateLabels ? 46 : 24;
    const iw = W - L - R, ih = H - T - B;
    let lo = Infinity, hi = -Infinity;
    opt.series.forEach((s) => s.points.forEach((p) => { if (p[1] !== null && Number.isFinite(p[1])) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } }));
    if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
    if (opt.yMin !== undefined) lo = Math.min(opt.yMin, lo);
    if (opt.yMinFixed !== undefined) lo = opt.yMinFixed;
    if (hi <= lo) hi = lo + 1;
    const step = niceStep(hi - lo, 6);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const X = (t) => L + (t - opt.x0) / (opt.x1 - opt.x0) * iw;
    const Y = (v) => T + (hi - v) / (hi - lo) * ih;
    let g = "";
    // horizontal grid + y labels
    for (let v = lo; v <= hi + step / 2; v += step) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--divider-color)" stroke-dasharray="2,2"/>';
      g += '<text x="' + (L - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--secondary-text-color)">' + Math.round(v).toLocaleString(LANG) + "</text>";
    }
    if (opt.yTitle) g += '<text transform="translate(10,' + (T + ih / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="var(--secondary-text-color)">' + esc(opt.yTitle) + "</text>";
    // vertical grid + x labels
    const hs = (opt.hourStep || 2) * 3600000;
    const first = new Date(opt.x0); first.setMinutes(0, 0, 0);
    for (let t = first.getTime(); t <= opt.x1; t += 3600000) {
      const d = new Date(t);
      if (t < opt.x0 || (d.getHours() % (hs / 3600000)) !== 0) continue;
      const x = X(t).toFixed(1);
      g += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (T + ih) + '" stroke="var(--divider-color)" stroke-dasharray="2,2"/>';
      if (!opt.rotateLabels && (X(t) > W - 16 || X(t) < 16)) continue;  // a label that would be cut off
      g += opt.rotateLabels
        ? '<text transform="translate(' + x + "," + (T + ih + 12) + ') rotate(-45)" text-anchor="end" font-size="10" fill="var(--secondary-text-color)">' + hm(d) + "</text>"
        : '<text x="' + x + '" y="' + (T + ih + 15) + '" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">' + hm(d) + "</text>";
    }
    let defs = "";
    (opt.patterns || []).forEach((p) => {
      defs += '<pattern id="' + p.id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<rect width="6" height="6" fill="' + p.color + '" fill-opacity="0.25"/><line x1="0" y1="0" x2="0" y2="6" stroke="' + p.color + '" stroke-width="3"/></pattern>';
    });
    (opt.gradients || []).forEach((gr) => { // an area that fades away from its line (as the charge columns of the overview)
      defs += '<linearGradient id="' + gr.id + '" x1="0" y1="' + (gr.up ? 1 : 0) + '" x2="0" y2="' + (gr.up ? 0 : 1) + '"><stop offset="0" stop-color="' + gr.color +
        '" stop-opacity="' + (gr.from === undefined ? 0.55 : gr.from) + '"/><stop offset="1" stop-color="' + gr.color + '" stop-opacity="0"/></linearGradient>';
    });
    const base = Y(Math.max(lo, Math.min(hi, 0)));
    let body = "";
    opt.series.forEach((s) => {
      if (s.type === "column") {
        const w = s.slotMs ? (X(opt.x0 + s.slotMs) - X(opt.x0)) * (s.widthPct || 0.9) : 4;
        s.points.forEach((p) => {
          if (p[1] === null || !Number.isFinite(p[1])) return;
          const x = X(p[0] + (s.slotMs || 0) / 2) - w / 2, y = Y(p[1]);
          body += '<rect x="' + x.toFixed(1) + '" y="' + Math.min(y, base).toFixed(1) + '" width="' + Math.max(w, 1).toFixed(1) + '" height="' + Math.abs(base - y).toFixed(1) +
            '" rx="2" fill="' + (p[2] || s.color) + '"/>';
        });
        return;
      }
      segments(s.points).forEach((seg) => {
        const pts = seg.map((p) => [X(p[0]), Y(p[1])]);
        const line = s.smooth === false ? "M" + pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") : monotonePath(pts);
        if (s.type === "area") {
          const area = line + "L" + pts[pts.length - 1][0].toFixed(1) + "," + base.toFixed(1) + "L" + pts[0][0].toFixed(1) + "," + base.toFixed(1) + "Z";
          body += '<path d="' + area + '" fill="' + (s.fill || s.color) + '" fill-opacity="' + (s.fill ? 1 : (s.opacity === undefined ? 0.4 : s.opacity)) + '" stroke="none"/>';
        }
        if (s.stroke !== 0) {
          body += '<path d="' + line + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.stroke || 2) + '"' +
            (s.dash ? ' stroke-dasharray="' + s.dash + "," + s.dash + '"' : "") + "/>";
        }
      });
    });
    if (opt.zeroLine && lo < 0 && hi > 0) body += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + base.toFixed(1) + '" y2="' + base.toFixed(1) + '" stroke="var(--secondary-text-color)"/>';
    if (opt.nowLine) {
      const n = Date.now();
      if (n >= opt.x0 && n <= opt.x1) {
        const x = X(n).toFixed(1);
        body += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (T + ih) + '" stroke="#009ac7" stroke-width="1.5"/>' +
          '<rect x="' + (X(n) - 15).toFixed(1) + '" y="' + T + '" width="30" height="14" rx="2" fill="#009ac7"/>' +
          '<text x="' + x + '" y="' + (T + 10.5) + '" text-anchor="middle" font-size="10" fill="#fff">' + tr("Now") + "</text>";
      }
    }
    const svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" style="display:block;font-family:inherit">' +
      (defs ? "<defs>" + defs + "</defs>" : "") + g + body +
      '<line class="cross" x1="0" x2="0" y1="' + T + '" y2="' + (T + ih) + '" stroke="var(--secondary-text-color)" stroke-dasharray="3,3" visibility="hidden"/></svg>';
    return { svg, X, Y, L, R, T, iw, ih, toTime: (px) => opt.x0 + (px - L) / iw * (opt.x1 - opt.x0) };
  }

  const TIP_STYLE = "padding:8px 10px;font-size:10px;width:max-content;max-width:260px;box-sizing:border-box;" +
    "background:color-mix(in srgb,var(--ha-card-background,var(--card-background-color)) 85%,transparent);" +
    "border-radius:6px;border:1px solid var(--divider-color);color:var(--primary-text-color);font-weight:600;";
  const tipRow = (name, value, colour) =>
    '<div style="display:flex;align-items:center;gap:6px;margin:2px 0;">' +
    '<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + colour + ';flex-shrink:0;"></span>' +
    '<span style="color:var(--secondary-text-color);min-width:88px;font-weight:700;">' + esc(name) + "</span>" +
    '<span style="font-weight:700;margin-left:auto;">' + esc(value) + "</span></div>";

  // A chart card: draws on resize and on new data; tooltip from tipAt(t).
  class HescChart extends HescBase {
    connectedCallback() {
      if (!this._ro && window.ResizeObserver) {
        this._ro = new ResizeObserver(() => this._resized());
        if (this._body) this._ro.observe(this._body);
      }
      if (!this._tick) this._tick = setInterval(() => this._draw(), 60000);
    }
    disconnectedCallback() { if (this._ro) { this._ro.disconnect(); this._ro = null; } clearInterval(this._tick); this._tick = null; }
    _render() {
      if (!this._card) {
        this._shell();
        this._body.innerHTML = '<div class="plot"></div><div class="tip"></div>' + (this._legendHtml ? this._legendHtml() : "");
        if (window.ResizeObserver && !this._ro) { this._ro = new ResizeObserver(() => this._resized()); this._ro.observe(this._body); }
        const plot = this._body.querySelector(".plot"), tip = this._body.querySelector(".tip");
        plot.addEventListener("mousemove", (ev) => this._hover(ev, plot, tip));
        plot.addEventListener("mouseleave", () => { tip.style.display = "none"; const c = plot.querySelector(".cross"); if (c) c.setAttribute("visibility", "hidden"); });
      }
      this._update();
    }
    _hover(ev, plot, tip) {
      if (!this._geo) return;
      const rect = plot.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      if (px < this._geo.L || px > this._geo.L + this._geo.iw) { tip.style.display = "none"; return; }
      const html = this._tipAt(this._geo.toTime(px));
      const cross = plot.querySelector(".cross");
      if (cross) { cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible"); }
      if (!html) { tip.style.display = "none"; return; }
      tip.innerHTML = '<div style="' + TIP_STYLE + '">' + html + "</div>";
      tip.style.display = "block";
      const tw = tip.offsetWidth;
      tip.style.left = (px + 12 + tw > rect.width ? px - tw - 12 : px + 12) + "px";
      tip.style.top = Math.max(0, ev.clientY - rect.top - 20) + "px";
    }
    _resized() {
      const w = this._body ? this._body.clientWidth : 0;
      if (w && w !== this._width) { this._width = w; requestAnimationFrame(() => this._draw()); }
    }
    _draw() {
      if (!this._body || !this._hass) return;
      const plot = this._body.querySelector(".plot");
      const width = this._body.clientWidth || 400;
      this._width = width;
      const opt = this._chartOptions(width);
      if (!opt) {
        plot.innerHTML = this._empty ? '<div style="padding:12px 16px 16px;color:var(--secondary-text-color)">' + esc(this._empty) + "</div>" : "";
        return;
      }
      const res = drawChart(opt);
      this._geo = res;
      plot.innerHTML = res.svg;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Solar forecast vs actual · EV (last 12 hours, 5-minute averages from the history)
  class HescSolarChart extends HescChart {
    static getStubConfig() { return { title: "Solar forecast vs actual · EV", icon: "hesc:zon" }; }
    _watch() { return [this.id("pv_diag"), this.id("forecast_diag"), this.id("p_start"), this.id("solar_series")].concat(this._cars().map((c) => c.diag)); }
    // decision 07-11-2026 22:52: one charging area per car, each in the car's own colour (the second only when it exists)
    _cars() {
      const st = (this._hass || {}).states || {}, nm = (k, d) => ((st[`text.hesc_v4_${k}_car_name`] || {}).state) || d;
      // per car its own charging power (rekenchat caf95a0: sensor.hesc_v4_evN_ev_charging_power); the old v2 diagnostic as fallback
      const p1 = "sensor.hesc_v4_ev1_ev_charging_power", p2 = "sensor.hesc_v4_ev2_ev_charging_power";
      const out = [{ diag: st[p1] ? p1 : this.id("ev_diag"), col: this._evCol("ev1"), name: nm("ev1", tr("EV")), gid: this._gid + "a" }];
      if (st[p2]) out.push({ diag: p2, col: this._evCol("ev2"), name: nm("ev2", "EV 2"), gid: this._gid + "b" });
      return out;
    }
    _update() {
      const v = (n) => { const x = Number((this.st(n) || {}).state); return Number.isFinite(x) && x >= 0 && x <= 50000 ? x : NaN; };
      this._setChips([
        { value: fmtW(v("pv_diag")), name: tr("Solar"), color: "#F59E0B" },
        { value: fmtW(v("forecast_diag")), name: tr("Forecast"), color: "#8B5CF6" },
      ].concat(this._cars().map((c) => { const x = Number((this._hass.states[c.diag] || {}).state); return { value: fmtW(Number.isFinite(x) ? x : NaN), name: this._cars().length > 1 ? c.name : tr("EV"), color: c.col }; })));
      // 17-12-2026: the 5-minute means come from EV-Control Pro itself (sensor.hesc_v4_solar_series, attribute reeks): no history call at every opening.
      // Only when that sensor is not there (a mix of versions) the chart asks the history as before.
      this._ser = this._reeks();
      if (this._ser) { this._draw(); return; }
      const now = Date.now();
      if (!this._hist || now - this._fetched > 300000) this._fetch();
      else { this._appendLive(); this._draw(); }
    }
    _reeks() {
      const s = this.st("solar_series"), r = s && s.state !== "unavailable" && s.state !== "unknown" && s.attributes && s.attributes.reeks;
      return r && typeof r === "object" ? r : null;
    }
    _pts(role, id, x0, x1, sign) {
      // the points of one line: the stored 5-minute means of EV-Control Pro, and for the bucket that is still filling the value of now
      if (!this._ser) return this._buckets(id, x0, x1, sign);
      const step = 300000, now = Date.now(), list = (this._ser[role] || []).filter((p) => Array.isArray(p)), map = new Map(list.map((p) => [p[0] * 1000, p[1]]));
      const out = [];
      for (let b = Math.ceil(x0 / step) * step; b < x1; b += step) {
        let v = map.has(b) ? map.get(b) : undefined;
        if (v === undefined) {
          const live = Number(((this._hass.states[id] || {}).state));
          v = b + step > now ? (Number.isFinite(live) && live >= 0 && live <= 50000 ? live : null) : null;  // a gap stays empty
        } else if (v === null) v = 0;  // the series was there, this bucket had no value: zero, as before
        out.push([Math.min(b + step / 2, now), v === null ? null : sign * v]);
      }
      return out;
    }
    async _fetch() {
      if (this._busy) return;
      this._busy = true;
      this._fetched = Date.now();
      const end = new Date(), start = new Date(end.getTime() - 12 * 3600000);
      const ids = [this.id("forecast_diag"), this.id("pv_diag")].concat(this._cars().map((c) => c.diag));
      try {
        const h = await this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(),
          entity_ids: ids, minimal_response: true, no_attributes: true });
        this._hist = {};
        ids.forEach((id) => {
          this._hist[id] = (h[id] || []).map((p) => [((p.lu !== undefined ? p.lu : p.lc) || 0) * 1000, Number(p.s)]);
        });
      } catch (e) { this._hist = this._hist || {}; }
      this._busy = false;
      this._appendLive();
      this._draw();
    }
    _appendLive() {
      if (!this._hist) return;
      [this.id("forecast_diag"), this.id("pv_diag")].concat(this._cars().map((c) => c.diag)).forEach((id) => {
        const s = this._hass.states[id];
        if (!s) return;
        const list = this._hist[id] || (this._hist[id] = []);
        const t = new Date(s.last_updated).getTime(), last = list[list.length - 1];
        if (!last || t > last[0]) list.push([t, Number(s.state)]);
      });
    }
    _buckets(id, x0, x1, sign) {
      // 5-minute time-weighted averages of the step line; outside 0..50000 W counts as no value
      const raw = (this._hist || {})[id] || [];
      const out = [], step = 300000, now = Date.now();
      for (let b = x0; b < x1; b += step) {
        let sum = 0, dur = 0;
        for (let i = 0; i < raw.length; i++) {
          const a = raw[i][0], e = i + 1 < raw.length ? raw[i + 1][0] : now, v = raw[i][1];
          const s = Math.max(a, b), f = Math.min(e, b + step);
          if (f <= s || !Number.isFinite(v) || v < 0 || v > 50000) continue;
          sum += v * (f - s); dur += f - s;
        }
        out.push([b + step / 2, dur > 0 ? sign * sum / dur : (b + step <= now && b >= (raw[0] || [Infinity])[0] ? 0 : null)]);
      }
      return out;
    }
    _chartOptions(width) {
      const x1 = Date.now(), x0 = x1 - 12 * 3600000;
      const series = [
        // 11-11-2026: filled areas exactly as in v3 (forecast purple, sun orange, the car below the zero line); with
        // two cars each car gets its own colour, filled the same way
        { type: "area", color: "#8B5CF6", opacity: 0.45, points: this._pts("verwachting", this.id("forecast_diag"), x0, x1, 1) },
        { type: "area", color: "#F59E0B", opacity: 0.9, points: this._pts("zon", this.id("pv_diag"), x0, x1, 1) },
      ].concat(this._cars().map((c, i) => ({ type: "area", color: c.col, opacity: 0.55, points: this._pts(i ? "ev2" : "ev1", c.diag, x0, x1, -1) })));
      this._series = series;
      const thr = this.num("p_start", NaN);
      let peak = 0;
      series.forEach((s) => s.points.forEach((p) => { if (p[1] !== null) peak = Math.max(peak, Math.abs(p[1])); }));
      if (Number.isFinite(thr) && peak >= thr * 0.8) series.push({ type: "line", color: "#94A3B8", stroke: 1, dash: 6, smooth: false, points: [[x0, thr], [x1, thr]] });
      return { width, height: this._config.height || 337, x0, x1, series, yTitle: "W", zeroLine: true, hourStep: 2, gradients: this._cars().map((c) => ({ id: c.gid, color: c.col, up: true })) };
    }
    get _gid() { return this.__gid || (this.__gid = "hescev" + Math.random().toString(36).slice(2, 8)); }
    _evCol(k = "ev1") { // the car's own colour (select ...evN_colour, attribute hex), as in the overview
      const s = this._hass && this._hass.states[`select.hesc_v4_${k}_colour`];
      return (s && s.attributes && s.attributes.hex) || (k === "ev1" ? "#06B6D4" : "#3fc8f4");
    }
    _tipAt(t) {
      if (!this._series) return "";
      const d = new Date(t);
      const at = (s) => { let best = null; s.points.forEach((p) => { if (Math.abs(p[0] - t) <= 150000) best = p[1]; }); return best; };
      const cars = this._cars(), names = ["Forecast", "PV actual"].map(tr).concat(cars.map((c) => cars.length > 1 ? c.name : tr("EV charging"))), colours = ["#8B5CF6", "#f5c542"].concat(cars.map((c) => c.col));
      return '<div style="margin-bottom:4px">' + pad(d.getDate()) + " " + monthNames()[d.getMonth()] + " · " + hm(d) + "</div>" +
        names.map((n, i) => { const v = at(this._series[i]); return tipRow(n, v === null ? "—" : fmtW(Math.abs(v)), colours[i]); }).join("");
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Solar charging forecast: half-hour columns for today and tomorrow, coloured by the thresholds
  class HescSolarForecast extends HescChart {
    static getStubConfig() { return { title: "Solar charging forecast", icon: "hesc:zonnepaneel" }; }
    _watch() { return [this.source("hesc_solar_today_sensor"), this.source("hesc_solar_tomorrow_sensor"), this.id("p_start"), this.id("p_hold"), this.id("setup")]; }
    _update() {
      this._setChips([
        { value: fmtW(this.num("p_start", NaN)), name: tr("Start threshold"), color: "#22c55e" },
        { value: fmtW(this.num("p_hold", NaN)), name: tr("Keep-charging threshold"), color: "#ff9800" },
      ]);
      this._draw();
    }
    _points() {
      const pStart = this.num("p_start", 2000), pHold = this.num("p_hold", 1500);
      const key = forecastKey(this.st("setup"));
      const tomorrow = new Date(); tomorrow.setHours(24, 0, 0, 0);
      const now = Date.now(), out = [];
      let slot = 1800000;
      [this.source("hesc_solar_today_sensor"), this.source("hesc_solar_tomorrow_sensor")].forEach((id) => {
        const at = ((this._hass.states[id] || {}).attributes) || {};
        const half = Array.isArray(at.detailedForecast) && at.detailedForecast.length > 0;
        const rows = half ? at.detailedForecast : (at.detailedHourly || []);
        if (!half && rows.length) slot = 3600000;
        rows.forEach((r) => {
          const ts = new Date(r.period_start).getTime(), normal = Number(r.pv_estimate) * 1000, decide = Number(r[key]) * 1000;
          if (!Number.isFinite(ts) || !Number.isFinite(normal)) return;
          const band = decide >= pStart ? "go" : (decide >= pHold ? "hold" : "low");
          const isNow = now >= ts && now < ts + slot;
          const colour = isNow ? "#009ac7" : { go: "#22c55e", hold: "#ff9800", low: "#64748b" }[band];
          out.push({ x: ts, decide: Math.round(decide), normal: Math.round(normal), band, colour: ts >= tomorrow.getTime() && !isNow ? colour + "e6" : colour });
        });
      });
      this._slot = slot;
      return out;
    }
    _chartOptions(width) {
      const x0 = new Date(); x0.setHours(0, 0, 0, 0);
      const pts = this._points();
      this._pts = pts;
      return { width, height: this._config.height || 170, x0: x0.getTime(), x1: x0.getTime() + 48 * 3600000, yMinFixed: 0, yTitle: "W", nowLine: true, hourStep: 6,
        series: [{ type: "column", color: "#64748b", slotMs: this._slot, widthPct: 0.9, points: pts.map((p) => [p.x, p.decide, p.colour]) }] };
    }
    _tipAt(t) {
      const p = (this._pts || []).find((q) => t >= q.x && t < q.x + this._slot);
      if (!p) return "";
      const label = { go: ["#22c55e", tr("EV can start on solar")], hold: ["#ff9800", tr("Enough to keep charging, not to start")], low: ["#64748b", tr("Not enough sun")] }[p.band];
      return '<div style="margin-bottom:4px">' + hm(new Date(p.x)) + " – " + hm(new Date(p.x + this._slot)) + "</div>" +
        tipRow(tr("Used for control (bar)"), fmtW(p.decide), "#A78BFA") + tipRow(tr("Normal forecast"), fmtW(p.normal), "#94a3b8") + tipRow(label[1], "", label[0]);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Day-ahead prices per quarter (cents per kWh): known prices, expected prices, sun, plan, cheap chances
  const PRICE_SERIES = [
    { key: "price", name: "Price", color: "#cbd5e1" },
    { key: "expected", name: "Expected price", color: "#7b8494" },
    { key: "sun", name: "Sun: start", color: SUN_GREEN },
    { key: "hold", name: "Sun: keep charging", color: "#ff9800" },
    { key: "grid", name: "Grid plan", color: "#2563eb" },
    { key: "cheap", name: "Cheap chance", color: "#a855f7" },
  ];
  class HescPriceChart extends HescChart {
    static getStubConfig() { return { title: "Day-ahead prices per quarter (cents per kWh)", icon: "hesc:euro-klok" }; }
    _watch() {
      return [this.id("prices"), this.id("plan"), this.id("price_forecast"), this.id("cheap_on"), this.id("cheap_price"), this.id("ev_full"), this.id("ev_kwh"),
        this.id("plan_kw"), this.id("p_start"), this.id("p_hold"), this.id("setup"), this.source("hesc_ev_soc_sensor"),
        this.source("hesc_solar_today_sensor"), this.source("hesc_solar_tomorrow_sensor")];
    }
    _legendHtml() {
      return '<div style="display:flex;flex-wrap:wrap;gap:4px 12px;padding:4px 16px 0;font-size:12px;color:var(--secondary-text-color)">' +
        PRICE_SERIES.map((s) => '<span style="display:inline-flex;align-items:center;gap:4px"><span style="width:12px;height:12px;border-radius:50%;background:' + s.color + '"></span>' + esc(tr(s.name)) + "</span>").join("") + "</div>";
    }
    _render(first) {
      super._render(first);
      const legend = this._body.lastElementChild;
      if (legend && legend.previousElementSibling && !legend.classList.contains("moved")) { legend.classList.add("moved"); this._body.insertBefore(legend, this._body.firstChild); }
    }
    _update() {
      const src = (this.st("prices") || {}).attributes || {};
      // v2.0.0: the unit in the title follows the currency (cents, öre, øre, pence); 3.0.0: also "(cent per kWh)"
      const tt = this.shadowRoot.querySelector(".title .txt");
      const unit = /\((cents|cent|Cent) (per|pro) kWh\)/.exec(this._config.title || "");
      if (tt && unit) {
        const cent = unit[1];  // "cents" in English, "cent" in Dutch, "Cent" in German
        const minor = { ct: cent, "öre": "öre", "øre": "øre", p: "pence", c: cent }[src.minor] || cent;
        tt.textContent = this._config.title.replace(unit[0], "(" + minor + " " + unit[2] + " kWh)");
      }
      const n = Date.now();
      const p = [...(src.allin_today || src.raw_today || []), ...(src.allin_tomorrow || src.raw_tomorrow || [])].find((x) => new Date(x.start).getTime() <= n && n < new Date(x.end).getTime());
      this._setChips(p ? [{ value: (Math.round(p.value * 1000) / 10).toLocaleString(LANG, { minimumFractionDigits: 1 }), name: "", color: "#009ac7" }] : []);
      this._draw();
    }
    _data() {
      // the same rules as the control, as the previous price chart
      const S = this._hass.states;
      const r = (S[this.id("plan")] || {}).attributes ? S[this.id("plan")].attributes.plan : null;
      let plan = null;
      try { plan = typeof r === "string" ? JSON.parse(r) : r; } catch (e) { plan = null; }
      const planned = new Set(((plan && plan.active) ? (plan.planned || []) : []).map((x) => new Date(x).getTime()));
      const oppOn = (S[this.id("cheap_on")] || {}).state === "on";
      const thr = parseFloat((S[this.id("cheap_price")] || {}).state);
      const nm = (id) => parseFloat((S[id] || {}).state);
      const goal = parseFloat(plan && plan.goal);
      const soc = nm(this.source("hesc_ev_soc_sensor"));
      const target = isNaN(goal) ? (nm(this.id("ev_full")) || 80) : goal;
      const need = isNaN(soc) ? 0 : Math.max(0, target - soc) / 100 * (nm(this.id("ev_kwh")) || 60);
      const kw = nm(this.id("plan_kw")) || 11;
      const hold = nm(this.id("p_hold")) || 1200;
      const start = nm(this.id("p_start")) || 2000;
      const fk = forecastKey(S[this.id("setup")]);
      const rows = [].concat(((S[this.source("hesc_solar_today_sensor")] || {}).attributes || {}).detailedForecast || [],
        ((S[this.source("hesc_solar_tomorrow_sensor")] || {}).attributes || {}).detailedForecast || []);
      const tz = (this._hass.config && this._hass.config.time_zone) || undefined;
      const day = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: tz });
      const sunSkip = (t) => {
        if (need <= 0) return false;
        const from = Math.max(t, Date.now()), d = day(t); let k = 0;
        for (const x of rows) {
          const a = new Date(x.period_start).getTime(), e = a + 1800000, v = (parseFloat(x[fk]) || 0) * 1000;
          if (isNaN(a) || e <= from || day(a) !== d || v < hold) continue;
          k += Math.min(Math.max(v / 1000 - 0.4, 0), kw) * 0.5 * (e - Math.max(a, from)) / 1800000;
        }
        return k >= 1.2 * need;
      };
      const sunW = (t) => { for (const x of rows) { const a = new Date(x.period_start).getTime(); if (t >= a && t < a + 1800000) return (parseFloat(x[fk]) || 0) * 1000; } return 0; };
      const src = (S[this.id("prices")] || {}).attributes || {};
      const known = [...(src.allin_today || src.raw_today || []), ...(src.allin_tomorrow || src.raw_tomorrow || [])];  // 12-12-2026: the contract price, as the supplier shows it
      const last = known.length ? Math.max(...known.map((p) => new Date(p.end).getTime())) : 0;
      const fa = ((S[this.id("price_forecast")] || {}).attributes || {});
      const fc = (fa.forecast_allin || fa.forecast || [])
        .filter((p) => new Date(p.start).getTime() >= last).map((p) => Object.assign({}, p, { fc: true }));
      const all = [...known, ...fc];
      const tm = (p) => new Date(p.start).getTime();
      const val = (p) => Math.round(p.value * 1000) / 10;
      const is = {
        grid: (p) => planned.has(tm(p)),
        // 3.1.0: where the sun can start charging, the sun wins over a cheap chance (it is cheaper, and it is
        // what EV-Control Pro really does), so that quarter is shown green only
        cheap: (p) => !p.fc && oppOn && !isNaN(thr) && p.value <= thr && !sunSkip(tm(p)) && !(sunW(tm(p)) >= start),
        sun: (p) => sunW(tm(p)) >= start,
        hold: (p) => { const w = sunW(tm(p)); return w >= hold && w < start; },
      };
      const run = (f) => all.map((p, i) => [tm(p), (f(p) || (i > 0 && f(all[i - 1]))) ? val(p) : null]);
      return {
        all, val, is,
        series: {
          price: all.map((p, i) => [tm(p), (!p.fc || (i > 0 && !all[i - 1].fc)) ? val(p) : null]),
          expected: all.map((p) => [tm(p), p.fc ? val(p) : null]),
          sun: run(is.sun), hold: run(is.hold), grid: run(is.grid), cheap: run(is.cheap),
        },
      };
    }
    _chartOptions(width) {
      const x0 = new Date(); x0.setHours(0, 0, 0, 0);
      const d = this._data();
      this._d = d;
      if (!d.all.length) { this._empty = tr("No prices yet. Choose your price source on EV-Control Pro's Settings page."); return null; }
      const s = d.series;
      return {
        width, height: this._config.height || 280, x0: x0.getTime(), x1: x0.getTime() + 48 * 3600000, yMin: 0, nowLine: true, hourStep: 3, rotateLabels: true,
        patterns: [{ id: "hescCheap", color: "#a855f7" }],
        series: [
          { type: "area", color: "#cbd5e1", opacity: 0.12, stroke: 2, points: s.price },
          // 3.1.0: the expected (not yet published) prices get an almost empty area, so they read differently
          { type: "area", color: "#7b8494", opacity: 0.02, stroke: 2, dash: 5, points: s.expected },
          { type: "area", color: SUN_GREEN, opacity: 0.6, stroke: 0, points: s.sun },
          { type: "area", color: "#ff9800", opacity: 0.6, stroke: 0, points: s.hold },
          { type: "area", color: "#2563eb", opacity: 0.85, stroke: 0, points: s.grid },
          { type: "area", color: "#a855f7", fill: "url(#hescCheap)", stroke: 0, points: s.cheap },
        ],
      };
    }
    _tipAt(t) {
      const d = this._d;
      if (!d) return "";
      const p = d.all.find((q) => { const a = new Date(q.start).getTime(); return t >= a && t < new Date(q.end).getTime(); });
      if (!p) return "";
      const a = new Date(p.start);
      const what = d.is.grid(p) ? PRICE_SERIES[4] : d.is.cheap(p) ? PRICE_SERIES[5] : d.is.sun(p) ? PRICE_SERIES[2] : d.is.hold(p) ? PRICE_SERIES[3] : null;
      return '<div style="margin-bottom:4px">' + (LANG === "en" ? a.toLocaleString("en", { weekday: "short" }) : LANG === "nl" ? dayShort(a).toLowerCase() : dayShort(a)) + " " + hm(a) + "</div>" +
        tipRow(tr(p.fc ? "Expected price" : "Price"), d.val(p).toLocaleString(LANG, { minimumFractionDigits: 1 }), p.fc ? "#7b8494" : "#cbd5e1") +
        (what ? tipRow(tr(what.name), "", what.color) : "");
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Expected solar charging: per day a bar from 04:00 to 22:00 with green (can start) and orange slots
  class HescExpectedSolar extends HescBase {
    static getStubConfig() { return {}; }
    _watch() { return [this.source("hesc_solar_today_sensor"), this.source("hesc_solar_tomorrow_sensor"), this.id("p_start"), this.id("p_hold"), this.id("setup"), "sun.sun"]; }
    _render() {
      if (!this._card) this._shell();
      const hass = this._hass;
      const pStart = this.num("p_start", 2000), pHold = this.num("p_hold", 1500);
      const key = forecastKey(this.st("setup"));
      const lat = hass.config.latitude, lon = hass.config.longitude;
      const SCALE_START = 4, SCALE_END = 22;
      const pct = (d) => { const h = d.getHours() + d.getMinutes() / 60; return Math.max(0, Math.min(100, (h - SCALE_START) / (SCALE_END - SCALE_START) * 100)); };
      const sunTimes = (dayDate) => {
        const rad = Math.PI / 180;
        const y = dayDate.getFullYear(), m = dayDate.getMonth(), dd = dayDate.getDate();
        const doy = Math.round((Date.UTC(y, m, dd) - Date.UTC(y, 0, 0)) / 864e5);
        const g = 2 * Math.PI / 365 * (doy - 1);
        const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
        const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
        const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
        const base = Date.UTC(y, m, dd);
        return [new Date(base + (720 - 4 * (lon + ha) - eq) * 60000), new Date(base + (720 - 4 * (lon - ha) - eq) * 60000)];
      };
      const now = new Date();
      const dayRow = (entity, label, dayDate, isToday) => {
        const at = ((hass.states[entity] || {}).attributes) || {};
        const half = Array.isArray(at.detailedForecast) && at.detailedForecast.length > 0;
        const rows = half ? at.detailedForecast : (at.detailedHourly || []);
        const slotMin = half ? 30 : 60;
        const [rise, set] = sunTimes(dayDate);
        let phase = "", slots = "", chargeMin = 0;
        rows.forEach((r) => {
          const t = new Date(r.period_start);
          const v = Number(r[key]) * 1000;
          let cls = "";
          if (v >= pStart) { phase = "go"; cls = "go"; } else if (v >= pHold && phase) { phase = "hold"; cls = "hold"; } else { phase = ""; }
          if (!cls) return;
          const end = new Date(t.getTime() + slotMin * 60000);
          if (end <= rise || t >= set) return;
          chargeMin += slotMin;
          const past = isToday && end <= now;
          const left = pct(t), width = pct(end) - pct(t);
          slots += '<div style="position:absolute;top:0;bottom:0;left:' + left + "%;width:calc(" + width + "% - 1px);background:" + (cls === "go" ? SUN_GREEN : "#ff9800") +
            ";opacity:" + (past ? 0.35 : 1) + ';border-radius:2px;" title="' + hm(t) + "–" + hm(end) + " · " + tr(cls === "go" ? "can start" : "keeps charging") +
            " (~" + (v / 1000).toFixed(1) + " " + tr("kW forecast") + ')"></div>';
        });
        const track = '<div style="position:absolute;top:0;bottom:0;left:0;right:0;background:rgba(255,255,255,0.04);border-radius:3px;"></div>';
        const daylight = '<div style="position:absolute;top:0;bottom:0;left:' + pct(rise) + "%;width:" + (pct(set) - pct(rise)) + '%;background:rgba(255,255,255,0.10);border-radius:3px;"></div>';
        const nowMark = isToday && now > rise && now < set ? '<div style="position:absolute;top:-3px;bottom:-3px;left:' + pct(now) + '%;width:2px;background:#009ac7;border-radius:1px;"></div>' : "";
        const hours = (chargeMin / 60).toLocaleString(LANG === "en" ? "en-GB" : LANG, { maximumFractionDigits: 1 });
        const info = '<ha-icon icon="hesc:zonsopkomst" style="--mdc-icon-size:14px;vertical-align:-2px;margin-right:4px"></ha-icon>' + hm(rise) + " – " + hm(set) + " · " +
          (chargeMin ? hours + " " + tr("h solar charging") : tr("no solar charging expected"));
        return '<div style="display:flex;align-items:flex-start;gap:8px;margin-top:10px;">' +
          '<div style="flex:0 0 72px;font-weight:700;font-size:13px;line-height:14px;">' + label + "</div>" +
          '<div style="flex:1 1 auto;min-width:0;"><div style="position:relative;height:14px;">' + track + daylight + slots + nowMark + "</div>" +
          '<div style="font-size:11px;color:var(--secondary-text-color);margin-top:3px;">' + info + "</div></div></div>";
      };
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      let ticks = "";
      [6, 9, 12, 15, 18, 21].forEach((h) => {
        const p = (h - SCALE_START) / (SCALE_END - SCALE_START) * 100;
        ticks += '<span style="position:absolute;left:' + p + '%;transform:translateX(-50%);">' + pad(h) + ":00</span>";
      });
      this._body.innerHTML = '<div style="text-align:left;width:100%;box-sizing:border-box;padding:10px 14px;">' +
        '<div style="font-weight:700;font-size:14px;"><ha-icon icon="hesc:laadstekker" style="--mdc-icon-size:16px;vertical-align:3px;margin-right:4px"></ha-icon>' + tr("Expected solar charging") + "</div>" +
        dayRow(this.source("hesc_solar_today_sensor"), tr("Today"), now, true) +
        dayRow(this.source("hesc_solar_tomorrow_sensor"), tr("Tomorrow"), tomorrow, false) +
        '<div style="display:flex;gap:8px;margin-top:6px;"><div style="flex:0 0 72px;"></div>' +
        '<div style="flex:1 1 auto;position:relative;height:12px;font-size:10px;color:var(--secondary-text-color);">' + ticks + "</div></div></div>";
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Charging costs: `view: totals` (the sums for the chosen period) or `view: tiles` (calendar / tiles)
  class HescCosts extends HescBase {
    static getStubConfig() { return { view: "totals" }; }
    _watch() { return [this.id("costs"), (this._config.entities || {}).costs2 || "sensor.hesc_v4_ev2_charging_costs", "text.hesc_v4_ev2_car_name", this.id("costs_all_in"), this.id("costs_markup"), this.id("costs_vat"), this.id("feed_in"), this.id("costs_period"), this.id("prices")]; }
    _render() {
      if (!this._card) this._shell(".body{padding:12px 14px;line-height:normal}");
      const states = this._hass.states;
      const A = (states[this.id("costs")] || {}).attributes || {};
      const sv = (id) => Number((states[id] || {}).state) || 0;
      const allIn = (states[this.id("costs_all_in")] || {}).state === "on";
      const feed = Number(A.feed_in_now) || 0;  // the contract's feed-in price now (no separate EV-Control Pro setting)
      const mk = allIn ? 0 : sv(this.id("costs_markup"));
      const vat = allIn ? 0 : sv(this.id("costs_vat"));
      const since = A.since ? new Date(A.since + "T00:00:00") : null;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      // 14-12-2026: charged outside the plan counts in the totals like any grid energy (the integration adds it to the days)
      const conv = (r, dateStr) => ({ d: new Date(dateStr + "T12:00:00"), sun: Number(r[1]) || 0, grid: Number(r[2]) || 0,
        gridCost: (r.length > 5 && r[5] !== null && isFinite(Number(r[5]))) ? Number(r[5]) : ((Number(r[3]) || 0) + (Number(r[2]) || 0) * mk) * (1 + vat / 100),  /* 21-11-2026: contract cost */ sunValue: (r.length > 6 && r[6] !== null && isFinite(Number(r[6]))) ? Number(r[6]) : (Number(r[1]) || 0) * feed /* 25-11-2026: contract feed-in */, noPrice: Number(r[4]) || 0,
      });
      // decision 07-11-2026 23:31: with a second car its costs are added, and every total keeps the share per car
      const id2 = (this._config.entities || {}).costs2 || "sensor.hesc_v4_ev2_charging_costs";
      const A2 = states[id2] && (states[id2].attributes || {}).days ? states[id2].attributes : null;
      const carOf = (k) => ({ name: (states["text.hesc_v4_" + k + "_car_name"] || {}).state || k.toUpperCase(),
        col: ((states["select.hesc_v4_" + k + "_colour"] || {}).attributes || {}).hex || (k === "ev1" ? "#06B6D4" : "#3fc8f4") });
      const CARS = A2 ? [carOf("ev1"), carOf("ev2")] : null;
      const listOf = (X) => ({ days: (X.days || []).map((r) => conv(r, r[0])),
        months: (X.months || []).map((r) => Object.assign(conv(r, r[0] + "-15"), { key: r[0] })) });
      const merge = (lists, keyOf) => { const m = new Map();
        lists.forEach((L, ci) => L.forEach((x) => { const k = keyOf(x); const y = m.get(k) || { d: x.d, key: x.key, sun: 0, grid: 0, gridCost: 0, sunValue: 0, noPrice: 0, parts: lists.map(() => null) };
          ["sun", "grid", "gridCost", "sunValue", "noPrice"].forEach((f) => { y[f] += x[f] || 0; }); y.parts[ci] = x; m.set(k, y); }));
        return [...m.values()].sort((a, b) => a.d - b.d); };
      const L1 = listOf(A), L2 = A2 ? listOf(A2) : null;
      const days = L2 ? merge([L1.days, L2.days], (x) => x.d.toDateString()) : L1.days;
      const months = L2 ? merge([L1.months, L2.months], (x) => x.key) : L1.months;
      const sum = (list) => list.reduce((a, x) => ({ sun: a.sun + x.sun, grid: a.grid + x.grid, gridCost: a.gridCost + x.gridCost, sunValue: a.sunValue + x.sunValue,
        noPrice: a.noPrice + (x.noPrice || 0) }), { sun: 0, grid: 0, gridCost: 0, sunValue: 0, noPrice: 0 });
      const PA = (states[this.id("prices")] || {}).attributes || {};
      const SYM = PA.symbol || "€", MIN = PA.minor || "ct";
      const DEC = PA.decimal === "." ? "." : ",";
      const AFTER = PA.symbol_after === true || PA.symbol_after === "True" || PA.symbol_after === "true";
      const eur = (v) => AFTER ? (v.toFixed(2).replace(".", DEC) + " " + SYM) : (SYM + (DEC === "." ? "" : " ") + v.toFixed(2).replace(".", DEC));
      const n1 = (v) => v.toFixed(1).replace(".", DEC);
      const isoWeek = (dt) => { const t = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn);
        const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7); return { y, w }; };
      const MONTHS = monthNames();
      const bar = (a, max) => { const t = a.sun + a.grid; const w = max > 0 ? Math.max(t / max * 100, t > 0 ? 6 : 0) : 0; const sp = t > 0 ? a.sun / t * 100 : 0;
        if (CARS && a.parts) // two cars: the bar in the colours of the cars, each its share of the kWh
          return '<div style="height:8px;border-radius:4px;background:rgba(148,163,184,.15);overflow:hidden;margin:6px 0 4px"><div style="width:' + w + '%;height:100%;display:flex">' +
            a.parts.map((x, ci) => x && t > 0 ? '<div style="width:' + ((x.sun + x.grid) / t * 100) + '%;background:' + CARS[ci].col + '"></div>' : "").join("") + "</div></div>";
        return '<div style="height:8px;border-radius:4px;background:rgba(148,163,184,.15);overflow:hidden;margin:6px 0 4px"><div style="width:' + w + '%;height:100%;display:flex">' +
          '<div style="width:' + sp + '%;background:' + SUN_GREEN + '"></div><div style="flex:1;background:#94a3b8"></div></div></div>'; };
      const cost = (a) => a.gridCost + a.sunValue;
      const trend = (a, prev) => { if (!prev) return '<span style="color:var(--secondary-text-color)">•</span>'; const c = cost(a), p = cost(prev);
        if (p === 0 && c === 0) return '<span style="color:var(--secondary-text-color)">=</span>';
        if (c > p * 1.05) return '<span style="color:#f87171">▲</span>'; if (c < p * 0.95) return '<span style="color:#22c55e">▼</span>';
        return '<span style="color:var(--secondary-text-color)">=</span>'; };
      const tile = (label, a, max, prev, dim, emptyText) => { const t = a.sun + a.grid; const pct = t > 0 ? Math.round(a.sun / t * 100) : 0;
        return '<div style="border:1px solid var(--divider-color);border-radius:10px;padding:8px 10px;' + (dim ? "opacity:.35;" : "") + '">' +
          '<div style="display:flex;gap:6px;align-items:center;font-size:12px;color:var(--secondary-text-color)">' + trend(a, prev) + "<span>" + label + "</span></div>" +
          bar(a, max) + '<div style="font-size:16px;font-weight:600;color:var(--primary-text-color)">' + (t > 0 ? eur(cost(a)) : "–") + "</div>" +
          '<div style="font-size:11px;color:var(--secondary-text-color)">' + (t > 0 ? n1(t) + " kWh · " + pct +
            '% <ha-icon icon="hesc:zon" style="--mdc-icon-size:14px;vertical-align:-2px;margin-right:4px"></ha-icon>' : (emptyText !== undefined ? emptyText : tr("not charged"))) + "</div></div>"; };
      const ZERO = { sun: 0, grid: 0, gridCost: 0, sunValue: 0, noPrice: 0 };
      const P = (states[this.id("costs_period")] || {}).state || "Days";
      if (this._config.view === "window") { this._window(P, A, days, months, sum, eur, n1, bar, cost, trend, isoWeek, MONTHS, since, today, L1, L2, CARS, feed, allIn, mk, vat, MIN, DEC); return; }
      let out = "";
      if (this._config.view === "tiles") {
        if (!A.days) { this._body.innerHTML = '<div style="color:var(--secondary-text-color)">' + esc(tr("No data yet. EV-Control Pro starts counting as soon as the EV charges.")) + "</div>"; return; }
        if (P === "Days") {
          const y = today.getFullYear(), m = today.getMonth();
          const first = new Date(y, m, 1); const nDays = new Date(y, m + 1, 0).getDate();
          const off = (first.getDay() + 6) % 7;
          const byDay = {}; days.forEach((x) => { if (x.d.getFullYear() === y && x.d.getMonth() === m) byDay[x.d.getDate()] = x; });
          const list = Object.values(byDay); const max = Math.max(...list.map((x) => x.sun + x.grid), 1);
          out += '<div style="font-size:14px;font-weight:600;margin-bottom:8px">' + MONTHS[m] + " " + y + "</div>";
          // (voorstel A, replaces the 7-column calendar of 07-11-2026): the days of this month up
          // to today as the same tiles as Weeks/Months (at least 130 px wide), newest first, label "wo 25-11"
          out += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px">';
          const p2 = (v) => String(v).padStart(2, "0");
          const lastDay = Math.min(nDays, today.getFullYear() === y && today.getMonth() === m ? today.getDate() : nDays);
          for (let dd = lastDay; dd >= 1; dd--) { const dt = new Date(y, m, dd); const x = byDay[dd];
            const before = since && dt < since; const label = dayShort(dt) + " " + p2(dd) + "-" + p2(m + 1);
            out += x ? tile(label, x, max, byDay[dd - 1], false) : tile(label, ZERO, max, null, true, before ? tr("no data yet") : tr("not charged")); }
          out += "</div>";
        } else {
          const map = new Map();
          const src = P === "Weeks" ? days : months;
          src.forEach((x) => { let k, label;
            if (P === "Weeks") { const w = isoWeek(x.d); k = w.y * 100 + w.w; label = tr("Week") + " " + w.w + " · " + w.y; }
            else if (P === "Months") { k = x.d.getFullYear() * 100 + x.d.getMonth(); label = MONTHS[x.d.getMonth()] + " " + x.d.getFullYear(); }
            else if (P === "Quarters") { const q = Math.floor(x.d.getMonth() / 3) + 1; k = x.d.getFullYear() * 10 + q; label = "Q" + q + " " + x.d.getFullYear(); }
            else { k = x.d.getFullYear(); label = String(k); }
            if (!map.has(k)) map.set(k, { label, items: [] }); map.get(k).items.push(x); });
          const keys = [...map.keys()].sort((a, b) => b - a);
          const take = { Weeks: 12, Months: 12, Quarters: 4, Year: 5 }[P] || 12;
          const rows = keys.slice(0, take + 1).map((k) => ({ label: map.get(k).label, a: sum(map.get(k).items) }));
          const shown = rows.slice(0, take); const max = Math.max(...shown.map((r) => r.a.sun + r.a.grid), 1);
          out += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px">';
          shown.forEach((r, i) => { out += tile(r.label, r.a, max, rows[i + 1] ? rows[i + 1].a : null, false); });
          out += "</div>";
        }
        this._body.innerHTML = out;
        return;
      }
      let scope = "";
      const inScope = (D, M) => {
        if (P === "Days") { scope = tr("this month"); return sum(D.filter((x) => x.d.getFullYear() === today.getFullYear() && x.d.getMonth() === today.getMonth())); }
        if (P === "Weeks") { const from = new Date(today); from.setDate(from.getDate() - 7 * 12 + 1); scope = tr("last 12 weeks"); return sum(D.filter((x) => x.d >= from)); }
        if (P === "Months") { const from = new Date(today.getFullYear(), today.getMonth() - 11, 1); scope = tr("last 12 months"); return sum(M.filter((x) => x.d >= from)); }
        if (P === "Quarters") { const from = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3 - 9, 1); scope = tr("last 4 quarters"); return sum(M.filter((x) => x.d >= from)); }
        scope = tr("this year"); return sum(M.filter((x) => x.d.getFullYear() === today.getFullYear()));
      };
      const a = inScope(days, months), perCar = L2 ? [inScope(L1.days, L1.months), inScope(L2.days, L2.months)] : null;
      if (perCar) a.parts = perCar;
      const tot = a.sun + a.grid; const pct = tot > 0 ? Math.round(a.sun / tot * 100) : 0;
      const avg = tot > 0 ? (a.gridCost + a.sunValue) / tot * 100 : 0;
      const box = (label, value, colour) => '<div style="flex:1;min-width:110px"><div style="font-size:11px;color:var(--secondary-text-color)">' + label +
        '</div><div style="font-size:20px;font-weight:700;color:' + colour + '">' + value + "</div></div>";
      const how = (A.days || []).some((r) => r.length > 5) ? ({ nl: "energiecontract (all-in)", de: "Energievertrag (Endpreis)" }[String((this._hass.language || "en")).slice(0, 2)] || "energy contract (all-in)") /* 22-11-2026 */ : allIn ? tr("price as given by the price source (all-in)") : ("(" + lc(tr("Price")) + " + " + eur(mk) + " " + tr("mark-up") + ") × " + (1 + vat / 100).toFixed(3).replace(".", DEC) + " " + tr("VAT"));
      this._body.innerHTML = '<div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px">' + tr("Totals") + " · " + scope +
        (since ? " · " + tr("counting since") + " " + since.toLocaleDateString(LANG === "de" ? "de-DE" : "nl-NL") : "") + "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
        box(tr("Charged"), n1(tot) + " kWh", "var(--primary-text-color)") + box(tr("From sun"), n1(a.sun) + " kWh · " + pct + "%", SUN_GREEN) +
        box(tr("From grid"), n1(a.grid) + " kWh", "#94a3b8") + box(tr("Grid cost"), eur(a.gridCost), "var(--primary-text-color)") +
        box(tr("Solar value (feed-in)"), eur(a.sunValue), "#22c55e") + box(tr("Average"), avg.toFixed(1).replace(".", DEC) + " " + MIN + "/kWh", "var(--primary-text-color)") +
        "</div>" + bar(a, tot) +
        (perCar ? '<div style="display:grid;grid-template-columns:auto 1fr auto auto;gap:2px 12px;font-size:12px;margin:6px 0">' + perCar.map((x, ci) => {
          const t = x.sun + x.grid; return '<b style="color:' + CARS[ci].col + '">' + esc(CARS[ci].name) + "</b><span>" + n1(t) + " kWh · " + (t > 0 ? Math.round(x.sun / t * 100) : 0) + "% " + lc(tr("sun")) +
            "</span><span>" + n1(x.grid) + " kWh " + lc(tr("Grid")) + '</span><b style="text-align:right">' + eur(x.gridCost + x.sunValue) + "</b>"; }).join("") + "</div>" : "") +
        '<div style="font-size:11px;color:var(--secondary-text-color)">' + tr("Grid") + ": " + how + " · " + tr("sun") + ": " + eur(feed) + "/kWh" +
        (a.noPrice > 0 ? ' · <ha-icon icon="hesc:waarschuwing" style="--mdc-icon-size:14px;vertical-align:-2px;margin-right:4px"></ha-icon>' + n1(a.noPrice) +
          " " + tr("kWh from the grid without a known price (counted without energy price)") : "") + "</div>";
    }
    // the Kosten window in the house style of Batterijplan Pro's window "Opbrengst"
    // (batterijplan-pro2-cards.js, BpOpbrengst): period buttons over the full width, Totals in one row of 5, the month
    // as a calendar Mon-Sun, compact tiles (arrow + day, bar, amount), the arrows and bar explained below, export at
    // the bottom. Layout and CSS 1-to-1 from Pro; the content is EV-Control Pro's (kWh, sun %, costs).
    _window(P, A, days, months, sum, eur, n1, bar, cost, trend, isoWeek, MONTHS, since, today, L1, L2, CARS, feed, allIn, mk, vat, MIN, DEC) {
      const css = "<style>.pp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:6px 0 10px}" +
        ".pk{font:inherit;font-size:13px;font-weight:600;border:1px solid var(--divider-color);border-radius:10px;background:var(--card-background-color);color:var(--primary-text-color);padding:8px 2px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
        ".pk.on{background:#66bb6a;border-color:#66bb6a;color:#0b1220}.tot{border:1px solid var(--divider-color);border-radius:10px;padding:10px 12px;margin-bottom:10px}" +
        ".tot .k{font-size:12px;color:var(--secondary-text-color);margin-bottom:6px}.bxs{display:flex;flex-wrap:wrap;gap:8px}.bx{flex:1 1 auto;min-width:96px}.bx .l{font-size:11px;color:var(--secondary-text-color)}.bx .w{font-size:18px;font-weight:700;white-space:nowrap}" +  // 96 px / 18 px (Pro 110 / 20): five values in one row in a 640 px window
        ".vt{font-size:11px;color:var(--secondary-text-color)}" +
        ".kal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.wd{text-align:center;font-size:11px;color:var(--secondary-text-color)}.tls{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}" +
        ".tl{border:1px solid var(--divider-color);border-radius:10px;padding:8px 10px;min-width:0}.tl.dim{opacity:.35}.tl .h{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--secondary-text-color)}" +
        ".tl .w{font-size:16px;font-weight:600;white-space:nowrap}.tl .s{font-size:11px;color:var(--secondary-text-color);min-height:14px}.tl .o{font-size:11px;color:#f59e0b}" +
        ".mnd{font-size:14px;font-weight:600;margin-bottom:8px}.exp{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}" +
        ".exp button{font:inherit;font-size:13px;border-radius:999px;border:1.5px solid var(--primary-color);background:none;color:var(--primary-text-color);padding:7px 16px;cursor:pointer}" +
        "@media (max-width:600px){.kal .tl{padding:5px 4px}.kal .tl .w{font-size:11px}.kal .tl .s,.kal .tl .o{display:none}.pk{font-size:11px}}</style>";
      const knop = ["Days", "Weeks", "Months", "Quarters", "Year"];
      const kop = "<div class='pp'>" + knop.map((k) => "<button class='pk" + (k === P ? " on" : "") + "' data-per='" + k + "'>" + esc(tr(k)) + "</button>").join("") + "</div>";
      if (!A.days) { this._body.innerHTML = css + kop + "<div class='vt'>" + esc(tr("No data yet. EV-Control Pro starts counting as soon as the EV charges.")) + "</div>"; this._wireW(); return; }
      const ZERO = { sun: 0, grid: 0, gridCost: 0, sunValue: 0, noPrice: 0 };
      // a tile: arrow + label, bar (sun green / grid grey, or the cars' colours), amount, one short line
      const vak = (label, a, max, prev, dim, onder, lang) => { const t = a.sun + a.grid, pct = t > 0 ? Math.round(a.sun / t * 100) : 0;
        const s = t > 0 ? n1(t) + " kWh" + (lang ? " · " + pct + "% " + lc(tr("sun")) : "") : (onder || "");
        return "<div class='tl" + (dim ? " dim" : "") + "'><div class='h'>" +
          (dim ? "<span>•</span>" : trend(a, prev)) + "<span>" + esc(label) + "</span></div>" + bar(a, max) +
          "<div class='w'>" + (t > 0 && !dim ? esc(eur(cost(a))) : "–") + "</div><div class='s'>" + esc(s) + "</div></div>"; };
      let raster = "";
      if (P === "Days") {
        const jr = today.getFullYear(), mn = today.getMonth(), nDag = new Date(jr, mn + 1, 0).getDate(), off = (new Date(jr, mn, 1).getDay() + 6) % 7;
        const perDag = {}; days.forEach((x) => { if (x.d.getFullYear() === jr && x.d.getMonth() === mn) perDag[x.d.getDate()] = x; });
        const max = Math.max(...Object.values(perDag).map((x) => x.sun + x.grid), 1);
        raster = "<div class='mnd'>" + esc(MONTHS[mn] + " " + jr) + "</div><div class='kal'>" + weekdays().map((w) => "<div class='wd'>" + esc(w) + "</div>").join("") + "<div></div>".repeat(off);
        for (let dd = 1; dd <= nDag; dd++) { const dt = new Date(jr, mn, dd), x = perDag[dd], voor = since && dt < since, later = dt > today;
          raster += x && x.sun + x.grid > 0 ? vak(String(dd), x, max, perDag[dd - 1], false, "")
            : vak(String(dd), x || ZERO, max, null, true, voor ? tr("no data yet") : later ? "" : tr("not charged")); }
        raster += "</div>";
        this._csvRows = Object.keys(perDag).map(Number).filter((dd) => new Date(jr, mn, dd) <= today).sort((p, q) => p - q)
          .map((dd) => ({ label: jr + "-" + pad(mn + 1) + "-" + pad(dd), a: perDag[dd] }));
      } else {
        const groep = new Map(), bron = P === "Weeks" ? days : months;
        bron.forEach((x) => { let k, label;
          if (P === "Weeks") { const w = isoWeek(x.d); k = w.y * 100 + w.w; label = tr("Week") + " " + w.w + " · " + w.y; }
          else if (P === "Months") { k = x.d.getFullYear() * 100 + x.d.getMonth(); label = MONTHS[x.d.getMonth()] + " " + x.d.getFullYear(); }
          else if (P === "Quarters") { const kw = Math.floor(x.d.getMonth() / 3) + 1; k = x.d.getFullYear() * 10 + kw; label = "Q" + kw + " " + x.d.getFullYear(); }
          else { k = x.d.getFullYear(); label = String(k); }
          if (!groep.has(k)) groep.set(k, { label, items: [] }); groep.get(k).items.push(x); });
        const sl = [...groep.keys()].sort((p, q) => q - p), neem = { Weeks: 12, Months: 12, Quarters: 4, Year: 5 }[P] || 12;
        const rijen = sl.slice(0, neem + 1).map((k) => ({ label: groep.get(k).label, a: sum(groep.get(k).items) })), toon = rijen.slice(0, neem);
        const max = Math.max(...toon.map((r) => r.a.sun + r.a.grid), 1);
        this._csvRows = toon.slice().reverse();
        raster = toon.length ? "<div class='tls'>" + toon.map((r, i) => vak(r.label, r.a, max, rijen[i + 1] ? rijen[i + 1].a : null, false, "", true)).join("") + "</div>"
          : "<div class='vt'>" + esc(tr("No data yet. EV-Control Pro starts counting as soon as the EV charges.")) + "</div>";
      }
      // totals over the same scope as the tiles (as the totals view)
      let scope = "";
      const inScope = (D, M) => {
        if (P === "Days") { scope = tr("this month"); return sum(D.filter((x) => x.d.getFullYear() === today.getFullYear() && x.d.getMonth() === today.getMonth())); }
        if (P === "Weeks") { const from = new Date(today); from.setDate(from.getDate() - 7 * 12 + 1); scope = tr("last 12 weeks"); return sum(D.filter((x) => x.d >= from)); }
        if (P === "Months") { const from = new Date(today.getFullYear(), today.getMonth() - 11, 1); scope = tr("last 12 months"); return sum(M.filter((x) => x.d >= from)); }
        if (P === "Quarters") { const from = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3 - 9, 1); scope = tr("last 4 quarters"); return sum(M.filter((x) => x.d >= from)); }
        scope = tr("this year"); return sum(M.filter((x) => x.d.getFullYear() === today.getFullYear()));
      };
      const a = inScope(days, months), perCar = L2 ? [inScope(L1.days, L1.months), inScope(L2.days, L2.months)] : null;
      if (perCar) a.parts = perCar;
      const tot = a.sun + a.grid, pct = tot > 0 ? Math.round(a.sun / tot * 100) : 0, avg = tot > 0 ? cost(a) / tot * 100 : 0;
      const bx = (l, w, sub, kl) => "<div class='bx'><div class='l'>" + esc(l) + "</div><div class='w'" + (kl ? " style='color:" + kl + "'" : "") + ">" + esc(w) + "</div>" + (sub ? "<div class='vt'>" + esc(sub) + "</div>" : "") + "</div>";
      const how = (A.days || []).some((r) => r.length > 5 && r[5] !== null) ? ({ nl: "energiecontract (all-in)", de: "Energievertrag (Endpreis)" }[LANG] || "energy contract (all-in)")
        : allIn ? tr("price as given by the price source (all-in)") : ("(" + lc(tr("Price")) + " + " + eur(mk) + " " + tr("mark-up") + ") × " + (1 + vat / 100).toFixed(3).replace(".", DEC) + " " + tr("VAT"));
      const totalen = "<div class='tot'><div class='k'>" + esc(tr("Totals") + " · " + scope + (since ? " · " + tr("counting since") + " " + since.toLocaleDateString(LANG === "de" ? "de-DE" : LANG === "en" ? "en-GB" : "nl-NL") : "")) + "</div><div class='bxs'>" +
        bx(tr("Charged"), n1(tot) + " kWh") + bx(tr("From sun"), n1(a.sun) + " kWh", pct + "%", SUN_GREEN) + bx(tr("From grid"), n1(a.grid) + " kWh", "", "#94a3b8") +
        bx(tr("Costs"), eur(cost(a)), tr("Grid") + " " + eur(a.gridCost) + " · " + lc(tr("sun")) + " " + eur(a.sunValue)) +
        bx(tr("Average"), avg.toFixed(1).replace(".", DEC) + " " + MIN + "/kWh") + "</div>" + bar(a, tot) +
        (perCar ? perCar.map((x, ci) => { const t = x.sun + x.grid; return "<div class='vt'><b style='color:" + CARS[ci].col + "'>" + esc(CARS[ci].name) + "</b> " +
          esc(n1(t) + " kWh · " + (t > 0 ? Math.round(x.sun / t * 100) : 0) + "% " + lc(tr("sun")) + " · " + eur(x.gridCost + x.sunValue)) + "</div>"; }).join("") : "") +
        "<div class='vt'>" + esc((CARS ? "" : tr("Bar: green = sun, grey = grid.") + " ") + tr("Grid") + ": " + how + " · " + lc(tr("sun")) + ": " + tr("feed-in price of the contract") + " (" + eur(feed) + "/kWh)") +
        (a.noPrice > 0 ? esc(" · ⚠ " + n1(a.noPrice) + " " + tr("kWh from the grid without a known price (counted without energy price)")) : "") + "</div></div>";
      const voet = "<div class='vt' style='margin-top:8px'>" + esc(tr("▲ more expensive than the period before · ▼ cheaper · = about the same. Bar: kWh compared with the biggest period shown.")) + "</div>";
      // the button exports exactly the period chosen above, one line per tile
      const per = { Days: "One line per day of this month", Weeks: "One line per week, the last 12 weeks", Months: "One line per month, the last 12 months", Quarters: "One line per quarter, the last 4 quarters", Year: "One line per year" }[P];
      this._csvName = "hesc-laadkosten-" + lc(tr(P)) + ".csv";
      const exp = "<div class='exp'><button data-csv='1'>" + esc(tr("Export to spreadsheet (CSV)")) + "</button><span class='vt'>" + esc(this._csvMsg || (tr("Exports what you see above:") + " " + lc(tr(per)) + ". " + tr("Downloaded to this device."))) + "</span></div>";
      this._body.innerHTML = css + kop + totalen + raster + voet + exp;
      this._wireW();
    }
    _wireW() {
      this._body.querySelectorAll("[data-per]").forEach((b) => b.addEventListener("click", () =>
        { this._csvMsg = ""; this._hass.callService("select", "select_option", { entity_id: this.id("costs_period"), option: b.dataset.per }); }));
      const c = this._body.querySelector("[data-csv]");
      if (c) c.addEventListener("click", () => {
        const sep = LANG === "en" ? "," : ";", dec = (v) => (LANG === "en" ? v.toFixed(3) : v.toFixed(3).replace(".", ","));
        const rijen = (this._csvRows || []).map((r) => { const x = r.a; return r.label + sep +
          [x.sun, x.grid, x.gridCost, x.sunValue, x.gridCost + x.sunValue].map(dec).join(sep); });
        const head = ["Period", "Sun kWh", "Grid kWh", "Grid cost", "Sun value", "Costs"].map((h) => tr(h)).join(sep);
        const naam = this._csvName || "hesc-laadkosten.csv";
        const url = URL.createObjectURL(new Blob(["﻿" + [head].concat(rijen).join("\r\n")], { type: "text/csv;charset=utf-8" })), el = document.createElement("a");
        el.href = url; el.download = naam; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        this._csvMsg = "✓ " + tr("Downloaded:") + " " + naam + " (" + rijen.length + " " + tr("lines") + ")"; this._last = null; this.hass = this._hass;
      });
    }
  }

  // ---------------------------------------------------------------------------------------------
  // One option of a select as a button: green when chosen, tap = choose it
  class HescOptionButton extends HescBase {
    static getStubConfig() { return { entity: DEFAULTS.costs_period, option: "Days" }; }
    _watch() { return [this._config.entity]; }
    _render() {
      if (!this._card) {
        this._shell(".body{padding:8px 4px;text-align:center;font-size:13px;font-weight:600;line-height:normal;cursor:pointer;border-radius:10px}");
        this._card.style.borderRadius = "10px";
        this._card.addEventListener("click", () => this._hass.callService("select", "select_option", { entity_id: this._config.entity, option: this._config.option }));
      }
      const on = ((this._hass.states[this._config.entity] || {}).state) === this._config.option;
      this._card.style.background = on ? "#22c55e" : "var(--card-background-color)";
      this._body.style.color = on ? "#0b1220" : "var(--primary-text-color)";
      this._body.textContent = this._config.name || tr(this._config.option);
    }
    getCardSize() { return 1; }
  }

  // ---------------------------------------------------------------------------------------------
  // A card with extra CSS. `style` is CSS for the card itself, or {".": css, "<element>$": css} where
  // "<element>$" is the inside of that element (e.g. "ha-markdown$" for the text of a markdown card).
  class HescStyle extends HTMLElement {
    setConfig(config) {
      if (!config || !config.card) throw new Error("hesc-style needs a card");
      this._config = config;
      this._make();
    }
    async _make() {
      const helpers = await window.loadCardHelpers();
      const el = helpers.createCardElement(this._config.card);
      if (this._hass) el.hass = this._hass;
      this._el = el;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = "<style>:host{display:block;height:100%}</style>";
      this.shadowRoot.appendChild(el);
      el.style.height = "100%";
      this._apply();
      if (!this._mo) {
        this._mo = new MutationObserver(() => this._apply());
      }
      setTimeout(() => this._apply(), 50);
      setTimeout(() => this._apply(), 500);
    }
    set hass(hass) { this._hass = hass; if (this._el) { this._el.hass = hass; this._apply(); } }
    _inject(root, css, tag) {
      if (!root || !css) return;
      if (root.querySelector('style[data-hesc="' + tag + '"]')) return;
      const s = document.createElement("style");
      s.setAttribute("data-hesc", tag);
      s.textContent = css;
      root.appendChild(s);
      try { this._mo.observe(root, { childList: true }); } catch (e) { /* ignore */ }
    }
    _apply() {
      const el = this._el;
      if (!el || !el.shadowRoot) { if (el && !this._retry) { this._retry = true; requestAnimationFrame(() => { this._retry = false; this._apply(); }); } return; }
      const style = this._config.style;
      const parts = typeof style === "string" ? { ".": style } : (style || {});
      Object.keys(parts).forEach((k, i) => {
        if (k === ".") { this._inject(el.shadowRoot, parts[k], "r" + i); return; }
        const sel = k.replace(/\$$/, "").trim();
        const target = el.shadowRoot.querySelector(sel);
        if (target && target.shadowRoot) this._inject(target.shadowRoot, parts[k], "s" + i);
        else if (!this._retry) { this._retry = true; setTimeout(() => { this._retry = false; this._apply(); }, 200); }
      });
    }
    getCardSize() { return this._el && this._el.getCardSize ? this._el.getCardSize() : 1; }
    getGridOptions() { return this._el && this._el.getGridOptions ? this._el.getGridOptions() : undefined; }
  }

  // ---------------------------------------------------------------------------------------------
  // One-click dashboard: Settings → Dashboards → Add dashboard → "EV-Control Pro" (HA 2026.5+), or in the raw
  // configuration editor of an empty dashboard (any version):
  //   strategy:
  //     type: custom:hesc
  // The dashboard is EV-Control Pro's own (the same as in the sidebar), with EV-Control Pro's entity ids filled in and the
  // page links pointing at this dashboard's own address.
  class HescDashboardStrategy extends HTMLElement {
    static async generate(config, hass) {
      const url = location.pathname.split("/")[1] || "";
      LANG = langOf(hass);
      const language = (config && config.language) || LANG;  // `language: nl` in the strategy config chooses one
      try {
        return await hass.callWS({ type: "hesc_v4/dashboard", url_path: url, language });
      } catch (e) {
        return { title: "EV-Control Pro", views: [{ title: "EV-Control Pro", cards: [{ type: "markdown", content:
          "## " + tr("EV-Control Pro is not ready") + "\n" + tr("This dashboard comes from the EV-Control Pro integration. Install EV-Control Pro (HACS → EV-Control Pro), add it under " +
          "*Settings → Devices & services*, restart Home Assistant and open this page again.") + "\n\n<small>" + esc(e && e.message ? e.message : e) + "</small>" }] }] };
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Experiment window "Car from home battery", the look of Batterijplan Pro's experiment window:
  // what Batterijplan Pro releases for the car tonight (kWh, power, window, per quarter, reason, health) next to EV-Control Pro's charge plan.
  // Only reads sensor.hesc_ems_laadplan (ems.py): with the EMS connection off there is nothing to show.
  class HescAutoBattery extends HescBase {
    static getStubConfig() { return {}; }
    _watch() { return [this.id("ems_laadplan"), this.id("auto_exp"), this.id("shadow")]; }
    getCardSize() { return 6; }
    _render() {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const S = this._hass.states, st = S[this.id("ems_laadplan")], aan = ((S[this.id("auto_exp")] || {}).state) === "on";
      const a = (st && st.state !== "unavailable" && st.state !== "unknown" && st.attributes) || null;
      const num = (x, d) => (typeof x === "number" && Number.isFinite(x) ? x.toLocaleString(LANG, { minimumFractionDigits: d, maximumFractionDigits: d }) : "–");
      const clock = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "–" : hm(d); };
      // 18-12-2026: consecutive quarters with the same source become one block from-to (as Batterijplan Pro's plan card does)
      const blokken = (rows, keyOf) => {
        const out = [];
        rows.forEach((q) => {
          const f = new Date(q.from).getTime(), t = q.till ? new Date(q.till).getTime() : f + 900000, key = keyOf(q), last = out[out.length - 1];
          if (last && last.key === key && last.t === f) { last.t = t; last.till = q.till || new Date(t).toISOString(); last.items.push(q); }
          else out.push({ key, from: q.from, till: q.till || new Date(t).toISOString(), t, items: [q] });
        });
        return out;
      };
      // 18-12-2026: the words Batterijplan Pro shares (Dutch codes) are shown in the language of the page
      const waarde = (x) => { const W = { actueel: "current", "niet-actueel": "not current", gezond: "healthy", geblokkeerd: "blocked", gefaald: "failed" }; return x ? tr(W[x] || x) : "–"; };
      const vak = (g, o, kleur) => '<div class="b" style="border-left:3px solid ' + kleur + '"><div class="g" style="color:' + kleur + '">' + esc(g) + '</div><div class="o">' + esc(o) + "</div></div>";
      const BAT = "#06b6d4", NET = "#94a3b8", MUTED = "var(--secondary-text-color)";
      const css = "<style>:host{display:block}ha-card{padding:8px 12px}.k{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;margin-bottom:2px}.tt{font-size:15px;font-weight:600;color:var(--primary-text-color)}" +
        ".eb{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#06b6d4;border:1px solid #06b6d4;border-radius:10px;padding:1px 8px}" +
        ".r{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:6px}@media (min-width:560px){.r{grid-template-columns:repeat(4,1fr)}}" +
        ".b{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:6px 8px}.g{font-size:17px;font-weight:600}.o{font-size:12px;color:var(--primary-text-color)}" +
        ".w{font-size:12px;color:var(--secondary-text-color);margin-top:6px}table{border-collapse:collapse;font-size:12px;margin-top:6px}" +
        "td,th{padding:2px 14px 2px 0;text-align:left;font-weight:400;color:var(--primary-text-color)}th{color:var(--secondary-text-color);font-size:11px}" +
        ".cols{display:grid;grid-template-columns:1fr 1fr;column-gap:24px}@media (max-width:700px){.cols{grid-template-columns:1fr}}" +
        ".bl{display:flex;align-items:baseline;gap:6px;font-size:12px;margin-top:4px;color:var(--primary-text-color)}.bl i{width:10px;height:10px;border-radius:2px;flex:none;display:inline-block}.bl span{color:var(--secondary-text-color)}" +
        "details{border-top:1px solid var(--divider-color);padding-top:8px;margin-top:8px}summary{cursor:pointer;font-size:12px;list-style:none;display:flex;align-items:center;gap:8px}" +
        "summary::-webkit-details-marker{display:none}summary::before{content:\"›\";font-size:16px;transition:transform .15s}details[open] summary::before{transform:rotate(90deg)}</style>";
      const kop0 = '<div class="k"><span class="tt">' + esc(tr("Car from home battery")) + '</span><span class="eb">' + esc(tr("experiment")) + "</span></div>";
      let kop = kop0;
      if (a) {
        // 17-12-2026: only what happens tonight, from the real values, and a status line when it only runs in shadow mode
        const v0 = a.vrijgave && typeof a.vrijgave === "object" ? a.vrijgave : null;
        const bat = (Array.isArray(a.kwartieren) ? a.kwartieren : []).filter((q) => q.bron === "thuisbatterij");
        const REDEN = { experiment_uit: "the experiment is off", geen_pro: "Batterijplan Pro is not found", geen_waarde: "Batterijplan Pro shares no value yet", niet_actueel: "the value of Batterijplan Pro is not current",
          gezondheid: "the value of Batterijplan Pro is not healthy", te_oud: "the value of Batterijplan Pro is older than 30 minutes", te_weinig: "too little is left, the house goes first",
          niet_voordelig: "it is not worthwhile, keeping it is better", geen_zonverwachting: "there is no solar forecast yet", zon_morgen_te_laag: "tomorrow's sun is too low to fill it again",
          verkopen_gaat_voor: "selling later earns more than the car saves", wacht_op_prijzen: "Batterijplan Pro is waiting for the prices of the night",
          prijs_onvolledig: "the electricity price is not filled in completely", vrij: "it does not fit in the charge plan" };
        let zin;
        if (a.vrijgave_gebruikt && bat.length && Number(a.kwh_thuisbatterij) > 0) {
          const van = bat.map((q) => new Date(q.from).getTime()).filter(Number.isFinite), tot = bat.map((q) => new Date(q.till || q.from).getTime()).filter(Number.isFinite);
          const kwMax = Number(v0 && v0.vermogen_w) > 0 ? Number(v0.vermogen_w) / 1000 : Math.max(...bat.map((q) => Number(q.kw) || 0));
          zin = tr("Tonight the car charges {kwh} kWh from the home battery ({van}-{tot}, up to {kw} kW), the rest from the grid.").replace("{kwh}", num(Number(a.kwh_thuisbatterij), 1))
            .replace("{van}", van.length ? hm(new Date(Math.min(...van))) : "–").replace("{tot}", tot.length ? hm(new Date(Math.max(...tot))) : "–").replace("{kw}", num(kwMax, 1));
          if (v0 && v0.prijs_grens != null && Number.isFinite(Number(v0.prijs_grens))) zin += " " + tr("That pays off because grid power is then more expensive than {prijs} ct.").replace("{prijs}", num(Number(v0.prijs_grens), 1));
        } else {
          const code = !aan ? "experiment_uit" : (a.reden_niet || (v0 && v0.reden) || "");
          zin = tr("Tonight not from the home battery: {reden}. The car charges from the grid.").replace("{reden}", tr(REDEN[code] || "the reason is not known"));
        }
        const stat = [];
        if (((S[this.id("shadow")] || {}).state) === "on") stat.push("Status: shadow mode - EV-Control Pro does not steer the charger yet, this is only a calculation.");
        if (!aan) stat.push("Status: the experiment is off - the car charges as always.");
        if (aan && v0 && v0.stand && v0.stand !== "kijken") stat.push("Status: on - Batterijplan Pro controls the home battery(ies).");
        if (v0 && v0.stand === "kijken") stat.push("Status: shadow mode - Batterijplan Pro calculates along, but does not steer the home battery yet.");
        kop = kop0 + '<div class="w" style="margin-top:0">' + esc(zin) + "</div>" + stat.map((t) => '<div class="w">' + esc(tr(t)) + "</div>").join("");
      }
      if (!a) {
        this.shadowRoot.innerHTML = css + "<ha-card>" + kop + '<div class="w">' + esc(tr("No data yet. Batterijplan Pro must be installed and “Connect to EMS” must be on in the settings of EV-Control Pro.")) + "</div></ha-card>";
        return;
      }
      const v = a.vrijgave && typeof a.vrijgave === "object" ? a.vrijgave : null;
      let body = "";
      if (v) {
        const vrij = Number(v.kwh) > 0;
        body += '<div class="r">' + vak(num(v.kwh, 2) + " kWh", tr("Free for the car"), vrij ? BAT : MUTED) + vak(clock(v.van) + " – " + clock(v.tot), tr("Time"), BAT) + "</div>";
        body += '<div class="w"><b>' + esc(tr("Quality")) + ":</b> " + esc(waarde(v.kwaliteit)) + " · <b>" + esc(tr("Health")) + ":</b> " + esc(waarde(v.gezondheid)) + " · <b>" + esc(tr("Age")) + ":</b> " +
          (Number.isFinite(Number(v.leeftijd_s)) ? esc(num(Math.round(Number(v.leeftijd_s) / 60), 0) + " " + tr("min")) : "–") + "</div>";
        const pk = Array.isArray(v.per_kwartier) ? v.per_kwartier : [];
        if (pk.length) {
          const bl = blokken(pk, () => "");
          body += '<div class="w"><b>' + esc(tr("Per quarter (Batterijplan Pro)")) + "</b></div><div class=\"cols\">" + bl.map((x) => '<div class="bl"><i style="background:' + BAT + '"></i><b>' + esc(clock(x.from) + "–" + clock(x.till)) + "</b> <span>" +
            esc(num(x.items.reduce((t, q) => t + (Number(q.kwh) || 0), 0), 2) + " kWh · " + tr("Highest power") + " " + num(Math.max(...x.items.map((q) => Number(q.w) || 0)), 0) + " W") + "</span></div>").join("") + "</div>" +
            "<details><summary>" + esc(tr("All quarters")) + "</summary><table><tr><th>" + esc(tr("Time")) + "</th><th>kWh</th><th>W</th></tr>" +
            pk.map((q) => "<tr><td>" + esc(clock(q.from)) + "</td><td>" + esc(num(q.kwh, 2)) + "</td><td>" + esc(num(q.w, 0)) + "</td></tr>").join("") + "</table></details>";
        }
      } else body += '<div class="w">' + esc(tr("Batterijplan Pro shares no value yet.")) + "</div>";
      const NIET = { experiment_uit: "The experiment is off: the plan is all grid, as before.", geen_pro: "Batterijplan Pro is not found.", geen_waarde: "Batterijplan Pro shares no value yet.",
        niet_actueel: "The value of Batterijplan Pro is not current.", gezondheid: "The health of the value of Batterijplan Pro is not ok.", te_oud: "The value of Batterijplan Pro is older than 30 minutes." };
      body += '<div class="w" style="margin-top:12px"><b>' + esc(tr("Charge plan of EV-Control Pro")) + "</b> · " +
        (a.vrijgave_gebruikt ? esc(tr("In use")) : esc(tr("Not used")) + (a.reden_niet ? ": " + esc(NIET[a.reden_niet] ? tr(NIET[a.reden_niet]) : a.reden_niet) : "")) + "</div>";
      const kw = Array.isArray(a.kwartieren) ? a.kwartieren : [];
      if (kw.length) {
        body += '<div class="r">' + vak(num(a.kwh_thuisbatterij, 2) + " kWh", tr("From the home battery"), BAT) + vak(num(a.kwh_net, 2) + " kWh", tr("From the grid"), NET) + "</div>" +
          '<div class="cols">' + blokken(kw, (q) => q.bron).map((x) => '<div class="bl"><i style="background:' + (x.key === "thuisbatterij" ? BAT : NET) + '"></i><b>' + esc(clock(x.from) + "–" + clock(x.till)) + "</b> <span>" +
            esc(tr(x.key === "thuisbatterij" ? "home battery" : "grid") + " · " + num(x.items.reduce((t, q) => t + (Number(q.kw) || 0) * 0.25, 0), 2) + " kWh · " + num(Math.max(...x.items.map((q) => Number(q.kw) || 0)), 1) + " kW") + "</span></div>").join("") + "</div>" +
          "<details><summary>" + esc(tr("All quarters")) + "</summary><table><tr><th>" + esc(tr("Time")) + "</th><th>kW</th><th>" + esc(tr("Source")) + "</th></tr>" +
          kw.map((q) => "<tr><td>" + esc(clock(q.from)) + '</td><td>' + esc(num(q.kw, 2)) + '</td><td style="color:' + (q.bron === "thuisbatterij" ? BAT : NET) + '">' + esc(tr(q.bron === "thuisbatterij" ? "home battery" : "grid")) + "</td></tr>").join("") + "</table></details>";
      } else body += '<div class="w">' + esc(tr("No charging quarters in the plan.")) + "</div>";
      this.shadowRoot.innerHTML = css + "<ha-card>" + kop + body + "</ha-card>";
      // an opened list stays open when the card draws again
      this._dopen = this._dopen || {};
      this.shadowRoot.querySelectorAll("details").forEach((d, i) => { d.open = !!this._dopen[i]; d.addEventListener("toggle", () => { this._dopen[i] = d.open; }); });
    }
  }

  customElements.define("ll-strategy-dashboard-hesc", HescDashboardStrategy);
  window.customStrategies = window.customStrategies || [];
  window.customStrategies.push({ type: "hesc", strategyType: "dashboard", name: "EV-Control Pro · EV-Control Pro",
    description: "EV-Control Pro's dashboard as your own copy: solar charging, charge plan, settings and costs.",
    documentationURL: "https://github.com/satscan1/hesc-home-ev-solar-control" });

  customElements.define("hesc-solar-chart", HescSolarChart);
  customElements.define("hesc-solar-forecast", HescSolarForecast);
  customElements.define("hesc-price-chart", HescPriceChart);
  customElements.define("hesc-expected-solar", HescExpectedSolar);
  customElements.define("hesc-costs", HescCosts);
  customElements.define("hesc-option-button", HescOptionButton);
  customElements.define("hesc-style", HescStyle);
  customElements.define("hesc-auto-batterij", HescAutoBattery);

  // A dashboard opened while this file was still loading shows an (invisible) error card for each EV-Control Pro
  // card; Home Assistant replaces it once the card exists, but that signal is lost when the error card
  // was not on the page yet at that moment. Ask those cards to rebuild for up to 60 seconds after loading (17-12-2026: was 10 seconds;
  // once per page for all EV-Control Pro files, also panel.js and the tile card).
  if (!window.__hescRescue) {
    window.__hescRescue = true;
    const rescue = (root) => {
      root.querySelectorAll("hui-error-card").forEach((el) => {
        let cfg = "";
        try { cfg = JSON.stringify(el._config || el.config || {}); } catch (e) { /* ignore */ }
        const m = /"type":"custom:(hesc-[a-z0-9-]+)"/.exec(cfg);
        if (m ? !!customElements.get(m[1]) : /\bhesc-[a-z-]+/.test(cfg)) el.dispatchEvent(new Event("ll-rebuild", { bubbles: true, composed: true }));
      });
      root.querySelectorAll("*").forEach((el) => { if (el.shadowRoot) rescue(el.shadowRoot); });
    };
    [300, 1000, 2500, 5000, 10000, 15000, 20000, 30000, 40000, 50000, 60000].forEach((ms) => setTimeout(() => rescue(document), ms));
  }

  window.customCards = window.customCards || [];
  [
    ["hesc-solar-chart", "EV-Control Pro · Solar forecast vs actual · EV", "The last 12 hours: solar forecast, solar power and EV charging."],
    ["hesc-solar-forecast", "EV-Control Pro · Solar charging forecast", "Today and tomorrow per half hour, coloured by EV-Control Pro's start and keep-charging thresholds."],
    ["hesc-price-chart", "EV-Control Pro · Day-ahead prices", "Prices per quarter with the charge plan, the sun and cheap chances."],
    ["hesc-expected-solar", "EV-Control Pro · Expected solar charging", "When the car can charge on sun today and tomorrow."],
    ["hesc-costs", "EV-Control Pro · Charging costs", "Totals or tiles per day, week, month, quarter or year (view: totals or tiles)."],
    ["hesc-option-button", "EV-Control Pro · Option button", "One option of a select as a button."],
  ].forEach(([type, name, description]) => window.customCards.push({ type, name, description, preview: false, documentationURL: "https://github.com/satscan1/hesc-home-ev-solar-control" }));
};
  // Home Assistant's frontend swaps the browser's custom element registry for its own while it starts
  // (scoped registries). Cards defined before that would be lost, so wait until the frontend is there.
  const ready = () => !!window.customElements.get("home-assistant");
  if (ready()) { boot(); return; }
  let tries = 0;
  const wait = setInterval(() => {
    if (ready() || ++tries > 400) { clearInterval(wait); boot(); }  // at most 20 s
  }, 50);
})();
