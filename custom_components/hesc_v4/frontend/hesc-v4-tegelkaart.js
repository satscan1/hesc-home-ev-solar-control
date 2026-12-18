// Versie: 17-11-2026 (Batterijplan Pro 1.0.0 - schaduwkaart en Live-venster: vermogen per batterij, stroomverdeling, laatste minuten, dagoverzicht)
// Project tag: [BATTERIJPLAN PRO]
// Kaart "hesc-v4t-card". Config: taal: nl|en|de (default: profiel), entities (optioneel):
//   plan (sensor.hesc_v4t_plan), vandaag (sensor.hesc_v4t_verschil_vandaag), totaal (sensor.hesc_v4t_verschil_totaal).
// De kaart leest alleen de staat van deze sensoren. Ze roept geen service, geen websocket en geen API aan: Pro stuurt niets.
// Voordeel = netkosten van de Nul op de Meter (een batterij die alleen zonoverschot opslaat en een tekort dekt; Pro rekent die zelf) min de Pro-netkosten, op dezelfde prijzen, gemeten verbruik en zon: positief = Pro was goedkoper. Daaronder: tegenover alleen net. Werkelijk = wat het net echt kostte.
(function () {
  // (21-11-2026) The layers of windows and pop-ups. Everything that covers the page sits on the body (never inside a card: a card in Home Assistant can sit in a parent with a transform or containment,
  // and on a phone a fixed window there is cut off or hidden), and a pop-up always above the window it was opened from (a tile pop-up above the window Instellingen).
  var Z_VENSTER = 2147483000, Z_POP = 2147483100;
  var TXT = {
    nl: { titel: 'Batterijplan Pro', schaduw: 'Schaduw: stuurt niets', vandaag: 'Voordeel vandaag', vandaagSub: 'tegenover Nul op de Meter', totaal: 'Voordeel totaal', totaalSub: 'dagen vergeleken',
      plan: 'Plan: voordeel', planSub: 'tegenover alleen zelfverbruik, komende uren', grafiek: 'Batterijlading (kWh): werkelijk en Pro', werkelijk: 'werkelijk', pro: 'Pro', plant: 'Pro-plan',
      rijPro: 'Pro', rijEcht: 'echt', dagen: 'Per dag', dag: 'Dag', kZonder: 'Alleen net', kGewoon: 'Nul op de Meter', kWerk: 'werkelijk', proK: 'Pro', voordeelK: 'Voordeel', kw: 'kwartieren', geen: 'Nog geen vergelijking: Pro vergelijkt vanaf het eerstvolgende kwartier.', geenPlan: 'Nog geen plan',
      noot: 'Bedragen zijn netkosten tegen jouw prijzen. Voordeel = kosten van Nul op de Meter min kosten van Pro (positief = Pro was goedkoper); eronder tegenover alleen net. Werkelijk = wat het net echt kostte. In Schaduw stuurt Pro niets: dit is een schaduwvergelijking.', now: 'nu', loc: 'nl-NL',
      inst: 'Instellingen in gebruik', instLink: 'Instellingen wijzigen', iContract: 'Contract', iPrijzen: 'Prijzen', iTerug: 'Terugleververgoeding', iBat: 'Batterij', iPlan: 'Plan', iLand: 'Land', iVl: 'Vlaanderen', vast: 'Vast', dyn: 'Dynamisch', enkel: 'enkel tarief', dubbel: 'dubbel tarief', normaal: 'normaal', dal: 'dal', wk: 'weekend en feestdagen dal', basis: { excl: 'Nord Pool excl. BTW', incl: 'Nord Pool incl. BTW', 'all-in': 'Nord Pool all-in' }, btw: 'BTW', opslag: 'opslag', toeslag: 'toeslag', bonus: 'bonus overdag', laden: 'laden', ontladen: 'ontladen', rend: 'rendement', prijsverschil: 'ondergrens', marge: 'marge', limiet: 'limiet', piek: 'piek deze maand', tarKw: 'per kW per jaar', uur: 'u',
      kNaam: { vandaag: 'Vandaag', rapport: 'Rapport', instellingen: 'Instellingen', sensoren: 'Sensoren', piek: 'Piek' }, terug: 'Terug', sluiten: 'Sluiten', schaduwPil: 'Schaduw', schaduwSub: 'stuurt niets', stNu: 'Nu', stTot: 'tot', stDaarna: 'daarna', stBatt: 'Batterij', stPrijs: 'Prijs nu', stInkoop: 'inkoop', stTerug: 'terug', stGeen: 'Geen plan', stReden: { 'batterij onbekend': 'batterij onbekend', 'geen prijzen': 'geen prijzen (Nord Pool)', 'geen plan': 'nog geen plan', start: 'start' }, stVoordeel: 'Voordeel plan', stVoordeelSub: 'tegenover alleen zelfverbruik, komende uren', laden: 'laden', ontladen: 'ontladen', rust: 'rust', kwTitel: 'Lopend kwartier', kwSub: 'Vlaanderen: gemiddelde afname tot nu', kwGem: 'Gemiddeld tot nu', kwToe: 'Nog toegestaan', kwDoel: 'Doelgrens', kwVerbruikt: 'Verbruikt', kwBudget: 'van budget', kwUit: 'Vlaanderen staat uit',
      nieuwTx: 'Nieuwe versie — tik om te verversen', mSchaduw: 'Schaduw', mSturen: 'Sturen', mSchaduwTx: 'SCHADUW: Pro stuurt niets', mSturenTx: 'STUREN: Pro stuurt de batterijen', mGebl: 'STUREN GEBLOKKEERD', mConfirm: 'Pro gaat de batterijen aansturen. Weet je zeker dat niets anders (een andere regeling of de app van de fabrikant) dat tegelijk doet?', blok: { ander_stuurt: 'Pro stuurt nu niet: er stuurt op dit moment iets anders de batterij', ander_stuurt_vast: 'Pro stuurt nu niet: er stuurt op dit moment iets anders de batterij. Zet de schakelaar opnieuw op Sturen om weer te beginnen', start: 'Pro start op (stuurt zodra Home Assistant klaar is)' }, doetTitel: 'Wat Pro nu doet', zonOpv: 'zonoverschot opvangen', zouNu: 'Pro zou nu', doetNu: 'Pro doet nu', commandos: 'zou schrijven', geenCmd: 'niets te schrijven', modi: { zelfverbruik: 'zelfverbruik', laden_net: 'laden van het net', laden_zon: 'laden met zon', verkopen: 'terugleveren', stand_by: 'stand-by', stroomuitval: 'stroomuitval', stop: 'volledig stop' }, bronnen: { plan: 'plan', geen_plan: 'geen plan' }, redenen: { geen_plan: 'geen plan: zelfverbruik', laden_net: 'plan: laden van het net', laden_zon: 'plan: zonoverschot opslaan', verkopen: 'plan: terugleveren', stand_by: 'plan: vasthouden', stroomuitval: 'stroomuitval: de batterijen doen hun eigen noodstroom, Pro stuurt niets', stop: 'volledig stop', nom: 'nul op de meter', zelfverbruik: 'zelfverbruik', regel_ontladen: 'regel ontladen uit', regel_laden: 'regel laden uit', regel_terugleveren: 'regel terugleveren uit', soc_onder: 'batterij op de ondergrens', soc_boven: 'batterij vol', soc_onbekend: 'lading onbekend', geen_eenheid: 'geen batterij om te sturen aangezet', verkoop_soc: 'verkoopgrens bereikt', exportgrens: 'exportgrens', afnamegrens: 'afnamegrens (piek)', geen_netmeting: 'geen netmeting' },
      regTitel: 'Regels: wat Pro zou doen', regNaam: { regel_laden: 'Laden van het net', regel_vasthouden: 'Vasthouden voor later', regel_ontladen: 'Ontladen', regel_terugleveren: 'Terugleveren', regel_piekafvlakking: 'Piekafvlakking (Vlaanderen)' }, regAan: 'aan', regUit: 'uit', regZonder: 'Zonder deze regel zou Pro nu', regMet: 'Met deze regel zou Pro nu', regGelijk: 'hetzelfde doen', regKost: 'kost', regWint: 'levert', regOver: 'over het prijsvenster', regGeen: 'Nog geen vergelijking.', regPiek: 'verschil in vermogen',
      act: { L: 'laden van het net', Z: 'laden met zon', O: 'ontladen', V: 'terugleveren', H: 'vasthouden' } },
    en: { titel: 'Batterijplan Pro', schaduw: 'Shadow: controls nothing', vandaag: 'Benefit today', vandaagSub: 'versus Zero Grid', totaal: 'Benefit total', totaalSub: 'days compared',
      plan: 'Plan: benefit', planSub: 'versus plain self-consumption, coming hours', grafiek: 'Battery level (kWh): real and Pro', werkelijk: 'real', pro: 'Pro', plant: 'Pro plan',
      rijPro: 'Pro', rijEcht: 'real', dagen: 'Per day', dag: 'Day', kZonder: 'Grid only', kGewoon: 'Zero Grid', kWerk: 'real', proK: 'Pro', voordeelK: 'Benefit', kw: 'quarters', geen: 'No comparison yet: Pro compares from the next quarter on.', geenPlan: 'No plan yet',
      noot: 'Amounts are grid costs at your prices. Benefit = cost of Zero Grid minus cost of Pro (positive = Pro was cheaper); below it versus grid only. Real = what the grid really cost. In Shadow Pro controls nothing: this is a shadow comparison.', now: 'now', loc: 'en-GB',
      inst: 'Settings in use', instLink: 'Change settings', iContract: 'Contract', iPrijzen: 'Prices', iTerug: 'Feed-in price', iBat: 'Battery', iPlan: 'Plan', iLand: 'Country', iVl: 'Flanders', vast: 'Fixed', dyn: 'Dynamic', enkel: 'single rate', dubbel: 'dual rate', normaal: 'normal', dal: 'off-peak', wk: 'weekend and public holidays off-peak', basis: { excl: 'Nord Pool excl. VAT', incl: 'Nord Pool incl. VAT', 'all-in': 'Nord Pool all-in' }, btw: 'VAT', opslag: 'mark-up', toeslag: 'add-on', bonus: 'daytime bonus', laden: 'charge', ontladen: 'discharge', rend: 'efficiency', prijsverschil: 'floor', marge: 'margin', limiet: 'limit', piek: 'peak this month', tarKw: 'per kW per year', uur: 'h',
      kNaam: { vandaag: 'Today', rapport: 'Report', instellingen: 'Settings', sensoren: 'Sensors', piek: 'Peak' }, terug: 'Back', sluiten: 'Close', schaduwPil: 'Shadow', schaduwSub: 'controls nothing', stNu: 'Now', stTot: 'until', stDaarna: 'then', stBatt: 'Battery', stPrijs: 'Price now', stInkoop: 'buy', stTerug: 'feed-in', stGeen: 'No plan', stReden: { 'batterij onbekend': 'battery unknown', 'geen prijzen': 'no prices (Nord Pool)', 'geen plan': 'no plan yet', start: 'starting' }, stVoordeel: 'Plan benefit', stVoordeelSub: 'versus plain self-consumption, coming hours', laden: 'charging', ontladen: 'discharging', rust: 'idle', kwTitel: 'Running quarter', kwSub: 'Flanders: average import so far', kwGem: 'Average so far', kwToe: 'Still allowed', kwDoel: 'Target limit', kwVerbruikt: 'Used', kwBudget: 'of budget', kwUit: 'Flanders is off',
      nieuwTx: 'New version — tap to refresh', mSchaduw: 'Shadow', mSturen: 'Steer', mSchaduwTx: 'SHADOW: Pro controls nothing', mSturenTx: 'STEER: Pro controls the batteries', mGebl: 'STEERING BLOCKED', mConfirm: 'Pro will control the batteries. Are you sure nothing else (another controller or the app of the maker) is doing that at the same time?', blok: { ander_stuurt: 'Pro does not steer now: something else is steering the battery at the moment', ander_stuurt_vast: 'Pro does not steer now: something else is steering the battery at the moment. Set the switch to Steer again to start', start: 'Pro is starting (steers as soon as Home Assistant is ready)' }, doetTitel: 'What Pro does now', zonOpv: 'taking in solar surplus', zouNu: 'Pro would now', doetNu: 'Pro now', commandos: 'would write', geenCmd: 'nothing to write', modi: { zelfverbruik: 'self-consumption', laden_net: 'charge from the grid', laden_zon: 'charge from solar', verkopen: 'feed in', stand_by: 'standby', stroomuitval: 'power cut', stop: 'full stop' }, bronnen: { plan: 'plan', geen_plan: 'no plan' }, redenen: { geen_plan: 'no plan: self-consumption', laden_net: 'plan: charge from the grid', laden_zon: 'plan: store solar surplus', verkopen: 'plan: feed in', stand_by: 'plan: hold', stroomuitval: 'power cut: the batteries run their own emergency power, Pro controls nothing', stop: 'full stop', nom: 'Zero Grid', zelfverbruik: 'self-consumption', regel_ontladen: 'rule discharge is off', regel_laden: 'rule charge is off', regel_terugleveren: 'rule feed-in is off', soc_onder: 'battery at its floor', soc_boven: 'battery full', soc_onbekend: 'charge level unknown', geen_eenheid: 'no battery switched on for steering', verkoop_soc: 'sell limit reached', exportgrens: 'export limit', afnamegrens: 'import limit (peak)', geen_netmeting: 'no grid measurement' },
      regTitel: 'Rules: what Pro would do', regNaam: { regel_laden: 'Charge from the grid', regel_vasthouden: 'Hold for later', regel_ontladen: 'Discharge', regel_terugleveren: 'Feed in', regel_piekafvlakking: 'Peak shaving (Flanders)' }, regAan: 'on', regUit: 'off', regZonder: 'Without this rule Pro would now', regMet: 'With this rule Pro would now', regGelijk: 'do the same', regKost: 'costs', regWint: 'gains', regOver: 'over the price window', regGeen: 'No comparison yet.', regPiek: 'difference in power',
      act: { L: 'charge from the grid', Z: 'charge from solar', O: 'discharge', V: 'feed in', H: 'hold' } },
    de: { titel: 'Batterijplan Pro', schaduw: 'Schatten: steuert nichts', vandaag: 'Vorteil heute', vandaagSub: 'gegenüber Null am Zähler', totaal: 'Vorteil gesamt', totaalSub: 'Tage verglichen',
      plan: 'Plan: Vorteil', planSub: 'gegenüber reinem Eigenverbrauch, kommende Stunden', grafiek: 'Batteriestand (kWh): real und Pro', werkelijk: 'real', pro: 'Pro', plant: 'Pro-Plan',
      rijPro: 'Pro', rijEcht: 'real', dagen: 'Pro Tag', dag: 'Tag', kZonder: 'Nur Netz', kGewoon: 'Null am Zähler', kWerk: 'real', proK: 'Pro', voordeelK: 'Vorteil', kw: 'Viertelstunden', geen: 'Noch kein Vergleich: Pro vergleicht ab der nächsten Viertelstunde.', geenPlan: 'Noch kein Plan',
      noot: 'Beträge sind Netzkosten zu deinen Preisen. Vorteil = Kosten einer Null am Zähler minus Kosten von Pro (positiv = Pro war günstiger); darunter gegenüber nur Netz. Real = was das Netz wirklich kostete. Im Schatten steuert Pro nichts: dies ist ein Schattenvergleich.', now: 'jetzt', loc: 'de-DE',
      inst: 'Verwendete Einstellungen', instLink: 'Einstellungen ändern', iContract: 'Vertrag', iPrijzen: 'Preise', iTerug: 'Einspeisevergütung', iBat: 'Batterie', iPlan: 'Plan', iLand: 'Land', iVl: 'Flandern', vast: 'Fest', dyn: 'Dynamisch', enkel: 'Eintarif', dubbel: 'Zweitarif', normaal: 'normal', dal: 'Niedertarif', wk: 'Wochenende und Feiertage Niedertarif', basis: { excl: 'Nord Pool ohne MwSt.', incl: 'Nord Pool inkl. MwSt.', 'all-in': 'Nord Pool all-in' }, btw: 'MwSt.', opslag: 'Aufschlag', toeslag: 'Zuschlag', bonus: 'Bonus tagsüber', laden: 'Laden', ontladen: 'Entladen', rend: 'Wirkungsgrad', prijsverschil: 'Untergrenze', marge: 'Marge', limiet: 'Grenze', piek: 'Spitze diesen Monat', tarKw: 'pro kW und Jahr', uur: 'Uhr',
      kNaam: { vandaag: 'Heute', rapport: 'Bericht', instellingen: 'Einstellungen', sensoren: 'Sensoren', piek: 'Spitze' }, terug: 'Zurück', sluiten: 'Schließen', schaduwPil: 'Schatten', schaduwSub: 'steuert nichts', stNu: 'Jetzt', stTot: 'bis', stDaarna: 'danach', stBatt: 'Batterie', stPrijs: 'Preis jetzt', stInkoop: 'Bezug', stTerug: 'Einspeisung', stGeen: 'Kein Plan', stReden: { 'batterij onbekend': 'Batterie unbekannt', 'geen prijzen': 'keine Preise (Nord Pool)', 'geen plan': 'noch kein Plan', start: 'Start' }, stVoordeel: 'Plan-Vorteil', stVoordeelSub: 'gegenüber reinem Eigenverbrauch, kommende Stunden', laden: 'Laden', ontladen: 'Entladen', rust: 'Ruhe', kwTitel: 'Laufende Viertelstunde', kwSub: 'Flandern: Durchschnittsbezug bisher', kwGem: 'Durchschnitt bisher', kwToe: 'Noch erlaubt', kwDoel: 'Zielgrenze', kwVerbruikt: 'Verbraucht', kwBudget: 'vom Budget', kwUit: 'Flandern ist aus',
      nieuwTx: 'Neue Version — zum Aktualisieren tippen', mSchaduw: 'Schatten', mSturen: 'Steuern', mSchaduwTx: 'SCHATTEN: Pro steuert nichts', mSturenTx: 'STEUERN: Pro steuert die Batterien', mGebl: 'STEUERN BLOCKIERT', mConfirm: 'Pro wird die Batterien steuern. Sicher, dass nichts anderes (eine andere Regelung oder die App des Herstellers) das gleichzeitig tut?', blok: { ander_stuurt: 'Pro steuert jetzt nicht: gerade steuert etwas anderes die Batterie', ander_stuurt_vast: 'Pro steuert jetzt nicht: gerade steuert etwas anderes die Batterie. Stelle den Schalter erneut auf Steuern, um wieder zu beginnen', start: 'Pro startet (steuert, sobald Home Assistant bereit ist)' }, doetTitel: 'Was Pro jetzt tut', zonOpv: 'Solarüberschuss aufnehmen', zouNu: 'Pro würde jetzt', doetNu: 'Pro jetzt', commandos: 'würde schreiben', geenCmd: 'nichts zu schreiben', modi: { zelfverbruik: 'Eigenverbrauch', laden_net: 'Laden aus dem Netz', laden_zon: 'Laden mit Solar', verkopen: 'Einspeisen', stand_by: 'Standby', stroomuitval: 'Stromausfall', stop: 'vollständiger Stopp' }, bronnen: { plan: 'Plan', geen_plan: 'kein Plan' }, redenen: { geen_plan: 'kein Plan: Eigenverbrauch', laden_net: 'Plan: Laden aus dem Netz', laden_zon: 'Plan: Solarüberschuss speichern', verkopen: 'Plan: Einspeisen', stand_by: 'Plan: Halten', stroomuitval: 'Stromausfall: die Batterien liefern ihren eigenen Notstrom, Pro steuert nichts', stop: 'vollständiger Stopp', nom: 'Null am Zähler', zelfverbruik: 'Eigenverbrauch', regel_ontladen: 'Regel Entladen aus', regel_laden: 'Regel Laden aus', regel_terugleveren: 'Regel Einspeisen aus', soc_onder: 'Batterie an der Untergrenze', soc_boven: 'Batterie voll', soc_onbekend: 'Ladestand unbekannt', geen_eenheid: 'keine Batterie zum Steuern eingeschaltet', verkoop_soc: 'Verkaufsgrenze erreicht', exportgrens: 'Exportgrenze', afnamegrens: 'Bezugsgrenze (Spitze)', geen_netmeting: 'keine Netzmessung' },
      regTitel: 'Regeln: was Pro täte', regNaam: { regel_laden: 'Laden aus dem Netz', regel_vasthouden: 'Für später halten', regel_ontladen: 'Entladen', regel_terugleveren: 'Einspeisen', regel_piekafvlakking: 'Spitzenkappung (Flandern)' }, regAan: 'an', regUit: 'aus', regZonder: 'Ohne diese Regel täte Pro jetzt', regMet: 'Mit dieser Regel täte Pro jetzt', regGelijk: 'dasselbe', regKost: 'kostet', regWint: 'bringt', regOver: 'über das Preisfenster', regGeen: 'Noch kein Vergleich.', regPiek: 'Leistungsunterschied',
      act: { L: 'Laden aus dem Netz', Z: 'Laden mit Solar', O: 'Entladen', V: 'Einspeisen', H: 'Halten' } }
  };
  var GROEN = '#1dab52', ORANJE = '#f59e0b', TEAL = '#06B6D4', GEEL = '#facc15';
  var ACT = { L: '#3b82f6', Z: '#94a3b8', O: '#22c55e', V: '#ec4899', H: '#f59e0b' };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // the (i) button: the own icon of the house style (info.svg), coloured by the text colour via a mask
  function infoIc(extra, titel) { var u = IMG_BASE + 'info.svg?v=1'; return '<span class="i" ' + extra + ' title="' + esc(titel) + '" role="button" tabindex="0" style="display:inline-block;width:18px;height:18px;vertical-align:-3px;cursor:pointer;color:#8ab4f8;background:currentColor;-webkit-mask:url(' + u + ') center/contain no-repeat;mask:url(' + u + ') center/contain no-repeat"></span>'; }
  // an own icon of the house style next to a title (name of a file in img/, without .svg)
  function eigenIc(naam) { if (!/^[a-z0-9_-]+$/.test(String(naam))) return ''; var u = IMG_BASE + naam + '.svg?v=1'; return '<span class="ti" style="display:inline-block;width:22px;height:22px;flex:none;color:var(--primary-text-color);background:currentColor;-webkit-mask:url(' + u + ') center/contain no-repeat;mask:url(' + u + ') center/contain no-repeat"></span>'; }
  function num(v) { var n = Number(v); return isFinite(n) && v !== null && v !== '' ? n : null; }
  // which build the browser really runs: the address of this file carries the hash of the file (?v=...), shown small in the button row; JS_VERSIE is the date of the code itself
  var JS_VERSIE = '18-11-2026';
  var BOUW = (function () {
    try { var e = performance.getEntriesByType('resource').filter(function (x) { return /hesc-v4-tegelkaart\.js/.test(x.name); }), m = e.length ? /[?&]v=([0-9a-f]+)/.exec(e[e.length - 1].name) : null; return m ? m[1] : ''; } catch (x) { return ''; }
  })();
  // After a restart a page that was open keeps running the OLD files (the address of a file carries a new hash only for a page that is loaded again). The sensor Uitvoering says which versions this start serves:
  // a card file that this page does not have yet is loaded here (only the files of this list, from Pro's own folder, with a hash from the sensor), and a file that is loaded in another version
  // makes the button row say "new version, tap to refresh". Nothing is replaced silently: a file that is already running cannot be swapped.
  var KAART_PAD = '/hesc_v4_frontend/';
  var KAART_TEST = {
    'hesc-v4-tegelkaart.js': function () { return true; }
  };
  function geladenVersie(naam) {
    try { var e = performance.getEntriesByType('resource').filter(function (x) { return x.name.indexOf('/' + naam) >= 0; }), m = e.length ? /[?&]v=([0-9a-f]+)/.exec(e[e.length - 1].name) : null; return m ? m[1] : ''; } catch (x) { return ''; }
  }
  function laadBestanden(namen, srv) {
    var i = 0;
    namen.sort(function (a, b) { return (b.indexOf('adapter') >= 0 ? 1 : 0) - (a.indexOf('adapter') >= 0 ? 1 : 0); });  // the adapter first: the copied cards ask it for their data
    (function volgende() {
      if (i >= namen.length) return;
      var n = namen[i++], el = document.createElement('script');
      el.type = 'module'; el.src = KAART_PAD + n + '?v=' + srv[n]; el.onload = volgende; el.onerror = volgende; document.head.appendChild(el);
    })();
  }
  function kaartenControle(h) {
    var s = h && h.states && h.states['sensor.hesc_v4t_uitvoering'], srv = s && s.attributes && s.attributes.kaarten, nieuw = false, wacht = [];
    if (!srv || typeof srv !== 'object') return false;
    Object.keys(KAART_TEST).forEach(function (n) {
      var v = srv[n]; if (typeof v !== 'string' || !/^[0-9a-f]{4,64}$/.test(v)) return;
      var g = n === 'hesc-v4-tegelkaart.js' ? BOUW : geladenVersie(n);
      if (KAART_TEST[n]()) { if (g && g !== v) nieuw = true; return; }
      if (g) return;  // asked for and on its way
      window.__hv4tLaad = window.__hv4tLaad || {};
      if (!window.__hv4tLaad[n]) { window.__hv4tLaad[n] = 1; wacht.push(n); }
    });
    if (wacht.length) laadBestanden(wacht, srv);
    return nieuw;
  }
  try { window.hescV4TegelBouw = { js: JS_VERSIE, bouw: BOUW }; console.info('EV-Control Pro tegelkaart ' + JS_VERSIE + (BOUW ? ' (' + BOUW + ')' : '')); } catch (x) { /* no console */ }
  // A card is drawn again when a state changes (every ~10 s). On a phone (touch scrolling) a redraw that replaces the elements under the finger, or that sets the scroll
  // position again, makes the screen jump. So bewaarRoot makes every redraw of a card change only what really differs: the new HTML is compared with what is on the screen
  // and only the changed text, attributes and elements are touched (nothing changed = nothing touched). Elements that carry an event listener are kept as they are
  // when they did not change, so their listeners stay and are not added twice. The scroll positions of the window around the card (also through slots), of lists in
  // the card and the focus with typed text and cursor are kept too, and a scroll position is only set when it really moved.
  var BP_RONDE = { nodes: [], plan: false };
  (function () {  // remember which elements got a listener, and do not give a kept element the same listeners again in the same redraw
    if (typeof EventTarget === 'undefined' || EventTarget.prototype.__hv4tBewaar) return;
    var orig = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (t, f, o) {
      if (this && this.nodeType === 1) { if (this.__hv4tRonde) return; this.__hv4tL = true; }
      return orig.call(this, t, f, o);
    };
    EventTarget.prototype.__hv4tBewaar = true;
  })();
  function bpHoud(n) {
    var all = [n].concat(n.querySelectorAll ? Array.prototype.slice.call(n.querySelectorAll('*')) : []);
    all.forEach(function (x) { x.__hv4tRonde = true; BP_RONDE.nodes.push(x); });
    if (!BP_RONDE.plan) { BP_RONDE.plan = true; Promise.resolve().then(function () { BP_RONDE.nodes.forEach(function (x) { x.__hv4tRonde = false; }); BP_RONDE.nodes = []; BP_RONDE.plan = false; }); }
  }
  function bpAttrs(a, b, actief) {
    var i, x;
    for (i = b.attributes.length - 1; i >= 0; i--) { x = b.attributes[i]; if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); }
    for (i = a.attributes.length - 1; i >= 0; i--) { x = a.attributes[i]; if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName) && a !== actief) {  // the shown value follows the new HTML, except in the field the user is typing in
      if (a.value !== b.value) a.value = b.value;
      if ('checked' in a && a.checked !== b.checked) a.checked = b.checked;
    }
  }
  function bpSync(oud, nieuw, actief) {
    var nn = Array.prototype.slice.call(nieuw.childNodes), i, a, b;
    for (i = 0; i < nn.length; i++) {
      a = oud.childNodes[i]; b = nn[i];
      if (!a) { oud.appendChild(b); continue; }
      if (a.nodeType !== b.nodeType || (a.nodeType === 1 && (a.nodeName !== b.nodeName || a.namespaceURI !== b.namespaceURI))) { oud.replaceChild(b, a); continue; }
      if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; continue; }
      if (a.hasAttribute('data-dyn') && b.hasAttribute('data-dyn')) continue;  // state that a script keeps on the page (the line and the box of the hover): a redraw leaves it
      if (a.__hv4tL) {  // an element with listeners: kept when it is the same, otherwise built again (the redraw wires it again)
        if (a.outerHTML === b.outerHTML) bpHoud(a); else oud.replaceChild(b, a);
        continue;
      }
      bpAttrs(a, b, actief);
      bpSync(a, b, actief);
    }
    while (oud.childNodes.length > nn.length) oud.removeChild(oud.lastChild);
  }
  function bewaarRoot(root) {
    if (!root || root.__hv4tBewaard) return root;
    var d = null, p = Object.getPrototypeOf(root), plain = '';
    while (p && !d) { d = Object.getOwnPropertyDescriptor(p, 'innerHTML'); p = Object.getPrototypeOf(p); }
    var zet = d && d.set ? function (v) { d.set.call(root, v); } : function (v) { plain = v; }, haal = d && d.get ? function () { return d.get.call(root); } : function () { return plain; };
    var kan = function () { try { return typeof document !== 'undefined' && root.nodeType === 11 && root.childNodes && root.childNodes.length > 0 && 'content' in document.createElement('template'); } catch (e) { return false; } };
    var op = function (n) { return n.assignedSlot || n.parentElement || (n.getRootNode && n.getRootNode() && n.getRootNode().host) || null; };  // up the tree as drawn, also through slots
    var vang = function () {
      var st = { sc: [], inner: [], foc: null }, n = root.host, i, els, a;
      while (n) { if (n.scrollTop > 0 || n.scrollLeft > 0) st.sc.push([n, n.scrollTop, n.scrollLeft]); n = op(n); }
      var se = typeof document !== 'undefined' && document.scrollingElement; if (se && (se.scrollTop > 0 || se.scrollLeft > 0)) st.sc.push([se, se.scrollTop, se.scrollLeft]);
      els = root.querySelectorAll ? root.querySelectorAll('*') : [];
      for (i = 0; i < els.length; i++) if (els[i].scrollTop > 0 || els[i].scrollLeft > 0) st.inner.push([i, els[i].tagName, els[i].scrollTop, els[i].scrollLeft]);
      a = root.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
        var fl = root.querySelectorAll('input,textarea,select');
        for (i = 0; i < fl.length; i++) if (fl[i] === a) st.foc = { i: i, v: a.value, s: a.selectionStart, e: a.selectionEnd, rng: a.type === 'range' };
      }
      return st;
    };
    var zetBack = function (st) {
      st.sc.forEach(function (x) { if (x[0].scrollTop !== x[1]) x[0].scrollTop = x[1]; if (x[0].scrollLeft !== x[2]) x[0].scrollLeft = x[2]; });  // only when it really moved: a scroll that is still going on is not interrupted
      var els = root.querySelectorAll ? root.querySelectorAll('*') : [];
      st.inner.forEach(function (x) { var e = els[x[0]]; if (e && e.tagName === x[1]) { if (e.scrollTop !== x[2]) e.scrollTop = x[2]; if (e.scrollLeft !== x[3]) e.scrollLeft = x[3]; } });
    };
    Object.defineProperty(root, 'innerHTML', { configurable: true, get: haal, set: function (v) {
      var st = vang(), s = String(v);
      if (kan()) { var tpl = document.createElement('template'); tpl.innerHTML = s; bpSync(root, tpl.content, root.activeElement); } else zet(s);
      zetBack(st);
      if (st.foc) {
        var fl = root.querySelectorAll('input,textarea,select'), e = fl[st.foc.i];
        if (e && e !== root.activeElement) { try { e.focus({ preventScroll: true }); if (!st.foc.rng && e.value !== st.foc.v) e.value = st.foc.v; if (st.foc.s !== null && e.setSelectionRange) e.setSelectionRange(st.foc.s, st.foc.e); } catch (err) { /* a field type without a cursor */ } }
      }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { zetBack(st); });  // once more after the browser has laid the new content out
    } });
    root.__hv4tBewaard = true;
    return root;
  }
  window.hescV4BewaarRoot = bewaarRoot;  // the copied 2.x cards (hesc-v4t2-*.js) use it too

  class BatterijplanProCard extends HTMLElement {
    static get bewaar() { return bewaarRoot; }
    setConfig(c) {
      var e = (c && c.entities) || {};
      this._c = Object.assign({ taal: '', onderdelen: ['blokken', 'grafiek', 'dagen', 'instellingen', 'noot'] }, c || {});
      this._ids = { plan: e.plan || 'sensor.hesc_v4t_plan', vandaag: e.vandaag || 'sensor.hesc_v4t_verschil_vandaag', totaal: e.totaal || 'sensor.hesc_v4t_verschil_totaal' };
      if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' }));
      this._sig = null;
    }
    getCardSize() { return 6; }
    _t() { var l = (this._c && this._c.taal) || String((this._h && this._h.language) || 'nl').slice(0, 2); return TXT[l] || TXT.nl; }
    set hass(h) {
      this._h = h;
      var st = h.states || {}, ids = this._ids;
      var p = st[ids.plan], v = st[ids.vandaag], t = st[ids.totaal];
      var sig = [p, v, t, st['sensor.hesc_v4t_uitvoering']].map(function (s) { return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + '|' + (h.themes && h.themes.darkMode);
      this._p = p; this._v = v; this._tot = t; this._u = st['sensor.hesc_v4t_uitvoering'];
      if (sig === this._sig) return;
      this._sig = sig;
      this._render();
    }
    _geld(v) {
      var t = this._t();
      if (v === null || v === undefined || !isFinite(v)) return { tx: '–', kl: 'var(--secondary-text-color)' };
      var f = function (x) { return Math.abs(x).toLocaleString(t.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      if (v > 0.005) return { tx: '+ € ' + f(v), kl: GROEN };
      if (v < -0.005) return { tx: '– € ' + f(v), kl: ORANJE };
      return { tx: '€ ' + f(0), kl: 'var(--secondary-text-color)' };
    }
    _uur(ts) { return new Date(ts * 1000).toLocaleTimeString(this._t().loc, { hour: '2-digit', minute: '2-digit' }); }
    _chart(t) {
      var a = (this._p && this._p.attributes) || {}, d = (this._v && this._v.attributes) || {};
      var plan = Array.isArray(a.punten) ? a.punten : [], rows = Array.isArray(d.kwartieren) ? d.kwartieren : [];
      if (!plan.length && !rows.length) return '<div class="w">' + esc(t.geenPlan) + '</div>';
      var cap = 0, i;
      for (i = 0; i < plan.length; i++) cap = Math.max(cap, num(plan[i][7]) || 0);
      for (i = 0; i < rows.length; i++) cap = Math.max(cap, num(rows[i][9]) || 0, num(rows[i][10]) || 0);
      cap = Math.max(2, Math.ceil(cap + 0.5));
      var first = rows.length ? rows[0][0] : plan[0][0], last = plan.length ? plan[plan.length - 1][0] : rows[rows.length - 1][0];
      var W = 640, H = 210, L = 8, R = 28, Tp = 10, B = 52, x0 = L, xn = W - R, y0 = H - B;
      var span = Math.max(last - first + 900, 900), bw = (xn - x0) / (span / 900);
      var X = function (ts) { return x0 + (ts - first) / span * (xn - x0); }, Y = function (kwh) { return y0 - (y0 - Tp) * Math.max(0, Math.min(kwh, cap)) / cap; };
      var svg = '', k;
      for (k = 0; k <= cap; k += (cap > 8 ? 4 : 2)) svg += '<line x1="' + x0 + '" x2="' + xn + '" y1="' + Y(k) + '" y2="' + Y(k) + '" stroke="rgba(148,163,184,.12)" stroke-dasharray="2 4"/><text x="' + (xn + 4) + '" y="' + (Y(k) + 3) + '" font-size="10" fill="var(--secondary-text-color)">' + k + '</text>';
      function lijn(pts, kl, dash) {
        if (pts.length < 2) return '';
        return '<path d="M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + '" fill="none" stroke="' + kl + '" stroke-width="2.2"' + (dash ? ' stroke-dasharray="6 4"' : '') + '/>';
      }
      var real = [], pro = [], pl = [];
      rows.forEach(function (r) { var rl = num(r[10]), p2 = num(r[9]); if (rl !== null) real.push([X(r[0]), Y(rl)]); if (p2 !== null) pro.push([X(r[0] + 900), Y(p2)]); });
      plan.forEach(function (p) { var lv = num(p[7]); if (lv !== null) pl.push([X(p[0] + 900), Y(lv)]); });
      if (rows.length && plan.length) { var lr = rows[rows.length - 1], pr = num(lr[9]); if (pr !== null) pl.unshift([X(lr[0] + 900), Y(pr)]); }
      svg += lijn(pl, TEAL, true) + lijn(pro, TEAL, false) + lijn(real, GEEL, false);
      var rijY = y0 + 8, titel = function (ts, pa, ra) { var tx = t.act; return esc(this._uur(ts) + '  ' + t.rijPro + ': ' + (tx[pa] || '–') + (ra ? ' · ' + t.rijEcht + ': ' + (tx[ra] || '–') : '')); }.bind(this);
      var seen = {};
      rows.forEach(function (r) {
        seen[r[0]] = 1;
        svg += '<rect x="' + X(r[0]) + '" y="' + rijY + '" width="' + (bw + 0.2) + '" height="9" fill="' + (ACT[r[1]] || 'rgba(148,163,184,.25)') + '"><title>' + titel(r[0], r[1], r[2]) + '</title></rect>';
        svg += '<rect x="' + X(r[0]) + '" y="' + (rijY + 12) + '" width="' + (bw + 0.2) + '" height="9" fill="' + (ACT[r[2]] || 'rgba(148,163,184,.25)') + '"><title>' + titel(r[0], r[1], r[2]) + '</title></rect>';
      });
      plan.forEach(function (p) {
        if (seen[p[0]]) return;
        svg += '<rect x="' + X(p[0]) + '" y="' + rijY + '" width="' + (bw + 0.2) + '" height="9" fill="' + (ACT[p[6]] || 'rgba(148,163,184,.25)') + '" opacity=".55"><title>' + titel(p[0], p[6], null) + '</title></rect>';
      });
      svg += '<text x="' + x0 + '" y="' + (rijY + 8) + '" font-size="8" fill="#0b1220" font-weight="700"> ' + esc(t.rijPro) + '</text><text x="' + x0 + '" y="' + (rijY + 20) + '" font-size="8" fill="#0b1220" font-weight="700"> ' + esc(t.rijEcht) + '</text>';
      svg += '<line x1="' + x0 + '" x2="' + xn + '" y1="' + y0 + '" y2="' + y0 + '" stroke="rgba(148,163,184,.35)"/>';
      var nu = Math.floor(Date.now() / 60000) * 60;  // the marker of "now" moves once a minute: a redraw in between changes nothing
      if (nu >= first && nu <= last + 900) svg += '<line x1="' + X(nu) + '" x2="' + X(nu) + '" y1="' + Tp + '" y2="' + y0 + '" stroke="' + TEAL + '" stroke-width="1.5"/><text x="' + X(nu) + '" y="' + (Tp - 1) + '" font-size="9" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(t.now) + '</text>';
      for (var ts = Math.ceil(first / 10800) * 10800; ts <= last; ts += 10800) svg += '<text x="' + X(ts) + '" y="' + (H - 8) + '" font-size="10" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(this._uur(ts)) + '</text>';
      var leg = '<span><i style="background:' + GEEL + '"></i>' + esc(t.werkelijk) + '</span><span><i style="background:' + TEAL + '"></i>' + esc(t.pro) + '</span><span><i class="st" style="border-color:' + TEAL + '"></i>' + esc(t.plant) + '</span>' +
        ['L', 'Z', 'O', 'V', 'H'].map(function (c) { return '<span><i style="background:' + ACT[c] + '"></i>' + esc(t.act[c]) + '</span>'; }).join('');
      return '<div class="gt">' + esc(t.grafiek) + '</div><svg viewBox="0 0 ' + W + ' ' + H + '">' + svg + '</svg><div class="lg">' + leg + '</div>';
    }
    _tabel(t) {
      var a = (this._tot && this._tot.attributes) || {}, days = Array.isArray(a.dagen) ? a.dagen.slice(0, 7) : [];
      if (!days.length) return '';
      var self = this, eu = function (x) { return '€ ' + Number(x).toLocaleString(t.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      var rows = days.map(function (r) {
        var ok = !!num(r.vergeleken), f = function (x) { return (num(x) === null || !ok) ? '–' : eu(x); }, g = self._geld(ok ? num(r.voordeel) : null), gz = self._geld(ok ? num(r.voordeel_zonder) : null);
        var dag = new Date(String(r.dag) + 'T12:00:00').toLocaleDateString(t.loc, { weekday: 'short', day: 'numeric', month: 'short' });
        return '<tr><td>' + esc(dag) + '</td><td class="n">' + esc(f(r.zonder)) + '</td><td class="n">' + esc(f(r.gewoon)) + '</td><td class="n">' + esc(f(r.pro)) + '</td><td class="n" style="color:' + g.kl + ';font-weight:600">' + esc(g.tx) +
          '<div class="s" style="font-weight:400;color:' + gz.kl + '">' + esc(gz.tx) + '</div></td><td class="n s">' + esc(f(r.echt)) + '</td><td class="n s">' + esc(r.vergeleken) + ' ' + esc(t.kw) + '</td></tr>';
      }).join('');
      return '<div class="gt">' + esc(t.dagen) + '</div><table><tr><th>' + esc(t.dag) + '</th><th class="n">' + esc(t.kZonder) + '</th><th class="n">' + esc(t.kGewoon) + '</th><th class="n">' + esc(t.proK) + '</th><th class="n">' + esc(t.voordeelK) + '</th><th class="n s">' + esc(t.kWerk) + '</th><th></th></tr>' + rows + '</table>';
    }
    _regels(t) {
      var u = this._u, a = (u && u.attributes) || {}, rg = Array.isArray(a.regels) ? a.regels : [];
      if (!rg.length) return '<div class="gt">' + esc(t.regTitel) + '</div><div class="w">' + esc(t.regGeen) + '</div>';
      var f = function (x, d) { return Number(x).toLocaleString(t.loc, { minimumFractionDigits: d, maximumFractionDigits: d }); };
      var rows = rg.map(function (r) {
        var act = r.anders_actie ? (t.act[r.anders_actie] || (t.modi || {})[r.anders_actie] || r.anders_actie) : null, nu = r.nu;
        var zelfde = act !== null && (r.anders_actie === nu || r.verschil_eur === 0), tx;
        if (act === null) tx = t.regGeen;
        else {
          tx = (r.aan ? t.regZonder : t.regMet) + ' ' + (zelfde ? t.regGelijk : act);
          if (typeof r.verschil_eur === 'number' && Math.abs(r.verschil_eur) >= 0.005) tx += ' · ' + (r.verschil_eur > 0 === r.aan ? t.regWint : t.regKost) + ' € ' + f(Math.abs(r.verschil_eur), 2) + ' ' + t.regOver;
          else if (typeof r.verschil_w === 'number' && r.verschil_w !== 0) tx += ' · ' + t.regPiek + ' ' + f(r.verschil_w / 1000, 2) + ' kW';
        }
        return '<tr><td>' + esc((t.regNaam || {})[r.regel] || r.regel) + '</td><td>' + esc(r.aan ? t.regAan : t.regUit) + '</td><td>' + esc(tx) + '</td></tr>';
      }).join('');
      return '<div class="gt">' + esc(t.regTitel) + '</div><table>' + rows + '</table>';
    }
    _inst(t) {
      var a = (this._p && this._p.attributes) || {}, i = a.instellingen;
      if (!i || typeof i !== 'object') return '';
      var f = function (x, d) { var n = Number(x); return isFinite(n) ? n.toLocaleString(t.loc, { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'; };
      var eur = function (x) { return f(Number(x) * 100, 2) + ' ct'; }, p = i.prijzen  /* (22-11-2026) amounts per kWh in ct with two decimals, like in the settings */ || {}, b = i.batterij || null, r = [];
      var kop = (i.contract === 'vast' ? t.vast + ' · ' + (i.tarief === 'dubbel' ? t.dubbel : t.enkel) : t.dyn + ' · ' + (t.basis[p.basis] || ''));
      r.push([t.iContract, kop]);
      if (i.contract === 'vast') {
        r.push([t.iPrijzen, i.tarief === 'dubbel' ? t.normaal + ' ' + eur(p.dag) + ' · ' + t.dal + ' ' + eur(p.nacht) + ' (' + p.nacht_van + '–' + p.nacht_tot + ' ' + t.uur + (p.weekend_dal ? ', ' + t.wk : '') + ')' : eur(p.vast) + '/kWh']);
        r.push([t.iTerug, eur(i.terugleverprijs) + '/kWh']);
      } else {
        r.push([t.iPrijzen, t.btw + ' ' + f(p.btw, 0) + ' % · ' + t.opslag + ' ' + eur(p.opslag) + (p.belasting ? ' · ' + t.belasting + ' ' + eur(p.belasting) : '') + ' · ' + t.toeslag + ' ' + eur(p.toeslag) + (p.opslag_pct ? ' · ' + t.opslagPct + ' ' + f(p.opslag_pct, 1) + ' %' : '') + ' · ' + t.bonus + ' ' + f(p.bonus, 0) + ' %']);
      }
      if (b) r.push([t.iBat, (b.bruikbaar_kwh ? f(b.bruikbaar_kwh, 1) + ' kWh ' + t.bruikbaar + ' (' + f(b.capaciteit_kwh, 1) + ' ' + t.nominaal + ') · ' : '') + f(b.soc_min, 0) + '–' + f(b.soc_max, 0) + ' % · ' + t.laden + ' ' + f(b.laden_kw, 1) + ' kW · ' + t.ontladen + ' ' + f(b.ontladen_kw, 1) + ' kW']);
      r.push([t.iPlan, t.rend + ' ' + f(i.rendement, 1) + ' % · ' + t.prijsverschil + ' ' + f(i.prijsverschil, 0) + ' ct · ' + t.marge + ' ' + f(i.marge, 1) + ' kWh']);
      r.push([t.iLand, String(i.land || '').toUpperCase()]);
      if (i.vlaanderen) r.push([t.iVl, t.limiet + ' ' + f(i.limiet_kw, 1) + ' kW · ' + t.piek + ' ' + f(i.piek_kw, 1) + ' kW · ' + eur(i.tarief_kw_jaar, 2) + ' ' + t.tarKw]);
      return '<div class="gt">' + esc(t.inst) + '</div><table>' + r.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>' +
        '<div class="w"><a href="/config/integrations/integration/hesc_v4t" target="_top">' + esc(t.instLink) + '</a></div>';
    }
    _render() {
      var self = this, t = this._t(), a = (this._p && this._p.attributes) || {}, onder = this._c.onderdelen || [], aan = function (k) { return onder.indexOf(k) >= 0; };
      var vd = this._v && num(this._v.state) !== null ? num(this._v.state) : null;
      var vt = this._tot && num(this._tot.state) !== null ? num(this._tot.state) : null;
      var dagen = this._tot && this._tot.attributes ? num(this._tot.attributes.dagen_aantal) : null;
      var pl = num(a.besparing_zelf), vzd = this._v && this._v.attributes ? num(this._v.attributes.voordeel_zonder) : null, vzt = this._tot && this._tot.attributes ? num(this._tot.attributes.voordeel_zonder) : null;
      var zsub = function (x) { return x === null ? '' : ' · ' + t.bovZonder + ' ' + self._geld(x).tx; };
      var blok = function (g, lab, sub, groot) { return '<div class="b' + (groot ? ' t' : '') + '"><div class="g" style="color:' + g.kl + '">' + esc(g.tx) + '</div><div class="o">' + esc(lab) + '</div><div class="s">' + esc(sub) + '</div></div>'; };
      var d = new Date(), datum = d.toLocaleDateString(t.loc, { weekday: 'long', day: 'numeric', month: 'long' });
      var cj = this._tot && this._tot.attributes ? this._tot.attributes.contractjaar : null, cjTx = '';
      if (cj && cj.nog_niet_ingegaan) {
        var cjd = String(cj.nog_niet_ingegaan).split('-').reverse().join('-');
        cjTx = '<div class="s" style="margin-top:6px">' + esc(t.cjGaatIn) + ' ' + esc(cjd) + '</div>';
      } else if (cj && cj.dagen > 0 && typeof cj.voordeel === 'number') {
        var cjd = String(cj.vanaf || '').split('-').reverse().join('-'), cjg = this._geld(cj.voordeel);
        cjTx = '<div class="s" style="margin-top:6px">' + esc(cj.bekend ? t.cjContract : t.cjJaar) + ' (' + esc(t.cjSinds) + ' ' + esc(cjd) + '): <b style="color:' + cjg.kl + '">' + esc(cjg.tx) + '</b> · ' + cj.dagen + ' ' + esc(t.cjDagen) + (cj.eerste && cj.eerste > cj.vanaf ? ' · ' + esc(t.cjEerste) + ' ' + esc(String(cj.eerste).split('-').reverse().join('-')) : '') + '</div>';
      }
      var leeg = (vd === null && vt === null) ? '<div class="w">' + esc(t.geen) + '</div>' : '';
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.k{display:flex;align-items:baseline;gap:6px 14px;flex-wrap:wrap;margin-bottom:6px}.tt{font-size:16px;font-weight:600;color:var(--primary-text-color)}' +
        '.dt{font-size:13px;color:var(--secondary-text-color)}.sh{font-size:11px;font-weight:600;color:#0e7490;background:rgba(6,182,212,.15);border-radius:12px;padding:2px 8px}' +
        '.r{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}@media (max-width:560px){.r{grid-template-columns:1fr}}.b{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:8px 12px}' +
        '.g{font-size:22px;font-weight:600}.o{font-size:13px;color:var(--primary-text-color)}.s{font-size:12px;color:var(--secondary-text-color)}.w{font-size:12px;color:var(--secondary-text-color);margin-top:8px}' +
        '.gt{font-size:13px;font-weight:600;color:var(--primary-text-color);margin:12px 0 2px}svg{width:100%;height:auto;display:block}.lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:var(--secondary-text-color);margin-top:2px}' +
        '.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}.lg i.st{background:none;border-top:2px dashed;height:0;border-radius:0;vertical-align:3px}' +
        'table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:3px 4px;text-align:left;border-bottom:1px solid rgba(148,163,184,.15)}th{font-weight:500;color:var(--secondary-text-color)}.n{text-align:right}</style>' +
        '<ha-card><div class="k"><span class="tt">' + esc(t.titel) + '</span><span class="sh">' + esc(t.schaduw) + '</span><span class="dt">' + esc(datum) + '</span></div>' +
        (aan('blokken') ? '<div class="r">' + blok(this._geld(vd), t.vandaag, t.vandaagSub + zsub(vzd), false) + blok(this._geld(vt), t.totaal, (dagen === null ? '' : dagen + ' ') + t.totaalSub + zsub(vzt), false) + blok(this._geld(pl), t.plan, t.planSub, false) + '</div>' : '') +
        (aan('blokken') ? cjTx + leeg : '') + (aan('grafiek') ? this._chart(t) : '') + (aan('dagen') ? this._tabel(t) : '') + (aan('regels') ? this._regels(t) : '') + (aan('instellingen') ? this._inst(t) : '') + (aan('noot') ? '<div class="w">' + esc(t.noot) + '</div>' : '') + '</ha-card>';
    }
  }


  var MODUS_ID = 'select.hesc_v4t_stuurmodus';  // the main switch (Shadow / Steer): the one thing this card may set
  function uitleg(t, u, heeftPlan) {  // "Pro would now ..." (shadow) / "Pro now ..." (steering) with the reasons
    var a = (u && u.attributes) || {};
    if (!u || !u.state || u.state === 'unknown' || u.state === 'unavailable') return '';
    var act = a.actief === 'sturen', modus = (t.modi || {})[u.state] || u.state, w = Number(a.setpoint_w);
    var bron = (t.bronnen || {})[a.bron] || a.bron || '';
    var zonOpv = (a.redenen || []).indexOf('vasthouden_zon') >= 0 && isFinite(w) && w >= 50;  // plan says hold, but the surplus of the sun goes into the battery: say that, not 'stand-by'
    var red = (a.redenen || []).filter(function (c) { return c !== 'vasthouden_zon' && !(zonOpv && c === 'stand_by'); }).map(function (c) { return (t.redenen || {})[c] || c; });
    if (zonOpv) { modus = t.zonOpv; red = [(t.redenen || {}).stand_by || 'stand_by']; }
    var geenPlan = a.bron === 'geen_plan';  // the control step found no plan: say it once, and when the plan sensor does show a plan, say that it is being recalculated instead of "no plan"
    if (geenPlan) { bron = heeftPlan ? t.wachtPlan : bron; red = []; }
    var tx = (act ? t.doetNu : t.zouNu) + ': ' + modus + (isFinite(w) && Math.abs(w) >= 50 ? ' ' + Math.round(Math.abs(w)).toLocaleString(t.loc) + ' W' : '') + (zonOpv ? '' : ' (' + bron + ')');
    var cmd = (a.commandos || []).map(function (c) { return c.entiteit + ' → ' + c.waarde; });
    return '<div class="w"><b>' + esc(t.doetTitel) + '</b>: ' + esc(tx) + (red.length ? ' · ' + esc(red.join(', ')) : '') + (a.voorrang ? '<br>' + esc(t.rVoorrang) + ': ' + vrTekst(t, a.voorrang) : '') +
      (act ? '' : '<br>' + esc(t.commandos) + ': ' + (cmd.length ? esc(cmd.join('; ')) : esc(t.geenCmd))) + '</div>';
  }
  // ---- briefing: what Pro would do now and next, battery, price, difference today
  function stijlen() {
    return 'ha-card{padding:12px 14px}.k{display:flex;align-items:baseline;gap:6px 14px;flex-wrap:wrap;margin-bottom:6px}.tt{font-size:16px;font-weight:600;color:var(--primary-text-color)}' +
      '.dt{font-size:13px;color:var(--secondary-text-color)}.r{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}@media (max-width:560px){.r{grid-template-columns:1fr}}' +
      '.b{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:8px 12px}.g{font-size:22px;font-weight:600}.o{font-size:13px;color:var(--primary-text-color)}.s{font-size:12px;color:var(--secondary-text-color)}' +
      '.w{font-size:12px;color:var(--secondary-text-color);margin-top:8px}.mb{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.3px;border:2px solid;border-radius:12px;padding:3px 10px;margin:0 0 6px}.nu{font-size:18px;font-weight:600;margin:2px 0 8px}.nu i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}';
  }
  // ---- 17-11-2026: main screen like Batterijplan 2.x, but Pro against 2.x (status card, briefing and plan, big chart)
  var TX2 = {
    nl: { rModus: 'Modus', verwachtW: 'verwacht', wachtPlan: 'het plan wordt opnieuw berekend', rAdvies: 'Advies', adviesKlaar: 'Pro leerde zijn instellingen zelf', adviesBezig: 'Pro leert nog', adviesZie: 'zie Advies', i_advies: 'Het **Advies** laat zien hoe Pro zijn eigen instellingen leerde en koos: welke kwartieren hij goedkoop of duur vindt, hoeveel zon voor het huis blijft en hoeveel reserve hij houdt.\n\nVoor een nieuwe gebruiker leert Pro eerst 7 dagen je verbruik; tot dan zijn de keuzes voorlopig. Handelen op prijs doet Pro alleen als na het verlies door rendement minstens 2 ct per kWh overblijft.\n\nHet is alleen inzicht: er wordt niets mee gestuurd of ingesteld. Tik op de knop Advies voor het hele venster.', rLeren: 'Verbruik leren', overn: 'overgenomen uit de vorige versie op', zelfLeert: 'Pro leert zelf, vanaf', rBat: 'Batterij', bruikbaar: 'bruikbaar', nominaal: 'nominaal', gemeten: 'gemeten', i_bat: 'De **bruikbare** capaciteit is wat je echt kunt gebruiken: de nominale capaciteit maal (hoogste lading min laagste lading). De ondergrens verschilt per merk en type en komt per eenheid uit de eigen entiteit (bijvoorbeeld de ontlaadgrens); aanpassen kan onder Instellingen. Pro rekent zijn plan en de kWh en procenten in dit paneel met de bruikbare capaciteit.\n\nDe **gemeten** capaciteit is wat de Batterijmonitor werkelijk meet. Staat Batterijplan Pro aangesloten op het EMS en is die meting actueel, dan rekent Pro (plan, sturing, ruimte, reserve en voorspelling) met de gemeten capaciteit (via EMS); anders met de eigen waarde.', rContract: 'Contract', rKwartier: 'Komend kwartier', hoeLees: 'Hoe lees je dit?',
      mSchaduwK: 'schaduw', mSchaduwL: 'rekent mee, stuurt niet', mSturenK: 'sturen', mSturenL: 'Pro stuurt de batterijen', mGeblK: 'sturen geblokkeerd', mWacht: 'wacht op batterijen',
      klaar: 'klaar met leren', bezig: 'aan het leren', grof: 'grof geleerd', dag: 'dag', van: 'van', voorsp: 'voorspelling', uren: 'van 24 uren al gezien',
      oordeel: { uitstekend: 'uitstekend', 'zeer goed': 'zeer goed', goed: 'goed', redelijk: 'redelijk', wisselvallig: 'wisselvallig', 'nog aan het meten': 'nog aan het meten' },
      dynK: 'Dynamisch', vastK: 'Vast', geenPlanKw: 'nog geen plan', zelfde: 'hetzelfde', anders: 'anders', proDoet: 'Pro', prijsNu: 'prijs nu',
      i_modus: '**Schaduw**: Pro rekent mee en laat zien wat hij zou doen, maar stuurt niets.\n\n**Sturen**: Pro stuurt de batterijen zelf. Stuurt er iets anders de batterij, dan stuurt Pro niet; dat herkent hij zelf. Neemt iets anders het over terwijl Pro stuurt, dan stapt Pro uit en begint na 30 rustige minuten vanzelf weer, hooguit één keer per dag. Gebeurt het die dag nog eens, zet dan de schakelaar opnieuw op Sturen.\n\nSchakelen doe je met de knop Schaduw / Sturen bovenaan. Pro onthoudt je keuze na een herstart: bij Sturen wacht hij met sturen tot Home Assistant is gestart en de controles kloppen.',
      i_lerenNa: 'Pro leert per uur van de dag hoeveel je huis gebruikt en leert elke dag bij; onder het kopje staat sinds wanneer.\n\nDe **voorspelling** zegt hoe goed het geleerde verbruik het echte verbruik raakt:\n- wisselvallig: minder dan 55 %\n- redelijk: 55 tot 65 %\n- goed: 65 tot 75 %\n- zeer goed: 75 tot 85 %\n- uitstekend: 85 % of meer',
      i_leren: 'Pro leert per uur van de dag hoeveel je huis gebruikt. Bij de eerste start nam hij eenmalig over wat de vorige versie al had geleerd (als die er is; die blijft ongewijzigd) en leert zelf door; onder het kopje staat sinds wanneer.\n\nDe **voorspelling** zegt hoe goed het geleerde verbruik het echte verbruik raakt:\n- wisselvallig: minder dan 55 %\n- redelijk: 55 tot 65 %\n- goed: 65 tot 75 %\n- zeer goed: 75 tot 85 %\n- uitstekend: 85 % of meer',
      i_contract: 'Het energiecontract waarmee Pro rekent: dynamisch (Nord Pool) of vast, met de prijs van dit kwartier. Aanpassen kan onder Instellingen, tabblad Contract.',
      brTitel: 'Briefing en plan', inBat: 'in de batterij', kwartier: 'Kwartier', pro: 'Pro', tot: 'Tot', einde: 'einde', vandaagW: 'vandaag', geenBerekening: 'Nog geen berekening.', regelsK: 'Regels', waarAfwijkt: 'Waar Pro afwijkt',
      afw: { L: 'laden van het net', O: 'ontladen', H: 'vasthouden', V: 'terugleveren', Z: 'alleen zon / niets' }, dubbeltarief: 'Weekend en feestdagen als dal', cNu: 'Nu', cPrijs: 'prijs (ct)', cZon: 'zon verwachting (kW)', cLP: 'lading Pro (kWh)', cBP: 'balk Pro', klikTH: 'klik: tonen / verbergen',
      prijsNuK: 'Prijs nu', kostenTot: 'stroomkosten tot', batNu: 'In de batterij nu', actie: 'Actie', laadKwh: 'Lading', zonKw: 'Zon verwacht', prijsCt: 'Prijs', tikVandaag: 'Tik voor het verschil per dag' },
    en: { rModus: 'Mode', verwachtW: 'expected', wachtPlan: 'the plan is being recalculated', rAdvies: 'Advice', adviesKlaar: 'Pro learned its settings on its own', adviesBezig: 'Pro is still learning', adviesZie: 'see Advice', i_advies: 'The **Advice** shows how Pro learned and chose its own settings: which quarters it counts as cheap or expensive, how much solar stays for the house and how much reserve it keeps.\n\nFor a new user Pro first learns your use for 7 days; until then the choices are provisional. Pro only trades on price when at least 2 ct per kWh remains after the efficiency loss.\n\nIt is insight only: nothing is controlled or set with it. Tap the Advice button for the whole window.', rLeren: 'Learning use', overn: 'taken over from the previous version on', zelfLeert: 'Pro learns on its own, since', rBat: 'Battery', bruikbaar: 'usable', nominaal: 'nominal', gemeten: 'measured', i_bat: 'The **usable** capacity is what you can really use: the nominal capacity times (highest level minus lowest level). The lowest level differs per brand and type and comes per unit from its own entity (for example the discharge limit); you can change it under Settings. Pro calculates its plan and the kWh and percentages in this panel with the usable capacity.\n\nThe **measured** capacity is what the battery monitor really measures. When Batterijplan Pro is connected to the EMS and that measurement is current, Pro calculates (plan, control, room, reserve and forecast) with the measured capacity (via EMS); otherwise with its own value.', rContract: 'Contract', rKwartier: 'Next quarter', hoeLees: 'How to read this?',
      mSchaduwK: 'shadow', mSchaduwL: 'calculates along, controls nothing', mSturenK: 'steer', mSturenL: 'Pro controls the batteries', mGeblK: 'steering blocked', mWacht: 'waiting for batteries',
      klaar: 'done learning', bezig: 'still learning', grof: 'roughly learned', dag: 'day', van: 'of', voorsp: 'forecast', uren: 'of 24 hours seen',
      oordeel: { uitstekend: 'excellent', 'zeer goed': 'very good', goed: 'good', redelijk: 'fair', wisselvallig: 'variable', 'nog aan het meten': 'still measuring' },
      dynK: 'Dynamic', vastK: 'Fixed', geenPlanKw: 'no plan yet', zelfde: 'the same', anders: 'different', proDoet: 'Pro', prijsNu: 'price now',
      i_modus: '**Shadow**: Pro calculates along and shows what it would do, but controls nothing.\n\n**Steer**: Pro controls the batteries itself. When something else steers the battery, Pro does not steer; it notices that by itself. When something else takes over while Pro steers, Pro steps out and starts again by itself after 30 quiet minutes, at most once a day. If it happens again that day, set the switch to Steer again.\n\nSwitch with the Shadow / Steer button at the top. Pro remembers your choice after a restart: with Steer it waits until Home Assistant has started and the checks are fine.',
      i_lerenNa: 'Pro learns per hour of the day how much your house uses and keeps learning every day; the date is shown below the heading.\n\nThe **forecast** says how well the learned use matches the real use:\n- variable: less than 55 %\n- fair: 55 to 65 %\n- good: 65 to 75 %\n- very good: 75 to 85 %\n- excellent: 85 % or more',
      i_leren: 'Pro learns per hour of the day how much your house uses. At the first start it took over once what the previous version had already learned (if there is one; it stays untouched) and keeps learning on its own; the date is shown below the heading.\n\nThe **forecast** says how well the learned use matches the real use:\n- variable: less than 55 %\n- fair: 55 to 65 %\n- good: 65 to 75 %\n- very good: 75 to 85 %\n- excellent: 85 % or more',
      i_contract: 'The energy contract Pro calculates with: dynamic (Nord Pool) or fixed, with the price of this quarter. Change it under Settings, tab Contract.',
      brTitel: 'Briefing and plan', inBat: 'in the battery', kwartier: 'Quarter', pro: 'Pro', tot: 'Until', einde: 'end of', vandaagW: 'today', geenBerekening: 'No calculation yet.', regelsK: 'Rules', waarAfwijkt: 'Where Pro differs',
      afw: { L: 'charge from the grid', O: 'discharge', H: 'hold', V: 'feed in', Z: 'solar only / nothing' }, dubbeltarief: 'Weekend and public holidays off-peak', cNu: 'Now', cPrijs: 'price (ct)', cZon: 'solar forecast (kW)', cLP: 'charge Pro (kWh)', cBP: 'bar Pro', klikTH: 'click: show / hide',
      prijsNuK: 'Price now', kostenTot: 'electricity cost until', batNu: 'In the battery now', actie: 'Action', laadKwh: 'Charge', zonKw: 'Solar expected', prijsCt: 'Price', tikVandaag: 'Tap for the difference per day' },
    de: { rModus: 'Modus', verwachtW: 'erwartet', wachtPlan: 'der Plan wird neu berechnet', rAdvies: 'Empfehlung', adviesKlaar: 'Pro hat seine Einstellungen selbst gelernt', adviesBezig: 'Pro lernt noch', adviesZie: 'siehe Empfehlung', i_advies: 'Die **Empfehlung** zeigt, wie Pro seine eigenen Einstellungen gelernt und gewählt hat: welche Viertelstunden es als günstig oder teuer sieht, wie viel Solar fürs Haus bleibt und wie viel Reserve es hält.\n\nFür neue Nutzer lernt Pro zuerst 7 Tage den Verbrauch; bis dahin sind die Entscheidungen vorläufig. Nach Preis handelt Pro nur, wenn nach dem Wirkungsgradverlust mindestens 2 ct je kWh bleiben.\n\nEs ist nur Einblick: damit wird nichts gesteuert oder eingestellt. Tippe auf die Schaltfläche Empfehlung für das ganze Fenster.', rLeren: 'Verbrauch lernen', overn: 'aus der Vorversion übernommen am', zelfLeert: 'Pro lernt selbst, seit', rBat: 'Batterie', bruikbaar: 'nutzbar', nominaal: 'nominal', gemeten: 'gemessen', i_bat: 'Die **nutzbare** Kapazität ist das, was du wirklich nutzen kannst: Nennkapazität mal (höchster minus niedrigster Ladestand). Die Untergrenze unterscheidet sich je Marke und Typ und kommt je Einheit aus der eigenen Entität (zum Beispiel die Entladegrenze); änderbar unter Einstellungen. Pro rechnet seinen Plan sowie die kWh und Prozent in diesem Panel mit der nutzbaren Kapazität.\n\nDie **gemessene** Kapazität ist das, was der Batteriemonitor wirklich misst. Ist Batterijplan Pro an das EMS angeschlossen und die Messung aktuell, rechnet Pro (Plan, Steuerung, Platz, Reserve und Prognose) mit der gemessenen Kapazität (über EMS); sonst mit dem eigenen Wert.', rContract: 'Vertrag', rKwartier: 'Nächste Viertelstunde', hoeLees: 'Wie liest man das?',
      mSchaduwK: 'Schatten', mSchaduwL: 'rechnet mit, steuert nichts', mSturenK: 'Steuern', mSturenL: 'Pro steuert die Batterien', mGeblK: 'Steuern blockiert', mWacht: 'wartet auf Batterien',
      klaar: 'fertig gelernt', bezig: 'lernt noch', grof: 'grob gelernt', dag: 'Tag', van: 'von', voorsp: 'Prognose', uren: 'von 24 Stunden schon gesehen',
      oordeel: { uitstekend: 'ausgezeichnet', 'zeer goed': 'sehr gut', goed: 'gut', redelijk: 'ordentlich', wisselvallig: 'schwankend', 'nog aan het meten': 'noch beim Messen' },
      dynK: 'Dynamisch', vastK: 'Fest', geenPlanKw: 'noch kein Plan', zelfde: 'dasselbe', anders: 'anders', proDoet: 'Pro', prijsNu: 'Preis jetzt',
      i_modus: '**Schatten**: Pro rechnet mit und zeigt, was er täte, steuert aber nichts.\n\n**Steuern**: Pro steuert die Batterien selbst. Steuert etwas anderes die Batterie, steuert Pro nicht; das erkennt er selbst. Übernimmt etwas anderes, während Pro steuert, steigt Pro aus und beginnt nach 30 ruhigen Minuten von selbst wieder, höchstens einmal am Tag. Passiert es an dem Tag noch einmal, stelle den Schalter erneut auf Steuern.\n\nUmgeschaltet wird mit dem Knopf Schatten / Steuern oben. Pro merkt sich deine Wahl nach einem Neustart: bei Steuern wartet er, bis Home Assistant gestartet ist und die Prüfungen stimmen.',
      i_lerenNa: 'Pro lernt je Stunde des Tages, wie viel dein Haus verbraucht, und lernt jeden Tag weiter; das Datum steht unter der Überschrift.\n\nDie **Prognose** sagt, wie gut der gelernte Verbrauch den echten trifft:\n- schwankend: unter 55 %\n- ordentlich: 55 bis 65 %\n- gut: 65 bis 75 %\n- sehr gut: 75 bis 85 %\n- ausgezeichnet: 85 % oder mehr',
      i_leren: 'Pro lernt je Stunde des Tages, wie viel dein Haus verbraucht. Beim ersten Start übernahm er einmalig, was die Vorversion schon gelernt hatte (falls vorhanden; sie bleibt unverändert), und lernt selbst weiter; das Datum steht unter der Überschrift.\n\nDie **Prognose** sagt, wie gut der gelernte Verbrauch den echten trifft:\n- schwankend: unter 55 %\n- ordentlich: 55 bis 65 %\n- gut: 65 bis 75 %\n- sehr gut: 75 bis 85 %\n- ausgezeichnet: 85 % oder mehr',
      i_contract: 'Der Energievertrag, mit dem Pro rechnet: dynamisch (Nord Pool) oder fest, mit dem Preis dieser Viertelstunde. Ändern unter Einstellungen, Tab Vertrag.',
      brTitel: 'Briefing und Plan', inBat: 'in der Batterie', kwartier: 'Viertelstunde', pro: 'Pro', tot: 'Bis', einde: 'Ende', vandaagW: 'heute', geenBerekening: 'Noch keine Berechnung.', regelsK: 'Regeln', waarAfwijkt: 'Wo Pro abweicht',
      afw: { L: 'Laden aus dem Netz', O: 'Entladen', H: 'Halten', V: 'Einspeisen', Z: 'nur Sonne / nichts' }, dubbeltarief: 'Wochenende und Feiertage Niedertarif', cNu: 'Jetzt', cPrijs: 'Preis (ct)', cZon: 'Sonnenprognose (kW)', cLP: 'Ladung Pro (kWh)', cBP: 'Balken Pro', klikTH: 'Klick: anzeigen / ausblenden',
      prijsNuK: 'Preis jetzt', kostenTot: 'Stromkosten bis', batNu: 'Jetzt in der Batterie', actie: 'Aktion', laadKwh: 'Ladung', zonKw: 'Sonne erwartet', prijsCt: 'Preis', tikVandaag: 'Tippen für den Unterschied pro Tag' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX2[l]); });
  // 17-11-2026: Pro compares with references it calculates itself: Zero on the Meter (on top) and grid only (below); nothing of 2.x
  var TX8 = {
    nl: { vraag: 'Haalt Pro meer uit de batterij dan Nul op de Meter?', refKort: 'Nul op de Meter', refNaam: 'Nul op de Meter', refZou: 'Nul op de Meter zou', hetzelfdeRef: 'hetzelfde als Nul op de Meter', bovZonder: 'tegenover alleen net',
      i_kwartier: 'Wat Pro in dit kwartier doet, in dezelfde woorden als de strook Pro op Meters, naast wat Nul op de Meter zou doen (een batterij die alleen zonoverschot opslaat en een tekort dekt):\n- **Nul op de Meter**: de batterij houdt het net zo dicht mogelijk bij 0.\n- **laden van het net**: de batterij wordt van het net geladen.\n- **terugleveren**: de batterij levert aan het net.\n- **vasthouden**: Pro bewaart de lading bewust voor een duurder moment.\n- **batterijen leeg** / **batterijen vol**: de batterijen staan op hun laagste of hoogste stand.\n- **auto laadt**: de batterijen ontladen niet in de auto.',
      verschilW: 'voordeel', geenVergelijking: 'De vergelijking volgt na de volgende berekening.', waarAfwijkt: 'Waar Pro afwijkt van Nul op de Meter', geenAfwijking: 'Pro doet overal hetzelfde als Nul op de Meter.',
      cSamen: 'Batterijplan Pro', cL2: 'lading Nul op de Meter (kWh)', nogBesparen: 'Voordeel Pro tegenover Nul op de Meter tot', lvDKosten: 'netkosten', cBand: 'Pro wijkt af (kleur = actie Pro)' },
    en: { vraag: 'Does Pro get more out of the battery than Zero Grid?', refKort: 'Zero Grid', refNaam: 'Zero Grid', refZou: 'Zero Grid would', hetzelfdeRef: 'same as Zero Grid', bovZonder: 'versus grid only',
      i_kwartier: 'What Pro does in this quarter, in the same words as the strip Pro on Meters, next to what Zero Grid would do (a battery that only stores the solar surplus and covers a shortage):\n- **Zero Grid**: the battery keeps the grid as close to 0 as it can.\n- **charging from the grid**: the battery is charged from the grid.\n- **feeding in**: the battery delivers to the grid.\n- **holding**: Pro keeps the charge on purpose for a more expensive moment.\n- **batteries empty** / **batteries full**: the batteries are at their lowest or highest level.\n- **car charging**: the batteries do not discharge into the car.',
      verschilW: 'benefit', geenVergelijking: 'The comparison follows after the next calculation.', waarAfwijkt: 'Where Pro differs from Zero Grid', geenAfwijking: 'Pro does the same everywhere as Zero Grid.',
      cSamen: 'Batterijplan Pro', cL2: 'charge Zero Grid (kWh)', nogBesparen: 'Pro benefit versus Zero Grid until', lvDKosten: 'grid costs', cBand: 'Pro differs (colour = Pro action)' },
    de: { vraag: 'Holt Pro mehr aus der Batterie als Null am Zähler?', refKort: 'Null am Zähler', refNaam: 'Null am Zähler', refZou: 'Null am Zähler würde', hetzelfdeRef: 'dasselbe wie Null am Zähler', bovZonder: 'gegenüber nur Netz',
      i_kwartier: 'Was Pro in dieser Viertelstunde tut, mit denselben Worten wie der Streifen Pro unter Messwerte, neben dem, was Null am Zähler täte (eine Batterie, die nur Solarüberschuss speichert und einen Fehlbetrag deckt):\n- **Null am Zähler**: die Batterie hält das Netz so nah wie möglich an 0.\n- **laden aus dem Netz**: die Batterie wird aus dem Netz geladen.\n- **einspeisen**: die Batterie liefert ins Netz.\n- **halten**: Pro bewahrt die Ladung bewusst für einen teureren Moment.\n- **Batterien leer** / **Batterien voll**: die Batterien stehen auf ihrem niedrigsten oder höchsten Stand.\n- **Auto lädt**: die Batterien entladen nicht in das Auto.',
      verschilW: 'Vorteil', geenVergelijking: 'Der Vergleich folgt nach der nächsten Berechnung.', waarAfwijkt: 'Wo Pro von der Null am Zähler abweicht', geenAfwijking: 'Pro tut überall dasselbe wie Null am Zähler.',
      cSamen: 'Batterijplan Pro', cL2: 'Ladung Null am Zähler (kWh)', nogBesparen: 'Vorteil Pro gegenüber Null am Zähler bis', lvDKosten: 'Netzkosten', cBand: 'Pro weicht ab (Farbe = Pro-Aktion)' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX8[l]); });
  TXT.nl.kNaam.opbrengst = 'Opbrengst'; TXT.en.kNaam.opbrengst = 'Earnings'; TXT.de.kNaam.opbrengst = 'Ertrag';
  var IMG_BASE = '/hesc_v4_frontend/img/';
  var VOORSP_KL = { uitstekend: '#1b5e20', 'zeer goed': '#2e7d32', goed: '#43a047', redelijk: '#9ccc65' };
  function taalVan(h, c) { var l = (c && c.taal) || String((h && ((h.locale && h.locale.language) || h.language)) || 'nl').slice(0, 2); return TXT[l] ? l : 'nl'; }
  function lijstDagen(v) { if (typeof v === 'string') { try { v = JSON.parse(v.replace(/'/g, '"').replace(/None/g, 'null').replace(/True/g, 'true').replace(/False/g, 'false')); } catch (e) { v = []; } } return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }) : []; }
  function lijstPts(v) { if (typeof v === 'string') { try { v = JSON.parse(v.replace(/'/g, '"')); } catch (e) { v = []; } } return Array.isArray(v) ? v.filter(Array.isArray) : []; }
  function getal(t, x, d) { var n = Number(x); return isFinite(n) && x !== null && x !== '' ? n.toLocaleString(t.loc, { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'; }
  function euro(t, x) { return isFinite(Number(x)) && x !== null && x !== '' ? '€ ' + getal(t, x, 2) : '–'; }
  function licht(h) { return !!(h && h.themes && h.themes.darkMode === false); }
  // what the battery holds above the cut-off of the units (the same count as Batterijplan 2.x): the one kWh figure of this screen
  function bruikbaarNu(S) { var b = S['sensor.hesc_v4t_batterij']; var v = b && b.attributes ? Number(b.attributes.bruikbaar) : NaN; return isFinite(v) ? v : null; }
  function eenvoudigeTekst(s) { return String(s).split('\n\n').map(function (par) { var lijst = par.split('\n'); if (lijst[0].charAt(0) === '-') return '<ul>' + lijst.map(function (r) { return '<li>' + md(r.replace(/^-\s*/, '')) + '</li>'; }).join('') + '</ul>'; return '<p>' + lijst.map(md).join('<br>') + '</p>'; }).join(''); }
  function md(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function infoVenster(root, t, titel, tekst) {  // the explanation window of the house style (Back, Esc, click outside)
    var sc = document.createElement('div'); sc.setAttribute('data-infovenster', '1');
    sc.setAttribute('style', 'position:fixed;inset:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px');
    sc.innerHTML = '<div style="width:100%;max-width:560px;max-height:85vh;overflow:auto;border-radius:12px;background:var(--card-background-color);border:1px solid var(--divider-color);box-shadow:0 8px 30px rgba(0,0,0,.5);padding:14px 16px;font-size:13px;line-height:1.55;color:var(--primary-text-color)"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span class="terug" style="cursor:pointer;color:var(--primary-color);font-size:13px;padding:2px 10px;border:1px solid var(--divider-color);border-radius:12px">‹ ' + esc(t.terug) + '</span><b style="font-size:15px">' + esc(titel) + '</b></div><div>' + eenvoudigeTekst(tekst) + '</div></div>';
    var dicht = function () { sc.remove(); document.removeEventListener('keydown', k); }, k = function (e) { if (e.key === 'Escape') dicht(); };
    sc.addEventListener('click', function (e) { if (e.target === sc || e.target.classList.contains('terug')) dicht(); });
    document.addEventListener('keydown', k); document.body.appendChild(sc);  // on the body, above the window it was opened from
    return sc;
  }
  // ---- status card: logo and version, the question, and the rows Mode / Learning use / Contract / Next quarter, each with an (i)
  class BatterijplanProStatus extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 4; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h; var S = h.states || {};
      var sig = ['sensor.hesc_v4t_plan', 'sensor.hesc_v4t_uitvoering', 'sensor.hesc_v4t_batterij', 'select.hesc_v4t_stuurmodus'].map(function (k) { var s = S[k]; return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + (h.themes && h.themes.darkMode) + taalVan(h, this._c);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var h = this._h, S = h.states || {}, L = taalVan(h, this._c), t = TXT[L], self = this;
      var p = S['sensor.hesc_v4t_plan'], pa = (p && p.attributes) || {}, ua = (S['sensor.hesc_v4t_uitvoering'] || {}).attributes || {};
      var req = (S[MODUS_ID] || {}).state || 'schaduw', act = ua.actief || 'schaduw', gebl = req === 'sturen' && act !== 'sturen';
      var ic = function (n) { return '<img src="' + IMG_BASE + n + '.png?v=1" alt="" onerror="this.style.visibility=\'hidden\'">'; };
      var wacht = act === 'sturen' && (ua.wacht || []).length > 0;
      var modus = wacht ? '<b style="color:#ff9800">' + esc(t.mSturenK) + '</b> · ' + esc(t.mWacht) : act === 'sturen' ? '<b>' + esc(t.mSturenK) + '</b> — ' + esc(t.mSturenL) : gebl ? '<b style="color:#ff9800">' + esc(t.mGeblK) + '</b> — ' + esc((ua.blokkades || []).map(function (b) { return (t.blok || {})[b] || b; }).join('; ')) : '<b>' + esc(t.mSchaduwK) + '</b> — ' + esc(t.mSchaduwL);
      var le = pa.leren || {}, prima = le.staat === 'prima', dg = Math.min(Math.floor(Number(le.dagen) || 0) + 1, 7), ov = le.oordeel || 'nog aan het meten', vk = VOORSP_KL[ov];
      var vtxt = vk ? '<b style="color:' + vk + '">' + esc((t.oordeel || {})[ov] || ov) + '</b>' : esc((t.oordeel || {})[ov] || ov);
      var ba = (S['sensor.hesc_v4t_batterij'] || {}).attributes || {}, fm = function (x) { return Number(x).toLocaleString(t.loc, { maximumFractionDigits: 1 }); }, bn = Number(ba.bruikbaar), bt = Number(ba.bruikbaar_totaal), bp = Number(ba.bruikbaar_pct), bnom = Number(ba.capaciteit_kwh);
      var bat = isFinite(bn) && isFinite(bt) ? '<b>' + fm(bn) + ' ' + esc(t.van) + ' ' + fm(bt) + ' kWh ' + esc(t.bruikbaar) + '</b>' + (isFinite(bp) ? ' (' + Math.round(bp) + ' %)' : '') + (isFinite(bnom) ? ' · ' + fm(bnom) + ' kWh ' + esc(t.nominaal) : '') + (isFinite(Number(ba.gemeten_totaal_kwh)) && ba.gemeten_totaal_kwh !== null ? ' · ' + esc(t.gemeten) + ' ' + fm(Number(ba.gemeten_totaal_kwh)) + ' kWh' + (ba.gemeten_bron === 'ems' ? ' (' + esc(t.vrEms) + ')' : '') : '') : '<b>—</b>';
      var gez = Number(le.uren_gezien), dmy = function (d) { return String(d || '').split('-').reverse().join('-'); }, ov2 = le.overname || {};
      var toon2x = le.overname_melding !== false, herkomst = ov2.bron === '2.x' && toon2x ? '<br><small>' + esc(t.overn) + ' ' + esc(dmy(ov2.datum)) + '</small>' : (le.gestart ? '<br><small>' + esc(t.zelfLeert) + ' ' + esc(dmy(le.gestart)) + '</small>' : '');
      var leren = prima ? '<b>' + esc(t.klaar) + '</b> · ' + esc(t.voorsp) + ' ' + vtxt + herkomst : '<b>' + esc(le.staat === 'grof' ? t.grof : t.bezig) + '</b> · ' + esc(t.dag) + ' ' + dg + ' ' + esc(t.van) + ' 7 · ' + esc(t.voorsp) + ' ' + vtxt + (!isFinite(gez) || gez >= 24 ? '' : ' · ' + gez + ' ' + esc(t.uren)) + herkomst;
      var inst = pa.instellingen || {}, pts = lijstPts(pa.punten), first = pts[0];
      var adviesW = prima ? '<b>' + esc(t.adviesKlaar) + '</b> · ' + esc(t.adviesZie) : '<b>' + esc(t.adviesBezig) + '</b> · ' + esc(t.dag) + ' ' + dg + ' ' + esc(t.van) + ' 7 · ' + esc(t.adviesZie);
      var contract = '<b>' + esc(inst.contract === 'vast' ? t.vastK + ' · ' + (inst.tarief === 'dubbel' ? t.dubbel : t.enkel) : t.dynK + ' · ' + ((t.basis || {})[(inst.prijzen || {}).basis] || 'Nord Pool')) + '</b>' + (first ? ' · ' + esc(t.prijsNu) + ' ' + esc(euro(t, first[1])) : '');
      var kw = '<b>—</b>'; var p2 = lijstPts(pa.referentie);
      if (first) {  // (26-11-2026) the scenario in the same words as the strip of Meters: what Pro does now (sensor Uitvoering), else the letter of the plan
        var q2 = p2.filter(function (q) { return q[0] === first[0]; })[0], scNu = ((S['sensor.hesc_v4t_uitvoering'] || {}).attributes || {}).scenario, PLAN_SC = { L: 'laden_net', V: 'terugleveren', H: 'vasthouden', O: 'nom', Z: 'nom' };
        var ap = scNu || PLAN_SC[first[6]] || first[6], a2x = q2 ? (q2[1] === 'O' || q2[1] === 'Z' ? q2[1] : PLAN_SC[q2[1]] || q2[1]) : null, n = function (x) { return (t.lvModus || {})[x] || (t.act || {})[x] || x; };
        if (q2 && ap === 'nom' && (first[6] === q2[1])) a2x = ap;  // Pro does the same as the reference: Nul op de Meter
        if (ap === 'leeg' && a2x === 'O') a2x = ap;  // (26-11-2026) the reference starts from the same charge: empty, so it cannot discharge either
        kw = a2x === null || a2x === undefined ? '<b>' + esc(n(ap)) + '</b>' : ap === a2x ? '<b>' + esc(n(ap)) + '</b> — ' + esc(t.hetzelfdeRef) : esc(t.proDoet) + ': <b>' + esc(n(ap)) + '</b> · ' + esc(t.refKort) + ': ' + esc(n(a2x)); }
      else kw = esc(t.geenPlanKw);
      var rij = function (icoon, naam, w, info) { return '<div class="r">' + icoon + '<span class="n">' + esc(naam) + '</span><span class="w">' + w + '</span>' + infoIc('data-i="' + info + '"', t.hoeLees) + '</div>'; };
      this.shadowRoot.innerHTML = '<style>ha-card{padding:16px 18px 10px}.kop{display:flex;align-items:center;gap:12px}.kop img{height:64px;border-radius:12px}.tt{font-size:20px;font-weight:700}.tt small{font-size:14px;font-weight:600;color:var(--secondary-text-color);margin-left:6px}' +
        '.vraag{font-weight:600;margin:10px 0 6px;font-size:14px}.r{display:grid;grid-template-columns:24px minmax(90px,.8fr) minmax(0,1.6fr) 20px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--divider-color);font-size:14px}' +
        '.r img{height:22px}.r .n{color:var(--secondary-text-color)}.i{--mdc-icon-size:18px;color:#8ab4f8;cursor:pointer}</style><ha-card><div class="kop"><img src="' + IMG_BASE + 'logo-pro-neon-ademend.webp?v=1" alt="" onerror="this.style.display=\'none\'"><span class="tt">Batterijplan Pro' + (pa.versie ? '<small>v' + esc(pa.versie) + '</small>' : '') + '</span></div>' +
        '<div class="vraag">' + esc(t.vraag) + '</div>' + rij(ic(act === 'sturen' ? 'vinkje-cirkel' : 'spook'), t.rModus, modus, 'i_modus') + (ua.voorrang ? rij(ic('schuifregelaars'), t.rVoorrang, vrTekst(t, ua.voorrang), 'i_voorrang') : '') + rij(ic(prima ? 'vinkje-cirkel' : 'zandloper'), t.rLeren, leren, toon2x ? 'i_leren' : 'i_lerenNa') + rij(ic('schuifregelaars'), t.rBat, bat, 'i_bat') +
        rij(ic('schuifregelaars'), t.rAdvies, adviesW, 'i_advies') + rij(ic('kalender-klok'), t.rKwartier, kw, 'i_kwartier') + uitleg(t, S['sensor.hesc_v4t_uitvoering'], pts.length > 0) + '</ha-card>';
      this.shadowRoot.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { infoVenster(self.shadowRoot, t, t.hoeLees, t[b.dataset.i]); }); });
    }
  }
  // ---- plan card: weergave 'briefing' (sentence, rules, where Pro differs) or 'samen' (the chart): Batterijplan 2.x against Pro
  class BatterijplanProPlan extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ weergave: 'samen', taal: '' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; this._uit = null; this._solo = null; }
    getCardSize() { return 5; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h; var S = h.states || {};
      if (this._popCards) this._popCards.forEach(function (e) { e.hass = h; });
      var regel = ['laden', 'vasthouden', 'ontladen', 'terugleveren', 'piekafvlakking'].map(function (k) { return (S['switch.hesc_v4t_regel_' + k] || {}).state; }).join();
      var sig = ['sensor.hesc_v4t_plan', 'sensor.hesc_v4t_batterij'].map(function (k) { var s = S[k]; return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + regel + (h.themes && h.themes.darkMode) + taalVan(h, this._c);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    connectedCallback() { if (!this._tick) { var self = this; this._tick = setInterval(function () { if (self._h) { self._sig = null; self.hass = self._h; } }, 60000); } if (this._docDown) document.addEventListener('pointerdown', this._docDown); }
    disconnectedCallback() { clearInterval(this._tick); this._tick = null; if (this._ro) { this._ro.disconnect(); this._ro = null; } if (this._docDown) document.removeEventListener('pointerdown', this._docDown); }
    // the window behind the saving above the chart: the day card (already saved / still to be expected / day total) and the benefit per day below it
    _popup() {
      if (this._pop || !this._h) return;
      var self = this, h = this._h, t = TXT[taalVan(h, this._c)], taal = taalVan(h, this._c);
      var ov = document.createElement('div');
      ov.setAttribute('style', 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 12px;box-sizing:border-box');
      var pn = document.createElement('div'); pn.setAttribute('style', 'width:min(820px,100%);background:var(--primary-background-color,var(--card-background-color,#1c1c1c));border-radius:12px;padding:12px;box-shadow:0 8px 40px rgba(0,0,0,.6);box-sizing:border-box;display:flex;flex-direction:column;gap:12px');
      var kop = document.createElement('div'); kop.setAttribute('style', 'display:flex;justify-content:space-between;align-items:center');
      var mkb = function (tx) { var b = document.createElement('span'); b.textContent = tx; b.setAttribute('style', 'cursor:pointer;border:1px solid var(--divider-color,#555);color:var(--primary-color);font-size:13px;padding:3px 12px;border-radius:12px'); return b; };
      var sluit = function () { document.removeEventListener('keydown', esc); ov.remove(); self._pop = null; self._popCards = null; }, esc = function (e) { if (e.key === 'Escape') sluit(); };
      var terug = mkb('‹ ' + t.terug), x = mkb('✕'); terug.addEventListener('click', sluit); x.addEventListener('click', sluit);
      kop.appendChild(terug); kop.appendChild(x); pn.appendChild(kop);
      this._popCards = [['hesc-v4t-dag', {}], ['hesc-v4t-card', { onderdelen: ['dagen', 'noot'] }]].map(function (d) {
        var el = document.createElement(d[0]); if (el.setConfig) el.setConfig(Object.assign({ taal: taal }, d[1])); el.hass = h; pn.appendChild(el); return el;
      });
      ov.addEventListener('click', function (e) { if (e.target === ov) sluit(); });
      ov.appendChild(pn); document.body.appendChild(ov); document.addEventListener('keydown', esc); this._pop = ov;
    }
    // hover (mouse) or tap (phone): a line and a box that follow the pointer, with the figures of the quarter under it; the card is not drawn again while moving
    _hover(pts, g, html) {
      // The pointer listeners sit on the card itself (never redrawn) and read what the chart shows now from this._hv; the line and the box are marked data-dyn so a
      // redraw leaves them as they are. A redraw while a finger or the mouse is over the chart therefore changes nothing under it.
      var self = this, sr = this.shadowRoot, cw = sr.querySelector('.cw'), sv = sr.querySelector('.cw svg'), hl = sr.querySelector('.hl'), tip = sr.querySelector('.tip');
      this._hv = (!cw || !sv || !hl || !tip || !pts.length) ? null : { pts: pts, g: g, html: html, cw: cw, sv: sv, hl: hl, tip: tip, fresh: true };
      if (!this._hvWired) {
        this._hvWired = true;
        var move = function (e) {
          var H = self._hv; if (!H) return;
          if (!(e.composedPath ? e.composedPath() : []).includes(H.cw)) return;
          self._hvX = e.clientX; self._hvOn = true;
          if (!self._hvRaf) self._hvRaf = requestAnimationFrame(function () { self._hvShow(); });
        };
        this.addEventListener('pointermove', move); this.addEventListener('pointerdown', move);
        this.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') self._hvHide(); });
        this._docDown = function (e) { if (!(e.composedPath ? e.composedPath() : []).includes(self)) self._hvHide(); };
        document.addEventListener('pointerdown', this._docDown);
      }
      this._hide = this._hv ? function () { self._hvHide(); } : null;
      if (this._hv && this._hvOn && this._hvX !== null && this._hvX !== undefined) this._hvShow();  // the chart was drawn again while the pointer is over it: show the new figures
    }
    _hvHide() { var H = this._hv; if (H) { H.hl.setAttribute('visibility', 'hidden'); H.tip.style.display = 'none'; } this._hvLast = -1; this._hvOn = false; }
    _hvShow() {
      this._hvRaf = 0;
      var H = this._hv, px = this._hvX;
      if (!H || px === null || px === undefined) return;
      var r = H.sv.getBoundingClientRect();
      if (!r.width) return;
      var sx = (px - r.left) * (H.g.W / r.width);
      if (sx < H.g.L || sx > H.g.xn) { this._hvHide(); return; }
      var i = Math.min(H.pts.length - 1, Math.floor((sx - H.g.L) / H.g.bw));
      H.hl.setAttribute('x1', sx); H.hl.setAttribute('x2', sx); H.hl.setAttribute('visibility', 'visible');
      if (i !== this._hvLast || H.fresh) { this._hvLast = i; H.fresh = false; H.tip.innerHTML = H.html(H.pts[i]); }
      H.tip.style.display = 'block';
      var c = H.cw.getBoundingClientRect(), tw = H.tip.offsetWidth, left = px - c.left + 14;
      if (left + tw > c.width) left = px - c.left - 14 - tw;
      H.tip.style.transform = 'translateX(' + Math.max(0, left) + 'px)';
    }
    _data() {  // Pro points and the points of Zero on the Meter (calculated by Pro) joined on the quarter start; all levels in usable kWh (above the cut-off of the units)
      var S = this._h.states || {}, p = S['sensor.hesc_v4t_plan'], pa = (p && p.attributes) || {}, pro = lijstPts(pa.punten), ref = lijstPts(pa.referentie), m2 = {};
      ref.forEach(function (q) { m2[q[0]] = q; });
      var onder = Number(pa.onder_kwh); onder = isFinite(onder) ? onder : 0;
      var rows = pro.map(function (q) { var x = m2[q[0]]; return { t: q[0], prijs: q[1] * 100, zon: q[4] * 4, ap: q[6], lp: Math.max(q[7] - onder, 0), a2: x ? x[1] : null, l2: x ? Math.max(x[2] - onder, 0) : null }; });
      var lv0 = bruikbaarNu(S);
      rows.forEach(function (r, j) {  // a quarter only counts as "Pro differs" when its battery movement really differs from Zero on the Meter (not just another label for doing nothing)
        var vp = j ? rows[j - 1].lp : (lv0 !== null ? lv0 : null), vr = j ? rows[j - 1].l2 : (lv0 !== null ? lv0 : null);
        r.echt = r.a2 !== null && r.a2 !== r.ap && vp !== null && vr !== null && r.l2 !== null && Math.abs((r.lp - vp) - (r.l2 - vr)) >= 0.05;
      });
      return { rows: rows, pa: pa, lvNu: lv0, tw: pa.vergelijking || {}, verwacht: Number(pa.verwacht_nu_kwh), onder: onder };
    }
    _eind(ts, t, loc) { var d = new Date((ts + 900) * 1000); if (d.getHours() === 0 && d.getMinutes() === 0) { var s = new Date(ts * 1000); return (s.toDateString() === new Date().toDateString() ? t.einde + ' ' + t.vandaagW : t.einde + ' ' + s.toLocaleDateString(loc, { weekday: 'long' })) + ' (24:00)'; } return d.toLocaleString(loc, { weekday: 'short', hour: '2-digit', minute: '2-digit' }); }
    _kleuren() { var L = licht(this._h); return { GEEL: L ? '#b49104' : '#facc15', BG: L ? '#05a1bb' : '#06B6D4', BGT: L ? '#047f94' : '#06B6D4', GEELT: L ? '#8c7103' : '#facc15', ACT: L ? { L: '#3b82f6', O: '#1dab52', H: '#ca8208', V: '#ec4899', Z: '#8596ae' } : { L: '#3b82f6', O: '#22c55e', H: '#f59e0b', V: '#ec4899', Z: '#94a3b8' }, ZON: '#8b5cf6', LICHT: L }; }
    _render() {
      if (!this._h) return;
      if (this._c.weergave === 'briefing') this._briefing(); else this._grafiek();
    }
    _briefing() {
      var h = this._h, S = h.states || {}, t = TXT[taalVan(h, this._c)], K = this._kleuren(), D = this._data(), R = D.rows, loc = t.loc, f = function (x, d) { return getal(t, x, d); };
      var tijd = function (ts) { return new Date(ts * 1000).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }); }, dag = function (ts) { return new Date(ts * 1000).toLocaleDateString(loc, { weekday: 'short' }); };
      var NAAM = t.afw, kop = esc(t.geenBerekening), lijst = '';
      if (R.length) {
        var q = R[0], zelfde = q.a2 === null || !q.echt, tw = D.tw || {}, lv = D.lvNu;
        kop = '<b>' + f(lv !== null ? lv : q.lp, 1) + ' kWh</b> ' + esc(t.inBat) + '. ' + esc(t.kwartier) + ' ' + tijd(q.t) + ' (' + f(q.prijs, 1) + ' ct): Pro <b style="color:' + K.BGT + '">' + esc(NAAM[q.ap]) + '</b>' +
          (q.a2 === null ? '.' : zelfde ? ' — ' + esc(t.hetzelfdeRef) + '.' : ' — ' + esc(t.refZou) + ' <span style="color:' + K.GEELT + '">' + esc(NAAM[q.a2]) + '</span>.');
        if (typeof tw.voordeel === 'number') { var v = tw.voordeel, vz = tw.voordeel_zonder; kop += '<br>' + esc(t.tot) + ' ' + esc(this._eind(tw.tot || R[R.length - 1].t, t, loc)) + ': ' + esc(t.refKort) + ' <span style="color:' + K.GEELT + '">' + euro(t, tw.kosten_gewoon) + '</span>, Pro <span style="color:' + K.BGT + '">' + euro(t, tw.kosten_pro) + '</span>, ' + esc(t.verschilW) + ' <b style="color:' + (v >= 0 ? K.ACT.O : K.ACT.H) + '">' + (v >= 0 ? '+' : '–') + ' ' + euro(t, Math.abs(v)) + '</b>' + (typeof vz === 'number' ? ' (' + esc(t.bovZonder) + ' ' + (vz >= 0 ? '+' : '–') + ' ' + euro(t, Math.abs(vz)) + ')' : '') + '.'; }
        else kop += '<br>' + esc(t.geenVergelijking);
        var runs = [];
        R.forEach(function (r) { var k = r.echt ? r.ap + '|' + r.a2 : null, l = runs[runs.length - 1]; if (l && l.k === k) { l.e = r; l.p.push(r.prijs); } else runs.push({ k: k, b: r, e: r, p: [r.prijs] }); });
        var afw = runs.filter(function (r) { return r.k; }).slice(0, 16);
        lijst = afw.length ? afw.map(function (r) { var mn = Math.min.apply(null, r.p), mx = Math.max.apply(null, r.p);
          return '<div class="r"><i style="background:' + K.ACT[r.b.ap] + '"></i><b>' + dag(r.b.t) + ' ' + tijd(r.b.t) + '–' + tijd(r.e.t + 900) + '</b> <span>Pro: ' + esc(NAAM[r.b.ap]) + ' · ' + esc(t.refKort) + ': ' + esc(NAAM[r.b.a2]) + ' (' + (mn === mx ? f(mn, 1) : f(mn, 1) + '–' + f(mx, 1)) + ' ct)</span></div>'; }).join('') : '<div class="r"><span>' + esc(t.geenAfwijking) + '</span></div>';
      }
      var inst = D.pa.instellingen || {}, vl = !!inst.vlaanderen;
      var st = function (k) { return (S['switch.hesc_v4t_regel_' + k] || {}).state !== 'off'; };
      var rg = function (naam, on) { return '<div><span style="color:var(--secondary-text-color)">' + esc(naam) + '</span> <b style="color:' + (on ? K.ACT.O : K.ACT.H) + '">' + esc(on ? t.regAan : t.regUit) + '</b></div>'; };
      var regels = ['laden', 'vasthouden', 'ontladen', 'terugleveren'].filter(function () { return inst.contract !== 'vast'; }).map(function (k) { return rg(t.regNaam['regel_' + k], st(k)); }).join('') + (vl ? rg(t.regNaam.regel_piekafvlakking, st('piekafvlakking')) : '');
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 16px}.t{font-size:16px;font-weight:600;color:var(--primary-text-color);margin-bottom:8px}.b{display:grid;grid-template-columns:1fr auto;gap:6px 24px;align-items:start;border-left:3px solid ' + K.BG + ';background:rgba(6,182,212,.08);padding:8px 12px;border-radius:6px;font-size:13px;line-height:1.6;color:var(--primary-text-color)}' +
        '.rg{font-size:12px;line-height:1.7;white-space:nowrap}.rh{font-size:11px;letter-spacing:.06em;color:var(--secondary-text-color)}@media (max-width:700px){.b{grid-template-columns:1fr}}.h{font-size:11px;letter-spacing:.06em;color:var(--secondary-text-color);margin:12px 0 4px}' +
        '.r{display:flex;align-items:baseline;gap:8px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:13px}.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:24px}@media (max-width:700px){.cols{grid-template-columns:1fr}}.r i{width:10px;height:10px;border-radius:2px;flex:none;display:inline-block}.r span{color:var(--secondary-text-color)}</style>' +
        '<ha-card><div class="t">' + esc(this._c.titel || t.brTitel) + '</div><div class="b"><div>' + kop + '</div><div class="rg"><div class="rh">' + esc(t.regelsK).toUpperCase() + '</div>' + regels + '</div></div><div class="h">' + esc(t.waarAfwijkt).toUpperCase() + '</div><div class="cols">' + lijst + '</div></ha-card>';
    }
    _glad(pt) { if (pt.length < 2) return ''; var d = 'M' + pt[0][0] + ',' + pt[0][1]; for (var i = 0; i < pt.length - 1; i++) { var p0 = pt[i - 1] || pt[i], p1 = pt[i], p2 = pt[i + 1], p3 = pt[i + 2] || p2; d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6) + ',' + (p1[1] + (p2[1] - p0[1]) / 6) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6) + ',' + (p2[1] - (p3[1] - p1[1]) / 6) + ' ' + p2[0] + ',' + p2[1]; } return d; }
    _grafiek() {
      var self = this, h = this._h, t = TXT[taalVan(h, this._c)], K = this._kleuren(), D = this._data(), R = D.rows, loc = t.loc, f = function (x, d) { return getal(t, x, d); };
      if (!this._uit) this._uit = new Set();  // legend choices live in memory only (the card stores nothing)
      var aan = function (k) { return !self._uit.has(k); }, toon2 = true, toonP = true;
      var GEEL = K.GEEL, BG = K.BG, ACT = K.ACT;
      var titel = this._c.titel ? esc(this._c.titel) : '<span style="color:' + K.BGT + '">' + esc(t.cSamen) + '</span>';
      var W = Math.max(480, Math.round((this.getBoundingClientRect().width || 748) - 28)), H = 290, L = 34, Rr = 30, Tp = 22, B = 64, iw = W - L - Rr, ih = H - Tp - B, n = R.length || 1, bw = iw / n;
      var pm = R.map(function (r) { return r.prijs; }), pmax = Math.max.apply(null, [40].concat(pm)), pmin = Math.min.apply(null, [0].concat(pm));
      var cap = Math.max.apply(null, [9].concat(R.map(function (r) { return Math.max(r.lp, r.l2 || 0, r.zon); })));
      var yP = function (v) { return Tp + ih - (v - pmin) / (pmax - pmin) * ih; }, yE = function (v) { return Tp + ih - v / cap * ih; }, x0 = L, xn = L + n * bw, y0 = yE(0), r1 = H - B + 8, r2 = r1 + 12, svg = '', k, i;
      for (k = 0; k <= cap; k += 3) svg += '<line x1="' + x0 + '" x2="' + xn + '" y1="' + yE(k) + '" y2="' + yE(k) + '" stroke="rgba(148,163,184,.10)" stroke-dasharray="2 4"/>';
      var anders = function (r) { return r.echt; };
      if (toonP && toon2 && aan('band')) R.forEach(function (r, j) { if (anders(r)) svg += '<rect x="' + (L + j * bw) + '" y="' + Tp + '" width="' + (bw + 0.2) + '" height="' + ih + '" fill="' + ACT[r.ap] + '" fill-opacity=".16"/>'; });
      var zp = R.map(function (r, j) { return [L + (j + 0.5) * bw, yE(r.zon)]; });
      if (aan('zon') && zp.length > 1 && R.some(function (r) { return r.zon > 0.01; })) { var dz = this._glad(zp); svg += '<path d="' + dz + 'L' + zp[zp.length - 1][0] + ',' + y0 + 'L' + zp[0][0] + ',' + y0 + 'Z" fill="rgba(139,92,246,.50)"/><path d="' + dz + '" fill="none" stroke="' + K.ZON + '" stroke-width="3"/>'; }
      var dp = ''; R.forEach(function (r, j) { var x = L + j * bw; dp += (j ? 'L' + x + ',' + yP(r.prijs) : 'M' + x + ',' + yP(r.prijs)) + 'L' + (x + bw) + ',' + yP(r.prijs); });
      if (aan('prijs') && R.length) svg += '<path d="' + dp + '" fill="none" stroke="' + (K.LICHT ? 'rgba(100,116,139,.8)' : 'rgba(203,213,225,.55)') + '" stroke-width="1.2"/>';
      var lijn = function (key, start) { var pts = [[x0, yE(start)]]; R.forEach(function (r, j) { var v = r[key]; if (v !== null && v !== undefined) pts.push([L + (j + 1) * bw, yE(v)]); }); return pts; };
      var startP = D.lvNu !== null ? D.lvNu : (R.length ? R[0].lp : 0), start2 = startP;  // both start at what the battery holds now
      if (toonP && aan('pro') && R.length) { var qp = lijn('lp', startP), dd = this._glad(qp); svg += '<path d="' + dd + 'L' + xn + ',' + y0 + 'L' + x0 + ',' + y0 + 'Z" fill="rgba(6,182,212,.30)"/><path d="' + dd + '" fill="none" stroke="' + BG + '" stroke-width="2.5"/>'; }
      if (toon2 && aan('ref') && R.length) svg += '<path d="' + this._glad(lijn('l2', start2)) + '" fill="none" stroke="' + GEEL + '" stroke-width="2" stroke-dasharray="5 4"/>';
      svg += '<line x1="' + x0 + '" x2="' + xn + '" y1="' + y0 + '" y2="' + y0 + '" stroke="rgba(148,163,184,.35)"/>';
      if (R.length) { var xs = Math.min(xn, Math.max(x0, L + ((Math.floor(Date.now() / 60000) * 60 - R[0].t) / 900) * bw)); xs = Math.round(xs * 10) / 10;  /* the marker moves once a minute: a redraw in between changes nothing */ svg += '<line x1="' + xs + '" x2="' + xs + '" y1="' + Tp + '" y2="' + y0 + '" stroke="' + BG + '" stroke-width="1.5"/><rect x="' + (xs - 13) + '" y="' + (Tp - 11) + '" width="26" height="13" rx="3" fill="#0e7490"/><text x="' + xs + '" y="' + (Tp - 1) + '" font-size="9" text-anchor="middle" fill="#fff">' + esc(t.cNu) + '</text>'; }
      var tm = function (ts) { return new Date(ts * 1000).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }); };
      R.forEach(function (r, j) {
        var x = L + j * bw;
        if (toonP && aan('rijP')) svg += '<rect x="' + x + '" y="' + r1 + '" width="' + (bw + 0.2) + '" height="8" fill="' + (r.echt ? ACT[r.ap] : 'rgba(148,163,184,.10)') + '"/>';
        if (j > 0 && new Date(r.t * 1000).getHours() === 0 && new Date(r.t * 1000).getMinutes() === 0) svg += '<line x1="' + x + '" x2="' + x + '" y1="' + Tp + '" y2="' + y0 + '" stroke="rgba(148,163,184,.35)"/><text x="' + (x + 3) + '" y="' + (Tp + 10) + '" font-size="10" fill="var(--secondary-text-color)">' + esc(new Date(r.t * 1000).toLocaleDateString(loc, { weekday: 'short' })) + '</text>';
        if (j % 12 === 0) svg += '<line x1="' + x + '" x2="' + x + '" y1="' + Tp + '" y2="' + y0 + '" stroke="rgba(148,163,184,.10)" stroke-dasharray="2 4"/><text x="' + x + '" y="' + (H - 6) + '" font-size="10" fill="var(--secondary-text-color)">' + tm(r.t) + '</text>';
      });
      if (toonP) svg += '<text x="' + (L - 4) + '" y="' + (r1 + 7) + '" font-size="9" text-anchor="end" fill="' + BG + '">Pro</text>';
      svg += '<line class="hl" data-dyn="1" x1="0" x2="0" y1="' + Tp + '" y2="' + y0 + '" stroke="var(--secondary-text-color)" stroke-width="1" visibility="hidden" pointer-events="none"/>';
      var kw = function (c) { return '<i style="background:' + (c === 'Z' ? 'rgba(148,163,184,.45)' : ACT[c] || 'rgba(148,163,184,.35)') + '"></i>'; };
      var hvHtml = function (r) {
        var d = new Date(r.t * 1000), rij = function (k, v) { return '<div class="tr"><span>' + esc(k) + '</span><b>' + v + '</b></div>'; };
        return '<div class="th">' + esc(d.toLocaleDateString(loc, { weekday: 'short' }) + ' ' + tm(r.t) + '–' + tm(r.t + 900)) + '</div>' + rij(t.prijsCt, esc(f(r.prijs, 1) + ' ct')) + rij(t.zonKw, esc(f(r.zon, 2) + ' kW')) +
          rij(t.laadKwh + ' Pro', esc(f(r.lp, 2) + ' kWh')) + (r.l2 === null ? '' : rij(t.laadKwh + ' ' + t.refKort, esc(f(r.l2, 2) + ' kWh'))) +
          rij(t.actie + ' Pro', kw(r.ap) + esc(t.afw[r.ap])) + (r.a2 === null ? '' : rij(t.actie + ' ' + t.refKort, kw(r.a2) + esc(t.afw[r.a2])));
      };
      for (k = 0; k <= cap; k += 3) svg += '<text x="' + (W - Rr + 4) + '" y="' + (yE(k) + 3) + '" font-size="10" fill="var(--secondary-text-color)">' + k + '</text>';
      for (k = 0; k <= pmax; k += 10) svg += '<text x="' + (L - 6) + '" y="' + (yP(k) + 3) + '" font-size="10" text-anchor="end" fill="var(--secondary-text-color)">' + k + '</text>';
      var li = function (kl, tx, lijnS, id, tk) { return '<span' + (tk ? ' style="color:' + tk + '"' : '') + (id ? ' data-k="' + id + '" class="kl' + (aan(id) ? '' : ' uit') + '" title="' + esc(t.klikTH) + '"' : '') + '><i style="background:' + kl + (lijnS ? ';height:3px;vertical-align:3px' : '') + '"></i>' + esc(tx) + '</span>'; };
      var legLijn = li('rgba(139,92,246,.7)', t.cZon, 0, 'zon') + (toonP ? li(BG, t.cLP, 0, 'pro', BG) : '') + (toon2 ? li(GEEL, t.cL2, 1, 'ref', GEEL) : '') + li(K.LICHT ? 'rgba(100,116,139,.9)' : 'rgba(203,213,225,.7)', t.cPrijs, 1, 'prijs') +
        (toonP && toon2 ? li('linear-gradient(90deg,rgba(59,130,246,.45),rgba(34,197,94,.45),rgba(245,158,11,.45))', t.cBand, 0, 'band') : '') + (toonP ? li(K.LICHT ? BG : 'rgba(6,182,212,.8)', t.cBP, 0, 'rijP', BG) : '');
      var legAct = ['L', 'O', 'H', 'V', 'Z'].map(function (c) { return li(ACT[c], t.afw[c]); }).join('');
      // top row: price now with the costs, the difference until the end of the plan, the kWh now
      var tw = D.tw || {}, q0 = R[0], v = typeof tw.voordeel === 'number' ? tw.voordeel : null, okc = v === null ? 'var(--secondary-text-color)' : v > 0.005 ? ACT.O : v < -0.005 ? ACT.H : 'var(--secondary-text-color)';
      var eindT = R.length ? this._eind(R[R.length - 1].t, t, loc) : '', lvN = D.lvNu !== null ? D.lvNu : (q0 ? q0.lp : null);
      var vw = D.verwacht, batNuHtml = '<div class="g" style="color:' + K.BGT + '">' + (lvN === null ? '–' : f(lvN, 2)) + '<small> kWh</small></div><div class="o">' + esc(t.batNu) + '</div>';
      if (isFinite(vw) && vw > D.onder + 0.05 && D.lvNu !== null) {  // like 2.x: what the plan expected for now, and how far the battery is from it (green ok, purple more, orange less, red much less)
        var ev = Math.max(vw - D.onder, 0), dev = (D.lvNu - ev) / Math.max(ev, 1), dk = dev > 0.10 ? '#a855f7' : dev < -0.25 ? '#ef4444' : dev < -0.10 ? '#f97316' : '#1dab52', pc = Math.round(dev * 100);
        batNuHtml = '<div class="g" style="color:' + dk + '">' + f(D.lvNu, 2) + '<small> kWh</small></div><div class="o">' + esc(t.batNu) + '</div><div class="o" style="color:' + dk + ';text-decoration:none">' + esc(t.verwachtW) + ' ' + f(ev, 2) + ' kWh (' + (pc > 0 ? '+' : '') + pc + ' %)</div>';
      }
      var top = '<div class="top"><div class="kader"><div class="g">' + (q0 ? f(q0.prijs, 1) : '–') + '<small> ct</small></div><div class="o">' + esc(t.prijsNuK) + '</div><div class="f">' + (v !== null ? '<span style="color:' + K.GEELT + '">' + esc(t.refKort) + ' ' + euro(t, tw.kosten_gewoon) + '</span> · <span style="color:' + K.BGT + '">Pro ' + euro(t, tw.kosten_pro) + '</span><br>' : '') + esc(t.kostenTot) + ' ' + esc(eindT) + '</div></div>' +
        '<div class="mid" data-pop="1" style="cursor:pointer" title="' + esc(t.dgTik) + '"><div class="g" style="color:' + okc + '">' + (v === null ? '–' : (v >= 0 ? '+' : '–') + ' ' + euro(t, Math.abs(v))) + '</div><div class="o">' + esc(t.nogBesparen) + ' ' + esc(eindT) + '</div></div>' +
        '<div class="re">' + batNuHtml + '</div></div>';
      this.shadowRoot.innerHTML = '<style>.cw{position:relative;touch-action:pan-y;-webkit-user-select:none;user-select:none}.tip{position:absolute;top:10px;left:0;width:224px;display:none;pointer-events:none;z-index:2;will-change:transform;background:var(--card-background-color,#fff);color:var(--primary-text-color);border:1px solid var(--divider-color,rgba(148,163,184,.4));border-radius:12px;box-shadow:var(--ha-card-box-shadow,0 2px 8px rgba(0,0,0,.3));padding:6px 10px;font-size:12px;line-height:1.55;box-sizing:border-box}.tip .th{font-weight:600;margin-bottom:2px}.tip .tr{display:flex;justify-content:space-between;gap:10px;white-space:nowrap}.tip .tr span:first-child{color:var(--secondary-text-color)}.tip .tr i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}ha-card{padding:12px 14px}.k{display:flex;justify-content:flex-start;align-items:baseline;flex-wrap:wrap;gap:6px 18px}.t{font-size:16px;font-weight:600;color:var(--primary-text-color)}svg{width:100%;height:auto;display:block;margin-top:6px}' +
        '.top{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:end;gap:10px;margin-top:8px}.kader{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:6px 10px;justify-self:start}.mid{text-align:center}.re{text-align:right}' +
        '.g{font-size:26px;font-weight:400;color:var(--primary-text-color);line-height:1.1}.g small{font-size:13px}.o{font-size:12px;color:var(--secondary-text-color);text-decoration:underline dotted;text-underline-offset:3px}.f{font-size:11px;color:var(--secondary-text-color);margin-top:4px;line-height:1.5}' +
        '.l{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--secondary-text-color);margin-top:4px}.solo{cursor:pointer;user-select:none}.solo.uit{opacity:.35;text-decoration:line-through}.kl{cursor:pointer;user-select:none}.kl:hover{color:var(--primary-text-color)}.kl.uit{opacity:.35;text-decoration:line-through}.l i{display:inline-block;width:12px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}</style>' +
        '<ha-card><div class="k"><span class="t">' + titel + '</span></div>' + top + (R.length ? '<div class="cw"><svg viewBox="0 0 ' + W + ' ' + H + '">' + svg + '</svg><div class="tip" data-dyn="1"></div></div>' : '<div class="o">' + esc(t.geenBerekening) + '</div>') + '<div class="l">' + legLijn + '</div><div class="l">' + legAct + '</div></ha-card>';
      var midEl = this.shadowRoot.querySelector('.mid'); if (midEl) midEl.addEventListener('click', function () { self._popup(); });
      if (R.length) this._hover(R, { W: W, L: L, xn: xn, bw: bw }, hvHtml);
      if (!this._ro && window.ResizeObserver) { this._ro = new ResizeObserver(function () { var cw = self.getBoundingClientRect().width; if (Math.abs(cw - (self._cw || 0)) > 20) { self._cw = cw; self._render(); } }); this._ro.observe(this); }
      this.shadowRoot.querySelectorAll('.kl').forEach(function (el) { el.addEventListener('click', function () { var kk = el.dataset.k; if (self._uit.has(kk)) self._uit.delete(kk); else self._uit.add(kk); self._render(); }); });
    }
  }
  // ---- Flanders: the running quarter (average so far, what is still allowed)
  class BatterijplanProKwartier extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '', entity: 'sensor.hesc_v4t_kwartier' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 2; }
    _t() { var l = (this._c && this._c.taal) || String((this._h && this._h.language) || 'nl').slice(0, 2); return TXT[l] || TXT.nl; }
    set hass(h) {
      this._h = h; var s = (h.states || {})[this._c.entity], sig = s ? s.last_updated + '|' + s.state : '-';
      this._s = s; if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var t = this._t(), s = this._s, a = (s && s.attributes) || {};
      var f = function (x, d) { var n = Number(x); return isFinite(n) ? n.toLocaleString(t.loc, { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'; };
      var body;
      if (!s || s.state === 'unavailable' || s.state === 'unknown' || !a.vlaanderen) body = '<div class="w">' + esc(t.kwUit) + '</div>';
      else {
        var gem = Number(s.state), doel = Number(a.doelgrens), kl = gem > doel ? '#ef4444' : (Number(a.verbruikt_kwh) / Math.max(Number(a.budget_kwh), 0.001) > Number(a.verstreken_s) / 900 ? '#f59e0b' : GROEN);
        var blok = function (tx, lab, c) { return '<div class="b"><div class="g" style="color:' + (c || 'var(--primary-text-color)') + '">' + esc(tx) + '</div><div class="o">' + esc(lab) + '</div></div>'; };
        body = '<div class="r">' + blok(f(gem / 1000, 2) + ' kW', t.kwGem, kl) + blok(f(Number(a.toegestaan_w) / 1000, 2) + ' kW', t.kwToe) + blok(f(doel / 1000, 2) + ' kW', t.kwDoel) + '</div>' +
          '<div class="w">' + esc(t.kwVerbruikt) + ' ' + f(a.verbruikt_kwh, 3) + ' kWh ' + esc(t.kwBudget) + ' ' + f(a.budget_kwh, 3) + ' kWh</div>';
      }
      this.shadowRoot.innerHTML = '<style>' + stijlen() + '</style><ha-card><div class="k"><span class="tt">' + esc(t.kwTitel) + '</span><span class="dt">' + esc(t.kwSub) + '</span></div>' + body + '</ha-card>';
    }
  }
  // ---- button row that opens windows (like the buttons of Batterijplan 2.x, without a Live switch: Pro only shadows)
  class BatterijplanProKnoppen extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '', knoppen: [], uitvoering: 'sensor.hesc_v4t_uitvoering' }, c || {}); this._open = null; this._modusBedraad = false; this._kaarten = []; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._key = null; if (this._h) this._teken(); }
    getCardSize() { return 1; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    _t() { var l = (this._c && this._c.taal) || String((this._h && this._h.language) || 'nl').slice(0, 2); return TXT[l] || TXT.nl; }
    set hass(h) {
      this._h = h; this._kaarten.forEach(function (k) { k.hass = h; });
      var S = h.states || {}, key = [this._c.knoppen.map(function (k) { return (k.toon && S[k.toon] ? S[k.toon].state : '') + (k.melding && S[k.melding] ? S[k.melding].state : ''); }).join('|'), h.language, (S[MODUS_ID] || {}).state, JSON.stringify(((S[this._c.uitvoering] || {}).attributes || {}).blokkades), ((S[this._c.uitvoering] || {}).attributes || {}).actief, JSON.stringify((((S[this._c.uitvoering] || {}).attributes || {}).wacht || []).map(function (w) { return w.id; })), this._nieuw = kaartenControle(h)].join('#');
      if (key !== this._key) { this._key = key; this._teken(); }
    }
    _zichtbaar(k) { return !k.toon || ((this._h.states || {})[k.toon] || {}).state === 'on'; }
    _stip(k) { if (!k.melding) return false; var s = (this._h.states || {})[k.melding]; return !!s && (s.state === '' || s.state === 'unknown'); }
    _teken() {
      if (!this._h || !this.shadowRoot) return;
      var t = this._t(), self = this;
      var pillen = this._c.knoppen.map(function (k, i) { return self._zichtbaar(k) ? '<span class="pil' + (k.stijl === 'experiment' ? ' exp' : '') + (self._open === i ? ' aan' : '') + '" data-i="' + i + '">' + esc(t.kNaam[k.naam] || k.naam) + (self._stip(k) ? '<span class="stip"></span>' : '') + '</span>' : ''; }).join('');
      if (!this._rij) {
        this.shadowRoot.innerHTML = '<style>:host{display:block}.rij{display:flex;align-items:center;gap:12px;padding:10px 14px;flex-wrap:wrap}.modus{display:inline-flex}.pill{position:relative;display:inline-flex;align-items:center;gap:8px;padding:3px 14px 3px 5px;border:1px solid var(--divider-color);border-radius:999px;cursor:pointer;user-select:none;font-size:13px;color:var(--primary-text-color)}.pill .kn{position:relative;width:30px;height:18px;border-radius:999px;background:rgba(148,163,184,.4)}.pill .kn i{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}.pill.t{border-color:#66bb6a;background:rgba(102,187,106,.12)}.pill.t .kn{background:#66bb6a}.pill.t .kn i{left:14px}.pill.g{border-color:#ff9800;background:rgba(255,152,0,.12)}.pill.g .kn{background:#ff9800}.pill.g .kn i{left:14px}.pill small{color:var(--secondary-text-color);font-size:11px}' +
          '.mld{font-size:12px;color:#ff9800}.mld:empty{display:none}.nieuw{cursor:pointer;font-size:12px;padding:2px 10px;border-radius:999px;border:1px solid #ff9800;color:#ff9800}.nieuw[hidden]{display:none}.bouw{margin-left:auto;font-size:10px;color:var(--secondary-text-color);opacity:.6}.streep{width:1px;align-self:stretch;background:var(--divider-color)}.pillen{flex:1;display:flex;flex-wrap:wrap;gap:6px}.pil{position:relative;font-size:13px;padding:3px 13px;border:1px solid var(--divider-color);border-radius:999px;color:var(--secondary-text-color);cursor:pointer;user-select:none}' +
          '.pil.exp{border-color:#06b6d4;margin-left:auto}.pil:hover,.pil.aan{color:var(--primary-text-color);border-color:var(--secondary-text-color);background:rgba(138,180,248,.08)}.stip{position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#ff9800;border:2px solid var(--card-background-color)}' +
          '' +
          '</style><ha-card><div class="rij"><span class="modus"></span><span class="streep"></span><div class="pillen"></div><span class="mld"></span><span class="nieuw" hidden>' + esc(t.nieuwTx) + '</span><span class="bouw" title="' + esc(JS_VERSIE + (BOUW ? ' · ' + BOUW : '')) + '">' + esc(JS_VERSIE + (BOUW ? ' · ' + BOUW : '')) + '</span></div></ha-card><div class="laag"></div>';
        this._rij = this.shadowRoot.querySelector('.pillen'); this._laag = this.shadowRoot.querySelector('.laag');
        this.shadowRoot.querySelector('.nieuw').addEventListener('click', function () { window.location.reload(); });
        this._rij.addEventListener('click', function (e) { var p = e.target.closest('.pil'); if (p) self._openen(Number(p.dataset.i)); });
        this._esc = function (e) { if (e.key === 'Escape' && self._open != null) self._openen(null); };
      }
      var S = this._h.states || {}, req = (S[MODUS_ID] || {}).state || 'schaduw', ua = ((S[this._c.uitvoering] || {}).attributes) || {}, act = ua.actief || 'schaduw', gebl = req === 'sturen' && act !== 'sturen';
      var md = this.shadowRoot.querySelector('.modus');
      var wacht = act === 'sturen' && (ua.wacht || []).length > 0;  // a battery is away for a moment (an update): Pro keeps steering, the switch stays on Steer, the dot says it waits
      var sturen = req === 'sturen', pk = gebl || wacht ? 'g' : (sturen ? 't' : 's');
      var mdH = '<span class="pill ' + pk + '" role="switch" aria-checked="' + sturen + '" data-m="' + (sturen ? 'schaduw' : 'sturen') + '" title="' + esc(wacht ? t.mSturen + ' · ' + t.mWacht + ' (' + ua.wacht.map(function (w) { return w.id; }).join(', ') + ')' : sturen ? t.mSturenTx : t.mSchaduwTx) + '"><span class="kn"><i></i></span><span class="tx"><b>' + esc(sturen ? t.mSturen : t.mSchaduw) + '</b> <small>' + esc(gebl ? t.mGeblK : wacht ? t.mWacht : (sturen ? t.mSturenL : t.mSchaduwL)) + '</small></span>' + (gebl || wacht ? '<span class="stip"></span>' : '') + '</span>';
      if (md.__hv4tH !== mdH) { md.__hv4tH = mdH; md.innerHTML = mdH; }  // only when the switch really changed (a redraw under the finger makes a phone screen jump)
      if (!this._modusBedraad) {
        this._modusBedraad = true;
        md.addEventListener('click', function (e) {
          var b = e.target.closest('.pill'); if (!b) return; var m = b.dataset.m, cur = ((self._h.states || {})[MODUS_ID] || {}).state;
          if (m === cur) return;
          if (m === 'sturen' && !window.confirm(self._t().mConfirm)) return;
          self._h.callService('select', 'select_option', { entity_id: MODUS_ID, option: m });
        });
      }
      var ml = this.shadowRoot.querySelector('.mld'); if (ml && ml.textContent !== (this._melding || '')) ml.textContent = this._melding || '';
      var nb = this.shadowRoot.querySelector('.nieuw'); if (nb.hidden === !!this._nieuw) nb.hidden = !this._nieuw;
      if (pillen !== this._pilHtml) { this._pilHtml = pillen; this._rij.innerHTML = pillen; }
      // MELDINGEN-LINK-START (klus H, ; demo board first)
      if (!this._dl && this._c.knoppen.length) {  // (klus H) a tap on a message from the mobile app opens this dashboard with ?venster=<name of a button>: that window opens, once
        this._dl = true;
        try {
          var q = new URLSearchParams(window.location.search).get('venster'), ix = -1;
          if (q) {
            this._c.knoppen.forEach(function (k, j) { if (ix < 0 && k.naam === q && !k.rapport && self._zichtbaar(k)) ix = j; });
            if (ix >= 0) { window.history.replaceState(null, '', window.location.pathname + window.location.hash); setTimeout(function () { self._openen(ix); }, 0); }
          }
        } catch (e) { /* no address to read: nothing opens */ }
      }
      // MELDINGEN-LINK-EINDE
    }
    // the report: a full page of its own (see the text above TXR); nothing is stored
    _rapport() {
      var self = this, t = this._t(), ua = (((this._h.states || {})[this._c.uitvoering] || {}).attributes) || {}, pad = String(ua.rapport || ''), w;
      var fout = function () { self._melding = t.rpFout; self._pilHtml = null; self._teken(); setTimeout(function () { self._melding = ''; self._teken(); }, 8000); };
      if (!/^\/api\/hesc_v4t\/report\/[A-Za-z0-9]+\/full$/.test(pad)) { fout(); return; }
      w = window.open('about:blank', '_blank');  // opened within the click, so that no pop-up blocker stops it
      this._h.callWS({ type: 'auth/sign_path', path: pad, expires: 600 }).then(function (r) { if (w) w.location.href = r.path; else window.location.href = r.path; }).catch(function () { if (w) w.close(); fout(); });
    }
    async _openen(i) {
      var t = this._t(), self = this;
      if (i != null && this._c.knoppen[i] && this._c.knoppen[i].rapport) { this._rapport(); return; }
      this._open = (i == null || this._open === i) ? null : i; this._weg(); this._kaarten = []; document.removeEventListener('keydown', this._esc); this._key = null; this._pilHtml = null; this._teken();
      if (this._open == null) return;
      var k = this._c.knoppen[this._open], scherm = document.createElement('div'), paneel = document.createElement('div'), balk = document.createElement('div');
      // the window sits on the body, in inline styles (see Z_VENSTER)
      scherm.className = 'scherm'; paneel.className = 'paneel'; balk.className = 'balk';
      scherm.setAttribute('data-bpvenster', '1');
      scherm.setAttribute('style', 'position:fixed;inset:0;z-index:' + Z_VENSTER + ';background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px');
      paneel.setAttribute('style', 'position:relative;width:100%;max-width:640px;max-height:88vh;overflow:auto;border-radius:12px;background:var(--primary-background-color);box-shadow:0 8px 30px rgba(0,0,0,.5);padding:8px;display:flex;flex-direction:column;gap:8px;color:var(--primary-text-color)');
      balk.setAttribute('style', 'position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between');
      if (Number(k.breed) > 0) paneel.style.maxWidth = Number(k.breed) + 'px';
      var sluitStijl = 'cursor:pointer;font-size:13px;color:var(--primary-color);padding:3px 12px;border:1px solid var(--divider-color);border-radius:999px';
      var terug = document.createElement('span'), kruis = document.createElement('span');
      terug.className = 'sluit'; terug.setAttribute('style', sluitStijl); kruis.setAttribute('style', sluitStijl); terug.textContent = '‹ ' + t.terug; kruis.className = 'sluit'; kruis.textContent = '✕'; kruis.title = t.sluiten;
      balk.appendChild(terug); balk.appendChild(kruis); paneel.appendChild(balk); scherm.appendChild(paneel); document.body.appendChild(scherm); this._scherm = scherm;
      scherm.addEventListener('click', function (e) { if (e.target === scherm || e.target === terug || e.target === kruis) self._openen(null); });
      document.addEventListener('keydown', this._esc);
      var helpers = await window.loadCardHelpers();
      if (this._scherm !== scherm) return;  // closed (or another window opened) while the helpers were loading
      for (var j = 0; j < (k.kaarten || []).length; j++) {
        var el = helpers.createCardElement(Object.assign({ taal: this._c.taal }, k.kaarten[j]));
        el.hass = this._h; this._kaarten.push(el); paneel.appendChild(el);
      }
    }
    _weg() { if (this._scherm) { this._scherm.remove(); this._scherm = null; } if (this._laag) this._laag.innerHTML = ''; }
    // the window is on the body, so it has to go with the card: but not when Home Assistant only moves the card (a layout change on a phone disconnects and connects it again at once)
    connectedCallback() { if (this._scherm && this._open != null && this._esc) document.addEventListener('keydown', this._esc); }
    disconnectedCallback() { var self = this; document.removeEventListener('keydown', this._esc); setTimeout(function () { if (!self.isConnected && self._scherm) { self._weg(); self._open = null; self._kaarten = []; } }, 0); }
  }
  // ---- 17-11-2026: Live window (button Live): head with what Pro does, meters per unit and of the grid, time remaining, power flow, last minutes, day overview
  // The card only draws what the sensors Live and Day overview say (all calculation is done in Pro's engine); it reads states only.
  var TX4 = {
    nl: { lvTitel: 'Live', lvGeen: 'Nog geen live gegevens: Pro wacht op de eerste meting.', lvBijg: 'bijgewerkt', lvHuis: 'Huis', lvZon: 'Zon', lvNet: 'Net', lvBat: 'Batterij', lvAfname: 'afname', lvTerug: 'teruglevering', lvEV: 'waarvan laadpaal',
      lvOnt: 'ontladen', lvLad: 'laden', lvRust: 'rust', lvNog: 'nog', lvVol: 'vol over', lvMeer: 'meer dan 99 u', lvRestTitel: 'Batterij resterend', lvOnb: 'onbekend',
      lvMeters: 'Vermogen nu', lvNetMeter: 'Net', lvFlow: 'Stroomverdeling', lvHist: 'Laatste 30 minuten (W)', 
      lvHNet: 'net (+ afname)', lvHBat: 'batterijen (+ laden)', lvHDoel: 'wens van Pro', lvHZon: 'zon', lvHHuis: 'huis',
      lvDag: 'Vandaag', lvDZon: 'Zon', lvDHuis: 'Huisverbruik', lvDIn: 'Van het net', lvDUit: 'Naar het net', lvDZelf: 'Zelfvoorziening', lvDZelfSub: 'van het huisverbruik niet uit het net',
      lvDKosten: 'netkosten', 
      lvDGraf: 'Vermogen per kwartier vandaag (kW)', lvDNoot: 'Afgeronde kwartieren van vandaag; het lopende kwartier komt erbij zodra het klaar is. Huisverbruik zonder laadpaal.', lvDGeen: 'Nog geen afgeronde kwartieren vandaag.',
      lvLZon: 'zon', lvLBatU: 'batterij ontlaadt', lvLNetI: 'van het net', lvLNetU: 'naar het net', lvLBatI: 'batterij laadt', lvLHuis: 'huisverbruik',
      uAct: { charge: 'laden', discharge: 'ontladen', stop: 'rust' }, uRed: { niet_gestuurd: 'niet gestuurd', offline: 'offline', leeg: 'leeg', vol: 'vol', eerst_leeg: 'eerst leeg', ruimte: 'naar ruimte', slijtage: 'slijtage gelijk', bewaard: 'bewaart lading', bewaarniveau: 'bewaarniveau', rust: '' }, uProZou: 'Pro zou',
      iLiveMeters: '**Net**: groen is teruglevering, rood afname; het bereik begint elke nacht bij −1.500 en +1.500 W en groeit mee zodra het net die dag meer vraagt of teruglevert (bijvoorbeeld de auto die laadt).\n\n**Batterijen samen**: een meter voor alle batterijen bij elkaar. De naald staat links bij ontladen en rechts bij laden; het bereik begint elke nacht bij −1.500 en +1.500 W en groeit mee zodra de batterijen die dag harder laden of ontladen. De balk toont het vermogen, niet de lading: in rust is hij leeg. Eronder staat de lading (het deel van de bruikbare kWh dat er nog in zit, dus niet de laadstand van de batterij zelf), de bruikbare kWh, hoe lang ze nog meegaan (of tot ze vol zijn) en, zolang Pro niet stuurt (Schaduw), wat Pro ze zou laten doen.',
      iLiveFlow: 'Lijnen laten zien welke onderdelen met elkaar verbonden zijn: zon, net, huis en batterijen. Een dikke pijl laat zien wat er nu stroomt; hoe dikker, hoe meer vermogen. Het net voedt het huis eerst; de zon dekt de rest van het huis, de rest van de zon gaat naar de batterijen en daarna naar het net; het net laadt de batterij alleen als het net meer levert dan het huis gebruikt. Een klein restje van het net naar de batterijen terwijl de zon het huis voedt (de regelaar schiet even door) telt als huisverbruik. Het huis telt de laadpaal mee als je die hebt ingesteld. Bij elke batterij staat zijn standby-verbruik: wat hij trekt als hij niets doet.',
      iLiveDag: 'Het dagoverzicht telt de afgeronde kwartieren van vandaag. Bij **Voordeel Pro vandaag** is Nul op de Meter de maatstaf: plus (groen) is goedkoper dan Nul op de Meter, min (oranje) is duurder. Bij **Per batterij** staat wat elke batterij vandaag laadde en ontlaadde (gemeten aan de batterij zelf). In de grafiek staan boven de lijn de bronnen (zon, batterij, net) en eronder wat naar het net of de batterij ging.' },
    en: { lvTitel: 'Live', lvGeen: 'No live data yet: Pro is waiting for the first measurement.', lvBijg: 'updated', lvHuis: 'House', lvZon: 'Solar', lvNet: 'Grid', lvBat: 'Battery', lvAfname: 'import', lvTerug: 'export', lvEV: 'of which EV charger',
      lvOnt: 'discharging', lvLad: 'charging', lvRust: 'idle', lvNog: 'still', lvVol: 'full in', lvMeer: 'more than 99 h', lvRestTitel: 'Battery remaining', lvOnb: 'unknown',
      lvMeters: 'Power now', lvNetMeter: 'Grid', lvFlow: 'Power flow', lvHist: 'Last 30 minutes (W)', 
      lvHNet: 'grid (+ import)', lvHBat: 'batteries (+ charging)', lvHDoel: 'wish of Pro', lvHZon: 'solar', lvHHuis: 'house',
      lvDag: 'Today', lvDZon: 'Solar', lvDHuis: 'House use', lvDIn: 'From the grid', lvDUit: 'To the grid', lvDZelf: 'Self-sufficiency', lvDZelfSub: 'of the house use not from the grid',
      lvDKosten: 'grid costs', 
      lvDGraf: 'Power per quarter today (kW)', lvDNoot: 'Finished quarters of today; the running quarter is added when it is done. House use without the EV charger.', lvDGeen: 'No finished quarters today yet.',
      lvLZon: 'solar', lvLBatU: 'battery discharges', lvLNetI: 'from the grid', lvLNetU: 'to the grid', lvLBatI: 'battery charges', lvLHuis: 'house use',
      uAct: { charge: 'charging', discharge: 'discharging', stop: 'idle' }, uRed: { niet_gestuurd: 'not steered', offline: 'offline', leeg: 'empty', vol: 'full', eerst_leeg: 'emptied first', ruimte: 'by room left', slijtage: 'wear balance', bewaard: 'keeps its charge', bewaarniveau: 'hold level', rust: '' }, uProZou: 'Pro would',
      iLiveMeters: '**Grid**: green is export, red is import; the range starts every night at −1,500 and +1,500 W and grows as soon as the grid imports or exports more that day (for example the car charging).\n\n**Batteries together**: one meter for all batteries added up. The needle points left when discharging and right when charging; the range starts every night at −1,500 and +1,500 W and grows as soon as the batteries charge or discharge harder that day. The bar shows the power, not the charge: at rest it is empty. Below it: the charge (the share of the usable kWh still in them, so not the charge level of the battery itself), the usable kWh, how long they last (or until they are full) and, as long as Pro does not steer (Shadow), what Pro would have them do.',
      iLiveFlow: 'Lines show which parts are connected: solar, grid, house and batteries. A thick arrow shows what flows now; thicker means more power. The grid feeds the house first; solar covers the rest of the house, then the remaining solar goes to the batteries and then to the grid; the grid charges the battery only when it delivers more than the house uses. A small rest from the grid to the batteries while solar feeds the house (the regulator overshooting for a moment) counts as house use. The house includes the EV charger if you have set one. Each battery shows its standby use: what it draws while it does nothing.',
      iLiveDag: 'The day overview counts the finished quarters of today. For **Pro benefit today** Zero Grid is the yardstick: plus (green) is cheaper than Zero Grid, minus (orange) is dearer. **Per battery** shows what each battery charged and discharged today (measured at the battery itself). In the chart the sources (solar, battery, grid) are above the line and what went to the grid or the battery below it.' },
    de: { lvTitel: 'Live', lvGeen: 'Noch keine Live-Daten: Pro wartet auf die erste Messung.', lvBijg: 'aktualisiert', lvHuis: 'Haus', lvZon: 'Solar', lvNet: 'Netz', lvBat: 'Batterie', lvAfname: 'Bezug', lvTerug: 'Einspeisung', lvEV: 'davon Ladestation',
      lvOnt: 'Entladen', lvLad: 'Laden', lvRust: 'Ruhe', lvNog: 'noch', lvVol: 'voll in', lvMeer: 'mehr als 99 Std.', lvRestTitel: 'Batterie Restzeit', lvOnb: 'unbekannt',
      lvMeters: 'Leistung jetzt', lvNetMeter: 'Netz', lvFlow: 'Leistungsfluss', lvHist: 'Letzte 30 Minuten (W)', 
      lvHNet: 'Netz (+ Bezug)', lvHBat: 'Batterien (+ Laden)', lvHDoel: 'Wunsch von Pro', lvHZon: 'Solar', lvHHuis: 'Haus',
      lvDag: 'Heute', lvDZon: 'Solar', lvDHuis: 'Hausverbrauch', lvDIn: 'Aus dem Netz', lvDUit: 'Ins Netz', lvDZelf: 'Autarkie', lvDZelfSub: 'des Hausverbrauchs nicht aus dem Netz',
      lvDKosten: 'Netzkosten', 
      lvDGraf: 'Leistung pro Viertelstunde heute (kW)', lvDNoot: 'Abgeschlossene Viertelstunden von heute; die laufende kommt hinzu, sobald sie fertig ist. Hausverbrauch ohne Ladestation.', lvDGeen: 'Heute noch keine abgeschlossenen Viertelstunden.',
      lvLZon: 'Solar', lvLBatU: 'Batterie entlädt', lvLNetI: 'aus dem Netz', lvLNetU: 'ins Netz', lvLBatI: 'Batterie lädt', lvLHuis: 'Hausverbrauch',
      uAct: { charge: 'Laden', discharge: 'Entladen', stop: 'Ruhe' }, uRed: { niet_gestuurd: 'nicht gesteuert', offline: 'offline', leeg: 'leer', vol: 'voll', eerst_leeg: 'zuerst leer', ruimte: 'nach Platz', slijtage: 'Verschleiß-Ausgleich', bewaard: 'behält Ladung', bewaarniveau: 'Schonniveau', rust: '' }, uProZou: 'Pro würde',
      iLiveMeters: '**Netz**: Grün ist Einspeisung, Rot Bezug; der Bereich beginnt jede Nacht bei −1.500 und +1.500 W und wächst mit, sobald das Netz an dem Tag mehr bezieht oder einspeist (zum Beispiel das Auto, das lädt).\n\n**Batterien zusammen**: eine Anzeige für alle Batterien zusammen. Die Nadel zeigt beim Entladen nach links und beim Laden nach rechts; der Bereich beginnt jede Nacht bei −1.500 und +1.500 W und wächst mit, sobald die Batterien an dem Tag stärker laden oder entladen. Der Balken zeigt die Leistung, nicht die Ladung: in Ruhe ist er leer. Darunter: die Ladung (der Anteil der nutzbaren kWh, der noch drin ist, also nicht der Ladestand der Batterie selbst), die nutzbaren kWh, wie lange sie reichen (oder bis sie voll sind) und, solange Pro nicht steuert (Schatten), was Pro sie tun ließe.',
      iLiveFlow: 'Linien zeigen, welche Teile verbunden sind: Solar, Netz, Haus und Batterien. Ein dicker Pfeil zeigt, was jetzt fließt; je dicker, desto mehr Leistung. Das Netz versorgt das Haus zuerst; Solar deckt den Rest des Hauses, dann geht der restliche Solar in die Batterien und danach ins Netz; das Netz lädt die Batterie nur, wenn es mehr liefert als das Haus braucht. Ein kleiner Rest vom Netz in die Batterien, während Solar das Haus versorgt (der Regler schießt kurz über), zählt als Hausverbrauch. Das Haus zählt die Ladestation mit, wenn eingestellt. Bei jeder Batterie steht ihr Standby-Verbrauch: was sie zieht, wenn sie nichts tut.',
      iLiveDag: 'Die Tagesübersicht zählt die abgeschlossenen Viertelstunden von heute. Bei **Vorteil Pro heute** ist Null am Zähler der Maßstab: Plus (grün) ist günstiger als Null am Zähler, Minus (orange) teurer. Unter **Pro Batterie** steht, was jede Batterie heute lud und entlud (an der Batterie selbst gemessen). Im Diagramm stehen über der Linie die Quellen (Solar, Batterie, Netz) und darunter, was ins Netz oder in die Batterie ging.' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX4[l]); });
  Object.assign(TXT.nl.redenen, { auto_laadt: 'auto laadt: batterij ontlaadt niet', auto_onbekend: 'laadpaalsensor onbekend: regel auto doet niets' });
  Object.assign(TXT.en.redenen, { auto_laadt: 'car charging: battery does not discharge', auto_onbekend: 'charger sensor unknown: car rule does nothing' });
  Object.assign(TXT.de.redenen, { auto_laadt: 'Auto lädt: Batterie entlädt nicht', auto_onbekend: 'Ladestations-Sensor unbekannt: Auto-Regel tut nichts' });
  TXT.nl.lvAuto = 'Auto laadt'; TXT.en.lvAuto = 'Car charging'; TXT.de.lvAuto = 'Auto lädt';
  TXT.nl.lvAutoSub = 'batterij ontlaadt niet, laadt wel met zonoverschot'; TXT.en.lvAutoSub = 'battery does not discharge, charges with solar surplus only'; TXT.de.lvAutoSub = 'Batterie entlädt nicht, lädt nur mit Solarüberschuss';
  Object.assign(TXT.nl, { hvVoorbeeld: 'voorbeeldgegevens', lvGeenMeting: 'geen meting', lvBatSamen: 'Batterijen samen', lvStandby: 'standby', lvActief: 'aan het werk', lvVoorbeeld: 'voorbeeld', hvTitel: 'Zo verbruikt je huis', hvTrend: 'Trend', hvVandaag: 'Vandaag', hvGisteren: 'Gisteren', hvGelijk: 'gelijk', hvLoopt: 'loopt nog',
    hvNaam: { nacht: 'Nacht', ochtend: 'Ochtend', dag: 'Dag', avond: 'Avond' }, hvNoot: 'Huisverbruik zonder laadpaal in kWh, per deel van de dag. Links de nieuwste, naar rechts terug in de tijd. Schuin = loopt nog, ~ = niet alle kwartieren gemeten. De trend vergelijkt het nieuwste volle deel met het gemiddelde van de eerdere.',
    iLiveHuis: 'Hier staat hoeveel stroom je huis verbruikt in vier delen van de dag: **nacht** 00-06, **ochtend** 06-12, **dag** 12-18 en **avond** 18-24 uur. Links staat vandaag, naar rechts ga je terug in de tijd. De **trend** zet het nieuwste volle deel naast het gemiddelde van de eerdere dagen: ▲ meer, ▼ minder, ► gelijk (binnen 10 %). Een deel dat nog loopt of waarvan kwartieren ontbreken telt niet mee voor de trend. Het gaat om het huisverbruik zonder de laadpaal.' });
  Object.assign(TXT.en, { hvVoorbeeld: 'sample data', lvGeenMeting: 'no measurement', lvBatSamen: 'Batteries together', lvStandby: 'standby', lvActief: 'working', lvVoorbeeld: 'sample', hvTitel: 'How your house uses power', hvTrend: 'Trend', hvVandaag: 'Today', hvGisteren: 'Yesterday', hvGelijk: 'equal', hvLoopt: 'still running',
    hvNaam: { nacht: 'Night', ochtend: 'Morning', dag: 'Day', avond: 'Evening' }, hvNoot: 'House use without the EV charger in kWh, per part of the day. Newest on the left, going back in time to the right. Slanted = still running, ~ = not all quarters measured. The trend compares the newest full part with the mean of the earlier ones.',
    iLiveHuis: 'This shows how much power your house uses in four parts of the day: **night** 00-06, **morning** 06-12, **day** 12-18 and **evening** 18-24 hours. Today is on the left, going back in time to the right. The **trend** sets the newest full part against the mean of the earlier days: ▲ more, ▼ less, ► equal (within 10 %). A part that is still running or has missing quarters does not count for the trend. It is the house use without the EV charger.' });
  Object.assign(TXT.de, { hvVoorbeeld: 'Beispieldaten', lvGeenMeting: 'keine Messung', lvBatSamen: 'Batterien zusammen', lvStandby: 'Standby', lvActief: 'arbeitet', lvVoorbeeld: 'Beispiel', hvTitel: 'So verbraucht dein Haus', hvTrend: 'Trend', hvVandaag: 'Heute', hvGisteren: 'Gestern', hvGelijk: 'gleich', hvLoopt: 'läuft noch',
    hvNaam: { nacht: 'Nacht', ochtend: 'Morgen', dag: 'Tag', avond: 'Abend' }, hvNoot: 'Hausverbrauch ohne Ladestation in kWh, pro Tagesabschnitt. Links das Neueste, nach rechts zurück in der Zeit. Schräg = läuft noch, ~ = nicht alle Viertelstunden gemessen. Der Trend vergleicht den neuesten vollen Abschnitt mit dem Mittel der früheren.',
    iLiveHuis: 'Hier steht, wie viel Strom dein Haus in vier Tagesabschnitten verbraucht: **Nacht** 00-06, **Morgen** 06-12, **Tag** 12-18 und **Abend** 18-24 Uhr. Links steht heute, nach rechts geht es zurück in der Zeit. Der **Trend** stellt den neuesten vollen Abschnitt neben das Mittel der früheren Tage: ▲ mehr, ▼ weniger, ► gleich (innerhalb 10 %). Ein Abschnitt, der noch läuft oder dem Viertelstunden fehlen, zählt nicht für den Trend. Es ist der Hausverbrauch ohne Ladestation.' });
  // BLOKKEN-START (20-11-2026): "Zo verbruikt je huis" = three fixed parts with the average house use per day (demo board first; the expensive blocks of the engine are not used any more)
  Object.assign(TXT.nl, {
    hvNoot: 'Gemiddeld huisverbruik per deel van de dag, zonder laadpaal.', hvDrie: { dag: 'Dag', avond: 'Avond', nacht: 'Nacht' }, hvOver1: 'Gemiddelde over 1 dag.', hvOverN: 'Gemiddelde over {n} dagen.',
    iLiveHuisC: 'Hier staat hoeveel stroom je huis gemiddeld per dag verbruikt, in drie vaste delen van de dag en zonder de laadpaal: **dag** 07-18, **avond** 18-23 en **nacht** 23-07 uur.\n\nPro middelt wat je huis verbruikte in de periode waarin Pro heeft geleerd. Onder de tabel staat over hoeveel dagen dat gemiddelde gaat. Hoe meer dagen, hoe betrouwbaarder het getal.\n\nWeet Pro nog niet genoeg van een deel van de dag, dan staat er een streepje.' });
  Object.assign(TXT.en, {
    hvNoot: 'Average house use per part of the day, without the EV charger.', hvDrie: { dag: 'Day', avond: 'Evening', nacht: 'Night' }, hvOver1: 'Average over 1 day.', hvOverN: 'Average over {n} days.',
    iLiveHuisC: 'This shows how much power your house uses on average per day, in three fixed parts of the day and without the EV charger: **day** 07-18, **evening** 18-23 and **night** 23-07 hours.\n\nPro averages what your house used over the period Pro has been learning. Under the table it says over how many days the average is taken. The more days, the more reliable the figure.\n\nIf Pro does not know enough about a part of the day yet, there is a dash.' });
  Object.assign(TXT.de, {
    hvNoot: 'Durchschnittlicher Hausverbrauch pro Tagesabschnitt, ohne Ladestation.', hvDrie: { dag: 'Tag', avond: 'Abend', nacht: 'Nacht' }, hvOver1: 'Durchschnitt über 1 Tag.', hvOverN: 'Durchschnitt über {n} Tage.',
    iLiveHuisC: 'Hier steht, wie viel Strom dein Haus im Durchschnitt pro Tag verbraucht, in drei festen Tagesabschnitten und ohne Ladestation: **Tag** 07-18, **Abend** 18-23 und **Nacht** 23-07 Uhr.\n\nPro mittelt, was dein Haus in der Zeit verbraucht hat, in der Pro gelernt hat. Unter der Tabelle steht, über wie viele Tage der Durchschnitt geht. Je mehr Tage, desto verlässlicher die Zahl.\n\nWeiß Pro über einen Tagesabschnitt noch nicht genug, steht dort ein Strich.' });
  function lvVbProfiel() {  // sample learned hour profile (W per hour of the day, from 00 to 23): the three parts add up to about 9,2 + 4,7 + 3,4 kWh (BLOKKEN: demo board only)
    return [420, 380, 360, 360, 380, 420, 520, 700, 760, 780, 800, 820, 800, 780, 800, 860, 960, 1100, 1250, 1100, 950, 800, 640, 520];
  }
  // BLOKKEN-EINDE
  Object.assign(TXT.nl, { lvAutoK: 'Auto', lvAutoLaadt: 'laadt', lvAutoNiet: 'laadt niet', lvAutoWOnb: 'laadt, vermogen onbekend', lvAutoHerk: 'van EV-Control Pro',
    iLiveAutoNoot: 'De auto staat als eigen blok in het schema, naast Huis. **Huis** is het verbruik van je huis zonder de auto. De lijnen laten zien waar het vermogen van de auto vandaan komt: eerst van de zon, dan van het net en pas daarna van de batterij. De lijn van de batterij naar de auto hoort 0 te zijn: Pro ontlaadt de batterijen niet in de auto.\n\nOp elk moment geldt: zon + afname van het net + ontladen van de batterij = huis + auto + laden van de batterij + teruglevering. Het laadvermogen komt bij voorkeur van het EMS (EV-Control Pro zegt of de auto laadt), anders van je eigen laadpaalsensor; een waarde van een eerder moment telt niet mee.' });
  Object.assign(TXT.en, { lvAutoK: 'Car', lvAutoLaadt: 'charging', lvAutoNiet: 'not charging', lvAutoWOnb: 'charging, power unknown', lvAutoHerk: 'from EV-Control Pro',
    iLiveAutoNoot: 'The car is a block of its own in the diagram, next to House. **House** is the use of your house without the car. The lines show where the power of the car comes from: first from the sun, then from the grid and only then from the battery. The line from the battery to the car should be 0: Pro does not discharge the batteries into the car.\n\nAt every moment: solar + grid import + battery discharge = house + car + battery charge + feed-in. The charging power comes by preference from the EMS (EV-Control Pro says whether the car charges), otherwise from your own charger sensor; a value from an earlier moment does not count.' });
  Object.assign(TXT.de, { lvAutoK: 'Auto', lvAutoLaadt: 'lädt', lvAutoNiet: 'lädt nicht', lvAutoWOnb: 'lädt, Leistung unbekannt', lvAutoHerk: 'von EV-Control Pro',
    iLiveAutoNoot: 'Das Auto ist ein eigener Block im Schema, neben Haus. **Haus** ist der Verbrauch deines Hauses ohne das Auto. Die Linien zeigen, woher die Leistung des Autos kommt: zuerst von der Sonne, dann vom Netz und erst danach von der Batterie. Die Linie von der Batterie zum Auto sollte 0 sein: Pro entlädt die Batterien nicht ins Auto.\n\nIm jeden Moment gilt: Solar + Netzbezug + Batterieentladung = Haus + Auto + Batterieladung + Einspeisung. Die Ladeleistung kommt bevorzugt vom EMS (EV-Control Pro sagt, ob das Auto lädt), sonst vom eigenen Ladestationssensor; ein Wert von einem früheren Moment zählt nicht.' });
  Object.assign(TXT.nl, { iSlijtage: 'Dit zijn de cycli en de uren hoog en laag die Pro in de **laatste 30 dagen** zelf telde: het **totaal over die 30 dagen**, geen gemiddelde per dag.\n\n- **Cycli**: hoe vaak de batterij volledig geladen en ontladen is. Pro telt de ontladen energie gedeeld door de bruikbare capaciteit.\n- **Uren hoog**: hoeveel uur de batterij op 90 % of meer stond. Lang bijna vol staan is minder goed voor een batterij.\n- **Uren laag**: hoeveel uur de batterij op 20 % of minder stond. Lang bijna leeg staan is ook minder goed.\n\nHoe meer cycli en uren hoog of laag, hoe meer slijtage. Pro gebruikt dit om de batterij die minder gebruikt is vaker voorop te laten gaan (Slijtage verdelen).\n\n**Cycli totaal** is wat de batterij in zijn hele leven aan cycli heeft gehad, tegenover wat de garantie toestaat. Dat komt bij voorkeur van de Batterijmonitor via het EMS.' });
  Object.assign(TXT.en, { iSlijtage: 'These are the cycles and the hours high and low that Pro counted itself in the **last 30 days**: the **total over those 30 days**, not an average per day.\n\n- **Cycles**: how often the battery was fully charged and discharged. Pro counts the discharged energy divided by the usable capacity.\n- **Hours high**: how many hours the battery was at 90 % or more. Staying nearly full for long is less good for a battery.\n- **Hours low**: how many hours the battery was at 20 % or less. Staying nearly empty for long is also less good.\n\nThe more cycles and hours high or low, the more wear. Pro uses this to let the less used battery lead more often (Balance the wear).\n\n**Cycles in total** is what the battery has had in its whole life, against what the warranty allows. By preference it comes from the battery monitor via the EMS.' });
  Object.assign(TXT.de, { iSlijtage: 'Das sind die Zyklen und die Stunden hoch und niedrig, die Pro in den **letzten 30 Tagen** selbst gezählt hat: die **Summe über diese 30 Tage**, kein Durchschnitt pro Tag.\n\n- **Zyklen**: wie oft die Batterie vollständig geladen und entladen wurde. Pro zählt die entladene Energie geteilt durch die nutzbare Kapazität.\n- **Stunden hoch**: wie viele Stunden die Batterie bei 90 % oder mehr stand. Lange fast voll zu stehen ist weniger gut für eine Batterie.\n- **Stunden niedrig**: wie viele Stunden die Batterie bei 20 % oder weniger stand. Lange fast leer zu stehen ist ebenfalls weniger gut.\n\nJe mehr Zyklen und Stunden hoch oder niedrig, desto mehr Verschleiß. Pro nutzt das, um die weniger genutzte Batterie öfter vorangehen zu lassen (Verschleiß verteilen).\n\n**Zyklen gesamt** ist, was die Batterie in ihrem ganzen Leben an Zyklen hatte, gegenüber dem, was die Garantie erlaubt. Es kommt bevorzugt vom Batteriemonitor über das EMS.' });
  ['nl', 'en', 'de'].forEach(function (l) { TXT[l].iLiveFlowAuto = TXT[l].iLiveFlow + '\n\n' + TXT[l].iLiveAutoNoot; });
  TXT.nl.lvAutoOnb = 'laadpaalsensor onbekend'; TXT.en.lvAutoOnb = 'charger sensor unknown'; TXT.de.lvAutoOnb = 'Ladestations-Sensor unbekannt';
  TXT.nl.kNaam.live = 'Live'; TXT.en.kNaam.live = 'Live'; TXT.de.kNaam.live = 'Live';
  TXT.nl.kNaam.meters = 'Meters'; TXT.en.kNaam.meters = 'Meters'; TXT.de.kNaam.meters = 'Messwerte';  // the Live window of earlier builds, now under the button Meters (the main switch says Steer or Shadow)
  TXT.nl.kNaam.advies = 'Advies'; TXT.en.kNaam.advies = 'Advice'; TXT.de.kNaam.advies = 'Empfehlung';
  var LV = { ZON: '#8b5cf6', ZONL: '#7c3aed', NET: '#3b82f6', NETL: '#2563eb', BAT: '#22c55e', BATL: '#1dab52', LAAD: '#06b6d4', LAADL: '#0891b2', UIT: '#ec4899', DOEL: '#f59e0b', DOELL: '#ca8208', ROOD: '#ef4444', GEEL: '#facc15' };
  // Sample data of the demo board: only used when the card has voorbeeld: true (the proef dashboard) and Pro does not have the real figures yet; the screen always says "voorbeeld".
  var LV_VB = { standby: [14, 11, 9, 12], samen: { vermogen_w: -890, max_laden_w: 5000, max_ontladen_w: 5000, bruikbaar_kwh: 9.1, nu_kwh: 3.2, soc: 35, doel_w: 800, actie: 'discharge', standby_w: null, aantal: 2 } };
  function lvVbPeriodes() {
    var cijfers = { nacht: [[1.0, 0.9, 1.1, 0.9, 1.0, 1.2, 1.0], { richting: 'gelijk', pct: -2 }], ochtend: [[2.3, 2.1, 1.9, 2.0, 2.2, 1.8, 2.0], { richting: 'op', pct: 15 }],
      dag: [[1.1, 2.6, 2.4, 2.7, 2.3, 2.5, 2.4], { richting: 'gelijk', pct: 6 }], avond: [[null, 3.0, 3.4, 4.1, 3.6, 3.9, 3.5], { richting: 'neer', pct: -19 }] };
    var dagen = [], i, d, iso = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
    for (i = 0; i < 7; i++) { d = new Date(); d.setDate(d.getDate() - i); dagen.push(iso(d)); }
    return { dagen: dagen, n_klaar: 7, perioden: [['nacht', 0, 6], ['ochtend', 6, 12], ['dag', 12, 18], ['avond', 18, 24]].map(function (x) {
      var c = cijfers[x[0]];
      return { id: x[0], van: x[1], tot: x[2], trend: c[1], cellen: c[0].map(function (v, j) { return { kwh: v, status: v === null ? null : (x[0] === 'dag' && j === 0 ? 'loopt' : 'klaar') }; }) };
    }) };
  }
  function lvKl(h) { var L = licht(h); return { ZON: L ? LV.ZONL : LV.ZON, NET: L ? LV.NETL : LV.NET, BAT: L ? LV.BATL : LV.BAT, LAAD: L ? LV.LAADL : LV.LAAD, UIT: LV.UIT, DOEL: L ? LV.DOELL : LV.DOEL, HUIS: L ? '#64748b' : '#cbd5e1', ROOD: LV.ROOD, GEEL: L ? '#b49104' : LV.GEEL }; }
  // 19-11-2026: fixed colour per part in the Meters window: solar = #F59E0B, grid = #2563eb,
  // the wish of Pro = #8B5CF6 (purple means expected); battery green and house grey stay as Pro had them.
  // Own palette for this window only: the other screens keep lvKl.
  function lvKlM(h) { var k = lvKl(h); k.ZON = '#F59E0B'; k.NET = '#2563eb'; k.DOEL = '#8B5CF6'; k.AUTO = '#14B8A6'; return k; }
  function lvW(t, w) { return w === null || w === undefined || !isFinite(Number(w)) ? '–' : Math.round(Number(w)).toLocaleString(t.loc) + ' W'; }
  function lvDuur(t, min) { if (min === null || min === undefined) return ''; if (min >= 99 * 60 + 59) return t.lvMeer; return Math.floor(min / 60) + ':' + ('0' + (min % 60)).slice(-2) + ' u'; }
  function lvRest(t, r) {  // "ontladen: nog 3:25 u" / "laden: vol over 1:40 u" / "rust"
    if (!r) return t.lvOnb;
    if (r.soort === 'ontladen') return t.lvOnt + ': ' + t.lvNog + ' ' + lvDuur(t, r.min);
    if (r.soort === 'laden') return t.lvLad + ': ' + t.lvVol + ' ' + lvDuur(t, r.min);
    return t.lvRust;
  }
  function lvPt(cx, cy, r, f) { var a = Math.PI * (1 - f); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; }
  function lvBoog(cx, cy, r, f0, f1, kl, w, op) {
    if (f1 - f0 < 0.002) return '';
    var p0 = lvPt(cx, cy, r, f0), p1 = lvPt(cx, cy, r, f1);
    return '<path d="M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' A' + r + ',' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + '" fill="none" stroke="' + kl + '" stroke-width="' + w + '"' + (op ? ' stroke-opacity="' + op + '"' : '') + '/>';
  }
  // one half-circle meter: zones = [[from W, to W, colour]], value in W, needle at the value, optional filled arc from zero to the value
  function lvMeter(t, lo, hi, v, zones, vul, tekst, kleur) {
    var cx = 80, cy = 76, r = 58, span = hi - lo, fr = function (x) { return Math.max(0, Math.min(1, (x - lo) / span)); }, s = '';
    zones.forEach(function (z) { s += lvBoog(cx, cy, r, fr(z[0]), fr(z[1]), z[2], 11, vul ? 0.28 : 0.9); });
    if (vul && v !== null && v !== undefined) { var z0 = fr(0), z1 = fr(v); s += lvBoog(cx, cy, r, Math.min(z0, z1), Math.max(z0, z1), kleur, 11, 1); }
    if (v !== null && v !== undefined) { var p = lvPt(cx, cy, r - 14, fr(v)); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="var(--primary-text-color)" stroke-width="2.5" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + cy + '" r="4" fill="var(--primary-text-color)"/>'; }
    s += '<text x="' + (cx - r) + '" y="' + (cy + 14) + '" font-size="9" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(Math.round(lo)) + '</text><text x="' + (cx + r) + '" y="' + (cy + 14) + '" font-size="9" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(Math.round(hi)) + '</text>';
    s += '<text x="' + cx + '" y="' + (cy - 20) + '" font-size="14" font-weight="600" text-anchor="middle" fill="' + (kleur || 'var(--primary-text-color)') + '">' + esc(tekst) + '</text>';
    return '<svg viewBox="0 0 160 94">' + s + '</svg>';
  }
  function lvBalk(lo, hi, v, zones, vul, kleur) {  // horizontal bar for lvMeter's data: zones, zero line in the middle, the value as a marker; the fill from zero to the value when vul
    var span = hi - lo, fr = function (x) { return Math.max(0, Math.min(1, (x - lo) / span)); }, pc = function (x) { return (fr(x) * 100).toFixed(2) + '%'; }, s = '';
    zones.forEach(function (z) { s += '<i style="left:' + pc(z[0]) + ';width:' + ((fr(z[1]) - fr(z[0])) * 100).toFixed(2) + '%;background:' + z[2] + ';opacity:' + (vul ? 0.28 : 0.9) + '"></i>'; });
    if (vul && v !== null && v !== undefined) { var z0 = fr(0), z1 = fr(v); s += '<i style="left:' + (Math.min(z0, z1) * 100).toFixed(2) + '%;width:' + (Math.abs(z1 - z0) * 100).toFixed(2) + '%;background:' + kleur + '"></i>'; }
    s += '<i class="nul" style="left:' + pc(0) + '"></i>';
    if (v !== null && v !== undefined) s += '<i class="mk" style="left:' + pc(v) + '"></i>';
    return '<div class="bw"><span class="bs">' + esc(Math.round(lo)) + '</span><div class="bb">' + s + '</div><span class="bs">' + esc(Math.round(hi)) + '</span></div>';
  }
  function lvNice(x) { var st = [100, 200, 500, 1000, 2000, 5000, 10000]; for (var i = 0; i < st.length; i++) if (x / st[i] <= 6) return st[i]; return 10000; }
  // ---- 19-11-2026: the live chart is drawn in the house style of the charts (own code): smooth lines and areas, dashed grid, zero line,
  // y title, hh:mm axis, crosshair with a tooltip, coloured values above. Differences with the source are marked // PRO:.
  function lvMono(pts) {  // monotone cubic through the points (no overshoot)
    var n = pts.length, i;
    if (n < 2) return n ? 'M' + pts[0][0] + ',' + pts[0][1] : '';
    var dx = [], dy = [], m = [];
    for (i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); dy.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1)); }
    m.push(dy[0]);
    for (i = 1; i < n - 1; i++) m.push(dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2);
    m.push(dy[n - 2]);
    for (i = 0; i < n - 1; i++) {
      if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / dy[i], b = m[i + 1] / dy[i], q = a * a + b * b;
      if (q > 9) { var f = 3 / Math.sqrt(q); m[i] = f * a * dy[i]; m[i + 1] = f * b * dy[i]; }
    }
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = dx[i] / 3;
      d += 'C' + (pts[i][0] + h).toFixed(1) + ',' + (pts[i][1] + m[i] * h).toFixed(1) + ' ' + (pts[i + 1][0] - h).toFixed(1) + ',' + (pts[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + pts[i + 1][0].toFixed(1) + ',' + pts[i + 1][1].toFixed(1);
    }
    return d;
  }
  function lvRuns(points) {  // split [[t, v|null], ...] into runs without gaps
    var out = [], cur = [];
    points.forEach(function (p) { if (p[1] === null || !isFinite(p[1])) { if (cur.length) out.push(cur); cur = []; } else cur.push(p); });
    if (cur.length) out.push(cur);
    return out;
  }
  function lvStap(span, target) {
    var raw = span / Math.max(target, 1), p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function lvHm(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  // opt: {width, height, x0, x1 (ms), series, yMin, yMax, yTitle, tickMs (PRO: minute ticks, the source only has whole hours), loc}
  function lvTeken(opt) {
    var W = Math.max(opt.width, 200), H = opt.height, L = 46, R = 10, T = 10, B = 24, iw = W - L - R, ih = H - T - B, lo = Infinity, hi = -Infinity, g = '', body = '', v;
    opt.series.forEach(function (sr) { sr.points.forEach(function (p) { if (p[1] !== null && isFinite(p[1])) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } }); });
    if (!isFinite(lo)) { lo = 0; hi = 1; }
    if (opt.yMin !== undefined) lo = Math.min(opt.yMin, lo);
    if (opt.yMax !== undefined) hi = Math.max(opt.yMax, hi);  // PRO: a minimum height so a quiet moment does not blow up the scale
    if (hi <= lo) hi = lo + 1;
    var step = lvStap(hi - lo, 6); lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    var X = function (t) { return L + (t - opt.x0) / (opt.x1 - opt.x0) * iw; }, Y = function (val) { return T + (hi - val) / (hi - lo) * ih; };
    for (v = lo; v <= hi + step / 2; v += step) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--divider-color)" stroke-dasharray="2,2"/>';
      g += '<text x="' + (L - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--secondary-text-color)">' + Math.round(v).toLocaleString(opt.loc) + '</text>';
    }
    if (opt.yTitle) g += '<text transform="translate(10,' + (T + ih / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="var(--secondary-text-color)">' + esc(opt.yTitle) + '</text>';
    var tk = opt.tickMs || 3600000, t;
    for (t = Math.ceil(opt.x0 / tk) * tk; t <= opt.x1; t += tk) {
      var x = X(t).toFixed(1);
      g += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (T + ih) + '" stroke="var(--divider-color)" stroke-dasharray="2,2"/>';
      if (X(t) > W - 16 || X(t) < 16) continue;  // a label that would be cut off
      g += '<text x="' + x + '" y="' + (T + ih + 15) + '" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">' + lvHm(t) + '</text>';
    }
    var base = Y(Math.max(lo, Math.min(hi, 0)));
    opt.series.forEach(function (sr) {
      lvRuns(sr.points).forEach(function (seg) {
        var pts = seg.map(function (p) { return [X(p[0]), Y(p[1])]; }), line = sr.smooth === false ? 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') : lvMono(pts);
        if (sr.type === 'area') body += '<path d="' + line + 'L' + pts[pts.length - 1][0].toFixed(1) + ',' + base.toFixed(1) + 'L' + pts[0][0].toFixed(1) + ',' + base.toFixed(1) + 'Z" fill="' + sr.color + '" fill-opacity="' + (sr.opacity === undefined ? 0.4 : sr.opacity) + '" stroke="none"/>';
        if (sr.stroke !== 0) body += '<path d="' + line + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.stroke || 2) + '"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + ',' + sr.dash + '"' : '') + '/>';
      });
    });
    if (lo < 0 && hi > 0) body += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + base.toFixed(1) + '" y2="' + base.toFixed(1) + '" stroke="var(--secondary-text-color)"/>';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="display:block;font-family:inherit">' + g + body + '<line class="cross" x1="0" x2="0" y1="' + T + '" y2="' + (T + ih) + '" stroke="var(--secondary-text-color)" stroke-dasharray="3,3" visibility="hidden"/></svg>';
    return { svg: svg, W: W, L: L, iw: iw, toTime: function (px) { return opt.x0 + (px - L) / iw * (opt.x1 - opt.x0); } };
  }
  var LV_TIP = 'padding:8px 10px;font-size:10px;width:max-content;max-width:260px;box-sizing:border-box;background:color-mix(in srgb,var(--card-background-color) 85%,transparent);border-radius:6px;border:1px solid var(--divider-color);color:var(--primary-text-color);font-weight:600;';
  function lvTipRij(naam, waarde, kl) { return '<div style="display:flex;align-items:center;gap:6px;margin:2px 0;"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + kl + ';flex-shrink:0;"></span><span style="color:var(--secondary-text-color);min-width:88px;font-weight:700;">' + esc(naam) + '</span><span style="font-weight:700;margin-left:auto;">' + esc(waarde) + '</span></div>'; }
  class BatterijplanProLive extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 12; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h; var S = h.states || {};
      var sig = ['sensor.hesc_v4t_live', 'sensor.hesc_v4t_dag', 'sensor.hesc_v4t_uitvoering', 'select.hesc_v4t_stuurmodus'].map(function (k) { var s = S[k]; return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + (h.themes && h.themes.darkMode) + taalVan(h, this._c);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _vb() { return !!(this._c && this._c.voorbeeld); }  // sample data is only shown on the demo board (config voorbeeld: true), never on the real dashboard
    _flow(t, K, lv) {
      var fl = lv.stroom, W = 640, ev = !!lv.heeft_ev, H = ev ? 345 : 250;
      if (!fl) return '';
      var zon = lv.heeft_zon, s = '', eenh = lv.eenheden || [], self = this;
      var som = function (k) { return eenh.reduce(function (a, u) { return a + (Number(u[k]) || 0); }, 0); }, tot = som('bruikbaar_kwh'), pct = tot > 0 ? Math.round(100 * som('nu_kwh') / tot) : null;
      var sb = eenh.map(function (u) { return u.standby_w; }), echt = sb.some(function (x) { return x !== null && x !== undefined; }), vb = false;
      if (!echt && eenh.length && this._vb()) { sb = eenh.map(function (u, i) { return u.rust === false ? null : LV_VB.standby[i % LV_VB.standby.length]; }); vb = true; }
      var rg = eenh.slice(0, 4), meer = eenh.length - rg.length;
      var bw = 112, bh = 52, bwb = 150, bhb = 58 + 11 * (rg.length + (meer > 0 ? 1 : 0)), cy = 125, bx = 555, top = cy - bhb / 2, bot = cy + bhb / 2;
      var N = { zon: [320, 34], net: [70, cy], huis: [320, cy], auto: [320, 262] };
      var node = function (k, kl, naam, w, sub) {
        var p = N[k];
        return '<rect x="' + (p[0] - bw / 2) + '" y="' + (p[1] - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="10" fill="var(--card-background-color)" stroke="' + kl + '" stroke-width="2"/><rect x="' + (p[0] - bw / 2) + '" y="' + (p[1] - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="10" fill="' + kl + '" fill-opacity=".10"/>' +
          '<text x="' + p[0] + '" y="' + (p[1] - 8) + '" font-size="11" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(naam) + '</text>' +
          '<text x="' + p[0] + '" y="' + (p[1] + 8) + '" font-size="15" font-weight="600" text-anchor="middle" fill="' + kl + '">' + esc(w) + '</text>' +
          (sub ? '<text x="' + p[0] + '" y="' + (p[1] + 21) + '" font-size="9" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(sub) + '</text>' : '');
      };
      // the lines between the parts are always there (faint); the thick arrows on top show what flows now
      var P = { zh: 'M320,62 L320,96', zn: 'M276,52 C200,60 130,80 96,98', zb: 'M364,52 C450,56 540,70 548,' + (top - 2), nh: 'M128,125 L258,125', bh: 'M' + (bx - bwb / 2) + ',125 L382,125',
        nb: 'M70,153 C70,' + (ev ? 352 : 238) + ' ' + bx + ',' + (ev ? 352 : 238) + ' ' + bx + ',' + (bot + 2), bn: 'M' + bx + ',' + (bot + 2) + ' C' + bx + ',' + (ev ? 352 : 238) + ' 70,' + (ev ? 352 : 238) + ' 70,153',
        za: 'M376,38 C446,52 452,210 376,248', na: 'M96,153 C140,236 214,262 262,262', ba: 'M' + (bx - bwb / 2) + ',168 C452,236 410,268 378,268' };
      var lijn = function (d, kl) { return '<path d="' + d + '" fill="none" stroke="' + kl + '" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="3 4" stroke-linecap="round"/>'; };
      s += (zon ? lijn(P.zh, K.ZON) + lijn(P.zn, K.ZON) + lijn(P.zb, K.ZON) : '') + lijn(P.nh, K.NET) + lijn(P.bh, K.BAT) + lijn(P.nb, K.NET) + (ev ? (zon ? lijn(P.za, K.ZON) : '') + lijn(P.na, K.NET) + lijn(P.ba, K.BAT) : '');
      var pad = function (kl, w, d, lx, ly) {
        if (!(w >= 50)) return '';
        var sw = (2 + 8 * Math.min(1, w / 6000)).toFixed(1);
        return '<path d="' + d + '" fill="none" stroke="' + kl + '" stroke-width="' + sw + '" stroke-linecap="round" marker-end="url(#pijl)" stroke-opacity=".9"/>' +
          '<text x="' + lx + '" y="' + ly + '" font-size="10" text-anchor="middle" fill="var(--primary-text-color)" stroke="var(--card-background-color)" stroke-width="3" paint-order="stroke">' + esc(Math.round(w).toLocaleString(t.loc) + ' W') + '</text>';
      };
      if (zon) {
        s += pad(K.ZON, fl.zon_huis, P.zh, 334, 82) + pad(K.ZON, fl.zon_net, P.zn, 170, 66) + pad(K.ZON, fl.zon_bat, P.zb, 482, 62);
      }
      s += pad(K.NET, fl.net_huis, P.nh, 192, 117) + pad(K.BAT, fl.bat_huis, P.bh, 431, 117) + pad(K.NET, fl.net_bat, P.nb, 320, ev ? 318 : 226) + pad(K.BAT, fl.bat_net, P.bn, 320, ev ? 318 : 226);
      if (ev) s += (zon ? pad(K.ZON, fl.zon_auto, P.za, 452, 180) : '') + pad(K.NET, fl.net_auto, P.na, 140, 246) + pad(K.BAT, fl.bat_auto, P.ba, 440, 262);
      var netTx = lv.net_w === null ? '–' : lvW(t, Math.abs(lv.net_w)), netSub = lv.net_w === null ? '' : (lv.net_w >= 0 ? t.lvAfname : t.lvTerug);
      var huisTot = lv.huis_w === null || lv.huis_w === undefined ? null : lv.huis_w, evSub = '', evKnoop = ev ? node('auto', K.AUTO, t.lvAutoK, lv.ev_w === null || lv.ev_w === undefined ? '–' : lvW(t, lv.ev_w), lv.ev_w >= 50 ? t.lvAutoLaadt : lv.ev_w === null || lv.ev_w === undefined ? t.lvAutoWOnb : t.lvAutoNiet) : '';
      var batW = lv.batterij_w, batSub = (pct === null ? '' : pct + ' %') + (batW === null ? '' : (batW >= 50 ? ' · ' + t.lvLad : batW <= -50 ? ' · ' + t.lvOnt : ''));
      var grijs = 'font-size="9" text-anchor="middle" fill="var(--secondary-text-color)"';
      var bat = '<rect x="' + (bx - bwb / 2) + '" y="' + top + '" width="' + bwb + '" height="' + bhb + '" rx="10" fill="var(--card-background-color)" stroke="' + K.BAT + '" stroke-width="2"/><rect x="' + (bx - bwb / 2) + '" y="' + top + '" width="' + bwb + '" height="' + bhb + '" rx="10" fill="' + K.BAT + '" fill-opacity=".10"/>' +
        '<text x="' + bx + '" y="' + (top + 15) + '" font-size="11" text-anchor="middle" fill="var(--secondary-text-color)">' + esc(t.lvBat) + '</text>' +
        '<text x="' + bx + '" y="' + (top + 32) + '" font-size="15" font-weight="600" text-anchor="middle" fill="' + K.BAT + '">' + esc(batW === null ? '–' : lvW(t, Math.abs(batW))) + '</text>' +
        '<text x="' + bx + '" y="' + (top + 44) + '" ' + grijs + '>' + esc(batSub) + '</text>';
      var kn = korteNamen(rg); rg.forEach(function (u, i) {  // standby use per battery: what a resting battery draws
        var w = sb[i];
        var tx = w !== null && w !== undefined ? t.lvStandby + ' ' + Math.round(w) + ' W' : (u.rust === false ? t.lvActief : t.lvRust);  // resting without a standby figure (the standby use is filtered out of the measurement, or the sensor reads exactly 0 W) = "rust" (idle), never "0 W"
        bat += '<text x="' + bx + '" y="' + (top + 57 + i * 11) + '" ' + grijs + '>' + esc(kn[i] + ' · ' + tx) + '</text>';
      });
      if (meer > 0) bat += '<text x="' + bx + '" y="' + (top + 57 + rg.length * 11) + '" ' + grijs + '>+' + meer + '</text>';
      s += node('net', lv.net_w !== null && lv.net_w < 0 ? K.BAT : K.NET, t.lvNet, netTx, netSub) + node('huis', K.HUIS, t.lvHuis, lvW(t, huisTot), evSub) + evKnoop + bat;
      if (zon) s += node('zon', K.ZON, t.lvZon, lvW(t, lv.zon_w), '');
      var defs = '<defs><marker id="pijl" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>';
      return '<div class="gt">' + esc(t.lvFlow) + ' ' + infoIc('data-i="' + (ev ? 'iLiveFlowAuto' : 'iLiveFlow') + '"', t.hoeLees) + (vb ? ' <span class="vb">' + esc(t.lvVoorbeeld) + ': ' + esc(t.lvStandby) + '</span>' : '') + '</div><svg class="fl" viewBox="0 0 ' + W + ' ' + H + '">' + defs + s + '</svg>';
    }
    _meters(t, K, lv, act) {
      // 20-11-2026: the two round meters are two horizontal bars under each other (batteries above, grid below); same scales, zones and colours, same texts
      var bal = function (titel, kl, getal, gk, info, balk) { return '<div class="bl" style="border-top:3px solid ' + kl + '"><div class="bh"><span class="bt" style="color:' + kl + '">' + titel + '</span><b class="bn" style="color:' + gk + '">' + esc(getal) + '</b><span class="bi">' + info + '</span></div>' + balk + '</div>'; };
      var nm = lv.net_w, nin = Math.max(Number(lv.net_in_max) || 1500, nm > 0 ? nm : 0), nuit = Math.max(Number(lv.net_uit_max) || 1500, nm < 0 ? -nm : 0), band = Math.max(50, (nin + nuit) * 0.02);
      var netBalk = lvBalk(-nuit, nin, nm, [[-nuit, -band, K.BAT], [-band, band, K.GEEL], [band, nin, K.ROOD]], false, null);
      var netCel = bal(esc(t.lvNetMeter), K.NET, nm === null ? '–' : lvW(t, Math.abs(nm)), nm === null ? 'var(--secondary-text-color)' : nm > band ? K.ROOD : nm < -band ? K.BAT : K.GEEL, esc(nm === null ? '' : (nm >= 0 ? t.lvAfname : t.lvTerug)), netBalk), out = '';
      // one bar for all batteries together (the figures are added up in Pro's engine)
      var sa = lv.samen, vb = false;
      if (!sa && this._vb()) { sa = LV_VB.samen; vb = true; }
      if (sa) {
        var p = sa.vermogen_w, mo = Math.max(Number(sa.balk_ontladen_w) || 1500, p < 0 ? -p : 0), ml = Math.max(Number(sa.balk_laden_w) || 1500, p > 0 ? p : 0), c = p === null || p === undefined ? K.HUIS : p > 50 ? K.LAAD : p < -50 ? K.BAT : K.HUIS;
        var balk = lvBalk(-mo, ml, p === undefined ? null : p, [[-mo, 0, K.BAT], [0, ml, K.LAAD]], true, c);
        var nu = sa.nu_kwh === null || sa.nu_kwh === undefined ? '–' : Number(sa.nu_kwh).toLocaleString(t.loc, { maximumFractionDigits: 1 }), soc = sa.soc === null || sa.soc === undefined ? '–' : Math.round(sa.soc) + ' %';
        var wil = sa.actie ? (t.uAct[sa.actie] || sa.actie) + (sa.doel_w ? ' ' + lvW(t, sa.doel_w) : '') : '–';
        var regels = ['<b>' + esc(soc) + '</b> · ' + esc(nu) + ' / ' + esc(Number(sa.bruikbaar_kwh).toLocaleString(t.loc, { maximumFractionDigits: 1 })) + ' kWh', esc(lvRest(t, lv.rest))];
        if (act !== 'sturen') regels.push('<span class="pz">' + esc(t.uProZou) + ': ' + esc(wil) + '</span>');  // "Pro would ..." only while Pro does not steer (Shadow); when steering the real action is on the main screen
        out = bal(esc(t.lvBatSamen) + (sa.aantal > 1 ? ' (' + sa.aantal + ')' : '') + (vb ? ' <span class="vb">' + esc(t.lvVoorbeeld) + '</span>' : ''), K.BAT, p === null || p === undefined ? '–' : lvW(t, Math.abs(p)), c, regels.join(' · '), balk);
      }
      if (lv.heeft_ev) {  // the car: one line next to the batteries and the grid (22-11-2026)
        var evw = lv.ev_w, evAan = evw !== null && evw !== undefined && evw >= 50;
        out += bal(esc(t.lvAutoK), K.AUTO, evw === null || evw === undefined ? '–' : lvW(t, evw), evAan ? K.AUTO : 'var(--secondary-text-color)', esc((evAan ? t.lvAutoLaadt : evw === null || evw === undefined ? t.lvAutoWOnb : t.lvAutoNiet) + (lv.ev_bron === 'ems' ? ' · ' + t.brHerk.ems : '')), '');
      }
      out += netCel;
      return '<div class="gt">' + esc(t.lvMeters) + ' ' + infoIc('data-i="iLiveMeters"', t.hoeLees) + '</div><div class="bal">' + out + '</div>';
    }
    _hist(t, K, lv) {
      var rows = Array.isArray(lv.historie) ? lv.historie : [];
      if (rows.length < 2) return '';
      var tn = (lv.tijd || rows[rows.length - 1][0]) * 1000, span = 1800000, loc = t.loc;  // PRO: 30 minutes
      var ser = [[1, K.NET, t.lvHNet, 'line'], [4, K.BAT, t.lvHBat, 'line'], [5, K.DOEL, t.lvHDoel, 'dash'], [2, K.ZON, t.lvHZon, 'area'], [3, K.HUIS, t.lvHHuis, 'line']].filter(function (x) { return x[0] !== 2 || lv.heeft_zon; });
      var pts = function (i) { return rows.map(function (r) { return [r[0] * 1000, typeof r[i] === 'number' ? r[i] : null]; }); };
      var opt = { width: this._hw || 640, height: 240, x0: tn - span, x1: tn, yMin: 0, yMax: 600, yTitle: 'W', tickMs: 300000, loc: loc, series: ser.map(function (x) {
        return { type: x[3] === 'area' ? 'area' : 'line', color: x[1], opacity: 0.35, dash: x[3] === 'dash' ? 6 : 0, stroke: x[3] === 'dash' ? 1.5 : 2, points: pts(x[0]) };
      }) };
      var res = lvTeken(opt); this._geo = res; this._histRows = rows; this._histSer = ser;
      var last = rows[rows.length - 1];
      var chips = ser.map(function (x) { var v = last[x[0]]; return '<div class="chip"><span class="cv" style="color:' + x[1] + '">' + esc(typeof v === 'number' ? Math.round(v).toLocaleString(loc) : '–') + '<span class="cu">W</span></span><span class="cn">' + esc(x[2]) + '</span></div>'; }).join('');
      return '<div class="gt">' + esc(t.lvHist) + '</div><div class="chips">' + chips + '</div><div class="hp" style="position:relative">' + res.svg + '<div class="tip" style="position:absolute;pointer-events:none;z-index:2;display:none"></div></div>';
    }
    _hover(ev, hp) {  // crosshair and tooltip
      var geo = this._geo, rows = this._histRows, ser = this._histSer; if (!geo || !rows || !hp.getBoundingClientRect) return;
      var tip = hp.querySelector('.tip'), cross = hp.querySelector('.cross'), rect = hp.getBoundingClientRect(), px = (ev.clientX - rect.left) * (geo.W / (rect.width || geo.W));
      if (px < geo.L || px > geo.L + geo.iw) { tip.style.display = 'none'; return; }
      var tm = geo.toTime(px), best = null, loc = (this._t || {}).loc;
      rows.forEach(function (r) { if (best === null || Math.abs(r[0] * 1000 - tm) < Math.abs(best[0] * 1000 - tm)) best = r; });
      if (cross) { cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible'); }
      var tt = this._t || {};
      tip.innerHTML = '<div style="' + LV_TIP + '"><div style="margin-bottom:4px">' + lvHm(best[0] * 1000) + '</div>' + ser.map(function (x) { var v = best[x[0]]; return lvTipRij(x[2], typeof v === 'number' ? lvW(tt, v) : '–', x[1]); }).join('') + '</div>';
      tip.style.display = 'block';
      var tw = tip.offsetWidth, w = rect.width;
      tip.style.left = ((ev.clientX - rect.left) + 12 + tw > w ? (ev.clientX - rect.left) - tw - 12 : (ev.clientX - rect.left) + 12) + 'px';
      tip.style.top = Math.max(0, ev.clientY - rect.top - 20) + 'px';
    }
    connectedCallback() {  // draw the chart at the real width, as the source does (ResizeObserver)
      var self = this;
      if (!this._ro && window.ResizeObserver) { this._ro = new ResizeObserver(function () { var el = self.shadowRoot && self.shadowRoot.querySelector('.hp'), w = el ? el.clientWidth : 0; if (w && Math.abs(w - (self._hw || 0)) > 4) { self._hw = w; self._sig = null; if (self._h) self.hass = self._h; } }); this._ro.observe(this); }
    }
    disconnectedCallback() { if (this._ro) { this._ro.disconnect(); this._ro = null; } }
    _dag(t, K, lv, dg) {
      var a = (dg && dg.attributes) || {}, tot = a.totaal || {}, q = Array.isArray(a.kwartieren) ? a.kwartieren : [], f = function (x, d) { return getal(t, x, d); };
      var tile = function (g, kl, o, sub) { return '<div class="b" style="border-left:3px solid ' + (kl || 'var(--primary-text-color)') + '"><div class="g" style="color:' + (kl || 'var(--primary-text-color)') + '">' + g + '</div><div class="o">' + esc(o) + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>'; };
      // 19-11-2026: Vandaag keeps four tiles; "Prijs nu", "Voordeel Pro vandaag" and "Per batterij vandaag" are gone
      var tiles = tile(f(tot.zon, 1) + '<small> kWh</small>', K.ZON, t.lvDZon) + tile(f(tot.huis, 1) + '<small> kWh</small>', K.HUIS, t.lvDHuis) +
        tile(f(tot.net_in, 1) + '<small> kWh</small>', K.NET, t.lvDIn) + tile(f(tot.net_uit, 1) + '<small> kWh</small>', K.UIT, t.lvDUit);
      var graf = this._dagGraf(t, K, q);
      // PRO: blocks side by side in a grid: the Vandaag tiles next to the quarter chart
      return '<div class="st"><div class="bk"><div class="gt">' + esc(t.lvDag) + ' ' + infoIc('data-i="iLiveDag"', t.hoeLees) + '</div><div class="r">' + tiles + '</div></div>' +
        '<div class="bk"><div class="gt">' + esc(t.lvDGraf) + '</div>' + graf + '<div class="w">' + esc(t.lvDNoot) + '</div></div></div>';
    }
    _dagGraf(t, K, q) {
      if (!q.length) return '<div class="w">' + esc(t.lvDGeen) + '</div>';
      var d0 = new Date(q[0][0] * 1000); d0.setHours(0, 0, 0, 0); var ts0 = d0.getTime() / 1000;
      var W = 640, H = 150, L = 38, R = 8, Tp = 6, B = 18, x0 = L, xn = W - R, bw = (xn - x0) / 96, pos = 0, neg = 0, i;  // 24-11-2026: lower (was 210 high)
      q.forEach(function (r) { pos = Math.max(pos, (r[2] + r[6] + r[3]) * 4, r[1] * 4); neg = Math.max(neg, (r[4] + r[5]) * 4); });
      var st = pos > 6 ? 2 : pos > 3 ? 1 : 0.5; pos = Math.max(Math.ceil(pos / st) * st, st); neg = neg > 0 ? Math.ceil(neg / st) * st : 0;
      var yn = H - B, y0 = Tp, Y = function (v) { return y0 + (pos - v) / (pos + neg) * (yn - y0); }, s = '', k;
      for (k = -neg; k <= pos; k += st) s += '<line x1="' + x0 + '" x2="' + xn + '" y1="' + Y(k).toFixed(1) + '" y2="' + Y(k).toFixed(1) + '" stroke="' + (k === 0 ? 'rgba(148,163,184,.45)' : 'rgba(148,163,184,.12)') + '"' + (k === 0 ? '' : ' stroke-dasharray="2 4"') + '/><text x="' + (x0 - 4) + '" y="' + (Y(k) + 3).toFixed(1) + '" font-size="10" text-anchor="end" fill="var(--secondary-text-color)">' + (Math.round(k * 10) / 10 + 0).toLocaleString(t.loc) + '</text>';  // 24-11-2026: the numbers along the axis in the notation of the language (-1,5); + 0 never shows -0
      for (i = 0; i <= 24; i += 3) s += '<text x="' + (x0 + i * 4 * bw).toFixed(1) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="var(--secondary-text-color)">' + ('0' + i).slice(-2) + '</text>';
      var tm = function (ts) { return new Date(ts * 1000).toLocaleTimeString(t.loc, { hour: '2-digit', minute: '2-digit' }); }, huis = [], dq = {};
      q.forEach(function (r) {
        var j = Math.round((r[0] - ts0) / 900); if (j < 0 || j > 95) return;
        var x = x0 + j * bw, up = [[r[2], K.ZON], [r[6], K.BAT], [r[3], K.NET]], dn = [[r[4], K.UIT], [r[5], K.LAAD]], acc = 0;
        up.forEach(function (u) { var h = u[0] * 4; if (h > 0.001) { s += '<rect x="' + x.toFixed(1) + '" y="' + Y(acc + h).toFixed(1) + '" width="' + (bw - 0.4).toFixed(1) + '" height="' + (Y(acc) - Y(acc + h)).toFixed(1) + '" fill="' + u[1] + '"/>'; acc += h; } });
        acc = 0; dn.forEach(function (u) { var h = u[0] * 4; if (h > 0.001) { s += '<rect x="' + x.toFixed(1) + '" y="' + Y(-acc).toFixed(1) + '" width="' + (bw - 0.4).toFixed(1) + '" height="' + (Y(-acc - h) - Y(-acc)).toFixed(1) + '" fill="' + u[1] + '"/>'; acc += h; } });
        huis.push([x + bw / 2, Y(r[1] * 4)]);
        s += '<rect x="' + x.toFixed(1) + '" y="' + y0 + '" width="' + bw.toFixed(1) + '" height="' + (yn - y0) + '" fill="transparent"/>';  // the hover (a small window like the one of the 30-minute chart) replaces the native tooltip
        dq[j] = r;
      });
      if (huis.length > 1) s += '<path d="M' + huis.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + '" fill="none" stroke="' + K.HUIS + '" stroke-width="1.8"/>';
      var leg = [[K.ZON, t.lvLZon], [K.BAT, t.lvLBatU], [K.NET, t.lvLNetI], [K.UIT, t.lvLNetU], [K.LAAD, t.lvLBatI], [K.HUIS, t.lvLHuis]].map(function (x) { return '<span><i style="background:' + x[0] + '"></i>' + esc(x[1]) + '</span>'; }).join('');
      this._dq = { W: W, L: x0, bw: bw, rows: dq };
      return '<div class="hq" style="position:relative"><svg viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg><div class="tip" style="position:absolute;pointer-events:none;z-index:2;display:none"></div></div><div class="lg">' + leg + '</div>';
    }
    _dagHover() {  // 20-11-2026: hover on the quarter chart: the time of the quarter and per series the value in kW (only series that are not 0), in the style of the 30-minute chart
      var self = this, hq = this.shadowRoot.querySelector('.hq'); if (!hq || !hq.addEventListener) return;
      hq.addEventListener('mousemove', function (ev) { self._hoverQ(ev, hq); });
      hq.addEventListener('mouseleave', function () { var tp = hq.querySelector('.tip'); if (tp) tp.style.display = 'none'; });
    }
    _hoverQ(ev, hq) {
      var g = this._dq, tt = this._t || {}, K = lvKlM(this._h || {}); if (!g || !hq.getBoundingClientRect) return;
      var tip = hq.querySelector('.tip'), rect = hq.getBoundingClientRect(), px = (ev.clientX - rect.left) * (g.W / (rect.width || g.W)), j = Math.floor((px - g.L) / g.bw), r = g.rows[j];
      if (!r || px < g.L) { tip.style.display = 'none'; return; }
      var kw = function (v) { return (v * 4).toLocaleString(tt.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kW'; };
      var reeks = [[tt.lvLZon, r[2], K.ZON], [tt.lvLBatU, r[6], K.BAT], [tt.lvLNetI, r[3], K.NET], [tt.lvLNetU, r[4], K.UIT], [tt.lvLBatI, r[5], K.LAAD], [tt.lvLHuis, r[1], K.HUIS]].filter(function (x) { return typeof x[1] === 'number' && x[1] * 4 >= 0.005; });
      tip.innerHTML = '<div style="' + LV_TIP + '"><div style="margin-bottom:4px">' + lvHm(r[0] * 1000) + '–' + lvHm((r[0] + 900) * 1000) + '</div>' + reeks.map(function (x) { return lvTipRij(x[0], kw(x[1]), x[2]); }).join('') + '</div>';
      tip.style.display = 'block';
      var tw = tip.offsetWidth, w = rect.width, mx = ev.clientX - rect.left;
      tip.style.left = (mx + 12 + tw > w ? mx - tw - 12 : mx + 12) + 'px';
      tip.style.top = Math.max(0, ev.clientY - rect.top - 20) + 'px';
    }
    _render() {
      var h = this._h; if (!h) return;
      var S = h.states || {}, L = taalVan(h, this._c), t = TXT[L], K = lvKlM(h), self = this;
      var ls = S['sensor.hesc_v4t_live'], lv = (ls && ls.attributes) || {}, u = S['sensor.hesc_v4t_uitvoering'];
      var vbl = this._c.voorbeeld && !lv.samen ? lvVbLive(this._c.voorbeeld) : null; this._vbBezig = !!vbl; if (vbl) { lv = vbl; ls = { state: String(vbl.state), attributes: vbl }; t = Object.assign({}, t, { lvTitel: t.lvTitel + ' · ' + t.lvVoorbeeld + ': ' + vbl.scenario_naam[L] }); }  // DOEL-HAAK: 20-11-2026 demo board without real battery figures: ONE complete, consistent sample scenario instead of loose sample pieces
      var stijl = '<style>ha-card{padding:8px 12px}.k{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;margin-bottom:2px}.tt{font-size:15px;font-weight:600;color:var(--primary-text-color)}.dt{font-size:11px;color:var(--secondary-text-color)}' +
        '.mb{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.3px;border:2px solid;border-radius:12px;padding:2px 9px}.gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px 18px;align-items:start;margin-top:12px}.bk{min-width:0;container-type:inline-size}.bk>.gt:first-child{margin-top:8px}.gr>.bk>.gt:first-child{margin-top:0}.st{display:flex;flex-direction:column;gap:8px;margin-top:6px}.st>.bk>.gt:first-child{margin-top:0}.st>.bk:empty{display:none}.bal{display:flex;flex-direction:column;gap:5px}.bl{border:1px solid rgba(148,163,184,.25);border-radius:10px;padding:3px 8px}.bh{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}.bt{font-size:12px;font-weight:600}.bn{font-size:13px;font-weight:600}.bi{font-size:10px;color:var(--secondary-text-color)}.bw{display:flex;align-items:center;gap:6px;margin-top:2px}.bs{font-size:10px;color:var(--secondary-text-color);min-width:34px}.bs:first-child{text-align:right}.bb{position:relative;flex:1;height:10px;border-radius:5px;overflow:hidden;background:rgba(148,163,184,.15)}.bb i{position:absolute;top:0;bottom:0}.bb .nul{width:2px;margin-left:-1px;background:var(--primary-text-color);opacity:.6}.bb .mk{width:3px;margin-left:-1.5px;background:var(--primary-text-color)}@container (min-width:700px){.st>.bk>.fl{width:calc(50% - 6px);margin-left:auto;margin-right:auto}}.r{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}@container (min-width:560px){.r{grid-template-columns:repeat(4,1fr)}}@container (min-width:620px){.r.v5{grid-template-columns:repeat(5,1fr)}}.b{border:1px solid rgba(148,163,184,.25);border-radius:10px;padding:4px 9px;min-width:0}' +
        '.g{font-size:17px;font-weight:600}.g small{font-size:11px;font-weight:400}.o{font-size:12px;color:var(--primary-text-color)}.s{font-size:11px;color:var(--secondary-text-color)}.w{font-size:11px;color:var(--secondary-text-color);margin-top:4px}' +
        '.gt{font-size:12px;font-weight:600;color:var(--primary-text-color);margin:8px 0 2px}svg{width:100%;height:auto;display:block}.lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:var(--secondary-text-color);margin-top:2px}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}' +
        '.lgr{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--secondary-text-color);margin-top:4px}.lr{display:inline-flex;align-items:center;gap:5px;cursor:pointer}.lr input{margin:0;cursor:pointer}.lr .lw{color:var(--primary-text-color);font-weight:600;font-variant-numeric:tabular-nums}.vk{font:inherit;font-size:11px;padding:2px 8px;border-radius:10px;border:1px solid var(--divider-color);background:none;color:var(--secondary-text-color);cursor:pointer}.vk.on{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}.nn{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px;margin:2px 0 4px}.nn b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums}.nn span{font-size:14px;color:var(--primary-text-color)}.nn small{font-size:11px;color:var(--secondary-text-color);margin-left:auto}details.rt{margin-top:6px;border-top:1px solid var(--divider-color);padding-top:4px}details.rt summary{cursor:pointer;font-size:12px;font-weight:600;color:var(--primary-text-color);padding:2px 0}' +
        '.chips{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;margin:0 0 2px}.chip{display:flex;flex-direction:column;align-items:flex-start}.chip .cv{font-size:18px;font-weight:400;line-height:1.15}.chip .cu{font-size:12px;margin-left:2px;opacity:.9}.chip .cn{font-size:11px;color:var(--secondary-text-color)}' +
        '.mr{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.mc{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:6px 8px;text-align:center}.mt{font-size:13px;font-weight:600}.ms{font-size:11px;color:var(--secondary-text-color);line-height:1.5}.pz{color:var(--primary-text-color)}' +
        '.bar{height:5px;border-radius:3px;background:rgba(148,163,184,.25);margin:3px 0}.bar i{display:block;height:5px;border-radius:3px}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:3px 4px;border-bottom:1px solid rgba(148,163,184,.15)}.n{text-align:right}' +
        '.i{--mdc-icon-size:16px;color:#8ab4f8;cursor:pointer;vertical-align:-3px}.sc{overflow-x:auto}.ht{font-size:12px}.ht th{font-weight:600;color:var(--secondary-text-color);text-align:right;padding:3px 5px}.ht td{text-align:right;white-space:nowrap;padding:4px 5px}.ht th:first-child,.ht td:first-child,.ht td.tr{text-align:left}.ht td.tr{font-weight:600}.ht td.lp{font-style:italic;opacity:.7}.vb{font-size:11px;font-weight:600;color:#f59e0b;border:1px solid #f59e0b;border-radius:10px;padding:0 7px;margin-left:6px}</style>';
      if (!ls || ls.state === 'unavailable' || lv.net_w === undefined) { this.shadowRoot.innerHTML = stijl + '<ha-card><div class="k"><span class="tt">' + esc(t.lvTitel) + '</span></div><div class="w">' + esc(t.lvGeen) + '</div></ha-card>'; return; }
      var ua = (u && u.attributes) || {}, req = (S[MODUS_ID] || {}).state || 'schaduw', act = ua.actief || 'schaduw', gebl = req === 'sturen' && act !== 'sturen';
      var pil = act === 'sturen' && (ua.wacht || []).length > 0 ? '<span class="mb" style="color:#d97706">' + esc(t.mSturenK).toUpperCase() + ' · ' + esc(t.mWacht).toUpperCase() + '</span>' : act === 'sturen' ? '<span class="mb" style="color:#dc2626">' + esc(t.mSturenK).toUpperCase() + '</span>' : gebl ? '<span class="mb" style="color:#d97706">' + esc(t.mGeblK).toUpperCase() + '</span>' : '<span class="mb" style="color:#0e7490">' + esc(t.mSchaduwK).toUpperCase() + '</span>';
      var au = lv.auto || {}, auto = au.actief ? '<div class="mb" style="color:#8b5cf6;display:block;margin:4px 0">' + esc(t.lvAuto) + (au.w > 0 ? ' · ' + esc(lvW(t, au.w)) : '') + (au.bron === 'ems' ? ' · ' + esc(t.brHerk.ems) : '') + ' — ' + esc(t.lvAutoSub) + '</div>' : au.toestand === 'onbekend' ? '<div class="w">' + esc(t.lvAutoOnb) + '</div>' : '';
      var tijd = lv.tijd ? new Date(lv.tijd * 1000).toLocaleTimeString(t.loc, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
      var rest = lv.rest, restKl = !rest ? 'var(--secondary-text-color)' : rest.soort === 'ontladen' ? K.BAT : rest.soort === 'laden' ? K.LAAD : 'var(--secondary-text-color)';
      var evOn = lv.heeft_ev && lv.ev_w >= 50, evTx = !lv.heeft_ev ? '' : evOn ? t.lvAutoLaadt : lv.ev_w === null || lv.ev_w === undefined ? t.lvAutoWOnb : t.lvAutoNiet, evHerk = lv.ev_bron === 'ems' ? ' · ' + t.brHerk.ems : '';
      var kop = '<div class="r' + (lv.heeft_ev ? ' v5' : '') + '">' +
        '<div class="b" style="border-left:3px solid ' + K.HUIS + '"><div class="g" style="color:' + K.HUIS + '">' + esc(lvW(t, lv.huis_w)) + '</div><div class="o">' + esc(t.lvHuis) + '</div></div>' +
        (lv.heeft_ev ? '<div class="b" style="border-left:3px solid ' + K.AUTO + '"><div class="g" style="color:' + (evOn ? K.AUTO : 'var(--secondary-text-color)') + '">' + esc(lvW(t, lv.ev_w === null || lv.ev_w === undefined ? null : lv.ev_w)) + '</div><div class="o">' + esc(t.lvAutoK) + '</div><div class="s">' + esc(evTx + evHerk) + '</div></div>' : '') +
        (lv.heeft_zon ? '<div class="b" style="border-left:3px solid ' + K.ZON + '"><div class="g" style="color:' + K.ZON + '">' + esc(lvW(t, lv.zon_w)) + '</div><div class="o">' + esc(t.lvZon) + '</div></div>' : '') +
        '<div class="b" style="border-left:3px solid ' + (lv.net_w !== null && lv.net_w < 0 ? K.BAT : K.NET) + '"><div class="g" style="color:' + (lv.net_w !== null && lv.net_w < 0 ? K.BAT : K.NET) + '">' + esc(lvW(t, lv.net_w === null ? null : Math.abs(lv.net_w))) + '</div><div class="o">' + esc(t.lvNet) + '</div><div class="s">' + esc(lv.net_w === null ? '' : lv.net_w >= 0 ? t.lvAfname : t.lvTerug) + '</div></div>' +
        '<div class="b" style="border-left:3px solid ' + restKl + '"><div class="g" style="color:' + restKl + '">' + esc(!rest ? '–' : rest.soort === 'rust' ? t.lvRust : lvDuur(t, rest.min)) + '</div><div class="o">' + esc(t.lvRestTitel) + '</div><div class="s">' + esc(rest ? (rest.soort === 'ontladen' ? t.lvOnt : rest.soort === 'laden' ? t.lvLad + ' · ' + t.lvVol : '') : '') + ' ' + (rest ? esc(Number(rest.kwh).toLocaleString(t.loc, { maximumFractionDigits: 1 })) + ' kWh' : '') + '</div></div></div>';
      this.shadowRoot.innerHTML = stijl + '<ha-card><div class="k"><span class="tt">' + esc(t.lvTitel) + '</span>' + pil + '<span class="dt">' + esc(t.lvBijg) + ' ' + esc(tijd) + '</span></div>' + auto +
        '<div class="st"><div class="bk">' + kop + '</div><div class="bk">' + this._flow(t, K, lv) + '</div><div class="bk">' + this._hist(t, K, lv) + '</div></div></ha-card>';  // (26-11-2026) the blocks Vermogen nu and Vandaag are no longer shown (_meters, _dag and the sensors stay); the chart Nul op de Meter is the main chart, full width
      this.shadowRoot.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { infoVenster(self.shadowRoot, t, t.hoeLees, t[b.dataset.i]); }); });
      this._t = t; this._dagHover(); if (this._histKnoppen) this._histKnoppen();
      var hp = this.shadowRoot.querySelector('.hp');
      if (hp && hp.addEventListener) { hp.addEventListener('mousemove', function (ev) { self._hover(ev, hp); }); hp.addEventListener('mouseleave', function () { var tp = hp.querySelector('.tip'), cr = hp.querySelector('.cross'); if (tp) tp.style.display = 'none'; if (cr) cr.setAttribute('visibility', 'hidden'); }); }
    }
  }
  // DOEL-START (20-11-2026, ; demo board first): "wens van Pro" is now "doel van Pro" with its state, and the demo board shows ONE complete, consistent sample scenario (standby, discharging or charging)
  Object.assign(TXT.nl, { lvHDoel: 'doel van Pro', lvDoelHoud: 'vasthouden', lvDoelLaad: 'laden', lvDoelOntl: 'ontladen',
    lvHVerschil: 'batterij − doel van Pro', lvHBand: 'binnen ±50 W / ±100 W', lvHGeen: 'geen doel voor Nul op de Meter (bewust afnemen)', lvHRegel: 'Laatste 30 min: {p} % binnen ±50 W · gemiddeld {g} · {n}', lvHP1: 'piek', lvHPn: 'pieken', lvHRegelGeen: 'Laatste 30 min: Nul op de Meter was geen doel of er is nog geen meting.',
    iLiveHist: 'De blauwe lijn is het **net** rond 0 W: hoe dichter bij het midden, hoe beter Nul op de Meter werkt. De groene band is ±50 W, de lichtere band ±100 W. De schaal staat vast op −500 tot +500 W; een piek daarbuiten wordt afgekapt met een rode markering en de echte waarde. Boven 0 haal je stroom van het net, onder 0 lever je terug.\n\nDe dunne paarse lijn is het verschil tussen wat de batterijen echt doen en het **doel van Pro**, ook rond 0. Blijft die lijn bij 0 terwijl het net afwijkt, dan doen de batterijen wat Pro vraagt en zit de afwijking in de regeling of in het huis. Wijkt de paarse lijn af, dan volgt de batterij Pro niet: bijvoorbeeld iets anders of de batterij zelf stuurt mee.\n\nGrijs gearceerd zijn de momenten waarop Nul op de Meter geen doel is: met opzet afnemen (vasthouden of plan H, alleen zon, de batterij op zijn laagste niveau) of de auto laadt. Die tellen niet mee in de regel onder de grafiek: het percentage binnen ±50 W, het gemiddelde net en het aantal pieken boven 300 W (een aaneengesloten stuk boven 300 W telt één keer). Huis, zon, batterij en doel staan als getallen boven de grafiek.' });
  Object.assign(TXT.en, { lvHDoel: "Pro's target", lvDoelHoud: 'hold', lvDoelLaad: 'charge', lvDoelOntl: 'discharge',
    lvHVerschil: 'battery − Pro\'s target', lvHBand: 'within ±50 W / ±100 W', lvHGeen: 'grid is not the aim (import on purpose)', lvHRegel: 'Last 30 min: {p} % within ±50 W · mean {g} · {n}', lvHP1: 'peak', lvHPn: 'peaks', lvHRegelGeen: 'Last 30 min: Zero Grid was not the aim, or there is no measurement yet.',
    iLiveHist: 'The blue line is the **grid** around 0 W: the closer to the middle, the better Zero Grid works. The green band is ±50 W, the lighter band ±100 W. The scale is fixed at −500 to +500 W; a peak outside it is cut off with a red mark and its real value. Above 0 you draw power from the grid, below 0 you feed back.\n\nThe thin purple line is the difference between what the batteries really do and **Pro\'s target**, also around 0. If that line stays at 0 while the grid deviates, the batteries do what Pro asks and the deviation is in the regulation or in the house. If the purple line deviates, the battery does not follow Pro: for example something else or the battery itself is also steering.\n\nHatched grey are the moments in which Zero Grid is not the aim: importing on purpose (hold or plan H, solar only, the battery at its lowest level) or the car is charging. They do not count in the line under the chart: the share within ±50 W, the mean grid and the number of peaks above 300 W (an unbroken stretch above 300 W counts once). House, solar, battery and target are shown as figures above the chart.' });
  Object.assign(TXT.de, { lvHDoel: 'Ziel von Pro', lvDoelHoud: 'halten', lvDoelLaad: 'laden', lvDoelOntl: 'entladen',
    lvHVerschil: 'Batterie − Ziel von Pro', lvHBand: 'innerhalb ±50 W / ±100 W', lvHGeen: 'Netz ist nicht das Ziel (Bezug mit Absicht)', lvHRegel: 'Letzte 30 Min: {p} % innerhalb ±50 W · Mittel {g} · {n}', lvHP1: 'Spitze', lvHPn: 'Spitzen', lvHRegelGeen: 'Letzte 30 Min: Null am Zähler war nicht das Ziel, oder es gibt noch keine Messung.',
    iLiveHist: 'Die blaue Linie ist das **Netz** um 0 W: je näher an der Mitte, desto besser arbeitet Null am Zähler. Das grüne Band ist ±50 W, das hellere Band ±100 W. Die Skala ist fest auf −500 bis +500 W; eine Spitze außerhalb wird mit einer roten Markierung und dem echten Wert abgeschnitten. Über 0 beziehst du Strom aus dem Netz, unter 0 speist du ein.\n\nDie dünne lila Linie ist der Unterschied zwischen dem, was die Batterien wirklich tun, und dem **Ziel von Pro**, ebenfalls um 0. Bleibt diese Linie bei 0, während das Netz abweicht, tun die Batterien, was Pro verlangt, und die Abweichung liegt in der Regelung oder im Haus. Weicht die lila Linie ab, folgt die Batterie Pro nicht: zum Beispiel steuert etwas anderes oder die Batterie selbst mit.\n\nGrau schraffiert sind die Momente, in denen Null am Zähler nicht das Ziel ist: Bezug mit Absicht (Halten oder Plan H, nur Solar, die Batterie auf ihrem niedrigsten Stand) oder das Auto lädt. Sie zählen nicht in der Zeile unter der Grafik: der Anteil innerhalb ±50 W, das mittlere Netz und die Anzahl Spitzen über 300 W (ein zusammenhängendes Stück über 300 W zählt einmal). Haus, Solar, Batterie und Ziel stehen als Zahlen über der Grafik.' });
  function lvDoelTxt(t, w) {  // the target of Pro with its state: "0 W · vasthouden", "2.000 W ontladen"
    if (typeof w !== 'number' || !isFinite(w)) return null;
    var a = Math.abs(Math.round(w)), nul = a < 50;
    return { nul: nul, w: nul ? 0 : a, s: nul ? t.lvDoelHoud : w > 0 ? t.lvDoelLaad : t.lvDoelOntl };
  }
  // the sample scenarios of the demo board: the powers add up (house = grid + solar - battery) and what Pro asks lies close to what the batteries do (small deviation, within the limits)
  var LV_SC = {
    standby: { naam: { nl: 'standby', en: 'standby', de: 'Standby' }, zon: 0, huis: 420, soc: 58, modus: 'stand_by' },
    ontladen: { naam: { nl: 'ontladen', en: 'discharging', de: 'Entladen' }, zon: 0, huis: 1850, soc: 64, modus: 'zelfverbruik' },
    laden: { naam: { nl: 'laden', en: 'charging', de: 'Laden' }, zon: 4200, huis: 650, soc: 41, modus: 'laden_zon' }
  };
  var LV_UNIT_MAX = 2500, LV_UNIT_KWH = 4.56, LV_SB = [14, 11];  // per unit: charge and discharge limit (W), usable kWh (5,12 kWh nominal minus the 11 % floor), standby use (W)
  function lvVbPunt(sc, i) {  // one point of the history (a 10-second bucket i): the house and the sun wave a little, Pro asks, the batteries follow with a small deviation, the grid is what is left
    var w = Math.sin(i / 7), v = Math.sin(i / 11 + 1), huis = Math.round(sc.huis * (1 + 0.05 * w)), zon = sc.zon > 0 ? Math.round(sc.zon * (1 + 0.04 * v)) : 0, doel = 0, bat = 0;
    if (sc.id === 'ontladen') { doel = -(huis - 10); bat = doel + Math.round(25 + 8 * w); }
    else if (sc.id === 'laden') { doel = Math.min(zon - huis - 20, 2 * LV_UNIT_MAX); bat = doel - Math.round(10 + 5 * w); }
    return { huis: huis, zon: zon, doel: doel, bat: bat, net: huis - zon + bat };
  }
  function lvVbFlows(net, sol, bat, use) {  // the same sums as live.flows in Pro's engine (solar to the house first, then the battery, then the grid)
    var s = Math.max(sol, 0), g = Math.max(net, 0), e = Math.max(-net, 0), ch = Math.max(bat, 0), di = Math.max(-bat, 0), left = { s: s, g: g, d: di };
    var take = function (sink, order) { var got = {}; order.split('').forEach(function (k) { var x = Math.min(sink, left[k]); if (x > 0) { got[k] = x; left[k] -= x; sink -= x; } }); return got; };
    var house = take(Math.max(use, 0), 'sdg'), batt = take(ch, 'sg'), outp = take(e, 'sd'), f = { zon_huis: house.s || 0, zon_bat: batt.s || 0, zon_net: outp.s || 0, net_huis: house.g || 0, net_bat: batt.g || 0, bat_huis: house.d || 0, bat_net: outp.d || 0 };
    if (f.net_bat > 0 && f.net_bat <= 100 && f.zon_huis >= f.net_bat) { f.zon_bat += f.net_bat; f.zon_huis -= f.net_bat; f.net_huis += f.net_bat; f.net_bat = 0; }
    Object.keys(f).forEach(function (k) { f[k] = Math.round(f[k]); });
    return f;
  }
  function lvVbLive(kies) {  // the complete sample "live" figures of one scenario, in the layout of sensor.hesc_v4t_live (same fields as Pro's engine gives)
    var id = LV_SC[kies] ? kies : 'ontladen', sc = Object.assign({ id: id }, LV_SC[id]), tijd = Math.round(Date.now() / 1000), b0 = Math.floor(tijd / 10), rows = [], nets = [], k, p;
    var split = function (bat) { var a = Math.round(bat / 2); return [a, bat - a]; };
    for (k = 179; k >= 0; k--) { p = lvVbPunt(sc, b0 - k); var u2 = id === 'standby' ? [0, 0] : split(p.bat); rows.push([(b0 - k) * 10, p.net, p.zon, p.huis, p.bat, id === 'standby' ? 0 : p.doel, u2]); nets.push(p.net); }
    var last = rows[rows.length - 1], net = last[1], zon = last[2], huis = last[3], bat = last[4], doel = last[5], up = last[6], socs = [sc.soc + 1, sc.soc - 1], doelU = split(doel);
    var rest = function (pw, nu, tot) { if (pw <= -50) return { soort: 'ontladen', min: Math.min(Math.floor(nu * 1000 / -pw * 60), 99 * 60 + 59), kwh: Math.round(nu * 100) / 100 }; if (pw >= 50) return { soort: 'laden', min: Math.min(Math.floor(Math.max(tot - nu, 0) * 1000 / pw * 60), 99 * 60 + 59), kwh: Math.round(nu * 100) / 100 }; return { soort: 'rust', min: null, kwh: Math.round(nu * 100) / 100 }; };
    var eenh = [0, 1].map(function (i) {
      var nu = Math.round(LV_UNIT_KWH * (socs[i] - 11) / 89 * 100) / 100, ac = id === 'standby' ? 'stop' : doelU[i] > 0 ? 'charge' : 'discharge';
      return { id: 'MT' + (i + 1), naam: 'Batterij ' + (i + 1), soc: socs[i], vermogen_w: up[i], max_laden_w: LV_UNIT_MAX, max_ontladen_w: LV_UNIT_MAX, capaciteit_kwh: 5.12, bruikbaar_kwh: LV_UNIT_KWH, nu_kwh: nu, soc_min: 11, soc_max: 100,
        rest: rest(up[i], nu, LV_UNIT_KWH), actie: ac, doel_w: Math.abs(doelU[i]), reden: id === 'standby' ? 'rust' : null, gestuurd: true, standby_w: id === 'standby' ? LV_SB[i] : null, rust: id === 'standby' };
    });
    var nuT = eenh[0].nu_kwh + eenh[1].nu_kwh, totT = 2 * LV_UNIT_KWH, dsum = eenh.reduce(function (a, u) { return a + (u.actie === 'discharge' ? -1 : u.actie === 'charge' ? 1 : 0) * u.doel_w; }, 0);
    var sb = id === 'standby' ? LV_SB[0] + LV_SB[1] : null, top = function (a) { return Math.max.apply(null, a.concat([0])); }, sc3 = function (x) { return Math.max(1500, Math.ceil(x / 500) * 500); };  // like Pro: from 1.500 W, growing in steps of 500 W
    return { state: huis, tijd: tijd, net_w: net, zon_w: zon, huis_w: huis, ev_w: null, batterij_w: bat, stroom: lvVbFlows(net, zon, bat, huis), heeft_zon: true, heeft_ev: false,
      net_in_max: sc3(top(nets.filter(function (x) { return x > 0; }))), net_uit_max: sc3(top(nets.filter(function (x) { return x < 0; }).map(function (x) { return -x; }))),
      eenheden: eenh, samen: { vermogen_w: up[0] + up[1], max_laden_w: 2 * LV_UNIT_MAX, max_ontladen_w: 2 * LV_UNIT_MAX, balk_laden_w: sc3(Math.max(up[0] + up[1], 0)), balk_ontladen_w: sc3(Math.max(-(up[0] + up[1]), 0)), bruikbaar_kwh: Math.round(totT * 100) / 100, nu_kwh: Math.round(nuT * 100) / 100, soc: Math.round(100 * nuT / totT),
        doel_w: Math.abs(dsum), actie: dsum >= 50 ? 'charge' : dsum <= -50 ? 'discharge' : 'stop', standby_w: sb, aantal: 2 },
      rest: rest(bat, nuT, totT), historie: rows, prijs: { inkoop: 0.28, terug: 0.07 }, modus: sc.modus, auto: { toestand: 'uit', actief: false, w: null, bron: 'eigen' }, scenario: id, scenario_naam: sc.naam };
  }
  BatterijplanProLive.prototype._vbLive = lvVbLive;
  BatterijplanProLive.prototype._vb = function () { return !!(this._c && this._c.voorbeeld) && !this._vbBezig; };  // the old loose sample pieces (standby, one meter) stay away while the complete sample scenario is shown
  // ---- 24-11-2026 (vierde vorm; own house style, no code of others): the Live chart of Nul op de Meter, calm and readable.
  // On top a big number: the grid now ("1.026 W · afname"). ONE chart with two lines: the grid (blue, thick) and the home battery together (green, + charge, - discharge, measured). The lines ALWAYS run on
  // (also where Nul op de Meter is not the aim). A fixed symmetric scale with 0 in the middle (a clear zero line), from 1.500 W and only larger in steps of 500 W when a line goes beyond it.
  // UNDER the chart, on the same time axis, a strip with what Pro does (laden uit net, Nul op de Meter, ontladen, laden met zon, vasthouden, rust) and how many batteries REALLY take part ("2 van 2",
  // from their measured power: row[9]). The legend always shows the value now with its meaning. A block "Regeltechniek" (closed by default) holds the ask, the jump, the fine trimming, the slow
  // correction and the deviation, and per battery what it was asked and what it delivered, each with a tick box. Window 5 minutes by default, a button for 30 minutes; the line under the chart counts
  // over 30 minutes. Every point is the mean over its own period. Only draws what the Live sensor gives (row: see live.History).
  var NOM_PIEK = 300, LV_SPAN = { 5: 300000, 30: 1800000 }, LV_SCHAAL0 = 1500, LV_SCHAALSTAP = 500;
  function lvNomRegel(rows) {  // what the line under the chart says: share inside +-50 W, mean grid, number of peaks > 300 W; only the points that count (net known, the grid is the aim)
    var n = 0, in50 = 0, som = 0, pieken = 0, op = false;
    rows.forEach(function (r) {
      var v = r[1];
      var nomNu = r.length > 12 && r[12] ? r[12] === 'nom' : !r[7];  // (26-11-2026) only the moments Pro does Nul op de Meter (older rows: Nul op de Meter was the aim)
      if (typeof v !== 'number' || !isFinite(v) || !nomNu) { op = false; return; }
      n++; som += v; if (Math.abs(v) <= 50) in50++;
      if (Math.abs(v) > NOM_PIEK) { if (!op) pieken++; op = true; } else op = false;
    });
    return { n: n, pct: n ? Math.round(100 * in50 / n) : null, gem: n ? som / n : null, pieken: pieken };
  }
  function lvBuiten(r) { return !!r[7] || (r.length > 8 && !Array.isArray(r[8])); }  // Nul op de Meter is not the aim, or the regulator does not run (only the parts of the regulator stop there)
  // (23-11-2026) delivered in the same terms as the ask: the measured power on the battery side divided by the learned ratio (row[10]); older rows: the battery side itself
  function lvGeleverd(r) { return typeof r[10] === 'number' ? r[10] : typeof r[4] === 'number' ? r[4] : null; }
  function lvOpdracht(r) { return Array.isArray(r[8]) && typeof r[8][3] === 'number' ? r[8][3] : typeof r[5] === 'number' ? r[5] : null; }  // the ask (older rows / no regulation: the sum of the unit commands)
  function lvHoofdLijnen(t, K) {  // the main chart: only these two, always on
    return [
      { id: 'net', kl: K.NET, naam: t.lvRNet, w: 2.6, dash: '', soort: 'net', v: function (r) { return typeof r[1] === 'number' ? r[1] : null; } },
      { id: 'bat', kl: K.BAT, naam: t.lvRBat, w: 1.8, dash: '', soort: 'bat', v: function (r) { return typeof r[4] === 'number' ? r[4] : null; } }  // measured, all batteries together (+ charge)
    ];
  }
  function lvPiLijnen(t) {  // (26-11-2026) the fine trimming (P part) and the slow correction (I part) of the regulator in the main chart: thin and lighter, closed by default; 0 W
    // where the regulator does not run (it starts from zero again), so the lines run on without gaps
    var deel = function (i) { return function (r) { return Array.isArray(r[8]) && typeof r[8][i] === 'number' ? r[8][i] : 0; }; };
    return [{ id: 'pi_fijn', kl: 'rgba(20,184,166,.7)', naam: t.lvPiFijn, w: 1, dash: '', soort: 'regel', v: deel(1) },
      { id: 'pi_langzaam', kl: 'rgba(139,92,246,.7)', naam: t.lvPiLangzaam, w: 1, dash: '', soort: 'regel', v: deel(2) }];
  }
  var LV_EH_KL = ['#0EA5E9', '#22C55E', '#EC4899', '#A855F7', '#F97316', '#84CC16', '#06B6D4', '#E11D48', '#6366F1'];
  function lvRegelLijnen(t, K, namen) {  // the block Regeltechniek: the ask and its parts, the deviation, and per battery asked / delivered (in the terms of the ask)
    var deel = function (i) { return function (r) { return Array.isArray(r[8]) && typeof r[8][i] === 'number' ? r[8][i] : null; }; };
    var l = [
      { id: 'opdracht', kl: K.BAT, naam: t.lvROpdracht, w: 1.8, dash: '2,3', v: lvOpdracht },
      { id: 'sprong', kl: '#F59E0B', naam: t.lvRSprong, w: 1.2, dash: '', v: deel(0) },
      { id: 'fijn', kl: '#14B8A6', naam: t.lvRFijn, w: 1.2, dash: '', v: deel(1) },
      { id: 'langzaam', kl: '#8B5CF6', naam: t.lvRLangzaam, w: 1.2, dash: '', v: deel(2) },
      { id: 'afwijking', kl: '#EF4444', naam: t.lvRAfwijking, w: 1.4, dash: '', v: function (r) { var g = lvGeleverd(r), o = lvOpdracht(r); return g !== null && o !== null ? g - o : null; } }  // what the batteries did more (+) or less (-) than asked
    ];
    namen.forEach(function (nm, b) {
      var kl = LV_EH_KL[b % LV_EH_KL.length];
      l.push({ id: 'eh' + b + 'g', kl: kl, naam: nm + ' ' + t.lvGel, w: 1.4, dash: '', eenheid: true, v: function (r) {  // delivered by this battery, in the terms of the ask (like the whole)
        var m = Array.isArray(r[6]) ? r[6][b] : null, f = typeof r[10] === 'number' && typeof r[4] === 'number' && r[4] ? r[10] / r[4] : 1;
        return typeof m === 'number' ? m * f : null; } });
      l.push({ id: 'eh' + b + 'v', kl: kl, naam: nm + ' ' + t.lvGevr, w: 1.2, dash: '2,3', eenheid: true, v: function (r) { var a = Array.isArray(r[11]) ? r[11][b] : null; return typeof a === 'number' ? a : null; } });
    });
    return l;
  }
  // which lines of Regeltechniek are off: the per-battery lines are off until ticked, the rest on. Kept for the page (every Live card shares it); no browser storage (security rule of Pro)
  var LV_UIT = null;
  function lvUitLees() { if (!LV_UIT) LV_UIT = {}; return LV_UIT; }
  function lvUitBewaar(u) { LV_UIT = u; }
  function lvIsUit(uit, l) { return Object.prototype.hasOwnProperty.call(uit, l.id) ? !!uit[l.id] : !!l.eenheid; }
  function lvTekenW(t, l, v) {  // the value with its sign and what it means: the grid + import / - feed-in, the battery + charge / - discharge / rest, the regulator + charge / - discharge
    if (typeof v !== 'number' || !isFinite(v)) return '–';
    var r = Math.round(v), w = (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString(t.loc) + ' W';
    if (l.soort === 'bat') return w + ' ' + (r >= 50 ? t.lvStand.laden : r <= -50 ? t.lvStand.ontladen : t.lvStand.rust);
    if (!r) return w;
    return w + ' ' + (l.soort === 'net' ? (r > 0 ? t.lvAfname : t.lvTerug2) : (r > 0 ? t.lvStand.laden : t.lvStand.ontladen));
  }
  function lvStandKl(K, s) { return s === 'laden' ? K.LAAD : s === 'ontladen' ? K.BAT : s === 'gemengd' ? '#EAB308' : s === 'rust' ? 'rgba(148,163,184,.35)' : s === 'stop' ? 'rgba(100,116,139,.75)' : 'transparent'; }
  // (23-11-2026) the stands of all batteries together (1 to 9+): the stand of the whole and how many take part. Since 24-11-2026 the stands follow the measured power (row[9])
  function lvGeheel(st) {
    st = Array.isArray(st) ? st : [];
    var n = st.length, l = 0, o = 0, r = 0;  // n = every battery, also one without a known stand
    st.forEach(function (x) { if (x === 'laden') l++; else if (x === 'ontladen') o++; else if (x === 'rust') r++; });
    if (!st.some(function (x) { return !!x; })) return { s: null, k: 0, n: 0 };
    if (l && o) return { s: 'gemengd', k: l + o, n: n };
    if (l) return { s: 'laden', k: l, n: n };
    if (o) return { s: 'ontladen', k: o, n: n };
    return { s: r ? 'rust' : 'stop', k: 0, n: n };
  }
  function lvGeheelTxt(t, g) { var w = (t.lvStand || {})[g.s] || g.s || '–'; return g.k ? w + ' · ' + g.k + ' ' + t.lvVan + ' ' + g.n : w; }
  // (24-11-2026) the strip under the chart: what Pro does (row[12]) and how many batteries really work (row[9]). Older rows without row[12]: the stand of the whole
  function lvProStrook(r) {
    var g = lvGeheel(r[9]), m = r.length > 12 && r[12] ? r[12] : null, st = Array.isArray(r[9]) ? r[9] : [];
    var mee = st.map(function (x, i) { return x === 'laden' || x === 'ontladen' ? i : -1; }).filter(function (i) { return i >= 0; });
    return { s: m || g.s, oud: !m, k: g.k, n: g.n, mee: mee.join(',') };
  }
  // (26-11-2026) which batteries take part, by name, instead of "0 van 2" (that meant: none of the two batteries was charging or discharging, measured)
  function lvMeeTxt(t, p, namen, kort) {  // kort: the short form for a narrow piece of the strip ("beide", "1+2", "rust")
    if (!p.n) return '';
    var idx = p.mee ? p.mee.split(',').map(Number) : [], nm = function (i) { return (namen && namen[i]) || ('#' + (i + 1)); };
    if (kort) return !idx.length ? t.lvMeeGeenK : idx.length === p.n && p.n > 1 ? (p.n === 2 ? t.lvMeeBeideK : t.lvMeeAlleK) : idx.map(nm).join('+');
    if (!idx.length) return t.lvMeeGeen;
    if (idx.length === p.n) return p.n === 1 ? nm(0) : p.n === 2 ? t.lvMeeBeide : t.lvMeeAlle;
    var ns = idx.map(nm); return t.lvMeeAlleen + ' ' + (ns.length > 1 ? ns.slice(0, -1).join(', ') + ' ' + t.lvMeeEn + ' ' + ns[ns.length - 1] : ns[0]);
  }
  function lvProTxt(t, p, namen, kort) {
    var w = p.oud ? ((t.lvStand || {})[p.s] || p.s || '–') : ((t.lvModus || {})[p.s] || p.s || '–'), m = lvMeeTxt(t, p, namen, kort);
    return m ? w + ' · ' + m : w;
  }
  function lvProKl(K, p) {
    if (p.oud) return lvStandKl(K, p.s);
    return p.s === 'laden_net' ? K.LAAD : p.s === 'nom' ? K.NET : p.s === 'ontladen' || p.s === 'terugleveren' ? K.BAT : p.s === 'laden_zon' ? K.ZON : p.s === 'vasthouden' ? '#EAB308' : p.s === 'auto_laadt' ? (K.AUTO || '#8b5cf6') : p.s === 'leeg' ? 'rgba(100,116,139,.85)' : p.s === 'vol' ? '#38BDF8' : p.s === 'rust' ? 'rgba(148,163,184,.35)' : 'transparent';
  }
  function lvProDonker(p) { return p.oud ? (p.s === 'laden' || p.s === 'ontladen' || p.s === 'stop') : (p.s === 'laden_net' || p.s === 'nom' || p.s === 'ontladen' || p.s === 'terugleveren' || p.s === 'auto_laadt' || p.s === 'leeg'); }
  // (23-11-2026) no extra smoothing: every point is the mean over its own period. The rows are means over 10 s already; the 30-minute window joins them to 30 s.
  // (24-11-2026) the grid and the battery are the mean over ALL points (the lines run on); the parts of the regulator only over the points where it regulated
  function lvGroep(rows, sec) {
    if (sec <= 10) return rows;
    var uit = [], groep = [];
    var gem = function (lst, f) { var v = lst.map(f).filter(function (x) { return typeof x === 'number' && isFinite(x); }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; };
    var sluit = function () {
      if (!groep.length) return;
      var last = groep[groep.length - 1], mee = groep.filter(function (r) { return !lvBuiten(r); }), z = groep, r = last.slice();
      [1, 2, 3, 4, 5, 10].forEach(function (i) { r[i] = gem(z, function (x) { return x[i]; }); });
      if (Array.isArray(last[11])) r[11] = last[11].map(function (_, j) { return gem(z, function (x) { return Array.isArray(x[11]) ? x[11][j] : null; }); });
      var nU = Array.isArray(last[6]) ? last[6].length : 0, u = [], i;
      for (i = 0; i < nU; i++) u.push(gem(z, (function (j) { return function (x) { return Array.isArray(x[6]) ? x[6][j] : null; }; })(i)));
      r[6] = u;
      if (mee.length) {
        var met = mee.filter(function (x) { return Array.isArray(x[8]); });
        if (met.length) { var p = [0, 2, 3].map(function (j) { return gem(met, function (x) { return x[8][j]; }); }); r[8] = [p[0], p[2] - p[0] - p[1], p[1], p[2]]; }
        r[7] = 0;
      }
      uit.push(r); groep = [];
    };
    rows.forEach(function (r) { if (groep.length && Math.floor(groep[0][0] / sec) !== Math.floor(r[0] / sec)) sluit(); groep.push(r); });
    sluit();
    return uit;
  }
  function lvSchaal(rows, lijnen) {  // fixed and symmetric: 1.500 W, only larger in steps of 500 W when a line goes beyond it
    var top = 0;
    rows.forEach(function (r) { lijnen.forEach(function (l) { var v = l.v(r); if (typeof v === 'number' && isFinite(v)) top = Math.max(top, Math.abs(v)); }); });
    return Math.max(LV_SCHAAL0, Math.ceil(top / LV_SCHAALSTAP) * LV_SCHAALSTAP);
  }
  function lvNomTeken(o) {  // o: width, x0, x1, stap, rows, loc, t, K, lijnen (to draw), door (the lines run on over a missing value), strook (the strip of Pro under the chart), CH
    var lab = o.strook ? (o.t.lvProDoet || '') : '', L = Math.max(58, Math.round(lab.length * 5.8) + 12), W = Math.max(o.width, 200), R = 10, SH = 18, T = 6, CH = o.CH || 190, AX = 16;
    var heeft = o.strook && o.rows.some(function (r) { return (Array.isArray(r[9]) && r[9].length) || (r.length > 12 && r[12]); }), H = T + CH + AX + (heeft ? SH + 6 : 4), iw = W - L - R, g = '', body = '';
    var X = function (ms) { return L + (ms - o.x0) / (o.x1 - o.x0) * iw; };
    var rows = o.rows.filter(function (r) { return r[0] * 1000 >= o.x0 - (o.stap || 10000); }), K = o.K;  // one point before the window, so the line starts at its edge
    var m = lvSchaal(rows, o.lijnen), Y = function (w) { return T + (m - w) / (2 * m) * CH; };
    [-m, -m / 2, m / 2, m].forEach(function (v) {  // a light grid at half and full scale; the zero line clear
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="rgba(148,163,184,.25)" stroke-dasharray="2,4"/>';
      g += '<text x="' + (L - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="var(--secondary-text-color)">' + (v > 0 ? '+' : '−') + Math.round(Math.abs(v)).toLocaleString(o.loc) + '</text>';
    });
    g += '<line class="nul" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--primary-text-color)" stroke-opacity=".55" stroke-width="1.5"/>';
    g += '<text x="' + (L - 6) + '" y="' + (Y(0) + 3).toFixed(1) + '" text-anchor="end" font-size="10" font-weight="600" fill="var(--primary-text-color)">0 W</text>';
    var tk = o.x1 - o.x0 > 600000 ? 300000 : 60000, tm;
    for (tm = Math.ceil(o.x0 / tk) * tk; tm <= o.x1; tm += tk) {
      if (X(tm) > W - 16 || X(tm) < L + 10) continue;
      g += '<text x="' + X(tm).toFixed(1) + '" y="' + (T + CH + 12) + '" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">' + lvHm(tm) + '</text>';
    }
    o.lijnen.slice().sort(function (a, b) { return b.w - a.w; }).forEach(function (l) {  // the thick line first, the thin ones on top of it
      var pts = rows.map(function (r) { return [r[0] * 1000, l.v(r)]; });
      var segs = o.door ? [pts.filter(function (p) { return typeof p[1] === 'number' && isFinite(p[1]); })] : lvRuns(pts.map(function (p) { return [p[0], typeof p[1] === 'number' ? p[1] : null]; }));
      segs.forEach(function (seg) {
        if (seg.length < 2) return;
        body += '<path d="M' + seg.map(function (p) { return Math.min(W - R, Math.max(L, X(p[0]))).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join('L') + '" fill="none" stroke="' + l.kl + '" stroke-width="' + l.w + '"' + (l.dash ? ' stroke-dasharray="' + l.dash + '"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>';
      });
    });
    if (heeft) {  // the strip UNDER the chart, on the same time axis: what Pro does and how many batteries really work
      var y = T + CH + AX + 2, run = null;
      g += '<text x="' + (L - 6) + '" y="' + (y + SH / 2 + 4) + '" text-anchor="end" font-size="10" fill="var(--primary-text-color)">' + esc(lab) + '</text>';
      var sluit = function (eind) {
        if (!run) return;
        var x0 = Math.max(L, X(run.t0)), x1 = Math.min(W - R, X(eind));
        if (x1 - x0 < 0.5 || !run.p.s) { run = null; return; }
        g += '<rect class="ps" x="' + x0.toFixed(1) + '" y="' + y + '" width="' + (x1 - x0).toFixed(1) + '" height="' + SH + '" rx="3" fill="' + lvProKl(K, run.p) + '"/>';
        var tx = lvProTxt(o.t, run.p, o.namen), kort = run.p.oud ? ((o.t.lvStand || {})[run.p.s] || run.p.s) : ((o.t.lvModus || {})[run.p.s] || run.p.s);
        if (x1 - x0 <= tx.length * 6 + 8) { var mid = lvProTxt(o.t, run.p, o.namen, true); tx = x1 - x0 > mid.length * 6 + 8 ? mid : x1 - x0 > kort.length * 6 + 8 ? kort : ''; }  // full, else short names, else the scenario only
        if (tx) g += '<text x="' + ((x0 + x1) / 2).toFixed(1) + '" y="' + (y + SH / 2 + 4) + '" text-anchor="middle" font-size="10" font-weight="600" fill="' + (lvProDonker(run.p) ? '#fff' : '#1f2937') + '">' + esc(tx) + '</text>';
        run = null;
      };
      rows.forEach(function (r, k) {
        var p = lvProStrook(r), t0 = r[0] * 1000;
        if (run && (run.p.s !== p.s || run.p.k !== p.k || run.p.n !== p.n || run.p.oud !== p.oud || run.p.mee !== p.mee)) sluit(t0);
        if (!run) run = { p: p, t0: t0 };
        if (k === rows.length - 1) sluit(Math.max(t0 + 10000, o.x1));
      });
    }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="display:block;font-family:inherit">' + g + body + '<line class="cross" x1="0" x2="0" y1="' + T + '" y2="' + (T + CH) + '" stroke="var(--secondary-text-color)" stroke-dasharray="3,3" visibility="hidden"/></svg>';
    return { svg: svg, W: W, L: L, iw: iw, schaal: m, toTime: function (px) { return o.x0 + (px - L) / iw * (o.x1 - o.x0); } };
  }
  BatterijplanProLive.prototype._hist = function (t, K, lv) {
    var rows = Array.isArray(lv.historie) ? lv.historie : [];
    if (rows.length < 2) return '';
    var min = this._venster === 30 ? 30 : 5, tn = (lv.tijd || rows[rows.length - 1][0]) * 1000, loc = t.loc, uit = this._uit || (this._uit = lvUitLees());
    rows = lvGroep(rows, min === 30 ? 30 : 10);  // 5 minutes: 10 s per point, 30 minutes: 30 s per point, each the mean over its own period
    var namen = korteNamen(Array.isArray(lv.eenheden) ? lv.eenheden : []);
    var nB = rows.reduce(function (m, r) { return Math.max(m, Array.isArray(r[9]) ? r[9].length : 0, Array.isArray(r[6]) ? r[6].length : 0); }, 0);
    namen = namen.slice(0, nB); while (namen.length < nB) namen.push('#' + (namen.length + 1));
    var hoofd = lvHoofdLijnen(t, K).concat(this._piOpen ? lvPiLijnen(t) : []), regel = lvRegelLijnen(t, K, namen), w0 = this._hw || 640, x0 = tn - LV_SPAN[min], stap = min === 30 ? 30000 : 10000;
    var res = lvNomTeken({ width: w0, x0: x0, x1: tn, stap: stap, rows: rows, loc: loc, t: t, K: K, lijnen: hoofd, door: true, strook: true, namen: namen });
    this._geo = res; this._histRows = rows; this._histLijnen = hoofd; this._histNamen = namen;
    var last = rows[rows.length - 1];
    // the big number: the grid now
    var nw = typeof lv.net_w === 'number' ? lv.net_w : last[1], nr = typeof nw === 'number' ? Math.round(nw) : null;
    var groot = '<div class="nn"><b style="color:' + (nr !== null && nr < 0 ? K.BAT : K.NET) + '">' + esc(nr === null ? '–' : Math.abs(nr).toLocaleString(loc) + ' W') + '</b>' + (nr ? '<span> · ' + esc(nr > 0 ? t.lvAfname : t.lvTerug2) + '</span>' : '') + '<small>' + esc(t.lvNetNu) + '</small></div>';
    var rg = lvNomRegel(lv.historie), sg = function (w) { return (w > 0 ? '+' : w < 0 ? '−' : '') + Math.round(Math.abs(w)).toLocaleString(loc) + ' W'; };
    var regelTxt = rg.n ? t.lvHRegelNom.replace('{p}', rg.pct).replace('{g}', sg(rg.gem)).replace('{n}', rg.pieken + ' ' + (rg.pieken === 1 ? t.lvHP1 : t.lvHPn)) : t.lvHRegelNomGeen;
    var nu = function (l) { var v = l.v(last); if (typeof v !== 'number') v = l.id === 'net' ? lv.net_w : l.id === 'bat' ? lv.batterij_w : null; return v; };  // the value now: the last point, else the live value
    var swatch = function (l) { return '<svg width="22" height="8" style="width:22px;display:inline-block;vertical-align:1px"><line x1="1" x2="21" y1="4" y2="4" stroke="' + l.kl + '" stroke-width="' + Math.max(l.w, 1.6) + '"' + (l.dash ? ' stroke-dasharray="' + l.dash + '"' : '') + '/></svg>'; };
    var leg = hoofd.map(function (l) { return '<span class="lr" data-lijnnu="' + l.id + '">' + swatch(l) + '<span class="ln">' + esc(l.naam) + '</span><span class="lw">' + esc(lvTekenW(t, l, nu(l))) + '</span></span>'; }).join('');
    var knop = function (m) { return '<button class="vk' + (m === min ? ' on' : '') + '" data-venster="' + m + '">' + esc(m + ' min') + '</button>'; };
    return '<div class="gt" style="display:flex;align-items:center;gap:8px"><span>' + esc(t.lvHistN.replace('{n}', min)) + ' ' + infoIc('data-i="iLiveHist"', t.hoeLees) + '</span><span style="margin-left:auto;display:flex;gap:4px">' + knop(5) + knop(30) + '</span></div>' + groot +
      '<div class="hp" style="position:relative">' + res.svg + '<div class="tip" style="position:absolute;pointer-events:none;z-index:2;display:none"></div></div>' +
      '<div class="lgr">' + leg + '<button class="vk' + (this._piOpen ? ' on' : '') + '" data-pi="1" aria-expanded="' + (this._piOpen ? 'true' : 'false') + '">' + esc((this._piOpen ? '▾ ' : '▸ ') + t.lvPiKnop) + '</button></div><div class="w" style="margin-top:2px">' + esc(t.lvSomTxt) + '</div>' +
      '<div class="w nomregel" style="margin-top:4px;color:var(--primary-text-color)">' + esc(regelTxt) + '</div>';  // (26-11-2026) the block Regeltechniek is gone from Meters (lvRegelLijnen stays, not drawn); fine trimming and slow correction are in the main chart (button regelaar)
  };
  BatterijplanProLive.prototype._histKnoppen = function () {  // the tick boxes, the window buttons and the block Regeltechniek: they change only what this card draws (nothing is stored)
    var self = this, R = this.shadowRoot;
    R.querySelectorAll('[data-lijn]').forEach(function (el) { el.addEventListener('click', function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); var id = el.dataset.lijn, u = self._uit || (self._uit = lvUitLees()), l = { id: id, eenheid: /^eh\d+[gv]$/.test(id) }; u[id] = !lvIsUit(u, l); lvUitBewaar(u); self._render(); }); });
    R.querySelectorAll('[data-pi]').forEach(function (el) { el.addEventListener('click', function () { self._piOpen = !self._piOpen; self._render(); }); });
    R.querySelectorAll('[data-venster]').forEach(function (el) { el.addEventListener('click', function () { self._venster = Number(el.dataset.venster) === 30 ? 30 : 5; self._render(); }); });
    R.querySelectorAll('details.rt').forEach(function (el) { el.addEventListener('toggle', function () { if (!!el.open !== !!self._rtOpen) { self._rtOpen = !!el.open; self._render(); } }); });
  };
  BatterijplanProLive.prototype._hover = function (ev, hp) {
    var geo = this._geo, rows = this._histRows, lijnen = this._histLijnen || [], namen = this._histNamen || []; if (!geo || !rows || !hp.getBoundingClientRect) return;
    var tip = hp.querySelector('.tip'), cross = hp.querySelector('.cross'), rect = hp.getBoundingClientRect(), px = (ev.clientX - rect.left) * (geo.W / (rect.width || geo.W));
    if (px < geo.L || px > geo.L + geo.iw) { tip.style.display = 'none'; return; }
    var tm = geo.toTime(px), best = null, tt = this._t || {}, K = lvKlM(this._h || {});
    rows.forEach(function (r) { if (best === null || Math.abs(r[0] * 1000 - tm) < Math.abs(best[0] * 1000 - tm)) best = r; });
    if (cross) { cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible'); }
    var w = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(Math.round(x)).toLocaleString(tt.loc) + ' W'; };
    tip.innerHTML = '<div style="' + LV_TIP + '"><div style="margin-bottom:4px">' + lvHm(best[0] * 1000) + '</div>' +
      lijnen.map(function (l) { return lvTipRij(l.naam, lvTekenW(tt, l, l.v(best)), l.kl); }).join('') +
      (function () { var p = lvProStrook(best); return p.s ? lvTipRij(tt.lvProDoet, lvProTxt(tt, p, namen), lvProKl(K, p)) : ''; })() +
      namen.map(function (nm, b) {  // per battery its stand (measured), what was asked and what it delivered (in the terms of the ask)
        var s = Array.isArray(best[9]) ? best[9][b] : null, a = Array.isArray(best[11]) ? best[11][b] : null, m = Array.isArray(best[6]) ? best[6][b] : null;
        var f = typeof best[10] === 'number' && typeof best[4] === 'number' && best[4] ? best[10] / best[4] : 1;
        var txt = (s ? ((tt.lvStand || {})[s] || s) : '–') + (typeof a === 'number' ? ' · ' + tt.lvGevr + ' ' + w(a) : '') + (typeof m === 'number' ? ' · ' + tt.lvGel + ' ' + w(m * f) : '');
        return lvTipRij(nm, txt, lvStandKl(K, s));
      }).join('') + '</div>';
    tip.style.display = 'block';
    var tw = tip.offsetWidth, ww = rect.width;
    tip.style.left = ((ev.clientX - rect.left) + 12 + tw > ww ? (ev.clientX - rect.left) - tw - 12 : (ev.clientX - rect.left) + 12) + 'px';
    tip.style.top = Math.max(0, ev.clientY - rect.top - 20) + 'px';
  };
  Object.assign(TXT.nl, { lvHistN: 'Nul op de Meter, laatste {n} minuten (W)', lvGevr: 'gevraagd', lvGel: 'geleverd', lvRGeleverd: 'geleverd door de batterijen', lvRNodig: 'nodig voor Nul op de Meter', lvThuis: 'Thuisbatterij', lvVan: 'van', lvRNet: 'net (meter)', lvROpdracht: 'opdracht aan de batterijen', lvRSprong: 'sprong', lvRFijn: 'fijnregeling', lvRLangzaam: 'langzame bijsturing',
    lvStand: { laden: 'laden', ontladen: 'ontladen', gemengd: 'gemengd', rust: 'rust', stop: 'stop' }, lvTerug2: 'teruglevering', lvSomTxt: 'alle lijnen aan de kant van de batterijen: + laden, − ontladen · nodig = geleverd − net · net: + afname, − teruglevering', lvHGeen2: 'Nu geen Nul op de Meter (bewust afnemen of geen regeling): de lijnen zijn hier onderbroken.',
    iLiveHist: 'Bovenaan staat één strook **Thuisbatterij** voor alle batterijen samen. De kleur is wat het geheel deed: **laden**, **ontladen**, **gemengd** (de ene laadt terwijl de andere ontlaadt), **rust** (wacht of is nu niet nodig) of **stop** (vol, leeg of niet bereikbaar). In het vlak staat hoeveel batterijen meedoen, bijvoorbeeld "ontladen · 2 van 2". Wijs je met de muis een moment aan, dan zie je per batterij wat er gevraagd en wat er geleverd is.\n\nDaaronder de regeling van Nul op de Meter. Alle lijnen staan aan de kant van de batterijen (+ laden, − ontladen), zodat ze over elkaar vallen als het goed gaat:\n\n- de dikke blauwe lijn is wat **nodig** is voor Nul op de Meter: wat de batterijen samen hadden moeten doen om het net op 0 te krijgen (geleverd − net);\n- de doorgetrokken groene lijn is wat de batterijen samen **geleverd** hebben, in dezelfde maat als de opdracht: hun gemeten vermogen bij elkaar, gedeeld door de geleerde volgfactor. Aan de kant van de batterij is dat bij ontladen ongeveer 15 % meer, omdat de omvormer verlies heeft; dat verlies is geen gat;\n- de groene stippellijn is de **opdracht aan de batterijen** samen.\n\nHet gat tussen blauw en doorgetrokken groen is wat over de meter gaat. Het gat tussen de groene stippellijn en de doorgetrokken groene lijn is wat de batterijen niet konden of nog niet deden. De waarde van het **net** zelf staat in de legenda (+ afname, − teruglevering).\n\nMet de vinkjes zet je ook de drie delen van de opdracht aan (standaard uit). Ze tellen samen precies op tot de opdracht:\n\n- **sprong**: bij een grote verandering springt Pro in één keer naar wat het net vraagt;\n- **fijnregeling**: de kleine stappen daarna (en wat de grenzen van de batterijen eraf halen);\n- **langzame bijsturing**: wat blijft hangen telt langzaam op, tot het net weer op 0 staat.\n\nEr is geen extra afvlakking, maar elk punt is het gemiddelde over zijn eigen tijd: bij 5 minuten 10 seconden per punt, bij 30 minuten 30 seconden per punt. Een korte piek telt dus mee naar zijn duur.\n\nAlleen de lijn 0 W staat vast; de schaal volgt wat de lijnen doen. Waar Nul op de Meter geen doel is (bewust afnemen, of geen regeling), zijn de lijnen onderbroken. Onder de grafiek staat per lijn de waarde van nu; met het vinkje zet je een lijn aan of uit; die keuze blijft staan zolang de pagina open is. Standaard zie je 5 minuten, met de knop 30 minuten. De regel eronder telt altijd over de laatste 30 minuten.' });
  Object.assign(TXT.en, { lvHistN: 'Zero Grid, last {n} minutes (W)', lvGevr: 'asked', lvGel: 'delivered', lvRGeleverd: 'delivered by the batteries', lvRNodig: 'needed for Zero Grid', lvThuis: 'Home battery', lvVan: 'of', lvRNet: 'grid (meter)', lvROpdracht: 'ask to the batteries', lvRSprong: 'jump', lvRFijn: 'fine regulation', lvRLangzaam: 'slow correction',
    lvStand: { laden: 'charge', ontladen: 'discharge', gemengd: 'mixed', rust: 'rest', stop: 'stop' }, lvTerug2: 'feed-in', lvSomTxt: 'all lines on the side of the batteries: + charge, − discharge · needed = delivered − grid · grid: + import, − feed-in', lvHGeen2: 'No Zero Grid now (import on purpose or no regulation): the lines break here.',
    iLiveHist: 'On top there is one strip **Home battery** for all batteries together. The colour is what the whole did: **charge**, **discharge**, **mixed** (one charges while another discharges), **rest** (waits or is not needed now) or **stop** (full, empty or not reachable). The strip shows how many batteries take part, for example "discharge · 2 of 2". Point at a moment to see per battery what was asked and what was delivered.\n\nBelow it the regulation of Zero Grid. All lines are on the side of the batteries (+ charge, − discharge), so they fall on top of each other when it goes well:\n\n- the thick blue line is what is **needed** for Zero Grid: what the batteries together should have done to bring the grid to 0 (delivered − grid);\n- the solid green line is what the batteries together **delivered**, in the same terms as the ask: their measured power added up, divided by the learned follow ratio. On the battery side this is about 15 % more on discharge, because the inverter has a loss; that loss is not a gap;\n- the dotted green line is the **ask to the batteries** together.\n\nThe gap between blue and solid green is what goes over the meter. The gap between the dotted and the solid green line is what the batteries could not do or did not do yet. The value of the **grid** itself is in the legend (+ import, − feed-in).\n\nWith the tick boxes you can also show the three parts of the ask (off by default). Together they add up exactly to the ask:\n\n- **jump**: at a big change Pro jumps at once to what the grid needs;\n- **fine regulation**: the small steps after it (and what the limits of the batteries take off);\n- **slow correction**: what stays behind adds up slowly until the grid is at 0 again.\n\nThere is no extra smoothing, but every point is the mean over its own time: 10 seconds per point at 5 minutes, 30 seconds per point at 30 minutes. A short peak counts for its duration.\n\nOnly the line 0 W is fixed; the scale follows what the lines do. Where Zero Grid is not the aim (import on purpose, or no regulation) the lines break. Under the chart is the value now per line; the tick box shows or hides a line; the choice stays while the page is open. By default you see 5 minutes, with the button 30 minutes. The line below always counts over the last 30 minutes.' });
  Object.assign(TXT.de, { lvHistN: 'Null am Zähler, letzte {n} Minuten (W)', lvGevr: 'verlangt', lvGel: 'geliefert', lvRGeleverd: 'geliefert von den Batterien', lvRNodig: 'nötig für Null am Zähler', lvThuis: 'Heimspeicher', lvVan: 'von', lvRNet: 'Netz (Zähler)', lvROpdracht: 'Auftrag an die Batterien', lvRSprong: 'Sprung', lvRFijn: 'Feinregelung', lvRLangzaam: 'langsame Nachregelung',
    lvStand: { laden: 'laden', ontladen: 'entladen', gemengd: 'gemischt', rust: 'Ruhe', stop: 'Stopp' }, lvTerug2: 'Einspeisung', lvSomTxt: 'alle Linien auf der Seite der Batterien: + laden, − entladen · nötig = geliefert − Netz · Netz: + Bezug, − Einspeisung', lvHGeen2: 'Jetzt keine Null am Zähler (bewusster Bezug oder keine Regelung): die Linien sind hier unterbrochen.',
    iLiveHist: 'Oben gibt es einen Streifen **Heimspeicher** für alle Batterien zusammen. Die Farbe ist, was das Ganze tat: **laden**, **entladen**, **gemischt** (eine lädt, während eine andere entlädt), **Ruhe** (wartet oder wird jetzt nicht gebraucht) oder **Stopp** (voll, leer oder nicht erreichbar). Im Streifen steht, wie viele Batterien mitmachen, zum Beispiel "entladen · 2 von 2". Zeigst du auf einen Moment, siehst du pro Batterie, was verlangt und was geliefert wurde.\n\nDarunter die Regelung von Null am Zähler. Alle Linien stehen auf der Seite der Batterien (+ laden, − entladen), sodass sie übereinander fallen, wenn es gut läuft:\n\n- die dicke blaue Linie ist, was für Null am Zähler **nötig** ist: was die Batterien zusammen hätten tun müssen, um das Netz auf 0 zu bringen (geliefert − Netz);\n- die durchgezogene grüne Linie ist, was die Batterien zusammen **geliefert** haben, im selben Maß wie der Auftrag: ihre gemessene Leistung zusammengezählt, geteilt durch den gelernten Folgefaktor. Auf der Seite der Batterie ist das beim Entladen etwa 15 % mehr, weil der Wechselrichter Verlust hat; dieser Verlust ist keine Lücke;\n- die gepunktete grüne Linie ist der **Auftrag an die Batterien** zusammen.\n\nDie Lücke zwischen Blau und durchgezogenem Grün geht über den Zähler. Die Lücke zwischen der gepunkteten und der durchgezogenen grünen Linie ist, was die Batterien nicht konnten oder noch nicht taten. Der Wert des **Netzes** selbst steht in der Legende (+ Bezug, − Einspeisung).\n\nMit den Häkchen schaltest du auch die drei Teile des Auftrags ein (standardmäßig aus). Zusammen ergeben sie genau den Auftrag:\n\n- **Sprung**: bei einer großen Änderung springt Pro sofort auf das, was das Netz braucht;\n- **Feinregelung**: die kleinen Schritte danach (und was die Grenzen der Batterien abziehen);\n- **langsame Nachregelung**: was hängen bleibt, summiert sich langsam, bis das Netz wieder bei 0 ist.\n\nEs gibt keine zusätzliche Glättung, aber jeder Punkt ist der Mittelwert über seine eigene Zeit: bei 5 Minuten 10 Sekunden pro Punkt, bei 30 Minuten 30 Sekunden pro Punkt. Eine kurze Spitze zählt nach ihrer Dauer.\n\nNur die Linie 0 W steht fest; die Skala folgt den Linien. Wo Null am Zähler kein Ziel ist (bewusster Bezug oder keine Regelung), sind die Linien unterbrochen. Unter der Grafik steht pro Linie der Wert von jetzt; mit dem Häkchen schaltest du eine Linie ein oder aus; die Wahl bleibt, solange die Seite offen ist. Standardmäßig siehst du 5 Minuten, mit dem Knopf 30 Minuten. Die Zeile darunter zählt immer über die letzten 30 Minuten.' });
  // 24-11-2026 (vierde vorm): the texts of the new Live chart
  Object.assign(TXT.nl, { lvRBat: 'thuisbatterij samen', lvRNet: 'net', lvNetNu: 'net nu', lvProDoet: 'Pro', lvRT: 'Regeltechniek', lvRAfwijking: 'afwijking (geleverd − opdracht)',
    lvModus: { laden_net: 'laden van het net', nom: 'Nul op de Meter', terugleveren: 'terugleveren', vasthouden: 'vasthouden', leeg: 'batterijen leeg', vol: 'batterijen vol', auto_laadt: 'auto laadt', ontladen: 'ontladen', laden_zon: 'laden met zon', rust: 'rust' },
    lvMeeGeen: 'batterijen in rust', lvMeeGeenK: 'rust', lvMeeBeideK: 'beide', lvMeeAlleK: 'alle', lvMeeBeide: 'beide batterijen', lvMeeAlle: 'alle batterijen', lvMeeAlleen: 'alleen', lvMeeEn: 'en', lvPiKnop: 'regelaar', lvPiFijn: 'fijnregeling', lvPiLangzaam: 'langzame bijsturing',
    lvHRegelNom: 'Laatste 30 min, tijdens Nul op de Meter: {p} % binnen ±50 W · gemiddeld {g} · {n}', lvHRegelNomGeen: 'Laatste 30 min: Pro deed geen Nul op de Meter, of er is nog geen meting.',
    lvSomTxt: 'net: + afname, − teruglevering · thuisbatterij: + laden, − ontladen (gemeten)',
    lvRTNoot: 'Alle lijnen in de maat van de opdracht: + laden, − ontladen. Sprong, fijnregeling en langzame bijsturing tellen samen op tot de opdracht en zijn onderbroken waar de regeling niet loopt. Per batterij staan de lijnen standaard uit.',
    iLiveHist: 'Bovenaan staat het **net nu** in één groot getal: afname (je haalt stroom van het net) of teruglevering.\n\nDe grafiek heeft twee lijnen:\n\n- de dikke blauwe lijn is het **net** (+ afname, − teruglevering);\n- de groene lijn is de **thuisbatterij**: alle batterijen samen, gemeten (+ laden, − ontladen).\n\nGaat Nul op de Meter goed, dan ligt de blauwe lijn op de nullijn. De lijnen lopen altijd door. De schaal staat vast en is gelijk boven en onder de nullijn: 1.500 W, en alleen groter in stappen van 500 W als een lijn erbuiten komt.\n\nOnder de grafiek, op dezelfde tijd, staat de strook **Pro**: wat Pro doet (**Nul op de Meter**, **laden van het net**, **terugleveren**, **vasthouden** als Pro de lading bewust bewaart, **batterijen leeg**, **batterijen vol**, **auto laadt**, en verder **ontladen**, **laden met zon** of **rust**) en welke batterijen echt meedoen, bijvoorbeeld "Nul op de Meter · alleen batterij 1" of "beide batterijen". Dat komt uit het gemeten vermogen van elke batterij, niet uit de opdracht; "batterijen in rust" betekent dat geen batterij laadt of ontlaadt. Wijs je met de muis een moment aan, dan zie je per batterij de stand, wat er gevraagd en wat er geleverd is.\n\nOnder de lijnen staat de waarde van nu met wat die betekent. Er is geen extra afvlakking: elk punt is het gemiddelde over zijn eigen tijd, bij 5 minuten 10 seconden per punt, bij 30 minuten 30 seconden per punt. Standaard zie je 5 minuten, met de knop 30 minuten. De regel eronder telt altijd over de laatste 30 minuten, en alleen de momenten waarop Pro Nul op de Meter doet (niet met lege batterijen).\n\nMet de knop **regelaar** zet je twee dunne, lichtere lijnen erbij (standaard uit): de **fijnregeling** (het snelle deel van de regelaar) en de **langzame bijsturing** (het deel dat langzaam optelt). Waar de regelaar niet draait, staan ze op 0 W.' });
  Object.assign(TXT.en, { lvRBat: 'home battery together', lvRNet: 'grid', lvNetNu: 'grid now', lvProDoet: 'Pro', lvRT: 'Control details', lvRAfwijking: 'deviation (delivered − ask)',
    lvModus: { laden_net: 'charging from the grid', nom: 'Zero Grid', terugleveren: 'feeding in', vasthouden: 'holding', leeg: 'batteries empty', vol: 'batteries full', auto_laadt: 'car charging', ontladen: 'discharge', laden_zon: 'charge with solar', rust: 'rest' },
    lvMeeGeen: 'batteries at rest', lvMeeGeenK: 'rest', lvMeeBeideK: 'both', lvMeeAlleK: 'all', lvMeeBeide: 'both batteries', lvMeeAlle: 'all batteries', lvMeeAlleen: 'only', lvMeeEn: 'and', lvPiKnop: 'regulator', lvPiFijn: 'fine trimming', lvPiLangzaam: 'slow correction',
    lvHRegelNom: 'Last 30 min, during Zero Grid: {p} % within ±50 W · mean {g} · {n}', lvHRegelNomGeen: 'Last 30 min: Pro did no Zero Grid, or there is no measurement yet.',
    lvSomTxt: 'grid: + import, − feed-in · home battery: + charge, − discharge (measured)',
    lvRTNoot: 'All lines in the terms of the ask: + charge, − discharge. Jump, fine trimming and slow correction add up to the ask and break where the regulator does not run. The lines per battery are off by default.',
    iLiveHist: 'On top the **grid now** in one big number: import (you take power from the grid) or feed-in.\n\nThe chart has two lines:\n\n- the thick blue line is the **grid** (+ import, − feed-in);\n- the green line is the **home battery**: all batteries together, measured (+ charge, − discharge).\n\nWhen Zero Grid goes well, the blue line lies on the zero line. The lines always run on. The scale is fixed and the same above and below the zero line: 1,500 W, and only larger in steps of 500 W when a line goes beyond it.\n\nUnder the chart, on the same time axis, is the strip **Pro**: the scenario in plain words (**Zero Grid**, **charging from the grid**, **feeding in**, **holding** when Pro keeps the charge on purpose, **batteries empty**, **batteries full**, **car charging**, and otherwise **discharge**, **charge with solar** or **rest**) and which batteries really take part, for example "Zero Grid · only battery 1" or "both batteries". That comes from the measured power of each battery, not from the ask; "batteries at rest" means no battery charges or discharges. Point at a moment with the mouse to see per battery its stand, what was asked and what was delivered.\n\nUnder the lines is the value now with what it means. There is no extra smoothing: every point is the mean over its own time, 10 seconds per point for 5 minutes, 30 seconds per point for 30 minutes. By default you see 5 minutes, the button shows 30 minutes. The line below always counts over the last 30 minutes, and only the moments Pro does Zero Grid (not with empty batteries).\n\nThe button **regulator** adds two thin, lighter lines (off by default): the **fine trimming** (the fast part of the regulator) and the **slow correction** (the part that slowly adds up). Where the regulator does not run they are at 0 W.' });
  Object.assign(TXT.de, { lvRBat: 'Heimspeicher zusammen', lvRNet: 'Netz', lvNetNu: 'Netz jetzt', lvProDoet: 'Pro', lvRT: 'Regeltechnik', lvRAfwijking: 'Abweichung (geliefert − Auftrag)',
    lvModus: { laden_net: 'laden aus dem Netz', nom: 'Null am Zähler', terugleveren: 'einspeisen', vasthouden: 'halten', leeg: 'Batterien leer', vol: 'Batterien voll', auto_laadt: 'Auto lädt', ontladen: 'entladen', laden_zon: 'laden mit Sonne', rust: 'Ruhe' },
    lvMeeGeen: 'Batterien in Ruhe', lvMeeGeenK: 'Ruhe', lvMeeBeideK: 'beide', lvMeeAlleK: 'alle', lvMeeBeide: 'beide Batterien', lvMeeAlle: 'alle Batterien', lvMeeAlleen: 'nur', lvMeeEn: 'und', lvPiKnop: 'Regler', lvPiFijn: 'Feinregelung', lvPiLangzaam: 'langsame Nachführung',
    lvHRegelNom: 'Letzte 30 Min, während Null am Zähler: {p} % innerhalb ±50 W · Mittel {g} · {n}', lvHRegelNomGeen: 'Letzte 30 Min: Pro machte kein Null am Zähler, oder es gibt noch keine Messung.',
    lvSomTxt: 'Netz: + Bezug, − Einspeisung · Heimspeicher: + laden, − entladen (gemessen)',
    lvRTNoot: 'Alle Linien im Maß des Auftrags: + laden, − entladen. Sprung, Feinregelung und langsame Nachregelung ergeben zusammen den Auftrag und sind unterbrochen, wo die Regelung nicht läuft. Die Linien je Batterie sind standardmäßig aus.',
    iLiveHist: 'Oben steht das **Netz jetzt** als eine große Zahl: Bezug (du holst Strom aus dem Netz) oder Einspeisung.\n\nDie Grafik hat zwei Linien:\n\n- die dicke blaue Linie ist das **Netz** (+ Bezug, − Einspeisung);\n- die grüne Linie ist der **Heimspeicher**: alle Batterien zusammen, gemessen (+ laden, − entladen).\n\nLäuft Null am Zähler gut, liegt die blaue Linie auf der Nulllinie. Die Linien laufen immer durch. Die Skala ist fest und oben und unten gleich: 1.500 W, und nur größer in Schritten von 500 W, wenn eine Linie darüber hinausgeht.\n\nUnter der Grafik, auf derselben Zeitachse, steht der Streifen **Pro**: das Szenario in einfachen Worten (**Null am Zähler**, **laden aus dem Netz**, **einspeisen**, **halten** wenn Pro die Ladung bewusst bewahrt, **Batterien leer**, **Batterien voll**, **Auto lädt**, sonst **entladen**, **laden mit Sonne** oder **Ruhe**) und welche Batterien wirklich mitmachen, zum Beispiel "Null am Zähler · nur Batterie 1" oder "beide Batterien". Das kommt aus der gemessenen Leistung jeder Batterie, nicht aus dem Auftrag; "Batterien in Ruhe" heißt, dass keine Batterie lädt oder entlädt. Zeigst du mit der Maus auf einen Moment, siehst du je Batterie den Stand, was verlangt und was geliefert wurde.\n\nUnter den Linien steht der Wert von jetzt mit seiner Bedeutung. Es gibt keine zusätzliche Glättung: jeder Punkt ist der Mittelwert über seine eigene Zeit, bei 5 Minuten 10 Sekunden pro Punkt, bei 30 Minuten 30 Sekunden pro Punkt. Standardmäßig siehst du 5 Minuten, mit der Taste 30 Minuten. Die Zeile darunter zählt immer über die letzten 30 Minuten, und nur die Momente, in denen Pro Null am Zähler macht (nicht mit leeren Batterien).\n\nMit der Taste **Regler** kommen zwei dünne, hellere Linien dazu (standardmäßig aus): die **Feinregelung** (der schnelle Teil des Reglers) und die **langsame Nachführung** (der Teil, der sich langsam summiert). Wo der Regler nicht läuft, stehen sie auf 0 W.' });
  // DOEL-EINDE
  // ---- 17-11-2026: sources window (in the Sensors window): every source says where it comes from; reads the sensor Sources only
  var TX5 = {
    nl: { bnTitel: 'Bronnen: waar komt elke meting vandaan?', brSoort: { net: 'Net', zon: 'Zon', huis: 'Huis', laadpaal: 'Laadpaal / auto', laadsessie: 'Laadsessie (EV-Control Pro)', laadsessieLaadpaal: 'Laadsessie (laadpaal)', prijs: 'Prijs (Nord Pool)', zonvoorspelling: 'Zonvoorspelling' }, sbSensor: 'Sensor', sbBruikbaar: 'Bruikbaar', sbDoet: 'Pro laat hem nu doen', sbSlijtage: 'Slijtage', sbGebruik: 'In gebruik', sbSamen: 'samen', sbOffline: 'offline', brBat: 'Batterij', brHerk: { eigen: 'eigen meting', ems: 'via EMS', berekend: 'berekend' }, brTerugval: 'terugval eigen meting',
      brKw: { actueel: 'actueel', 'niet-actueel': 'niet actueel', ontbreekt: 'ontbreekt' }, brBron: 'Bron', brSens: 'Sensor', brHerkK: 'Herkomst', brKwK: 'Kwaliteit', brWaarde: 'Waarde', brGeen: 'Nog geen bronnen.', brSuiteJa: 'EMS-service herkend aan het contract', brSuiteNee: 'Geen EMS-service gevonden: Pro werkt op eigen metingen', brUnits: 'units', brContract: 'contract', brBeschikbaar: 'EMS beschikbaar', brCadans: 'elke', brSec: 's', brTraag: 'te traag voor Pro, eigen meting blijft', brUitval: 'geen bruikbare waarde, eigen meting', brGemeten: 'gemeten capaciteit',
      brNoot: 'Eigen meting: Pro leest de sensor die je koos. Via EMS: de gekozen sensor is een gedeelde EMS-unit; valt die uit, dan leest Pro je eigen meting (zie Terugval) en zegt dat. Berekend: het huis is geen meting maar netto + zon − batterij − laadpaal. De prijs komt van de prijsbron die Pro zelf vond of die je koos (Nord Pool staat bovenaan).' },
    en: { bnTitel: 'Sources: where does each measurement come from?', brSoort: { net: 'Grid', zon: 'Solar', huis: 'House', laadpaal: 'EV charger / car', laadsessie: 'Charging session (EV-Control Pro)', laadsessieLaadpaal: 'Charging session (charger)', prijs: 'Price (Nord Pool)', zonvoorspelling: 'Solar forecast' }, sbSensor: 'Sensor', sbBruikbaar: 'Usable', sbDoet: 'Pro would now let it do', sbSlijtage: 'Wear', sbGebruik: 'In use', sbSamen: 'together', sbOffline: 'offline', brBat: 'Battery', brHerk: { eigen: 'own measurement', ems: 'via EMS', berekend: 'calculated' }, brTerugval: 'fallback own measurement',
      brKw: { actueel: 'current', 'niet-actueel': 'not current', ontbreekt: 'missing' }, brBron: 'Source', brSens: 'Sensor', brHerkK: 'Origin', brKwK: 'Quality', brWaarde: 'Value', brGeen: 'No sources yet.', brSuiteJa: 'EMS service recognised from the contract', brSuiteNee: 'No EMS service found: Pro works on its own measurements', brUnits: 'units', brContract: 'contract', brBeschikbaar: 'EMS available', brCadans: 'every', brSec: 's', brTraag: 'too slow for Pro, own measurement stays', brUitval: 'no usable value, own measurement', brGemeten: 'measured capacity',
      brNoot: 'Own measurement: Pro reads the sensor you chose. Via EMS: the chosen sensor is a shared EMS unit; if it fails Pro reads your own measurement (see Fallback) and says so. Calculated: the house is not measured but grid + solar − battery − EV charger. The price comes from the price source Pro found by itself or that you chose (Nord Pool is on top).' },
    de: { bnTitel: 'Quellen: woher kommt jede Messung?', brSoort: { net: 'Netz', zon: 'Solar', huis: 'Haus', laadpaal: 'Ladestation / Auto', laadsessie: 'Ladevorgang (EV-Control Pro)', laadsessieLaadpaal: 'Ladevorgang (Ladestation)', prijs: 'Preis (Nord Pool)', zonvoorspelling: 'Solarprognose' }, sbSensor: 'Sensor', sbBruikbaar: 'Nutzbar', sbDoet: 'Pro lässt ihn jetzt tun', sbSlijtage: 'Verschleiß', sbGebruik: 'In Gebrauch', sbSamen: 'zusammen', sbOffline: 'offline', brBat: 'Batterie', brHerk: { eigen: 'eigene Messung', ems: 'über EMS', berekend: 'berechnet' }, brTerugval: 'Rückfall eigene Messung',
      brKw: { actueel: 'aktuell', 'niet-actueel': 'nicht aktuell', ontbreekt: 'fehlt' }, brBron: 'Quelle', brSens: 'Sensor', brHerkK: 'Herkunft', brKwK: 'Qualität', brWaarde: 'Wert', brGeen: 'Noch keine Quellen.', brSuiteJa: 'EMS-Dienst am Vertrag erkannt', brSuiteNee: 'Kein EMS-Dienst gefunden: Pro arbeitet mit eigenen Messungen', brUnits: 'Einheiten', brContract: 'Vertrag', brBeschikbaar: 'EMS verfügbar', brCadans: 'alle', brSec: 's', brTraag: 'zu langsam für Pro, eigene Messung bleibt', brUitval: 'kein brauchbarer Wert, eigene Messung', brGemeten: 'gemessene Kapazität',
      brNoot: 'Eigene Messung: Pro liest den Sensor, den du gewählt hast. Über EMS: der gewählte Sensor ist eine gemeinsame EMS-Einheit; fällt sie aus, liest Pro deine eigene Messung (siehe Rückfall) und sagt das. Berechnet: das Haus wird nicht gemessen, sondern Netz + Solar − Batterie − Ladestation. Der Preis kommt aus der Preisquelle, die Pro selbst fand oder die du gewählt hast (Nord Pool steht oben).' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX5[l]); });
  class BatterijplanProBronnen extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 4; }
    set hass(h) {
      this._h = h; var s = (h.states || {})['sensor.hesc_v4t_bronnen'], sig = (s ? s.last_updated + '|' + s.state : '-') + taalVan(h, this._c) + (h.themes && h.themes.darkMode);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var h = this._h, c0 = this._c, t = TXT[taalVan(h, this._c)], s = (h.states || {})['sensor.hesc_v4t_bronnen'], rows = s && s.attributes && Array.isArray(s.attributes.bronnen) ? s.attributes.bronnen : [];
      var su = (s && s.attributes && s.attributes.suite) || {}, suTx = su.aanwezig ? t.brSuiteJa + ' (' + su.eenheden + ' ' + t.brUnits + ', ' + t.brContract + ' ' + (su.contract_versies || []).join(', ') + ')' : t.brSuiteNee;
      var kl = { actueel: '#1dab52', 'niet-actueel': '#f59e0b', ontbreekt: '#ef4444' };
      var naam = function (x) { var m = /^batterij_(.+)$/.exec(x.soort); return m ? t.brBat + ' ' + m[1].toUpperCase() : ((x.soort === 'laadsessie' && !(x.herkomst === 'ems' || x.ems_beschikbaar) ? t.brSoort.laadsessieLaadpaal : t.brSoort[x.soort]) || x.soort); };  // 21-11-2026: the app that publishes the charging session is only named when that session is there
      var body = rows.map(function (x) {
        var herk = x.soort === 'voorrang' ? emsBron(h, c0, x.voorrang_bron).replace(/^ \(|\)$/g, '') : (t.brHerk[x.herkomst] || x.herkomst) + (x.terugval ? ' (' + t.brTerugval + ')' : ''), w = x.waarde === null || x.waarde === undefined ? '' : Number(x.waarde).toLocaleString(t.loc) + ' W';
        return '<tr><td>' + esc(naam(x)) + '</td><td class="s">' + esc(x.entiteit || '') + (x.ems_beschikbaar ? '<br>' + esc(t.brBeschikbaar + ': ' + x.ems_beschikbaar.id + ' (' + t.brCadans + ' ' + x.ems_beschikbaar.cadans_seconden + ' ' + t.brSec + (x.ems_beschikbaar.reden === 'traag' ? ', ' + t.brTraag : x.ems_beschikbaar.reden === 'uitval' ? ', ' + t.brUitval : '') + ')') : '') + (x.gemeten_kwh !== undefined && x.gemeten_kwh !== null ? '<br>' + esc(t.brGemeten + ': ' + Number(x.gemeten_kwh).toLocaleString(t.loc, { maximumFractionDigits: 1 }) + ' kWh' + emsBron(h, c0, x.gemeten_bron)) : '') + (x.cycli_bron && x.cycli !== undefined && x.cycli !== null ? '<br>' + esc(emsCycli(h, c0) + ': ' + Number(x.cycli).toLocaleString(t.loc, { maximumFractionDigits: 1 }) + emsBron(h, c0, x.cycli_bron)) : '') + '</td><td><b>' + esc(herk) + '</b></td><td style="color:' + (kl[x.kwaliteit] || 'inherit') + '">' + esc(t.brKw[x.kwaliteit] || x.kwaliteit) + '</td><td class="n">' + esc(w) + '</td></tr>';
      }).join('');
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.tt{font-size:16px;font-weight:600;color:var(--primary-text-color);margin-bottom:6px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:4px;text-align:left;border-bottom:1px solid rgba(148,163,184,.15);vertical-align:top}th{font-weight:500;color:var(--secondary-text-color)}.s{font-size:11px;color:var(--secondary-text-color);word-break:break-all}.n{text-align:right;white-space:nowrap}.w{font-size:12px;color:var(--secondary-text-color);margin-top:8px}</style>' +
        '<ha-card><div class="tt">' + esc(t.bnTitel) + '</div><div class="w" style="margin:0 0 8px"><b>' + esc(suTx) + '</b></div>' + (rows.length ? '<table><tr><th>' + esc(t.brBron) + '</th><th>' + esc(t.brSens) + '</th><th>' + esc(t.brHerkK) + '</th><th>' + esc(t.brKwK) + '</th><th class="n">' + esc(t.brWaarde) + '</th></tr>' + body + '</table>' : '<div class="w">' + esc(t.brGeen) + '</div>') + '<div class="w">' + esc(t.brNoot) + '</div></ha-card>';
    }
  }
  // ---- 17-11-2026: the settings window (own code of Pro): rows with a slider / stepper, switch, chips or text; tabs; rows can be greyed out with a reason.
  // It changes only Pro's own setting entities (number / switch / select / text .hesc_v4t_*) and reads the sensors of Pro.
  var TX7 = {
    nl: { voorstel: 'voorstel', geenPrijs: 'Geen sensor met een prijslijst gevonden. Installeer Nord Pool (HACS), of typ hier de naam van je eigen prijssensor.', annuleren: 'Annuleren', bkGeen: 'Nog geen back-up', bkAantal: 'instellingen', bkGemaakt: '✓ Back-up gemaakt.', bkNog: 'Je hebt in dit venster nog geen back-up gemaakt.', bkMaak: 'Back-up maken', datumFout: 'Typ de datum als DD-MM-JJJJ, bijvoorbeeld 10-12-2026.', tikTypen: 'Tik om te typen', geenPrognose: 'Geen sensor met een zonvoorspelling gevonden. Installeer Solcast, of typ hier de naam van je eigen voorspellingssensor.', leegTik: 'leeg · tik om in te vullen', autoGev: 'automatisch gevonden', nietGevonden: 'niet gevonden', sensorNiet: 'sensor niet gevonden', nuT: 'nu', geenVermogen: 'Geen vermogenssensor gevonden. Typ de naam zelf.', geenAanUit: 'Geen aan/uit-sensor gevonden (binary_sensor of input_boolean). Typ de naam zelf, of laat leeg.', kiesHint: 'Kies je sensor; rechts staat wat hij nu meldt.', nietBeschikbaar: 'Niet beschikbaar', minder: 'minder', meer: 'meer', ok: 'OK' },
    en: { voorstel: 'proposal', geenPrijs: 'No sensor with a price list found. Install Nord Pool (HACS), or type the name of your own price sensor here.', annuleren: 'Cancel', bkGeen: 'No back-up yet', bkAantal: 'settings', bkGemaakt: '✓ Back-up made.', bkNog: 'You haven\'t made a back-up in this window yet.', bkMaak: 'Make back-up', datumFout: 'Type the date as DD/MM/YYYY, for example 10/12/2026.', tikTypen: 'Tap to type', geenPrognose: 'No sensor with a solar forecast found. Install Solcast, or type the name of your own forecast sensor here.', leegTik: 'empty · tap to fill in', autoGev: 'found automatically', nietGevonden: 'not found', sensorNiet: 'sensor not found', nuT: 'now', geenVermogen: 'No power sensor found. Type the name yourself.', geenAanUit: 'No on/off sensor found (binary_sensor or input_boolean). Type the name yourself, or leave empty.', kiesHint: 'Choose your sensor; on the right is what it reports now.', nietBeschikbaar: 'Not available', minder: 'less', meer: 'more', ok: 'OK' },
    de: { voorstel: 'Vorschlag', geenPrijs: 'Kein Sensor mit Preisliste gefunden. Installiere Nord Pool (HACS) oder tippe hier den Namen deines eigenen Preissensors.', annuleren: 'Abbrechen', bkGeen: 'Noch keine Sicherung', bkAantal: 'Einstellungen', bkGemaakt: '✓ Sicherung erstellt.', bkNog: 'Du hast in diesem Fenster noch keine Sicherung erstellt.', bkMaak: 'Sicherung erstellen', datumFout: 'Tippe das Datum als TT.MM.JJJJ, zum Beispiel 10.12.2026.', tikTypen: 'Zum Tippen antippen', geenPrognose: 'Kein Sensor mit einer Solarprognose gefunden. Installiere Solcast oder tippe hier den Namen deines eigenen Prognose-Sensors.', leegTik: 'leer · antippen zum Ausfüllen', autoGev: 'automatisch gefunden', nietGevonden: 'nicht gefunden', sensorNiet: 'Sensor nicht gefunden', nuT: 'jetzt', geenVermogen: 'Kein Leistungssensor gefunden. Namen selbst eintippen.', geenAanUit: 'Kein Ein/Aus-Sensor gefunden (binary_sensor oder input_boolean). Namen selbst eintippen oder leer lassen.', kiesHint: 'Wähle deinen Sensor; rechts steht, was er jetzt meldet.', nietBeschikbaar: 'Nicht verfügbar', minder: 'weniger', meer: 'mehr', ok: 'OK' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX7[l]); });
  // VOORRANG-START (21-11-2026, ; demo board first): koppeling stap B. Who has priority now when the car charges, as the Hub says it (via EMS) or by Pro's own rule. Pro itself decides what the
  // batteries do; this only shows it. The data is the attribute voorrang of the sensor Uitvoering (only there while Pro is connected to the EMS: without it nothing of this shows).
  Object.assign(TXT.nl.redenen, { voorrang_geen: 'voorrang: geen, niet laden van het net' }); Object.assign(TXT.en.redenen, { voorrang_geen: 'priority: none, no charging from the grid' }); Object.assign(TXT.de.redenen, { voorrang_geen: 'Vorrang: keiner, kein Laden aus dem Netz' });
  Object.assign(TXT.nl, { rVoorrang: 'Voorrang', vrNamen: { auto: 'auto', thuisbatterij: 'thuisbatterij', beide: 'auto en thuisbatterij', geen: 'geen' }, vrEigen: 'eigen regel', vrEms: 'via EMS', vrEigenAuto: 'auto laadt: batterijen op stand-by', brVoorrang: 'Voorrang auto / thuisbatterij',
    i_voorrang: 'Als de auto laadt en de thuisbatterij ook wil laden, beslist de koördinatie-app **wie voorgaat**. Staat dat op *thuisbatterij* (of beide), dan laden de batterijen volgens het plan, ook als de auto laadt. Bij *auto* staan de batterijen op stand-by, bij *geen* volgt Pro het plan maar laadt niet van het net. Pro stuurt de batterijen altijd zelf. Is er geen bruikbaar antwoord, dan geldt de **eigen regel**: de auto laadt, dus stand-by.' });
  Object.assign(TXT.en, { rVoorrang: 'Priority', vrNamen: { auto: 'car', thuisbatterij: 'home battery', beide: 'car and home battery', geen: 'none' }, vrEigen: 'own rule', vrEms: 'via EMS', vrEigenAuto: 'car charges: batteries on standby', brVoorrang: 'Priority car / home battery',
    i_voorrang: 'When the car charges and the home battery also wants to charge, the coordination app decides **who goes first**. With *home battery* (or both) the batteries charge by the plan, also while the car charges. With *car* the batteries are on standby, with *none* Pro follows the plan but does not charge from the grid. Pro always controls the batteries itself. Without a usable answer the **own rule** applies: the car charges, so standby.' });
  Object.assign(TXT.de, { rVoorrang: 'Vorrang', vrNamen: { auto: 'Auto', thuisbatterij: 'Heimbatterie', beide: 'Auto und Heimbatterie', geen: 'keiner' }, vrEigen: 'eigene Regel', vrEms: 'über EMS', vrEigenAuto: 'Auto lädt: Batterien im Standby', brVoorrang: 'Vorrang Auto / Heimbatterie',
    i_voorrang: 'Wenn das Auto lädt und die Heimbatterie auch laden will, entscheidet die Koordinations-App, **wer zuerst dran ist**. Bei *Heimbatterie* (oder beiden) laden die Batterien nach Plan, auch während das Auto lädt. Bei *Auto* stehen die Batterien im Standby, bei *keiner* folgt Pro dem Plan, lädt aber nicht aus dem Netz. Pro steuert die Batterien immer selbst. Ohne brauchbare Antwort gilt die **eigene Regel**: das Auto lädt, also Standby.' });
  ['nl', 'en', 'de'].forEach(function (l) { TXT[l].brSoort.voorrang = TXT[l].brVoorrang; });
  var vrTekst = function (t, v) {
    if (!v) return '';
    var eigen = v.regel === 'eigen';
    return '<b>' + esc(eigen ? t.vrEigen : ((t.vrNamen || {})[v.regel] || v.regel) + ' (' + t.vrEms + ')') + '</b>' + (!eigen && v.reden ? ' · ' + esc(v.reden) : eigen && v.auto_laadt ? ' · ' + esc(t.vrEigenAuto) : '');
  };
  // VOORRANG-EINDE
  var OWN_SETTING = /^(number|switch|select|text|button)\.hesc_v4t_[a-z0-9_]+$/;  // the only entities this card may change
  // Huisstijl: the shared house-style card of every app. Option mag_wijzigen (a list of entity-id prefixes,
  // for example ["hesc_v4_", "hesc_contract_"]) says which settings this dashboard's card may change; without it only Pro's own (as before).
  // (29-11-2026) The card config can only NARROW the fixed list of the suite below, never widen it: whoever edits a dashboard cannot make the card change anything else.
  var SUITE_VOORVOEGSELS = ['hesc_v4_', 'hesc_contract_'];
  function magWijzigen(c, id) {
    var p = c && c.mag_wijzigen, m = /^(number|switch|select|text|button)\.([a-z0-9_]+)$/.exec(String((window.hescDefaultId && window.hescDefaultId(id)) || id || ''));
    if (!Array.isArray(p)) return OWN_SETTING.test(String(id || ''));
    var begint = function (x) { return typeof x === 'string' && x && m[2].indexOf(x) === 0; };
    return !!m && SUITE_VOORVOEGSELS.some(begint) && p.some(begint);
  }
  // (29-11-2026) The short name of a battery in a drawing: the first word of its name ("Batterij links" -> "Batterij"); when two batteries would then get the same word ("Batterij 1", "Batterij 2"), the whole name.
  function korteNamen(lijst) {
    var vol = lijst.map(function (e) { return String((e && (e.naam || e.id)) || ''); }), eerste = vol.map(function (n) { return n.split(' ')[0]; });
    return eerste.some(function (n, i) { return eerste.indexOf(n) !== i; }) ? vol : eerste;
  }
  // Rows with ws_bron ({type, key, uit: [entity, attribute]}) choose a source of an app that keeps its sources as attributes and sets them
  // through its own websocket command (EV-Control Pro: hesc_v4/setup/source). The row's entity is a stand-in: its state is the attribute, a change
  // goes to the command. Without such rows nothing changes.
  // (29-11-2026) Only this one command exists for it; a row that names another command is an ordinary row (and falls under mag_wijzigen).
  var BRON_OPDRACHT = 'hesc_v4/setup/source';
  function bronRijen(c) {
    var out = [], add = function (rows) { (rows || []).forEach(function (r) { if (r && r.ws_bron && r.ws_bron.type === BRON_OPDRACHT && /^[a-z0-9_]+$/.test(String(r.ws_bron.key || '')) && r.entity) out.push(r); }); };
    add((c || {}).rows); ((c || {}).tabs || []).forEach(function (tb) { add(tb.rows); (tb.items || []).forEach(function (it) { add(it.rows); }); });
    return out;
  }
  function bronStaten(c, h) {
    var rijen = bronRijen(c); if (!h || !rijen.length) return h;
    var st = Object.assign({}, h.states);
    rijen.forEach(function (r) { var u = r.ws_bron.uit || [], s = h.states[u[0]], v = s && s.attributes ? s.attributes[u[1]] : null;
      st[r.entity] = { entity_id: r.entity, state: v == null ? '' : String(v), attributes: { friendly_name: r.name || r.entity }, last_updated: (s || {}).last_updated, last_changed: (s || {}).last_changed }; });
    var h2 = Object.create(h); h2.states = st; return h2;
  }
  // A date is typed and shown the European way (NL 10-12-2026, DE 10.12.2026, EN 10/12/2026); inside it stays YYYY-MM-DD, as the setting has always been.
  function datumFmt(lg) { return lg === 'de' ? { sep: '.', ex: 'TT.MM.JJJJ' } : lg === 'en' ? { sep: '/', ex: 'DD/MM/YYYY' } : { sep: '-', ex: 'DD-MM-JJJJ' }; }
  function isoNaarEu(iso, lg) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? m[3] + datumFmt(lg).sep + m[2] + datumFmt(lg).sep + m[1] : String(iso || ''); }
  function euNaarIso(txt) {  // '' stays '' (unknown); anything that is not a real date gives null
    var s = String(txt || '').trim(), m, d, mo, y, dt;
    if (!s) return '';
    m = /^(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{4})$/.exec(s);
    if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; } else { m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null; y = +m[1]; mo = +m[2]; d = +m[3]; }
    dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  // (22-11-2026) amounts per kWh (unit EUR/kWh) are shown in ct/kWh with two decimals (11,16 ct/kWh, 2,00 ct/kWh): the value of the setting stays in EUR with its full precision (0,11161 stays 0,11161
  // until it is changed), the plus and minus steps are 0,01 ct (0,0001 EUR), and a typed number is in ct/kWh. One way for every amount in the settings.
  function ctAttr(a) { return !!a && a.unit_of_measurement === 'EUR/kWh'; }
  function eurAttr(a) { return !!a && a.unit_of_measurement === 'EUR'; }  // an amount in euro (a monthly fee): two decimals, steps of 0,01
  function ctTxt(t, v) { return (Number(v) * 100).toLocaleString(t.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  class BatterijplanProVelden extends HTMLElement {
    setConfig(c) { var cj = JSON.stringify(c || {}), zelfde = this._cj === cj; this._cj = cj; this._c = Object.assign({ taal: '' }, c || {}); if (!zelfde) { this._tab = 0; this._edit = null; this._busy = null; } this._sig = null; /* the same config again (the dashboard applies it again): the open tab stays */ if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); if (this._h) this._render(); }
    getCardSize() { return 2 + this._rows().length; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    _t() { return TXT[taalVan(this._h, this._c)]; }
    _rows(all) { var c = this._c || {}; if (!c.tabs) return c.rows || []; return all ? c.tabs.reduce(function (a, tb) { return a.concat(tb.rows || []); }, []) : ((c.tabs[this._tab] || {}).rows || []); }
    _grijs(r) {
      if (!r || !Array.isArray(r.beschikbaar) || !this._h) return '';
      var H = this._h.states, ok = r.beschikbaar.some(function (g) { return (Array.isArray(g) ? g : [g]).every(function (c) { var s = H[c.entity]; return !!s && (c.state || []).indexOf(s.state) >= 0; }); });
      return ok ? '' : (r.reden || this._t().nietBeschikbaar);
    }
    set hass(h) {
      h = bronStaten(this._c, h);  // huisstijl: rows that choose an app's source (ws_bron)
      this._h = h; var self = this;
      if (this._bpEl) { this._bpEl.hass = h; if (this._bpGeldt) this._bpGeldt(); }  // an open battery pop-up follows the states
      var sig = this._rows(true).map(function (r) { var s = r.entity && h.states[r.entity]; var x = s && /^[a-z_]+\.[a-z0-9_]+$/.test(s.state) && h.states[s.state]; return s ? s.state + (x ? x.state : '') + self._grijs(r) : '-'; }).join('|') + taalVan(h, this._c) + this._tab + (h.themes && h.themes.darkMode) + this._rows(true).filter(function (r) { return r.type === 'batterijen'; }).map(function (r) { return ['sensor.hesc_v4t_live', 'sensor.hesc_v4t_bronnen', r.totaal].concat(r.units.map(function (u) { return u.bruikbaar; }).concat(r.units.map(function (u) { return u.rows[u.rows.length - 1].entity; }))).map(function (k) { var x = h.states[k]; return x ? x.state + '|' + x.last_updated + (k === 'sensor.hesc_v4t_live' ? (((x.attributes || {}).eenheden || []).map(function (e) { return [e.capaciteit_kwh, e.max_laden_w, e.max_ontladen_w, e.soc_min, e.soc_max, e.bevestigd].join(','); })).join(';') : '') : '-'; }).join('#'); }).join('');
      if (sig === this._sig || this._busy || this._edit !== null) return;
      this._sig = sig; this._render();
    }
    _set(domain, service, data) {  // the one place of this card that changes something: only Pro's own setting entities
      var bron = bronRijen(this._c).filter(function (r) { return r.entity === data.entity_id; })[0];
      if (bron) { this._h.callWS({ type: BRON_OPDRACHT, key: String(bron.ws_bron.key), entity_id: String(data.value || '') }); return; }  // huisstijl: an app's source
      if (!magWijzigen(this._c, data.entity_id) || data.entity_id.split('.')[0] !== domain) return;
      this._h.callService(domain, service, data);
    }
    _numA(v, a, step) { return ctAttr(a) ? ctTxt(this._t(), v) : eurAttr(a) ? Number(v).toLocaleString(this._t().loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : this._num(v, step); }
    _num(v, step) { var d = String(step).indexOf('.') >= 0 ? String(step).split('.')[1].length : 0; return Number(v).toLocaleString(this._t().loc, { minimumFractionDigits: d, maximumFractionDigits: d }); }
    _bkInfo(r, i) {  // when the latest back-up was made and how many settings it holds
      var t = this._t(), s = ((this._h || {}).states || {})[r.entity], a = (s && s.attributes) || {}, d = s && s.state && s.state !== 'unknown' && s.state !== 'unavailable' ? new Date(s.state) : null, ok = d && isFinite(d.getTime());
      var p2 = function (n) { return ('0' + n).slice(-2); }, sep = t.loc === 'de-DE' ? '.' : t.loc === 'en-GB' ? '/' : '-';  // day-month and the time, written the same way in every browser
      var tx = ok ? p2(d.getDate()) + sep + p2(d.getMonth() + 1) + (sep === '.' ? '.' : '') + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + (a.aantal ? ' · ' + a.aantal + ' ' + t.bkAantal : '') : t.bkGeen;
      return '<div class="f">' + this._naam(r, i) + '<span class="val">' + esc(tx) + '</span></div>';
    }
    _askBox(b) {  // the confirmation box of a risky button: warning, the values, a back-up from inside the box, a switch "I know", then Yes (only after the switch) or Cancel
      var t = this._t();
      return '<div class="ask"><b>' + esc(b.warn || '') + '</b>' + (b.note ? '<p>' + esc(b.note) + '</p>' : '') +
        (b.backup ? '<p>' + esc(this._bk ? t.bkGemaakt : t.bkNog) + '</p><div><button class="btn" data-bk="1">' + esc(t.bkMaak) + '</button></div>' : '') +
        '<div class="f"><div class="nm">' + esc(b.sure || '') + '</div><button class="tg rood' + (this._sure ? ' on' : '') + '" role="switch" aria-checked="' + !!this._sure + '" data-sure="1"></button></div>' +
        '<div class="askknop"><button class="btn nee" data-ask="no">' + esc(t.annuleren) + '</button><button class="btn yes" data-ask="yes"' + (this._sure ? '' : ' disabled') + '>' + esc(b.yes || '') + '</button></div></div>';
    }
    _naam(r, i) { return '<div class="nm"><div>' + esc(r.name || r.entity || '') + (r.info ? ' ' + infoIc('data-ri="' + i + '"', this._t().hoeLees) : '') + (r.hint ? '<small>' + esc(r.hint) + '</small>' : '') + '</div></div>'; }
    // ---- sources: where does a measurement come from (own measurement, via EMS, calculated), read from the sensor Sources
    _bronnen() { var s = ((this._h || {}).states || {})['sensor.hesc_v4t_bronnen'], a = (s && s.attributes) || {}; return { rows: Array.isArray(a.bronnen) ? a.bronnen : [], suite: a.suite || {} }; }
    _bronPil(soort) {
      var t = this._t(), x = this._bronnen().rows.filter(function (q) { return q.soort === soort; })[0];
      if (!x) return '';
      var slecht = x.kwaliteit && x.kwaliteit !== 'actueel', herk = (t.brHerk[x.herkomst] || x.herkomst) + (x.terugval ? ' (' + t.brTerugval + ')' : '') + (slecht ? ' · ' + (t.brKw[x.kwaliteit] || x.kwaliteit) : '');
      var em = x.ems_beschikbaar ? '<small class="bs">' + esc(t.brBeschikbaar + ': ' + x.ems_beschikbaar.id + ' (' + t.brCadans + ' ' + x.ems_beschikbaar.cadans_seconden + ' ' + t.brSec + (x.ems_beschikbaar.reden === 'traag' ? ', ' + t.brTraag : x.ems_beschikbaar.reden === 'uitval' ? ', ' + t.brUitval : '') + ')') + '</small>' : '';
      return '<span class="bp' + (slecht ? ' w' : '') + '" title="' + esc(t.brHerkK) + '">' + esc(herk) + '</span>' + em;
    }
    // ---- batteries in the Sensors window: ONE line per group of equal batteries (nine fit), what a battery reports and where it comes from in a pop-up
    _sensGroepen(r) {
      var H = (this._h || {}).states || {}, lv = (((H['sensor.hesc_v4t_live'] || {}).attributes) || {}).eenheden, eh = Array.isArray(lv) ? lv : [], bron = {};
      this._bronnen().rows.forEach(function (x) { bron[x.soort] = x; });
      var num = function (k) { var x = Number(k); return isFinite(x) && k !== null && k !== '' ? x : null; };
      var units = (r.units || []).map(function (u) {
        var e = eh.filter(function (x) { return String(x.id || '').toUpperCase() === u.key.toUpperCase(); })[0] || {}, b = bron['batterij_' + u.key.toLowerCase()] || {}, bk = H[u.bruikbaar];
        return { u: u, kwh: num(bk && bk.state) !== null ? num(bk.state) : num(e.bruikbaar_kwh), cap: num(e.capaciteit_kwh), herk: b.herkomst || '', terugval: !!b.terugval, kw: b.kwaliteit || '', ent: b.entiteit || '', gem: num(b.gemeten_kwh), gemBron: b.gemeten_bron || '' };
      });
      var groups = [];
      units.forEach(function (x) {
        var sig = [x.cap === null ? '-' : x.cap.toFixed(2), x.herk, x.terugval, x.kw].join('|'), g = groups.filter(function (q) { return q.sig === sig; })[0];
        if (g) g.items.push(x); else groups.push({ sig: sig, items: [x] });
      });
      return groups;
    }
    _sensBat(r) {
      var t = this._t(), lg = taalVan(this._h, this._c), L = function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; }, f = function (x, d) { return getal(t, x, d); };
      var groups = this._sensGroepen(r), tot = (this._h.states || {})[r.totaal];
      var lines = groups.map(function (g, gi) {
        var it = g.items, a = it[0], n = it.length, kwh = it.reduce(function (q, x) { return q + (x.kwh || 0); }, 0), namen = it.map(function (x) { return x.u.naam; }).join(', ');
        var titel = n > 1 ? n + ' × Marstek · ' + namen : a.u.naam, slecht = !a.herk || (a.kw && a.kw !== 'actueel');
        var stat = !a.herk ? t.sbOffline : (t.brHerk[a.herk] || a.herk) + (a.terugval ? ' (' + t.brTerugval + ')' : '') + (a.kw && a.kw !== 'actueel' ? ' · ' + (t.brKw[a.kw] || a.kw) : '');
        return '<div class="bat" role="button" tabindex="0" data-sbat="' + gi + '"><div class="bn"><b>' + esc(titel) + '</b><small>' + (n > 1 ? esc(t.sbSamen) + ' ' : '') + f(kwh, 1) + ' kWh ' + esc(t.sbBruikbaar.toLowerCase()) + '</small></div><span class="bs2" style="color:' + (slecht ? '#ff9800' : 'var(--secondary-text-color)') + '">' + esc(stat) + '</span><span class="bc">›</span></div>';
      }).join('');
      return '<div class="bats">' + lines + (tot && isFinite(Number(tot.state)) && groups.length > 1 ? '<div class="s" style="margin-top:6px">' + esc(L('Samen bruikbaar: ', 'Usable together: ', 'Zusammen nutzbar: ')) + f(Number(tot.state), 1) + ' kWh</div>' : '') + '</div>';
    }
    _sensPop(r, gi) {
      var t = this._t(), H = this._h.states || {}, g = this._sensGroepen(r)[gi]; if (!g) return;
      var lg = taalVan(this._h, this._c), L = function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; };
      var f = function (x, d) { return getal(t, x, d); }, st = function (id) { var x = H[id]; return x && x.state !== 'unknown' && x.state !== 'unavailable' ? x.state : '–'; };
      var txt = g.items.map(function (x) {
        var herk = !x.herk ? t.sbOffline : (t.brHerk[x.herk] || x.herk) + (x.terugval ? ' (' + t.brTerugval + ')' : '') + ' · ' + (t.brKw[x.kw || 'actueel'] || x.kw);
        // (22-11-2026) the numbers come from the attributes and are written the way the language does (4,41 kWh, 1,58 cycli), not as the text of the sensor with a decimal point
        var sl = (H[x.u.slijtage] || {}).attributes || {}, gr = (H[x.u.grenzen] || {}).attributes || {}, ga = gr.garantie || {}, gb = ga.gebruikt || {};
        var slTx = isFinite(Number(sl.cycli_30d)) && sl.cycli_30d !== null ? f(sl.cycli_30d, 2) + ' ' + L('cycli', 'cycles', 'Zyklen') + ' · ' + f(sl.uren_hoog_30d, 1) + ' ' + L('u hoog', 'h high', 'h hoch') + ' · ' + f(sl.uren_laag_30d, 1) + ' ' + L('u laag', 'h low', 'h niedrig') : st(x.u.slijtage);
        var grTx = isFinite(Number(gr.capaciteit_kwh)) && x.kwh !== null ? f(x.kwh, 2) + ' kWh ' + L('bruikbaar', 'usable', 'nutzbar') + ' (' + f(gr.capaciteit_kwh, 2) + ' kWh ' + L('nominaal', 'nominal', 'nominal') + ') · ' + f(gr.soc_min, 0) + '–' + f(gr.soc_max, 0) + ' % · ' + L('laden', 'charge', 'laden') + ' ' + f(gr.max_laden_w, 0) + ' W · ' + L('ontladen', 'discharge', 'entladen') + ' ' + f(gr.max_ontladen_w, 0) + ' W' : st(x.u.grenzen);
        var cyTx = isFinite(Number(gb.cycli)) && gb.cycli !== null ? '\n- ' + L('Cycli totaal', 'Cycles in total', 'Zyklen gesamt') + ': ' + f(gb.cycli, 1) + (ga.cycli ? ' ' + L('van', 'of', 'von') + ' ' + f(ga.cycli, 0) : '') + (gb.bron === 'ems' ? ' (' + t.vrEms + ')' : '') : '';
        return '**' + x.u.naam + '** · ' + herk + '\n\n- ' + t.sbSensor + ': ' + (x.ent || '–') + '\n- ' + t.sbBruikbaar + ': ' + (x.kwh === null ? '–' : f(x.kwh, 2) + ' kWh') + (x.cap !== null ? ' (' + f(x.cap, 2) + ' kWh)' : '') + (x.gem !== null ? '\n- ' + t.brGemeten + ': ' + f(x.gem, 2) + ' kWh' + (x.gemBron === 'ems' ? ' (' + t.vrEms + ')' : '') : '') +
          '\n- ' + t.sbDoet + ': ' + st(x.u.eenheid) + '\n- ' + t.sbSlijtage + ' (30 ' + L('dagen', 'days', 'Tage') + ') §SLI§: ' + slTx + cyTx + '\n- ' + t.sbGebruik + ': ' + grTx;
      }).join('\n\n');
      if (document.querySelector('[data-hv4t-sensop]')) return;  // a double click is handled once
      var sc = infoVenster(document.body, t, g.items.length > 1 ? g.items.length + ' × Marstek' : g.items[0].u.naam, txt);  // on the page, like the pop-up in Standard: the card redraws on every reading and would take the window away
      if (sc) {
        sc.setAttribute('data-hv4t-sensop', '1');
        sc.innerHTML = sc.innerHTML.replace(/§SLI§/g, infoIc('data-sli="1"', t.hoeLees));  // the (i) behind Slijtage (30 dagen): what the numbers are, in plain language
        sc.querySelectorAll('[data-sli]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); infoVenster(document.body, t, L('Slijtage (30 dagen)', 'Wear (30 days)', 'Verschleiß (30 Tage)'), t.iSlijtage); }); });
      }
    }

    _soort(r) { var k = r.pick_kind || String(r.entity || '').replace(/^text\.hesc_v4t_(sensor_)?/, '').replace(/^prijs_sensor$/, 'prijs'); return k === 'prognose' ? (/morgen|tomorrow/.test(r.entity) ? 'zon_morgen' : /vandaag|today/.test(r.entity) ? 'zon_vandaag' : 'zon_prognose') : k; }  // which question a sensor row asks (net, zon, ev, zon_vandaag, zon_morgen, prijs, or an own measurement)
    _kies(r, typed) {  // the sensor picker of the settings: the same candidates as the first start (kandidaten): only what fits, the most logical on top and marked as the proposal; typing narrows the list
      var t = this._t(), H = this._h.states, q = String(typed || '').toLowerCase().replace(/^sensor\.?/, '').trim(), cur = (H[r.entity] || {}).state, soort = this._soort(r);
      var kd = kandidaten(H, soort, cur, r.suggest), pas = function (x) { return !q || q.split(/\s+/).every(function (w) { return (x.id + ' ' + x.naam).toLowerCase().indexOf(w) >= 0; }); }, lijst = kd.lijst.filter(pas);
      if (!lijst.length && q) {  // nothing that fits matches what was typed: then look through all sensors for it (never the whole list without a word typed)
        lijst = Object.keys(H).filter(function (id) { return (soort === 'ev_aan' ? /^(binary_sensor|input_boolean)\./.test(id) : id.indexOf('sensor.') === 0) && id.indexOf('.hesc_v4t') < 0 && q.split(/\s+/).every(function (w) { return (id + ' ' + String((H[id].attributes || {}).friendly_name || '')).toLowerCase().indexOf(w) >= 0; }); }).slice(0, 8)
          .map(function (id) { var a = H[id].attributes || {}; return { id: id, naam: String(a.friendly_name || id), v: H[id].state + (a.unit_of_measurement ? ' ' + a.unit_of_measurement : '') }; });
      }
      if (!lijst.length) return '<div class="hulp">' + esc(soort === 'ev_aan' ? t.geenAanUit : soort === 'prijs' ? t.geenPrijs : soort.indexOf('zon_') === 0 && soort.indexOf('_eigen') < 0 ? t.geenPrognose : t.geenVermogen) + '</div>';
      return '<div class="hulp">' + esc(r.pick_hint || t.kiesHint) + '</div>' + lijst.map(function (x) { return '<button class="opt' + (x.id === kd.voorstel ? ' top' : '') + '" data-kid="' + esc(x.id) + '"><b>' + (x.id === kd.voorstel ? '✓ ' + esc(t.voorstel) + ': ' : '') + esc(x.naam) + '</b><small>' + esc(x.id) + '</small><span>' + esc(x.v) + '</span></button>'; }).join('');
    }
    // ---- batteries: ONE short line per battery (equal batteries as a group); the details (Expert) are in a pop-up behind the line. The line only shows; the pop-up changes
    // Pro's own setting entities (0 = automatic, from the battery itself).
    _groepen(r) {
      var H = (this._h || {}).states || {}, lv = (((H['sensor.hesc_v4t_live'] || {}).attributes) || {}).eenheden, eh = Array.isArray(lv) ? lv : [], br = (((H['sensor.hesc_v4t_bronnen'] || {}).attributes) || {}).bronnen, bron = {};
      (Array.isArray(br) ? br : []).forEach(function (x) { bron[x.soort] = x; });
      var units = (r.units || []).map(function (u) {
        var e = eh.filter(function (x) { return String(x.id || '').toUpperCase() === u.key.toUpperCase(); })[0] || {}, st = (H[u.rows[u.rows.length - 1].entity] || {}).state, bk = H[u.bruikbaar], b = bron['batterij_' + u.key.toLowerCase()];
        var num = function (k) { var x = Number(k); return isFinite(x) ? x : null; };
        return { u: u, kwh: num(bk && bk.state) !== null ? num(bk.state) : num(e.bruikbaar_kwh), laden: num(e.max_laden_w), ontl: num(e.max_ontladen_w), cap: num(e.capaciteit_kwh), min: num(e.soc_min), max: num(e.soc_max), stuurt: e.gevonden ? (st === 'on' && !!e.bevestigd) : st === 'on', gevonden: !!e.gevonden, bevestigd: !!e.bevestigd, apparaat: String(e.apparaat || ''), koppel: !b || b.kwaliteit !== 'ontbreekt', bekend: !!b };
      });
      var groups = [];
      units.forEach(function (x) {  // equal batteries (same capacity, powers and levels, same steering choice) form one group
        var sig = [x.cap === null ? '-' : x.cap.toFixed(2), x.laden, x.ontl, x.min, x.max, x.stuurt, x.koppel].join('|'), g = groups.filter(function (q) { return q.sig === sig; })[0];
        if (g) g.items.push(x); else groups.push({ sig: sig, items: [x] });
      });
      return groups;
    }
    _batterijen(r) {
      var t = this._t(), lg = taalVan(this._h, this._c), L = function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; }, f = function (x, d) { return getal(t, x, d); }, kw = function (w) { return w === null ? '–' : f(w / 1000, 1) + ' kW'; };
      var tot = (this._h.states || {})[r.totaal], groups = this._groepen(r);
      var lines = groups.map(function (g, gi) {
        var it = g.items, a = it[0], n = it.length, kwh = it.reduce(function (q, x) { return q + (x.kwh || 0); }, 0), namen = it.map(function (x) { return x.u.naam; }).join(', ');
        var titel = n > 1 ? n + ' × ' + L('Marstek', 'Marstek', 'Marstek') + ' · ' + namen : a.u.naam, ok = a.koppel && a.bekend, stat = !a.koppel ? L('offline', 'offline', 'offline') : (a.stuurt ? L('gekoppeld · stuurt mee', 'linked · steered', 'gekoppelt · gesteuert') : L('gekoppeld · stuurt niet mee', 'linked · not steered', 'gekoppelt · nicht gesteuert'));
        var sub = (n > 1 ? L('samen ', 'together ', 'zusammen ') : '') + f(kwh, 1) + ' kWh ' + L('bruikbaar', 'usable', 'nutzbar') + ' · ' + (n > 1 ? n + ' × ' : '') + kw(a.laden) + ' ' + L('laden', 'charge', 'laden') + ' / ' + kw(a.ontl) + ' ' + L('ontladen', 'discharge', 'entladen');
        return '<div class="bat" role="button" tabindex="0" data-bat="' + gi + '"><div class="bn"><b>' + esc(titel) + '</b><small>' + esc(sub) + '</small></div><span class="bs2" style="color:' + (ok ? '#66bb6a' : '#ff9800') + '">' + esc(stat) + '</span><span class="bc">›</span></div>';
      }).join('');
      return '<div class="bats">' + lines + (tot && isFinite(Number(tot.state)) && groups.length > 1 ? '<div class="s" style="margin-top:6px">' + esc(L('Samen bruikbaar: ', 'Usable together: ', 'Zusammen nutzbar: ')) + f(Number(tot.state), 1) + ' kWh</div>' : '') + '</div>';
    }
    // what the battery really delivers, learned by Pro from what was asked of it and what it did (per charge level and temperature): "average real power (cold 600 W)", or the maximum while there are too few measurements
    _werkTekst(gr, L) {
      var nm = function (v) { var n = Number(v); return v === null || v === undefined || !isFinite(n) ? null : String(Math.round(n)); };
      var tn = { koud: L('koud', 'cold', 'kalt'), fris: L('fris', 'cool', 'kühl'), normaal: L('normaal', 'normal', 'normal') };
      var deel = function (s, naam, gem) {
        if (!s || typeof s !== 'object') return '';
        var g = nm(s.gemiddeld_w), mx = nm(s.max_w);
        if (g === null) return naam.charAt(0).toUpperCase() + naam.slice(1) + ': ' + L('nog te weinig metingen, Pro rekent met het maximum', 'not enough measurements yet, Pro uses the maximum', 'noch zu wenige Messungen, Pro rechnet mit dem Maximum') + (mx === null ? '' : ' (' + mx + ' W)');
        var pt = s.per_temp || {}, af = ['koud', 'fris', 'normaal'].filter(function (k) { var v = Number(pt[k]); return isFinite(v) && Math.abs(v - Number(g)) >= 0.1 * Number(g); }).map(function (k) { return tn[k] + ' ' + nm(pt[k]) + ' W'; });
        return gem + ' ' + g + ' W' + (af.length ? ' (' + af.join(', ') + ')' : '');
      };
      var a = deel(gr.werkelijk_laden, L('werkelijk laadvermogen', 'real charge power', 'tatsächliche Ladeleistung'), L('Gemiddeld werkelijk laadvermogen', 'Average real charge power', 'Durchschnittliche tatsächliche Ladeleistung')),
        b = deel(gr.werkelijk_ontladen, L('werkelijk ontlaadvermogen', 'real discharge power', 'tatsächliche Entladeleistung'), L('Gemiddeld werkelijk ontlaadvermogen', 'Average real discharge power', 'Durchschnittliche tatsächliche Entladeleistung'));
      return [a, b].filter(function (x) { return x; }).join('. ') + (a || b ? '.' : '');
    }
    _batPop(r, gi) {
      var self = this, t = this._t(), lg = taalVan(this._h, this._c), L = function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; };
      if (this._bpEl) return;
      var groups = this._groepen(r), g = groups[gi]; if (!g) return;
      var sel = 0, sc = document.createElement('div'), pn = document.createElement('div');
      sc.setAttribute('style', 'position:fixed;inset:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px');
      pn.setAttribute('style', 'width:100%;max-width:640px;max-height:88vh;overflow:auto;border-radius:12px;background:var(--primary-background-color);box-shadow:0 8px 30px rgba(0,0,0,.5);padding:8px;display:flex;flex-direction:column;gap:8px;box-sizing:border-box');
      var kop = document.createElement('div'); kop.setAttribute('style', 'position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between');
      var mkb = function (tx) { var b = document.createElement('span'); b.textContent = tx; b.setAttribute('style', 'cursor:pointer;font-size:13px;color:var(--primary-color);padding:3px 12px;border:1px solid var(--divider-color);border-radius:999px'); return b; };
      var terug = mkb('‹ ' + t.terug), kruis = mkb('✕'), body = document.createElement('div'), velden = document.createElement('hesc-v4t-velden');
      var sluit = function () { document.removeEventListener('keydown', onKey); sc.remove(); self._bpEl = null; self._bpGeldt = null; }, onKey = function (e) { if (e.key === 'Escape') sluit(); };
      terug.addEventListener('click', sluit); kruis.addEventListener('click', sluit); sc.addEventListener('click', function (e) { if (e.target === sc) sluit(); });
      kop.appendChild(terug); kop.appendChild(kruis); pn.appendChild(kop); pn.appendChild(body); pn.appendChild(velden); sc.appendChild(pn);
      var knop = function (tx, fn) { var b = document.createElement('button'); b.textContent = tx; b.setAttribute('style', 'font:inherit;font-size:13px;padding:7px 16px;border-radius:999px;border:1.5px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer'); b.addEventListener('click', fn); return b; };
      var teken = function () {
        var it = g.items, x = it[sel], titel = it.length > 1 ? it.length + ' × Marstek' : x.u.naam;
        body.innerHTML = '<div style="font-size:18px;font-weight:700;display:flex;align-items:center;gap:10px">' + eigenIc('thuisbatterij') + '<span style="flex:1">' + esc(titel) + '</span>' + infoIc('data-i="1"', t.hoeLees) + '</div>' +
          '<div style="font-size:12px;color:var(--secondary-text-color);margin:4px 0 8px">' + esc(L('Details (Expert). Staat een waarde op 0, dan gebruikt Pro de waarde van de batterij zelf: automatisch.', 'Details (Expert). A value of 0 means Pro uses the value of the battery itself: automatic.', 'Details (Experte). Ein Wert 0 heißt: Pro nutzt den Wert der Batterie selbst: automatisch.')) + '</div>' +
          (it.length > 1 ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px">' + it.map(function (q, k) { return '<span data-u="' + k + '" style="cursor:pointer;font-size:13px;padding:4px 14px;border-radius:999px;border:1px solid ' + (k === sel ? '#0e7490' : 'var(--divider-color)') + ';background:' + (k === sel ? '#0e7490' : 'transparent') + ';color:' + (k === sel ? '#fff' : 'var(--secondary-text-color)') + '">' + esc(q.u.naam) + '</span>'; }).join('') + '</div>' : '') + '<div data-geldt style="font-size:12px;margin:0 0 8px;padding:6px 10px;border-radius:8px;border:1px solid var(--divider-color)"></div><div data-werk style="font-size:12px;margin:0 0 8px;padding:6px 10px;border-radius:8px;border:1px solid var(--divider-color)"></div><div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>';
        // what really counts for this battery now (clamped: feeding in between its own lowest and highest level; the lowest level never below what the battery itself keeps)
        var vul = function () {
          var el = body.querySelector('[data-geldt]'); if (!el) return;
          var wk = body.querySelector('[data-werk]'), wt = self._werkTekst(((self._h.states || {})[x.u.grenzen] || {}).attributes || {}, L); if (wk) { wk.textContent = wt; wk.style.display = wt ? '' : 'none'; }
          var gr = ((self._h.states || {})[x.u.grenzen] || {}).attributes || {}, nm = function (v) { var n = Number(v); return v === null || v === undefined || !isFinite(n) ? '–' : String(Math.round(n * 10) / 10).replace('.', lg === 'en' ? '.' : ','); };
          var batt = gr.soc_min_batterij === null || gr.soc_min_batterij === undefined ? '' : L(' (de batterij houdt zelf ' + nm(gr.soc_min_batterij) + ' % aan, lager kan niet)', ' (the battery itself keeps ' + nm(gr.soc_min_batterij) + ' %, lower is not possible)', ' (die Batterie hält selbst ' + nm(gr.soc_min_batterij) + ' %, niedriger geht nicht)');
          el.textContent = L('Geldt nu: laagste lading ' + nm(gr.soc_min) + ' %' + batt + ', hoogste lading ' + nm(gr.soc_max) + ' %. Vermogen: laden ' + nm(gr.max_laden_w) + ' W' + (gr.grens_laden_w ? ' (de batterij zelf staat ' + nm(gr.grens_laden_w) + ' W toe)' : '') + ', ontladen ' + nm(gr.max_ontladen_w) + ' W' + (gr.grens_ontladen_w ? ' (de batterij zelf staat ' + nm(gr.grens_ontladen_w) + ' W toe)' : '') + '.', 'In use now: lowest level ' + nm(gr.soc_min) + ' %' + batt + ', highest level ' + nm(gr.soc_max) + ' %. Power: charge ' + nm(gr.max_laden_w) + ' W' + (gr.grens_laden_w ? ' (the battery itself allows ' + nm(gr.grens_laden_w) + ' W)' : '') + ', discharge ' + nm(gr.max_ontladen_w) + ' W' + (gr.grens_ontladen_w ? ' (the battery itself allows ' + nm(gr.grens_ontladen_w) + ' W)' : '') + '.', 'Gilt jetzt: niedrigster Ladestand ' + nm(gr.soc_min) + ' %' + batt + ', höchster Ladestand ' + nm(gr.soc_max) + ' %. Leistung: Laden ' + nm(gr.max_laden_w) + ' W' + (gr.grens_laden_w ? ' (die Batterie selbst erlaubt ' + nm(gr.grens_laden_w) + ' W)' : '') + ', Entladen ' + nm(gr.max_ontladen_w) + ' W' + (gr.grens_ontladen_w ? ' (die Batterie selbst erlaubt ' + nm(gr.grens_ontladen_w) + ' W)' : '') + '.');
        };
        self._bpGeldt = vul; vul();
        var ib = body.querySelector('[data-i]'); if (ib) ib.addEventListener('click', function () { infoVenster(body, t, t.hoeLees, L('In dit venster staan de gegevens van één batterij of van een groep gelijke batterijen. **Capaciteit**, **maximaal laden en ontladen** en de **laagste en hoogste lading** leest Pro zelf uit de batterij; vul alleen iets in als je dat wilt overschrijven. Met **Pro mag deze batterij sturen** bepaal je of Pro hem aanstuurt (alleen als de hoofdschakelaar op Sturen staat).\n\nBij een groep kies je bovenaan de batterij die je aanpast en kun je de waarden met **Toepassen op alle** naar de andere gelijke batterijen kopiëren.', 'This window holds the data of one battery or of a group of equal batteries. **Capacity**, **maximum charge and discharge** and the **lowest and highest level** Pro reads from the battery itself; only fill something in to override it. With **Pro may steer this battery** you decide whether Pro controls it (only when the main switch is on Steer).\n\nFor a group you choose the battery you change at the top and can copy the values to the other equal batteries with **Apply to all**.', 'Dieses Fenster zeigt die Daten einer Batterie oder einer Gruppe gleicher Batterien. **Kapazität**, **maximales Laden und Entladen** und **niedrigsten und höchsten Ladestand** liest Pro aus der Batterie selbst; trage nur etwas ein, um es zu überschreiben. Mit **Pro darf diese Batterie steuern** legst du fest, ob Pro sie ansteuert (nur wenn der Hauptschalter auf Steuern steht).\n\nBei einer Gruppe wählst du oben die Batterie, die du änderst, und kannst die Werte mit **Auf alle anwenden** auf die anderen gleichen Batterien kopieren.')); });
        body.querySelectorAll('[data-u]').forEach(function (el) { el.addEventListener('click', function () { sel = Number(el.getAttribute('data-u')); teken(); }); });
        var acts = body.querySelector('.acts');
        acts.appendChild(knop(L('Alles terug naar automatisch', 'Everything back to automatic', 'Alles zurück auf automatisch'), function () { x.u.rows.forEach(function (rw) { if (rw.entity.indexOf('number.') === 0) self._set('number', 'set_value', { entity_id: rw.entity, value: /_standby_w$/.test(rw.entity) ? 25 : 0 }); }); }));  // standby use: back to its default of 25 W (0 would switch the filter off)
        if (it.length > 1) acts.appendChild(knop(L('Toepassen op alle ' + it.length, 'Apply to all ' + it.length, 'Auf alle ' + it.length + ' anwenden'), function () {
          var H = self._h.states; it.forEach(function (o, k) { if (k === sel) return; x.u.rows.forEach(function (rw, ri) { var von = H[rw.entity], naar = o.u.rows[ri]; if (!von || !naar) return;
            if (rw.entity.indexOf('number.') === 0) self._set('number', 'set_value', { entity_id: naar.entity, value: Number(von.state) }); else if (rw.entity.indexOf('switch.') === 0) self._set('switch', von.state === 'on' ? 'turn_on' : 'turn_off', { entity_id: naar.entity }); }); });
        }));
        var stuurRij = x.u.rows[x.u.rows.length - 1];
        velden.setConfig({ taal: lg, rows: x.u.rows.filter(function (rw) { return !(x.gevonden && rw === stuurRij); }).map(function (rw) { return rw === stuurRij ? Object.assign({}, rw, { name: L('Pro mag deze batterij sturen', 'Pro may steer this battery', 'Pro darf diese Batterie steuern') }) : rw; }) });
        velden.hass = self._h;
        var oud = pn.querySelector('[data-conf]'); if (oud) oud.remove();
        if (x.gevonden) {  // a battery Pro found itself: Pro steers it only after you confirmed it (for this very device); here you switch that on or off per battery
          var cf = document.createElement('div'); cf.setAttribute('data-conf', '1'); cf.setAttribute('style', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:1px solid var(--divider-color)');
          var lab = document.createElement('span'); lab.textContent = L('Pro mag deze batterij sturen', 'Pro may steer this battery', 'Pro darf diese Batterie steuern'); lab.setAttribute('style', 'flex:1;font-size:13px'); cf.appendChild(lab);
          var knopK = function (aan, tx) { var b2 = document.createElement('button'); b2.textContent = tx; b2.setAttribute('data-conf-' + (aan ? 'aan' : 'uit'), '1'); b2.addEventListener('click', function () {
            self._set('text', 'set_value', { entity_id: 'text.hesc_v4t_bevestigd_' + x.u.key.toLowerCase(), value: aan ? x.apparaat : '' }); if (aan) self._set('switch', 'turn_on', { entity_id: stuurRij.entity }); }); return b2; };
          var kAan = knopK(true, L('Ja', 'Yes', 'Ja')), kUit = knopK(false, L('Nee (Schaduw)', 'No (Shadow)', 'Nein (Schatten)'));
          var ver = function () { var a = (((self._h.states || {})['sensor.hesc_v4t_live'] || {}).attributes || {}).eenheden || [], e = (Array.isArray(a) ? a : []).filter(function (q) { return q.id === x.u.key; })[0] || {};
            [[kAan, !!e.bevestigd], [kUit, !e.bevestigd]].forEach(function (p) { p[0].setAttribute('style', 'font:inherit;font-size:13px;padding:5px 14px;border-radius:999px;cursor:pointer;border:1.5px solid #0e7490;background:' + (p[1] ? '#0e7490' : 'transparent') + ';color:' + (p[1] ? '#fff' : 'var(--primary-text-color)')); }); };
          cf.appendChild(kAan); cf.appendChild(kUit); pn.insertBefore(cf, velden); ver();
          self._bpGeldt = function () { vul(); ver(); };
        }
      };
      document.body.appendChild(sc); document.addEventListener('keydown', onKey); this._bpEl = velden; this._bpClose = sluit; teken();
    }
    _row(r, i) {
      var t = this._t(), reden = this._grijs(r);
      if (reden && r.type !== 'section') return '<div class="gr" inert aria-disabled="true">' + this._row(Object.assign({}, r, { beschikbaar: null }), i) + '<div class="grr">' + esc(reden) + '</div></div>';
      if (r.type === 'section') return '<div class="sec">' + esc(r.name || '') + '</div>';
      if (r.type === 'batterijen') return this._batterijen(r);
      if (r.type === 'batterijsensoren') return this._sensBat(r);
      if (r.type === 'knop' && r.stijl === 'stippel') return '<div class="stipblok"><button class="stip" data-knop="' + i + '">' + esc(r.knop || r.name || '') + '</button><div class="uitl">' + esc(r.uitleg || '') + '</div></div>';  // a dashed button with its explanation under it
      if (r.type === 'knop') return '<div class="f">' + this._naam(r, i) + '<button class="btn' + (r.gevaar ? ' gevaar' : '') + (this._ask === i ? ' dim' : '') + '" data-knop="' + i + '">' + esc(r.knop || r.name || '') + '</button></div>' + (this._ask === i && r.vraagbox ? this._askBox(r.vraagbox) : '');  // a button; it only sets Pro's own settings: with a question or a confirmation box first
      if (r.type === 'backupinfo') return this._bkInfo(r, i);
      if (!r.entity) return '';
      var H = this._h.states, s = H[r.entity], dom = r.entity.split('.')[0];
      if (!s) return '<div class="f na">' + this._naam(Object.assign({}, r, { hint: t.nietGevonden + ': ' + r.entity }), i) + '<span></span></div>';
      var a = s.attributes || {}, unit = ctAttr(a) ? ' ct/kWh' : a.unit_of_measurement ? ' ' + a.unit_of_measurement : '';
      if (dom === 'number') {
        var min = +a.min, max = +a.max, step = ctAttr(a) ? Math.max(+a.step || 1, 0.0001) : eurAttr(a) ? Math.max(+a.step || 1, 0.01) : +a.step || 1, v = +s.state, n = Math.round((max - min) / step);
        if (n <= 400) return '<div class="f">' + this._naam(r, i) + '<div class="sl"><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '" data-i="' + i + '"><b>' + esc(this._numA(v, a, step) + unit) + '</b></div></div>';
        var shown = this._edit === i ? '<input data-ni="' + i + '" inputmode="decimal" value="' + esc(String(ctAttr(a) ? +(v * 100).toFixed(2) : v).replace('.', t.loc === 'en-GB' ? '.' : ',')) + '">' : '<b data-ne="' + i + '" title="' + esc(t.tikTypen) + '">' + esc(this._numA(v, a, step) + unit) + '</b>';
        return '<div class="f">' + this._naam(r, i) + '<div class="stp" data-i="' + i + '"><button data-dir="-1" aria-label="' + esc(t.minder) + '">−</button>' + shown + '<button data-dir="1" aria-label="' + esc(t.meer) + '">+</button></div></div>';
      }
      if (dom === 'switch') return '<div class="f">' + this._naam(r, i) + '<button class="tg' + (s.state === 'on' ? ' on' : '') + '" role="switch" aria-checked="' + (s.state === 'on') + '" data-i="' + i + '"></button></div>';
      if (dom === 'select') {
        var opts = a.options || [], lab = r.labels || {};
        if (opts.length <= 6) return '<div class="f">' + this._naam(r, i) + '<div class="chips">' + opts.map(function (o) { return '<button class="chip' + (o === s.state ? ' on' : '') + '" data-i="' + i + '" data-o="' + esc(o) + '">' + esc(lab[o] || o) + '</button>'; }).join('') + '</div></div>';
        return '<div class="f">' + this._naam(r, i) + '<div class="stp" data-i="' + i + '" data-sel="1"><button data-dir="-1">‹</button><b>' + esc(lab[s.state] || s.state) + '</b><button data-dir="1">›</button></div></div>';
      }
      if (dom === 'text') {
        var val = ['unknown', 'unavailable'].indexOf(s.state) >= 0 ? '' : s.state, x = /^[a-z_]+\.[a-z0-9_]+$/.test(val) ? H[val] : null, lgd = taalVan(this._h, this._c);
        // only a text that holds a sensor gets the line "now: ..." or "sensor not found"; a date is no sensor
        var isSensor = r.kind !== 'datum' && r.kind !== 'tekst', toon = r.kind === 'datum' ? isoNaarEu(val, lgd) : val;
        var nu = val && isSensor ? (x ? '<small>' + esc(t.nuT) + ': ' + esc(x.state) + esc(x.attributes.unit_of_measurement ? ' ' + x.attributes.unit_of_measurement : '') + '</small>' : '<small style="color:#ff9800">' + esc(t.sensorNiet) + '</small>') : '';
        if (this._edit === i) return '<div class="f wide">' + this._naam(r, i) + '<div class="ed"><input data-ti="' + i + '" value="' + esc(this._datumTxt !== undefined && r.kind === 'datum' ? this._datumTxt : (toon || (r.pick ? (kandidaten(H, this._soort(r), '', r.suggest).voorstel || (this._soort(r) === 'ev_aan' ? 'binary_sensor.' : 'sensor.')) : ''))) + '"' + (r.kind === 'datum' ? ' inputmode="numeric" placeholder="' + esc(datumFmt(lgd).ex) + '"' : '') + ' autocomplete="off" spellcheck="false"><button class="btn" data-tok="' + i + '">' + esc(t.ok) + '</button></div>' + (r.kind === 'datum' && this._datumFout ? '<div class="hulp" style="color:#ff9800">' + esc(t.datumFout) + '</div>' : '') + (r.pick ? '<div class="kies" data-kies="' + i + '">' + this._kies(r, '') + '</div>' : '') + '</div>';
        // empty, but Pro found the sensor by itself (price, solar forecast): say so and show which one, instead of 'empty · tap to fill in'
        var gev = !val && r.bron ? this._bronnen().rows.filter(function (q) { return q.soort === r.bron; })[0] : null, auto = !!(gev && gev.entiteit);
        return '<div class="f tx">' + this._naam(r, i) + '<div class="val"><button class="txt' + (val || auto ? '' : ' empty') + '" data-te="' + i + '">' + esc(toon || (auto ? t.autoGev : t.leegTik)) + '</button>' + (auto ? '<small>' + esc(gev.entiteit) + '</small>' : nu) + (r.bron ? this._bronPil(r.bron) : '') + '</div></div>';
      }
      return '<div class="f">' + this._naam(r, i) + '<span class="val">' + esc(s.state) + esc(unit) + (r.bron ? this._bronPil(r.bron) : '') + '</span></div>';  // a sensor: shown, never changed
    }
    // Blocks that open and close (Expert): a block is a button, closed at first; the rows after it show only while it is open. The state stays over a redraw.
    _rijen(rows) {
      var self = this, out = '', open = true, tab = this._tab, ink = this._ink || (this._ink = {});
      // (21-11-2026) a long list in two columns on a wide screen: a row or a section that carries kolom 'l' or 'r' starts that column, and the rows after it stay in it; on a narrow screen (see .kolommen in the
      // style) the two columns stand under each other, left first. Without kolom on any row nothing changes.
      var twee = rows.some(function (r) { return r && r.kolom; }), kol = { l: '', r: '' }, nu = 'l';
      rows.forEach(function (r, i) {
        if (r && r.kolom) nu = r.kolom === 'r' ? 'r' : 'l';
        var html = '';
        if (r && r.type === 'section' && r.klap) {
          var key = tab + '|' + (r.name || ''); open = !!ink[key];
          html = '<div class="blk' + (open ? ' on' : '') + '" role="button" tabindex="0" aria-expanded="' + open + '" data-blk="' + esc(key) + '"><span class="bt"><b>' + esc(r.name || '') + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span><span class="bc">' + (open ? '⌃' : '›') + '</span></div>';
        } else {
          if (r && r.type === 'section') open = true;
          if (open) html = self._row(r, i);
        }
        if (twee) kol[nu] += html; else out += html;
      });
      return twee ? '<div class="kol2"><div class="kol">' + kol.l + '</div><div class="kol">' + kol.r + '</div></div>' : out;
    }
    _suite(t) { var su = this._bronnen().suite || {}; return '<div class="suite">' + esc(su.aanwezig ? t.brSuiteJa + ' (' + su.eenheden + ' ' + t.brUnits + ', ' + t.brContract + ' ' + (su.contract_versies || []).join(', ') + ')' : t.brSuiteNee) + '</div>'; }
    _render() {
      if (!this._h || !this._c) return;
      var c = this._c, t = this._t(), rows = this._rows(), tb = c.tabs ? c.tabs[this._tab] || {} : null, self = this;
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.kolommen{container-type:inline-size}.kol2{display:block}@container (min-width:724px){.kol2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 32px;align-items:start}}.title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;color:var(--primary-text-color);margin-bottom:8px}.title ha-icon{--mdc-icon-size:20px}.i{--mdc-icon-size:18px;color:#8ab4f8;cursor:pointer}' +
        '.tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin:2px 0 8px}.tab{font:inherit;font-size:14px;font-weight:600;padding:9px 12px;border:0;border-radius:12px;background:transparent;color:var(--secondary-text-color);cursor:pointer}.tab.on{background:#0e7490;color:#fff}.tabsub{font-size:12px;color:var(--secondary-text-color);margin:0 0 6px}' +
        '.bp{display:inline-block;font-size:11px;padding:1px 8px;border-radius:999px;border:1px solid var(--divider-color);color:var(--secondary-text-color);margin-left:8px;white-space:nowrap}.bp.w{color:#ff9800;border-color:#ff9800}.bs{display:block;font-size:11px;color:var(--secondary-text-color);flex-basis:100%}.suite{font-size:12px;color:var(--secondary-text-color);margin:0 0 6px}.blk{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;margin:8px 0 2px;border:1px solid var(--divider-color);border-radius:12px;cursor:pointer}.blk:hover,.blk.on{background:rgba(138,180,248,.08)}.blk .bt b{font-size:14px;font-weight:600}.blk .bt small{display:block;font-size:11px;color:var(--secondary-text-color)}.blk .bc{color:var(--secondary-text-color);font-size:16px}.sec{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--secondary-text-color);margin:14px 0 2px}.f{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(148,163,184,.15);font-size:14px;flex-wrap:wrap}.f.wide{align-items:flex-start;flex-direction:column}' +
        '.nm{flex:1 1 180px;min-width:140px}.nm small{display:block;font-size:11px;color:var(--secondary-text-color)}.na{opacity:.6}.sl{display:flex;align-items:center;gap:10px;flex:1 1 220px;max-width:360px}.sl input{flex:1}.sl b{min-width:70px;text-align:right;font-weight:600}' +
        '.stp{display:inline-flex;align-items:center;gap:8px}.stp button{font:inherit;width:30px;height:30px;border-radius:50%;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer}.stp b{min-width:80px;text-align:center;cursor:text}.stp input,.ed input{font:inherit;padding:4px 8px;border-radius:12px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);width:120px}' +
        '.tg{width:44px;height:24px;border-radius:12px;border:0;background:rgba(148,163,184,.4);position:relative;cursor:pointer}.tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.tg.on{background:#0e7490}.tg.on::after{left:23px}' +
        '.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font:inherit;font-size:13px;padding:3px 12px;border:1px solid var(--divider-color);border-radius:999px;background:transparent;color:var(--secondary-text-color);cursor:pointer}.chip.on{background:#0e7490;border-color:#0e7490;color:#fff}' +
        '.val{display:flex;flex-direction:column;align-items:flex-end;gap:2px;max-width:60%}.val small{font-size:11px;color:var(--secondary-text-color)}.txt{font:inherit;font-size:13px;padding:3px 10px;border-radius:12px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer;word-break:break-all;text-align:right}.txt.empty{color:var(--secondary-text-color);font-style:italic}' +
        '.ed{display:flex;gap:8px}.btn{font:inherit;padding:4px 12px;border-radius:12px;border:1px solid var(--divider-color);background:#0e7490;color:#fff;cursor:pointer}.kies{width:100%;display:flex;flex-direction:column;gap:4px;margin-top:6px}.hulp{font-size:12px;color:var(--secondary-text-color)}' +
        '.opt{font:inherit;display:grid;grid-template-columns:1fr auto;text-align:left;gap:0 10px;padding:6px 10px;border-radius:12px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer}.opt.top{border-color:#0e7490}.opt small{grid-column:1;font-size:11px;color:var(--secondary-text-color)}.opt span{grid-row:1/3;grid-column:2;align-self:center;font-size:12px;color:var(--secondary-text-color)}' +
        '.stipblok{margin:2px 0 6px}.stip{display:block;width:100%;padding:12px;border-radius:12px;border:1px dashed var(--primary-color);background:none;color:var(--primary-color);font:inherit;font-weight:600;cursor:pointer;margin-bottom:4px}.uitl{font-size:12px;color:var(--secondary-text-color);padding:0 2px 8px}.ask{border:1.5px solid #ef5350;border-radius:12px;background:color-mix(in srgb,#ef5350 14%,transparent);padding:14px 16px;margin:4px 0 10px;display:grid;gap:10px;font-size:14px}.ask p{margin:0;white-space:pre-line}.askknop{display:flex;gap:10px;justify-content:flex-end}.btn.gevaar{background:none;border-color:#ef5350;color:var(--primary-text-color)}.btn.nee{background:none;color:var(--primary-text-color)}.btn.yes{background:#ef5350;border-color:#ef5350;font-weight:600}.btn.yes[disabled]{opacity:.5;cursor:default}.btn.dim{opacity:.6}.tg.rood.on{background:#ef5350}.gr{opacity:.5}.grr{font-size:11px;color:var(--secondary-text-color);margin:-4px 0 6px}.bats{display:flex;flex-direction:column;gap:8px;margin:6px 0}.bat{display:flex;align-items:center;gap:12px;border:1px solid var(--divider-color);border-radius:12px;padding:10px 12px;cursor:pointer}.bat:hover{border-color:var(--secondary-text-color);background:rgba(138,180,248,.06)}.bn{flex:1;min-width:0}.bn small{display:block;font-size:12px;color:var(--secondary-text-color)}.bs{font-size:12px;font-weight:600;white-space:nowrap}.bc{font-size:20px;color:var(--secondary-text-color)}</style><ha-card>' +
        (c.title ? '<div class="title">' + (c.icon ? (/^mdi:/.test(c.icon) ? '<ha-icon icon="' + esc(c.icon) + '"></ha-icon>' : eigenIc(c.icon)) : '') + '<span>' + esc(c.title) + '</span>' + (c.info ? infoIc('data-info="k"', t.hoeLees) : '') + '</div>' : '') + (c.suite ? this._suite(t) : '') +
        (c.tabs ? '<div class="tabs">' + c.tabs.map(function (x, j) { return '<button class="tab' + (j === self._tab ? ' on' : '') + '" data-tab="' + j + '">' + esc(x.naam || '') + '</button>'; }).join('') + '</div>' +
          (tb.sub ? '<div class="tabsub">' + esc(tb.sub) + (tb.info ? ' ' + infoIc('data-info="t"', t.hoeLees) : '') + '</div>' : '') : '') +
        '<div class="rows' + (rows.some(function (r) { return r && r.kolom; }) ? ' kolommen' : '') + '">' + this._rijen(rows) + '</div></ha-card>';
      this._wire(rows);
    }
    _wire(rows) {
      var R = this.shadowRoot, self = this, t = this._t();
      // PRO (30-11-2026): the values are read at the moment of the tap. A redraw keeps a button that looks the same, with the listener of the first time: with the hass of then
      // every next tap counted from the old value (a price stayed one step off, the wanted grid power jumped from -10 to +10 W).
      var H = { get states() { return (self._h || {}).states || {}; } };
      var dom = function (r) { return r.entity.split('.')[0]; };
      R.querySelectorAll('[data-info]').forEach(function (b) { b.addEventListener('click', function () { var tb = self._c.tabs ? self._c.tabs[self._tab] || {} : {}; infoVenster(R, t, t.hoeLees, b.dataset.info === 'k' ? self._c.info : tb.info); }); });
      R.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { self._tab = +b.dataset.tab; self._edit = null; self._ask = null; self._sure = false; self._render(); }); });
      var doe = function (r) { (r.acties || []).forEach(function (a) { self._set(a.domein, a.dienst, a.data || {}); }); };
      R.querySelectorAll('[data-knop]').forEach(function (b) { b.addEventListener('click', function () {
        var i = +b.dataset.knop, r = rows[i]; if (!r) return;
        if (r.tegel) { window.dispatchEvent(new CustomEvent('hv4t-tegel', { detail: { naam: r.tegel } })); return; }  // (26-11-2026) Contract aanpassen: opens the tile Contractmodel (stap 2 of the contract)
        if (r.vraagbox) { self._ask = self._ask === i ? null : i; self._sure = false; self._bk = false; self._render(); return; }  // a risky button: the confirmation box opens under it
        if (r.vraag && !window.confirm(r.vraag)) return;
        doe(r);
      }); });
      R.querySelectorAll('[data-bk]').forEach(function (b) { b.addEventListener('click', function () { var r = rows[self._ask]; if (r && r.vraagbox && r.vraagbox.backup) { self._set('button', 'press', { entity_id: r.vraagbox.backup }); self._bk = true; self._render(); } }); });
      R.querySelectorAll('[data-sure]').forEach(function (b) { b.addEventListener('click', function () { self._sure = !self._sure; self._render(); }); });
      R.querySelectorAll('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { var r = rows[self._ask]; if (b.dataset.ask === 'yes' && self._sure && r) doe(r); self._ask = null; self._sure = false; self._bk = false; self._render(); }); });
      R.querySelectorAll('[data-bat]').forEach(function (b) { b.addEventListener('click', function () { var br = rows.filter(function (x) { return x.type === 'batterijen'; })[0]; if (br) self._batPop(br, +b.dataset.bat); }); });
      R.querySelectorAll('input[type=range][data-i]').forEach(function (inp) {
        var r = rows[+inp.dataset.i], a = H.states[r.entity].attributes, unit = ctAttr(a) ? ' ct/kWh' : a.unit_of_measurement ? ' ' + a.unit_of_measurement : '';
        inp.addEventListener('pointerdown', function () { self._busy = r.entity; });
        inp.addEventListener('input', function () { self._busy = r.entity; inp.nextElementSibling.textContent = self._numA(inp.value, a, a.step || 1) + unit; });
        inp.addEventListener('change', function () { self._busy = null; self._set(dom(r), 'set_value', { entity_id: r.entity, value: +inp.value }); });
      });
      R.querySelectorAll('.stp[data-i]').forEach(function (box) { box.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () {
        var r = rows[+box.dataset.i], s = H.states[r.entity], d = +b.dataset.dir;
        if (box.dataset.sel) { var o = s.attributes.options, j = (o.indexOf(s.state) + d + o.length) % o.length; self._set(dom(r), 'select_option', { entity_id: r.entity, option: o[j] }); return; }
        var a = s.attributes, st = ctAttr(a) ? Math.max(+(a.step || 1), 0.0001) : eurAttr(a) ? Math.max(+(a.step || 1), 0.01) : +(a.step || 1), v = Math.min(+a.max, Math.max(+a.min, Math.round((+s.state + d * st) / st) * st));
        self._set(dom(r), 'set_value', { entity_id: r.entity, value: +v.toFixed(6) });
      }); }); });
      R.querySelectorAll('[data-ne]').forEach(function (b) { b.addEventListener('click', function () { self._edit = +b.dataset.ne; self._render(); var x = R.querySelector('[data-ni]'); if (x) { x.focus(); x.select(); } }); });
      var saveNum = function () { var x = R.querySelector('[data-ni]'); if (!x) return; var r = rows[+x.dataset.ni], v = parseFloat(x.value.replace(',', '.')); self._edit = null; if (isFinite(v) && ctAttr(H.states[r.entity].attributes)) v = +(v / 100).toFixed(6); if (isFinite(v)) self._set(dom(r), 'set_value', { entity_id: r.entity, value: v }); self._sig = null; self._render(); };
      R.querySelectorAll('[data-ni]').forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') saveNum(); if (e.key === 'Escape') { e.stopPropagation(); self._edit = null; self._render(); } }); x.addEventListener('blur', saveNum); });
      R.querySelectorAll('.tg[data-i]').forEach(function (b) { b.addEventListener('click', function () { var r = rows[+b.dataset.i]; self._set('switch', b.classList.contains('on') ? 'turn_off' : 'turn_on', { entity_id: r.entity }); }); });
      R.querySelectorAll('.chip[data-i]').forEach(function (b) { b.addEventListener('click', function () { var r = rows[+b.dataset.i]; self._set(dom(r), 'select_option', { entity_id: r.entity, option: b.dataset.o }); }); });
      R.querySelectorAll('[data-ri]').forEach(function (b) { b.addEventListener('click', function () { var rr = rows[+b.getAttribute('data-ri')]; if (rr && rr.info) infoVenster(R, t, t.hoeLees, rr.info); }); });
      R.querySelectorAll('[data-sbat]').forEach(function (b) {
        var open = function () { var blok = rows.filter(function (x) { return x.type === 'batterijsensoren'; })[0]; if (blok) self._sensPop(blok, +b.getAttribute('data-sbat')); };
        b.addEventListener('click', open); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
      R.querySelectorAll('[data-blk]').forEach(function (b) {
        var wissel = function () { var k = b.getAttribute('data-blk'); self._ink = self._ink || {}; self._ink[k] = !self._ink[k]; self._sig = null; self._render(); };
        b.addEventListener('click', wissel); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wissel(); } });
      });
      R.querySelectorAll('[data-te]').forEach(function (b) { b.addEventListener('click', function () { self._edit = +b.dataset.te; self._datumTxt = undefined; self._datumFout = false; self._render(); var x = R.querySelector('[data-ti]'); if (x) { x.focus(); x.select(); } }); });
      var saveText = function () {
        var x = R.querySelector('[data-ti]'); if (!x) return; var r = rows[+x.dataset.ti], val = x.value.trim();
        if (r.kind === 'datum') {  // typed the European way, kept as YYYY-MM-DD; a text that is no real date is not saved: the field stays open with the way to type it
          var iso = euNaarIso(val);
          if (iso === null) { self._datumTxt = val; self._datumFout = true; self._sig = null; self._render(); var y = R.querySelector('[data-ti]'); if (y) y.focus(); return; }
          val = iso;
        }
        self._datumTxt = undefined; self._datumFout = false; self._edit = null; self._set(dom(r), 'set_value', { entity_id: r.entity, value: val === 'sensor.' ? '' : val }); self._sig = null; self._render();
      };
      R.querySelectorAll('[data-tok]').forEach(function (b) { b.addEventListener('click', saveText); });
      R.querySelectorAll('[data-ti]').forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') saveText(); if (e.key === 'Escape') { e.stopPropagation(); self._edit = null; self._datumTxt = undefined; self._datumFout = false; self._render(); } }); });
      var kiesWire = function (box) { box.querySelectorAll('[data-kid]').forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', function () { var r = rows[+box.dataset.kies]; self._edit = null; self._set(dom(r), 'set_value', { entity_id: r.entity, value: b.dataset.kid }); self._sig = null; self._render(); }); }); };
      R.querySelectorAll('[data-kies]').forEach(function (box) { kiesWire(box); var x = R.querySelector('[data-ti="' + box.dataset.kies + '"]'); if (x) x.addEventListener('input', function () { box.innerHTML = self._kies(rows[+box.dataset.kies], x.value); kiesWire(box); }); });
    }
  }
  // TEGELS-START (20-11-2026, ; demo board first): the Instellingen window in tile form. The shape of the house style (tab bar filled with the main colour, cards in columns,
  // summary tiles with a status chip and one line, a tap opens the settings of that tile in a pop-up, a dashed button with its explanation, a link at the bottom right) is taken over from
  // a proven tile card; only the content and the texts are Pro's. Nothing is added or removed: the rows are the same settings, only grouped in another form.
  var TXT_G = {
    nl: { tgAan: 'aan', tgUit: 'uit', tgOk: 'in orde', tgGekozen: '{n} gekozen', tgAlles: 'alles actueel', tgBronnen: '{n} bronnen', tgGeenGeg: 'geen gegevens', tgOntbreekt: '{x} ontbreekt', tgNietGev: '{x} niet gevonden',
      tgNietBesch: '{n} niet beschikbaar', tgBat: '{n} batterijen', tgBat1: '1 batterij', tgVanAan: '{a} van {m} aan', tgBackup: 'laatste back-up {d}', tgGeenBackup: 'nog geen back-up', tgNvt: 'niet van toepassing',
      tgNietKoppel: '{x} niet gekoppeld', nuGekozen: 'nu gekozen', opnieuwZoeken: 'Opnieuw zoeken', instelscherm: 'Instelscherm van Home Assistant', openen: 'openen', terugTegels: 'Terug naar de tegels' },
    en: { tgAan: 'on', tgUit: 'off', tgOk: 'all good', tgGekozen: '{n} chosen', tgAlles: 'all current', tgBronnen: '{n} sources', tgGeenGeg: 'no data', tgOntbreekt: '{x} is missing', tgNietGev: '{x} not found',
      tgNietBesch: '{n} not available', tgBat: '{n} batteries', tgBat1: '1 battery', tgVanAan: '{a} of {m} on', tgBackup: 'last back-up {d}', tgGeenBackup: 'no back-up yet', tgNvt: 'not applicable',
      tgNietKoppel: '{x} not linked', nuGekozen: 'currently chosen', opnieuwZoeken: 'Search again', instelscherm: 'Home Assistant settings screen', openen: 'open', terugTegels: 'Back to the tiles' },
    de: { tgAan: 'an', tgUit: 'aus', tgOk: 'in Ordnung', tgGekozen: '{n} gewählt', tgAlles: 'alles aktuell', tgBronnen: '{n} Quellen', tgGeenGeg: 'keine Daten', tgOntbreekt: '{x} fehlt', tgNietGev: '{x} nicht gefunden',
      tgNietBesch: '{n} nicht verfügbar', tgBat: '{n} Batterien', tgBat1: '1 Batterie', tgVanAan: '{a} von {m} an', tgBackup: 'letzte Sicherung {d}', tgGeenBackup: 'noch keine Sicherung', tgNvt: 'nicht zutreffend',
      tgNietKoppel: '{x} nicht gekoppelt', nuGekozen: 'aktuell gewählt', opnieuwZoeken: 'Erneut suchen', instelscherm: 'Einstellungsbildschirm von Home Assistant', openen: 'öffnen', terugTegels: 'Zurück zu den Kacheln' }
  };
  var tgFmt = function (s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); };
  // the sensor list of a sensor field: the current choice on top with its value, then only the logical candidates (the most logical first), and a button to look again
  var VP = BatterijplanProVelden.prototype, kies0 = VP._kies, wire0 = VP._wire;
  VP._kies = function (r, typed) {
    var H = (this._h || {}).states || {}, g = TXT_G[taalVan(this._h, this._c)], cur = (H[r.entity] || {}).state, cs = cur && H[cur], html = kies0.call(this, r, typed), top = '';
    if (cs) {
      var a = cs.attributes || {};
      html = html.replace(new RegExp('<button class="opt[^"]*" data-kid="' + esc(cur).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '">[\\s\\S]*?</button>'), '');
      top = '<div class="opt top" data-nu="1" style="cursor:default;border-color:#66bb6a"><b>✓ ' + esc(g.nuGekozen) + ': ' + esc(String(a.friendly_name || cur)) + '</b><small>' + esc(cur) + '</small><span>' + esc(cs.state + (a.unit_of_measurement ? ' ' + a.unit_of_measurement : '')) + '</span></div>';
    }
    return top + html + '<button class="btn" data-kopn="1" style="align-self:flex-start;background:transparent;color:var(--primary-text-color)">↻ ' + esc(g.opnieuwZoeken) + '</button>';
  };
  VP._wire = function (rows) {
    wire0.call(this, rows);
    var self = this;
    this.shadowRoot.querySelectorAll('[data-kies]').forEach(function (box) {
      box.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-kopn]')) e.preventDefault(); });
      box.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-kopn]')) { self._sig = null; self._render(); } });  // look again: the list is built anew from what Home Assistant has now
    });
  };
  class BatterijplanProTegels extends HTMLElement {
    setConfig(c) {
      var cj = JSON.stringify(c || {}), zelfde = this._cj === cj;
      this._cj = cj; this._c = Object.assign({ taal: '' }, c || {});
      if (!zelfde) { this._tab = 0; this._klaar = false; }
      if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' }));
      this.style.display = 'block';
      if (this._h && !zelfde) this._bouw();
    }
    getCardSize() { return 6; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    disconnectedCallback() { this._sluit(); if (this._wl) { window.removeEventListener('hv4t-tegel', this._wl); this._wl = null; } }
    set hass(h) {
      h = bronStaten(this._c, h);  // huisstijl: rows that choose an app's source (ws_bron)
      this._h = h;
      if (!this._c) return;
      if (!this._klaar) this._bouw();
      else { var xs = this._expSig(); if (xs !== this._xs) this._bouw(); }  // an experiment was switched on or off: the tiles are built again
      (this._els || []).forEach(function (e) { e.hass = h; });
      if (this._popEl) this._popEl.hass = h;
      this._ververs();
    }
    _t() { return TXT[taalVan(this._h, this._c)]; }
    _g() { return TXT_G[taalVan(this._h, this._c)]; }
    _expUit(it) { var s = it && it.experiment && this._h && (this._h.states || {})[it.experiment]; return (!!s && s.state === 'off') || this._regioUit(it) || !!(it && it.alleen_met && this._h && !(this._h.states || {})[it.alleen_met]); }  // huisstijl: alleen_met = a tile of an app that only shows when that entity exists (EV-Control Pro: the second car or charger)  // an experiment whose switch is off is not in the menu; a tile that follows the blocks of the contract model is not there when none of them is relevant
    _regioUit(it) { return !!(it && it.toon && it.toon.blokken && it.cm && this._h) && !it.toon.blokken.some(function (id) { var b = it.cm.blokken.filter(function (x) { return x.id === id; })[0]; return !!b && cmZichtbaar(this._h, it.cm, b); }, this); }  // (21-11-2026) the Belgian tile Vlaanderen: the same rule as the blocks (country, region, contract, Alles tonen, a setting in use)
    _expSig() { var self = this; return (this._c.tabs || []).map(function (tb) { return (tb.items || []).map(function (it) { return self._expUit(it) ? '0' : '1'; }).join(''); }).join('|'); }
    _grijs(r) {  // a row that does not apply now (greyed out with a reason): the same rule as in the settings rows
      if (!r || !Array.isArray(r.beschikbaar) || !this._h) return '';
      var H = this._h.states, ok = r.beschikbaar.some(function (gr) { return (Array.isArray(gr) ? gr : [gr]).every(function (c) { var s = H[c.entity]; return !!s && (c.state || []).indexOf(s.state) >= 0; }); });
      return ok ? '' : (r.reden || this._t().nietBeschikbaar);
    }
    _bouw() {
      var c = this._c, h = this._h, t = this._t(), g = this._g(), self = this, tabs = c.tabs || [], tb = tabs[this._tab] || { items: [] }, items = (tb.items || []).filter(function (it) { return !self._expUit(it) && !it.verborgen; });  // verborgen (26-11-2026): a tile that only opens from a button (Contractmodel: Contract aanpassen)
      this._klaar = true; this._xs = this._expSig(); this._items = items; this._els = [];
      if (!this._wl) {  // another part (the sources table) asks for a tile by its name: close what is open and open that tile (UI-ronde punt 8: Andere sensor kiezen)
        this._wl = function (e) {
          var nm = e && e.detail && e.detail.naam, tb2 = self._c.tabs || [];
          for (var j = 0; j < tb2.length; j++) { var it2 = (tb2[j].items || []).filter(function (q) { return !self._expUit(q); }).filter(function (q) { return q.naam === nm && q.type === 'tegel'; })[0]; if (it2) { self._sluit(); if (!it2.verborgen) { self._tab = j; self._bouw(); } self._open(it2); return; } }
        };
        window.addEventListener('hv4t-tegel', this._wl);
      }
      var kaart = function (it, i) {
        if (it.type === 'kop') return '<div class="kop">' + esc(it.naam || '') + '</div>';
        if (it.type === 'tegel') return '<div class="tl" role="button" tabindex="0" data-t="' + i + '" aria-label="' + esc((it.naam || '') + ' ' + g.openen) + '"><h4>' + esc(it.naam || '') + '<span class="go">›</span></h4><div class="sum"></div></div>';
        return '<div class="kc' + (it.type === 'knopstip' ? ' vol' : '') + '" data-k="' + i + '"></div>';
      };
      this.shadowRoot.innerHTML = '<style>' + this._css() + '</style><ha-card><div class="tt">' + (c.icon ? (/^mdi:/.test(c.icon) ? '<ha-icon icon="' + esc(c.icon) + '"></ha-icon>' : eigenIc(c.icon)) : '') + '<span style="flex:1">' + esc(c.title || '') + '</span>' + ((tb.info || c.info) ? infoIc('data-info="1"', t.hoeLees) : '') + '</div>' +
        '<div class="tabs">' + tabs.map(function (x, j) { return '<button class="tab' + (j === self._tab ? ' on' : '') + '" data-tab="' + j + '">' + esc(x.naam || '') + '</button>'; }).join('') + '</div>' +
        '<div class="gr">' + items.map(kaart).join('') + '</div>' +
        (c.foot ? '<div class="foot"><a href="' + esc(/^\/(?!\/)/.test(String(c.foot.pad || '')) ? c.foot.pad : '#') + '" data-voet="1">' + esc(c.foot.naam || g.instelscherm) + '</a></div>' : '') + '</ha-card>';
      var R = this.shadowRoot;
      R.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { self._tab = +b.dataset.tab; self._bouw(); self._ververs(); }); });
      R.querySelectorAll('[data-info]').forEach(function (b) { b.addEventListener('click', function () { infoVenster(R, t, t.hoeLees, tb.info || c.info); }); });
      R.querySelectorAll('[data-voet]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); window.dispatchEvent(new CustomEvent('location-changed')); }); });
      R.querySelectorAll('[data-t]').forEach(function (b) {
        var open = function () { self._open(items[+b.dataset.t]); };
        b.addEventListener('click', open); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
      R.querySelectorAll('[data-k]').forEach(function (box) {  // a card with its settings right in it: the settings row card itself, with the title of the group
        var it = items[+box.dataset.k], el = document.createElement('hesc-v4t-velden');
        el.setConfig({ taal: c.taal, title: it.type === 'knopstip' ? '' : it.naam, rows: it.rows || [], mag_wijzigen: c.mag_wijzigen }); el.hass = h; box.appendChild(el); self._els.push(el);
      });
      this._ververs();
    }
    _css() {
      return ':host{display:block;--hv-line:var(--divider-color,#30333c);--hv-muted:var(--secondary-text-color,#9aa0aa);--hv-card2:color-mix(in srgb,var(--primary-text-color,#e1e1e1) 6%,var(--ha-card-background,var(--card-background-color,#1f2128)))}' +
        'ha-card{padding:12px 14px}.tt{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;color:var(--primary-text-color);margin-bottom:10px}.tt ha-icon{--mdc-icon-size:20px}.i{--mdc-icon-size:18px;color:#8ab4f8;cursor:pointer}' +
        '.tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--hv-card2);border-radius:12px;padding:4px;gap:4px;margin-bottom:12px}' +
        '.tab{font:inherit;font-size:14px;border:0;border-radius:9px;background:none;color:var(--hv-muted);padding:8px 6px;cursor:pointer}.tab.on{background:var(--primary-color);color:var(--text-primary-color,#fff);font-weight:600}' +
        '.gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;align-items:start}@media (max-height:540px),(max-width:700px){.gr{grid-template-columns:minmax(0,1fr)}}.gr>*{min-width:0}' +
        '.kop{grid-column:1/-1;font-size:13px;font-weight:600;color:var(--hv-muted);margin:6px 0 -4px}.vol{grid-column:1/-1}' +
        '.tl{padding:14px 16px;cursor:pointer;border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--hv-line));border-radius:var(--ha-card-border-radius,12px);background:var(--ha-card-background,var(--card-background-color));transition:background .15s}' +
        '.tl:hover{background:color-mix(in srgb,var(--primary-color) 6%,var(--ha-card-background,var(--card-background-color)))}' +
        '.tl h4{margin:0;display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600}.go{margin-left:auto;color:var(--hv-muted);font-size:18px;line-height:1}' +
        '.sum{margin-top:8px;display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--hv-muted)}.sum b{color:var(--primary-text-color);font-weight:500}.ok{color:#66bb6a}.warn{color:#ffb74d}.bad{color:#ef5350}' +
        '.foot{border-top:1px solid var(--hv-line);margin-top:12px;padding-top:12px;text-align:right}.foot a{color:var(--hv-muted);text-decoration:underline;font-size:14px}.foot a:hover{color:var(--primary-text-color)}' +
        'button:focus-visible,.tl:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}';
    }
    // the status chip and the one summary line of a tile; green when everything is right, orange (or red) with a short reason when not
    _som(it) {
      var S = (this._h || {}).states || {}, t = this._t(), g = this._g(), self = this, parts = [];
      var chip = function (soort, tx) { return '<span class="' + soort + '">' + (soort === 'ok' ? '✓ ' : '⚠ ') + esc(tx) + '</span>'; };
      var leeft = function (id) { var s = S[id]; return s && s.state !== 'unknown' && s.state !== 'unavailable' ? s : null; };
      var rows = (it.rows || []).filter(function (r) { return r && r.entity; }), act = rows.filter(function (r) { return !self._grijs(r); });
      var kort = function (r) { return r.kort || String(r.name || '').replace(/\s*[(:].*$/, ''); };
      if (it.som === 'bronnen') {
        var br = (S['sensor.hesc_v4t_bronnen'] || { attributes: {} }).attributes.bronnen, bl = Array.isArray(br) ? br : [];
        var naam = function (x) { var m = /^batterij_(.+)$/.exec(x.soort); return m ? t.brBat + ' ' + m[1].toUpperCase() : ((x.soort === 'laadsessie' && !(x.herkomst === 'ems' || x.ems_beschikbaar) ? t.brSoort.laadsessieLaadpaal : t.brSoort[x.soort]) || x.soort); };  // 21-11-2026: the app that publishes the charging session is only named when that session is there
        var slecht = bl.filter(function (x) { return x.kwaliteit && x.kwaliteit !== 'actueel'; });
        if (!bl.length) parts.push(chip('warn', g.tgGeenGeg));
        else if (slecht.length) { var lgb = taalVan(this._h, this._c), x0 = slecht[0], kwT = x0.kwaliteit === 'niet-actueel' && x0.leeftijd_min !== undefined && x0.leeftijd_min !== null ? (lgb === 'en' ? 'outdated' : lgb === 'de' ? 'veraltet' : 'verouderd') + ' (' + x0.leeftijd_min + ' min)' : (t.brKw[x0.kwaliteit] || x0.kwaliteit);
          parts.push(chip(x0.kwaliteit === 'ontbreekt' ? 'bad' : 'warn', naam(x0) + ' ' + kwT + (slecht.length > 1 ? ' +' + (slecht.length - 1) : ''))); }
        else if (bl.some(function (x) { return x.terugval; })) { var tv = bl.filter(function (x) { return x.terugval; })[0], lgt = taalVan(this._h, this._c); parts.push(chip('warn', naam(tv) + ': ' + (lgt === 'en' ? 'own measurement used' : lgt === 'de' ? 'eigene Messung als Ersatz' : 'eigen meting als vervanging'))); }
        else parts.push(chip('ok', g.tgAlles));
        if (bl.length) parts.push('<b>' + esc(tgFmt(g.tgBronnen, { n: bl.length })) + '</b>');
      } else if (it.som === 'sensoren') {
        var keuze = rows.filter(function (r) { return r.pick; }), gekozen = keuze.filter(function (r) { var s = leeft(r.entity); return s && String(s.state).trim() !== ''; });
        var mist = keuze.filter(function (r) { return r.verplicht && !gekozen.some(function (q) { return q === r; }); })[0];
        var weg = gekozen.filter(function (r) { var v = String(S[r.entity].state); return /^[a-z_]+\.[a-z0-9_]+$/.test(v) && !S[v]; })[0];
        if (mist) parts.push(chip('bad', tgFmt(g.tgOntbreekt, { x: kort(mist) })));
        else if (weg) parts.push(chip('warn', tgFmt(g.tgNietGev, { x: kort(weg) })));
        else parts.push(chip('ok', tgFmt(g.tgGekozen, { n: gekozen.length })));
      } else if (it.som === 'eenheden' || it.som === 'batterijen') {
        var bronRows = ((S['sensor.hesc_v4t_bronnen'] || { attributes: {} }).attributes.bronnen || []).filter(function (x) { return /^batterij_/.test(x.soort); });
        var eh = rows.filter(function (r) { return /^sensor\.hesc_v4t_eenheid_/.test(r.entity); }), n = it.som === 'eenheden' ? eh.length : (it.aantal || bronRows.length);
        var uit = it.som === 'eenheden' ? eh.filter(function (r) { return !leeft(r.entity); })[0] : null, los = bronRows.filter(function (x) { return x.kwaliteit === 'ontbreekt'; })[0];
        if (uit) parts.push(chip('warn', tgFmt(g.tgNietBesch, { n: 1 }) + ' · ' + kort(uit).replace(/ – .*$/, '')));
        else if (los && it.som === 'batterijen') parts.push(chip('warn', tgFmt(g.tgNietKoppel, { x: String(los.soort).replace(/^batterij_/, '').toUpperCase() })));
        else {
          var st = []; eh.forEach(function (r) { var s = leeft(r.entity), w = s ? String(s.state).split(' (')[0] : ''; if (w && st.indexOf(w) < 0) st.push(w); });
          // PRO (30-11-2026): the tile Batterijen says what all batteries together can charge and discharge; without those totals (another app) it keeps what they do now
          var tl = leeft('sensor.hesc_v4t_tot_laden'), to = leeft('sensor.hesc_v4t_tot_ontladen'), Lb = uiL(taalVan(this._h, this._c));
          if (it.som === 'eenheden' && tl && to && isFinite(Number(tl.state)) && isFinite(Number(to.state))) st = [Lb('laden ', 'charge ', 'Laden ') + getal(t, tl.state, 0) + ' W', Lb('ontladen ', 'discharge ', 'Entladen ') + getal(t, to.state, 0) + ' W'];
          parts.push(chip('ok', (n === 1 ? g.tgBat1 : tgFmt(g.tgBat, { n: n })) + (st.length ? ' · ' + st.slice(0, 2).join(' / ') : '')));
        }
      // APPARATEN-SOM-START
      } else if (it.som === 'apparaten') {
        var Ga = appGev(S), na = (Ga.batterijen || []).length, sa2 = (Ga.simulatie || {}).aan, lga = taalVan(this._h, this._c);
        parts.push(chip(na ? 'ok' : 'warn', na === 1 ? g.tgBat1 : tgFmt(g.tgBat, { n: na })));
        if (sa2) parts.push(chip('warn', lga === 'en' ? 'simulation on' : lga === 'de' ? 'Simulation an' : 'simulatie aan'));
      // APPARATEN-SOM-EINDE
      // MELDINGEN-SOM-START
      } else if (it.som === 'meldingen') {
        var Gm = meldGev(S), ng = (Gm.toestellen || []).filter(function (x) { return x.gekozen; }).length, Lm = uiL(taalVan(this._h, this._c)), nu = (Gm.lopend || []).length;
        var nAan = Object.keys(Gm.aan || {}).filter(function (k) { return Gm.aan[k]; }).length;
        if (!ng) parts.push(chip('warn', Lm('geen toestel gekozen', 'no device chosen', 'kein Gerät gewählt')));
        else {
          parts.push(chip(nu ? 'warn' : 'ok', ng === 1 ? Lm('1 toestel', '1 device', '1 Gerät') : ng + ' ' + Lm('toestellen', 'devices', 'Geräte')));
          parts.push('<span><b>' + nAan + '/' + (Gm.soorten || []).length + '</b> ' + esc(Lm('meldingen aan', 'messages on', 'Meldungen an')) + '</span>');
          if (Gm.dag_aan) parts.push('<span>' + esc(Lm('update ', 'update ', 'Update ')) + '<b>' + esc(Gm.dag_tijd || '') + '</b></span>');
          if (nu) parts.push('<b>' + nu + '</b> ' + esc(Lm('speelt nu', 'ongoing now', 'läuft jetzt')));
        }
      // MELDINGEN-SOM-EINDE
      // EMS-SOM-START
      } else if (it.som === 'ems') {
        var Ge = emsGev(S), Le = uiL(taalVan(this._h, this._c)), ea = (S['switch.hesc_v4t_ems_aansluiten'] || {}).state === 'on';
        if (Ge.vraag) parts.push(chip('warn', Le('Zal ik aansluiten op het EMS?', 'Shall I connect to the EMS?', 'Soll ich mich mit dem EMS verbinden?')));
        else if (ea) parts.push(chip('ok', Le('aangesloten', 'connected', 'verbunden')));
        else parts.push('<b>' + esc(Le('uit', 'off', 'aus')) + '</b>');
        if (Ge.apps && Ge.apps.length) parts.push(esc(Le('gevonden: ', 'found: ', 'gefunden: ')) + '<b>' + esc(Ge.apps.map(emsAppNaam).join(', ')) + '</b>');
      // EMS-SOM-EINDE
      } else if (it.som === 'wissel') {
        var wz = ((((S['sensor.hesc_v4t_plan'] || {}).attributes || {}).advies || {}).wissel) || {}, wan = (S['switch.hesc_v4t_slijtage_aan'] || {}).state === 'on', lgw = taalVan(this._h, this._c);
        var Lw = function (nl, en, de) { return lgw === 'en' ? en : lgw === 'de' ? de : nl; };
        if (!wan) parts.push(chip('warn', Lw('uit', 'off', 'aus')));
        else {
          parts.push(chip('ok', Lw('aan', 'on', 'an')));
          if (wz.voorgaand) parts.push('<b>' + esc(uiNaam(S, wz.voorgaand) + ' ' + Lw('gaat voor', 'leads', 'führt')) + '</b>');
          if (wz.volgende_ts) parts.push(esc(Lw('wisselt ', 'changes ', 'wechselt ')) + '<b>' + esc(new Date(Number(wz.volgende_ts) * 1000).toLocaleDateString(t.loc, { weekday: 'short', day: 'numeric', month: 'short' })) + '</b> (' + esc(wz.wissel === 'week' ? Lw('per week', 'per week', 'pro Woche') : Lw('per dag', 'per day', 'pro Tag')) + ')');
        }
      } else if (it.som === 'regels') {
        var sw = act.filter(function (r) { return /^switch\./.test(r.entity); }), aan = sw.filter(function (r) { return S[r.entity] && S[r.entity].state === 'on'; });
        parts.push(chip('ok', tgFmt(g.tgVanAan, { a: aan.length, m: sw.length })));
      } else if (it.som === 'backup') {
        var bk = leeft('sensor.hesc_v4t_laatste_backup'), d = bk ? new Date(bk.state) : null, p2 = function (x) { return ('0' + x).slice(-2); };
        if (d && isFinite(d.getTime())) parts.push(chip('ok', tgFmt(g.tgBackup, { d: p2(d.getDate()) + '-' + p2(d.getMonth() + 1) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) })));
        else parts.push(chip('warn', g.tgGeenBackup));
      } else {
        var kapot = act.filter(function (r) { return !leeft(r.entity); });
        if (rows.length && !act.length) parts.push('<span>' + esc(this._grijs(rows[0]) || g.tgNvt) + '</span>');
        else parts.push(kapot.length ? chip('warn', tgFmt(g.tgNietBesch, { n: kapot.length })) : chip('ok', g.tgOk));
      }
      (it.feiten || []).forEach(function (f) {
        var s = leeft(f.entity); if (!s || String(s.state).trim() === '') return;  // PRO (30-11-2026): an empty fact (no supplier filled in) is left out
        var a = s.attributes || {}, dom = f.entity.split('.')[0], u = ctAttr(a) ? ' ct/kWh' : a.unit_of_measurement ? ' ' + a.unit_of_measurement : '', v;
        if (dom === 'switch') v = s.state === 'on' ? g.tgAan : g.tgUit;
        else if (dom === 'number' && ctAttr(a)) v = ctTxt(t, s.state) + u;
        else if (dom === 'number' && eurAttr(a)) v = Number(s.state).toLocaleString(t.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + u;
        else if (dom === 'number') { var d2 = String(a.step || 1).indexOf('.') >= 0 ? String(a.step).split('.')[1].length : 0; v = Number(s.state).toLocaleString(t.loc, { minimumFractionDigits: d2, maximumFractionDigits: d2 }) + u; }
        else if (dom === 'sensor' && isFinite(Number(s.state))) v = getal(t, s.state, 1) + u;
        else v = (f.labels || {})[s.state] || s.state + u;
        parts.push((f.kort ? esc(f.kort) + ' ' : '') + '<b>' + esc(v) + '</b>');
      });
      return parts.join('');
    }
    _ververs() {
      var self = this, R = this.shadowRoot; if (!R || !this._items) return;
      R.querySelectorAll('[data-t]').forEach(function (b) {
        var el = b.querySelector('.sum'), html = self._som(self._items[+b.dataset.t]);
        if (el && el.innerHTML !== html) el.innerHTML = html;
      });
    }
    // a tap on a tile opens its settings in a pop-up over the page (shape of the tile pop-up of the house style); the settings in it are the settings row card
    _open(it) {
      if (!it || this._pop) return;
      var self = this, c = this._c, t = this._t(), g = this._g(), pop = this._pop = document.createElement('div');
      pop.setAttribute('data-tegelpop', '1');
      pop.style.cssText = 'position:fixed;inset:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 16px';
      pop.innerHTML = '<div style="position:relative;width:min(' + (Number(it.breed) > 0 ? Number(it.breed) : 560) + 'px,100%);background:var(--card-background-color,#1f2128);border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5);padding:36px 6px 6px"><button data-terug aria-label="' + esc(g.terugTegels) + '" style="position:absolute;top:8px;left:12px;z-index:2;font:inherit;font-size:13px;color:var(--primary-color);padding:3px 12px;border:1px solid var(--divider-color);border-radius:999px;background:none;cursor:pointer">‹ ' + esc(g.terugTegels) + '</button><button data-x aria-label="' + esc(t.sluiten) + '" style="position:absolute;top:10px;right:12px;z-index:2;font:inherit;font-size:18px;background:none;border:0;color:var(--primary-text-color);cursor:pointer">✕</button><div data-body></div></div>';
      pop.addEventListener('click', function (e) { if (e.target === pop || (e.target.closest && (e.target.closest('[data-x]') || e.target.closest('[data-terug]')))) self._sluit(); });
      this._esc = function (e) { if (e.key === 'Escape' && !document.querySelector('[data-hv4t-sensop]')) self._sluit(); };
      document.addEventListener('keydown', this._esc);
      document.body.appendChild(pop);
      var eigenEl = { bronnen: 'hesc-v4t-bronnen', wissel: 'hesc-v4t-wissel' };  // the tiles that have an element of their own: it takes only the language
      // APPARATEN-ELEMENT-START
      eigenEl.apparaten = 'hesc-v4t-apparaten';
      // APPARATEN-ELEMENT-EINDE
      // MELDINGEN-ELEMENT-START
      eigenEl.meldingen = 'hesc-v4t-meldingen';
      // MELDINGEN-ELEMENT-EINDE
      // EMS-ELEMENT-START
      eigenEl.ems = 'hesc-v4t-ems';
      // EMS-ELEMENT-EINDE
      // huisstijl: a tile of another app can open that app's own element (its tag in "element", with its own "config"), when it is loaded
      var appEl = !eigenEl[it.element] && typeof it.element === 'string' && /^[a-z0-9]+(-[a-z0-9]+)+$/.test(it.element) && customElements.get(it.element) ? it.element : null;
      var el = this._popEl = document.createElement(eigenEl[it.element] || appEl || 'hesc-v4t-velden');
      el.setConfig(eigenEl[it.element] ? { taal: c.taal, standaard: it.standaard } : appEl ? Object.assign({ taal: c.taal }, it.config || {}) : { taal: c.taal, title: it.naam, info: it.info, rows: it.rows || [], mag_wijzigen: c.mag_wijzigen });
      el.hass = this._h; pop.querySelector('[data-body]').appendChild(el);
    }
    _sluit() {
      if (this._pop) { this._pop.remove(); this._pop = null; this._popEl = null; }
      if (this._esc) { document.removeEventListener('keydown', this._esc); this._esc = null; }
      if (this._h) this._ververs();
    }
  }
  if (!customElements.get('hesc-v4t-tegels')) customElements.define('hesc-v4t-tegels', BatterijplanProTegels);
  // TEGELS-EINDE
  // UIRONDE-START (20-11-2026, ; demo board first): the window Rapport en back-up with Melden (3), the price difference with the switch above the slider (7), the daytime bonus with
  // the choice sunrise to sunset (9), Slijtage verdelen as a tile with a pop-up (8) and the battery details with "automatisch" / "eigen waarde" / "onbekend, vul in" (6).
  // Nothing of this is in the real card yet: it patches the settings rows card (VP) and adds two elements; the shape is the one of the tiles and pop-ups above.
  var uiL = function (lg) { return function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; }; };
  var uiNum = function (t, v, dec) { return Number(v).toLocaleString(t.loc, { minimumFractionDigits: 0, maximumFractionDigits: dec }); };
  var uiSet = function (h, domain, service, data) { if (h && OWN_SETTING.test(String(data.entity_id || '')) && data.entity_id.split('.')[0] === domain) h.callService(domain, service, data); };
  var uiPlan = function (H, id, k) { return ((((H || {})[id] || {}).attributes || {}).advies || {})[k] || {}; };
  var uiNaam = function (H, id) { var e = (((H['sensor.hesc_v4t_live'] || {}).attributes || {}).eenheden || []); var x = (Array.isArray(e) ? e : []).filter(function (q) { return q && q.id === id; })[0]; return (x && x.naam) || id; };
  // (21-11-2026, ; demo board first) the button Terug naar standaard of a tile that has an element of its own (Slijtage verdelen, Meldingen): the tile config carries the texts and what it puts back
  // (acties = settings of Pro through uiSet, meldingen = the choices of the messages through the service meldingen); without that data on the tile (the real screen) there is no button
  var uiStdKnop = function (c) { var d = c && c.standaard; return d && d.knop ? '<div style="margin-top:14px"><button data-std="1" style="font:inherit;font-size:13px;padding:7px 18px;border-radius:999px;border:1.5px dashed #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer">' + esc(d.knop) + '</button><div class="u" style="margin-top:4px">' + esc(d.hint || '') + '</div></div>' : ''; };
  var uiStdKlik = function (R, c, doe) { var b = R.querySelector('[data-std]'); if (b) b.addEventListener('click', function () { if (!c.standaard.vraag || window.confirm(c.standaard.vraag)) doe(c.standaard); }); };
  var uiPil = 'font:inherit;font-size:13px;padding:4px 14px;border-radius:999px;cursor:pointer;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color)';
  var uiPopStijl = 'position:fixed;inset:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 16px';
  var uiPanStijl = 'position:relative;width:min(560px,100%);background:var(--card-background-color,#1f2128);border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5);padding:14px 16px;box-sizing:border-box;color:var(--primary-text-color)';
  // the fields of the battery details: label, unit, decimals, where the found value is, the value to start from while nothing is known
  var UI_VELDEN = [
    { k: 'capaciteit_kwh', nl: 'Capaciteit', en: 'Capacity', de: 'Kapazität', u: 'kWh', d: 2, g: 'capaciteit_kwh', s: 5.12 },
    { k: 'max_laden_w', nl: 'Maximaal laden', en: 'Maximum charge', de: 'Maximal laden', u: 'W', d: 0, g: 'max_laden_w', s: 2500 },
    { k: 'max_ontladen_w', nl: 'Maximaal ontladen', en: 'Maximum discharge', de: 'Maximal entladen', u: 'W', d: 0, g: 'max_ontladen_w', s: 2500 },
    { k: 'soc_min', nl: 'Laagste lading', en: 'Lowest level', de: 'Niedrigster Ladestand', u: '%', d: 0, g: 'soc_min', s: 10 },
    { k: 'soc_max', nl: 'Hoogste lading', en: 'Highest level', de: 'Höchster Ladestand', u: '%', d: 0, g: 'soc_max', s: 100 },
    { k: 'garantie_cycli', nl: 'Garantiecycli', en: 'Warranty cycles', de: 'Garantiezyklen', u: '', d: 0, gw: 'cycli', s: 6000 },
    { k: 'garantie_jaren', nl: 'Garantiejaren', en: 'Warranty years', de: 'Garantiejahre', u: 'jaar', d: 0, gw: 'jaren', s: 10 },
    { k: 'standby_w', nl: 'Standby-verbruik', en: 'Standby use', de: 'Standby-Verbrauch', u: 'W', d: 0, s: 25 },
    { k: 'rendement', nl: 'Rendement heen en terug', en: 'Round-trip efficiency', de: 'Wirkungsgrad hin und zurück', u: '%', d: 0, s: 85 }
  ];
  var UI_STANDBY = 25;
  var uiVeld = function (ent) { var m = /_(capaciteit_kwh|max_laden_w|max_ontladen_w|soc_min|soc_max|garantie_cycli|garantie_jaren|standby_w|rendement)$/.exec(String(ent || '')); return m ? UI_VELDEN.filter(function (f) { return f.k === m[1]; })[0] : null; };
  // the value in use for one field and where it comes from: own (a number > 0 was filled in), automatic (found by Pro: from the battery, the model or a standard) or unknown
  var uiStand = function (H, r) {
    var f = uiVeld(r.entity), s = H[r.entity], n = s ? Number(s.state) : NaN, gr = ((H[r.grenzen] || {}).attributes) || {}, bron, val;
    if (!f) return null;
    if (f.k === 'standby_w') return { f: f, w: isFinite(n) ? n : UI_STANDBY, bron: n === UI_STANDBY || !isFinite(n) ? 'automatisch' : 'eigen' };
    if (f.k === 'rendement') {  // (klus C) the efficiency of this unit: own value, else from its own counters (automatic), else the value filled in until there is a first valid day of counters
      if (isFinite(n) && n > 0) return { f: f, w: n, bron: 'eigen' };
      var rt = gr.rendement || {}; if (rt.waarde === null || rt.waarde === undefined || !isFinite(Number(rt.waarde))) return { f: f, w: null, bron: 'onbekend' };
      return { f: f, w: Number(rt.waarde), bron: rt.terugval ? 'ingevuld' : 'automatisch', rt: rt };
    }
    if (isFinite(n) && n > 0) return { f: f, w: n, bron: 'eigen' };
    if (f.gw) { var gw = gr.garantie || {}; val = gw[f.gw]; bron = (gw.bron || {})[f.k]; } else { val = gr[f.g]; bron = (gr.bron || {})[f.k]; }
    if (val === null || val === undefined || !isFinite(Number(val)) || bron === 'onbekend') return { f: f, w: null, bron: 'onbekend' };
    return { f: f, w: Number(val), bron: 'automatisch' };
  };
  var VPU = BatterijplanProVelden.prototype, rowU0 = VPU._row, wireU0 = VPU._wire, hassU = Object.getOwnPropertyDescriptor(VPU, 'hass');
  // the rows that read more than their own entity (the switch, the plan, the limits sensor) must make the card draw again when those change
  Object.defineProperty(VPU, 'hass', { configurable: true, get: function () { return this._h; }, set: function (h) {
    var x = JSON.stringify(this._c ? (this._rows(true) || []).filter(function (r) { return r && (r.auto || r.plan || r.grenzen || r.volg); }).map(function (r) {
      return [r.auto, r.tot, r.plan, r.grenzen].concat(r.volg || []).filter(Boolean).map(function (e) { var s = h.states[e]; return s ? [s.state, s.attributes] : null; }); }) : '');
    if (x !== this._xsig) { this._xsig = x; this._sig = null; }
    hassU.set.call(this, h);
  } });
  VPU._row = function (r, i) {
    if (r && r.type === 'prijsverschil') return this._rijPrijs(r, i);
    if (r && r.type === 'bonus') return this._rijBonus(r, i);
    if (r && r.type === 'autoveld') return this._rijAuto(r, i);
    return rowU0.call(this, r, i);
  };
  VPU._uiSlider = function (id, s, waarde, uit, tekst) {  // a slider with its value; ``uit``: grey and fixed
    var a = s.attributes || {};
    return '<div class="sl"><input type="range" data-px="' + id + '" min="' + (+a.min || 0) + '" max="' + (+a.max || 100) + '" step="' + (+a.step || 1) + '" value="' + waarde + '"' + (uit ? ' disabled style="opacity:.45"' : '') + '><b' + (uit ? ' style="opacity:.7"' : '') + '>' + esc(tekst) + '</b></div>';
  };
  VPU._rijPrijs = function (r, i) {  // (7) the switch above the slider: Pro decides the price difference, or you do
    var H = this._h.states, L = uiL(taalVan(this._h, this._c)), t = this._t(), s = H[r.entity], sw = H[r.auto], ps = uiPlan(H, r.plan, 'prijsverschil');
    if (!s || !sw) return '<div class="f na">' + this._naam(Object.assign({}, r, { hint: t.nietGevonden + ': ' + (s ? r.auto : r.entity) }), i) + '<span></span></div>';
    var aan = sw.state === 'on', nu = Number(ps.nu), adv = ps.advies === null || ps.advies === undefined ? null : Number(ps.advies), v = Number(s.state), toon = aan && isFinite(nu) ? nu : v, u = ' ' + (s.attributes.unit_of_measurement || 'ct');
    var dg = Number(ps.dagen) || 0, mn = Number(ps.min_dagen) || 7, wacht = adv === null ? '(' + dg + ' ' + L('van', 'of', 'von') + ' ' + mn + ' ' + L('dagen', 'days', 'Tage') + ')' : '';
    var regel = aan ? (adv === null ? L('Pro leert nog ', 'Pro is still learning ', 'Pro lernt noch ') + wacht + ', ' + L('nu ', 'now ', 'jetzt ') + uiNum(t, toon, 1) + u : L('Geleerd: ', 'Learned: ', 'Gelernt: ') + uiNum(t, adv, 1) + u)
      : L('Advies Pro: ', 'Pro advises: ', 'Pro-Empfehlung: ') + (adv === null ? L('nog geen ', 'none yet ', 'noch keine ') + wacht : uiNum(t, adv, 1) + u);
    return '<div class="f"><div class="nm"><div>' + esc(L('Pro bepaalt het prijsverschil', 'Pro decides the price difference', 'Pro bestimmt den Preisunterschied')) + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div></div>' +
      '<button class="tg' + (aan ? ' on' : '') + '" role="switch" aria-checked="' + aan + '" data-pa="1"></button></div>' +
      '<div class="f"><div class="nm"><div>' + esc(r.name || '') + '</div></div>' + this._uiSlider('pv', s, toon, aan, uiNum(t, toon, 1) + u) + '</div><div class="hulp" style="padding:0 2px 8px">' + esc(regel) + '</div>';
  };
  VPU._rijBonus = function (r, i) {  // (9) daytime bonus: sunrise to sunset (automatic, the times of today) or fixed hours
    var H = this._h.states, L = uiL(taalVan(this._h, this._c)), t = this._t(), van = H[r.entity], tot = H[r.tot], sw = H[r.auto], bn = uiPlan(H, r.plan, 'bonus');
    if (!van || !tot) return '<div class="f na">' + this._naam(Object.assign({}, r, { hint: t.nietGevonden + ': ' + r.entity }), i) + '<span></span></div>';
    var aan = !!sw && sw.state === 'on', hr = function (x) { return ('0' + Math.round(Number(x))).slice(-2) + ':00'; }, up = bn.zonop, down = bn.zononder, ho = function (v) { return v ? Number(String(v).slice(0, 2)) : 0; };
    var chip = function (k, on, tx) { return '<button class="chip' + (on ? ' on' : '') + '" data-bk="' + k + '">' + esc(tx) + '</button>'; };
    var tekstVan = aan ? (up ? up + ' · ' + L('zonsopkomst', 'sunrise', 'Sonnenaufgang') : L('tijden nog niet bekend', 'times not known yet', 'Zeiten noch nicht bekannt')) : hr(van.state);
    var tekstTot = aan ? (down ? down + ' · ' + L('zonsondergang', 'sunset', 'Sonnenuntergang') : L('tijden nog niet bekend', 'times not known yet', 'Zeiten noch nicht bekannt')) : hr(tot.state);
    return '<div class="f wide"><div class="nm" style="flex:0 0 auto"><div>' + esc(r.name || '') + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div></div></div>' +
      '<div class="chips" style="margin:0 0 8px">' + chip('auto', aan, L('Overdag = zonsopkomst tot zonsondergang (automatisch)', 'Daytime = sunrise to sunset (automatic)', 'Tagsüber = Sonnenaufgang bis Sonnenuntergang (automatisch)')) + chip('vast', !aan, L('Vaste uren', 'Fixed hours', 'Feste Stunden')) + '</div>' +
      '<div class="f"><div class="nm"><div>' + esc(L('Overdag van', 'Daytime from', 'Tagsüber von')) + '</div></div>' + this._uiSlider('bv', van, aan ? ho(up) : van.state, aan, tekstVan) + '</div>' +
      '<div class="f"><div class="nm"><div>' + esc(L('Overdag tot', 'Daytime until', 'Tagsüber bis')) + '</div></div>' + this._uiSlider('bt', tot, aan ? ho(down) : tot.state, aan, tekstTot) + '</div>';
  };
  VPU._rijAuto = function (r, i) {  // (6) one field of the battery details: the number Pro found, small label "automatisch" / "eigen waarde"; unknown says so instead of 0
    var H = this._h.states, L = uiL(taalVan(this._h, this._c)), t = this._t(), s = H[r.entity], st = uiStand(H, r);
    if (!s || !st) return '<div class="f na"><div class="nm"><div>' + esc(r.entity || '') + '</div></div><span></span></div>';
    var f = st.f, a = s.attributes || {}, tx = st.w === null ? L('onbekend, vul in', 'unknown, fill in', 'unbekannt, eintragen') : (f.k === 'standby_w' && st.w === 0 ? L('geen filter', 'no filter', 'kein Filter') : uiNum(t, st.w, f.d) + (f.u ? ' ' + f.u : ''));
    var lab = st.bron === 'eigen' ? L('eigen waarde', 'own value', 'eigener Wert') : st.bron === 'automatisch' ? L('automatisch', 'automatic', 'automatisch') : st.bron === 'ingevuld' ? L('ingevulde waarde, automatisch na de eerste meetdag', 'value filled in, automatic after the first day of readings', 'eingetragener Wert, automatisch nach dem ersten Messtag') : '';
    if (st.rt && st.bron === 'automatisch') lab += ' (' + st.rt.dagen + L(' dagen, ', ' days, ', ' Tage, ') + uiNum(t, st.rt.kwh, 0) + ' kWh)';
    return '<div class="f" data-av="' + f.k + '"><div class="nm"><div>' + esc(f[L('nl', 'en', 'de')]) + '</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px"><div class="stp"><button class="avb" data-nx="' + f.k + '|-1" aria-label="' + esc(t.minder) + '"></button><b' + (st.w === null ? ' style="color:#ff9800"' : '') + '>' + esc(tx) + '</b><button class="avb p" data-nx="' + f.k + '|1" aria-label="' + esc(t.meer) + '"></button></div>' +
      (lab ? '<small data-bron="' + st.bron + '" style="font-size:11px;color:' + (st.bron === 'eigen' ? '#0e7490' : 'var(--secondary-text-color)') + '">' + esc(lab) + '</small>' : '') + '</div></div>';
  };
  VPU._wire = function (rows) {
    wireU0.call(this, rows);
    var self = this, R = this.shadowRoot, Hn = function () { return (self._h || {}).states || {}; };  // read at the moment of the tap: the card may have been drawn again without a new wire
    if (rows.some(function (q) { return q && q.type === 'autoveld'; }) && !R.querySelector('style[data-ui]')) { var stl = document.createElement('style'); stl.setAttribute('data-ui', '1'); stl.textContent = '.avb::before{content:"\\2212"}.avb.p::before{content:"+"}'; R.appendChild(stl); }
    var pr = rows.filter(function (r) { return r && r.type === 'prijsverschil'; })[0], bo = rows.filter(function (r) { return r && r.type === 'bonus'; })[0];
    R.querySelectorAll('[data-pa]').forEach(function (b) { b.addEventListener('click', function () { if (pr) uiSet(self._h, 'switch', (Hn()[pr.auto] || {}).state === 'on' ? 'turn_off' : 'turn_on', { entity_id: pr.auto }); }); });
    R.querySelectorAll('[data-bk]').forEach(function (b) { b.addEventListener('click', function () { if (bo) uiSet(self._h, 'switch', b.dataset.bk === 'auto' ? 'turn_on' : 'turn_off', { entity_id: bo.auto }); }); });
    R.querySelectorAll('input[type=range][data-px]').forEach(function (inp) {
      var ent = inp.dataset.px === 'pv' && pr ? pr.entity : inp.dataset.px === 'bv' && bo ? bo.entity : inp.dataset.px === 'bt' && bo ? bo.tot : null;
      inp.addEventListener('pointerdown', function () { self._busy = ent; });
      inp.addEventListener('input', function () { var b = inp.nextElementSibling; if (b && !inp.disabled && ent) { var u = inp.dataset.px === 'pv' ? ' ' + ((Hn()[ent] || { attributes: {} }).attributes.unit_of_measurement || 'ct') : ''; b.textContent = inp.dataset.px === 'pv' ? inp.value + u : ('0' + inp.value).slice(-2) + ':00'; } });
      inp.addEventListener('change', function () { self._busy = null; if (ent && !inp.disabled) uiSet(self._h, 'number', 'set_value', { entity_id: ent, value: +inp.value }); });
    });
    R.querySelectorAll('[data-nx]').forEach(function (b) { b.addEventListener('click', function () {
      var p = b.dataset.nx.split('|'), r = rows.filter(function (q) { return q && q.type === 'autoveld' && uiVeld(q.entity) && uiVeld(q.entity).k === p[0]; })[0]; if (!r) return;
      var H = Hn(), st = uiStand(H, r), a = (H[r.entity] || { attributes: {} }).attributes, step = +a.step || 1, cur = st.w === null ? st.f.s : st.w, dec = String(step).indexOf('.') >= 0 ? String(step).split('.')[1].length : 0;
      var nv = Math.min(Math.max(+(cur + (+p[1]) * step).toFixed(dec), +a.min || 0), isFinite(+a.max) && +a.max > 0 ? +a.max : 1e9);
      if (nv <= 0 && st.f.k !== 'standby_w') return;  // 0 would mean "automatic" again: only the reset button does that
      uiSet(self._h, 'number', 'set_value', { entity_id: r.entity, value: nv });
    }); });
  };
  // (6) the button of an experiment (``experiment``: the switch) is hidden only when that switch is OFF (a switch that does not exist yet hides nothing); the button row is drawn again when a switch changes
  (function () {
    var KP = BatterijplanProKnoppen.prototype, zicht0 = KP._zichtbaar, hass0 = Object.getOwnPropertyDescriptor(KP, 'hass');
    KP._zichtbaar = function (k) { var s = k.experiment && (this._h.states || {})[k.experiment]; return zicht0.call(this, k) && !(s && s.state === 'off'); };
    Object.defineProperty(KP, 'hass', { configurable: true, get: hass0.get, set: function (h) {
      var xs = ((this._c && this._c.knoppen) || []).map(function (k) { var s = k.experiment && (h.states || {})[k.experiment]; return s ? s.state : ''; }).join('|');
      if (xs !== this._xs) { this._xs = xs; this._key = null; }
      hass0.set.call(this, h);
    } });
  })();
  // (8) the sources table when a sensor drops out: quality "ontbreekt" (red) or "verouderd (x min)" (orange, red from 30 minutes), buttons to look again or choose another sensor (they open the tile Sensoren),
  // and what Pro does meanwhile: without a grid meter the batteries wait on stand-by
  (function () {
    var BP = BatterijplanProBronnen.prototype, render0 = BP._render;
    BP._render = function () {
      render0.call(this);
      var h = this._h, R = this.shadowRoot, lg = taalVan(h, this._c), L = uiL(lg), s = (h.states || {})['sensor.hesc_v4t_bronnen'], at = (s && s.attributes) || {}, rows = Array.isArray(at.bronnen) ? at.bronnen : [];
      var trs = R.querySelectorAll('table tr');
      rows.forEach(function (x, i) {
        var tr = trs[i + 1], td = tr && tr.children[3]; if (!td || !x.kwaliteit || x.kwaliteit === 'actueel') return;
        if (x.kwaliteit === 'niet-actueel' && x.leeftijd_min !== undefined && x.leeftijd_min !== null) { td.textContent = L('verouderd', 'outdated', 'veraltet') + ' (' + x.leeftijd_min + ' min)'; td.style.color = x.leeftijd_min >= 30 ? '#ef4444' : '#f59e0b'; }
        else if (x.kwaliteit === 'ontbreekt') { td.textContent = L('ontbreekt', 'missing', 'fehlt'); td.style.color = '#ef4444'; }
        if (!/^(net|zon|laadpaal)$/.test(x.soort)) return;
        var b = document.createElement('div'); b.style.cssText = 'margin-top:4px;display:flex;gap:6px;flex-wrap:wrap';
        (x.kwaliteit === 'ontbreekt' ? [L('Opnieuw zoeken', 'Search again', 'Erneut suchen'), L('Andere sensor kiezen', 'Choose another sensor', 'Anderen Sensor wählen')] : [L('Andere sensor kiezen', 'Choose another sensor', 'Anderen Sensor wählen')]).forEach(function (tx, k) {
          var kn = document.createElement('button'); kn.textContent = tx; kn.setAttribute('data-bz', x.soort + '|' + k); kn.style.cssText = 'font:inherit;font-size:11px;padding:3px 10px;border-radius:999px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer';
          kn.addEventListener('click', function () { window.dispatchEvent(new CustomEvent('hv4t-tegel', { detail: { naam: 'Sensoren' } })); }); b.appendChild(kn);
        });
        td.appendChild(b);
      });
      var w = (at.waarschuwingen || []).filter(function (q) { return q.veilig_standby; })[0];
      if (w && R.querySelector('ha-card')) { var n = document.createElement('div'); n.setAttribute('data-standby', '1'); n.style.cssText = 'margin-top:8px;font-size:12px;color:#ef4444'; n.textContent = L('Zonder netmeting staan de batterijen op stand-by tot de meting terug is.', 'Without a grid measurement the batteries stay on standby until the measurement is back.', 'Ohne Netzmessung bleiben die Batterien im Standby, bis die Messung zurück ist.'); R.querySelector('ha-card').appendChild(n); }
    };
  })();
  // (3) cycles, the real capacity and the health from the battery monitor (marstek_capacity_monitor), only when it is installed: nothing is shown for what is not there
  VPU._monitorHtml = function (m, L) {
    if (!m || !m.bron) return '';
    var t = this._t(), lab = ' <small style="color:var(--secondary-text-color)">' + esc(L('automatisch', 'automatic', 'automatisch')) + ' (' + esc(m.bron) + ')</small>', rij = function (k, v, ems) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:2px 0"><span style="color:var(--secondary-text-color)">' + esc(k) + '</span><b>' + v + (ems ? '' : lab) + '</b></div>'; };
    var st = { good: L('goed', 'good', 'gut'), ok: L('goed', 'good', 'gut'), warning: L('let op', 'attention', 'Achtung'), red: L('slecht', 'poor', 'schlecht'), bad: L('slecht', 'poor', 'schlecht') }, g = m.gezondheid || {}, out = '';
    if (m.cycli !== null && m.cycli !== undefined) out += rij(L('Cycli', 'Cycles', 'Zyklen'), esc(uiNum(t, m.cycli, 1) + (m.garantie_cycli ? ' ' + L('van', 'of', 'von') + ' ' + uiNum(t, m.garantie_cycli, 0) : '') + (m.cycli_bron === 'ems' ? ' (' + t.vrEms + ')' : '')), m.cycli_bron === 'ems');
    if (m.capaciteit_gemeten_kwh !== null && m.capaciteit_gemeten_kwh !== undefined) out += rij(L('Echte capaciteit', 'Real capacity', 'Echte Kapazität'), esc(uiNum(t, m.capaciteit_gemeten_kwh, 2) + ' kWh' + (m.capaciteit_pct !== null && m.capaciteit_pct !== undefined ? ' (' + uiNum(t, m.capaciteit_pct, 0) + ' %)' : '') + (m.gemeten_bron === 'ems' ? ' (' + t.vrEms + ')' : '')), m.gemeten_bron === 'ems');
    if (m.gezondheid) out += rij(L('Gezondheid', 'Health', 'Zustand'), esc([g.status ? (st[g.status] || g.status) : null, g.cel ? L('celbalans ', 'cell balance ', 'Zellbalance ') + (st[g.cel] || g.cel) : null, g.celverschil_mv !== null && g.celverschil_mv !== undefined ? uiNum(t, g.celverschil_mv, 0) + ' mV' : null].filter(Boolean).join(' · ')));
    return out;
  };
  // (6) the battery pop-up: the same window as before, the fields as above; the block "Geldt nu" is gone
  VPU._batPop = function (r, gi) {
    var self = this, t = this._t(), lg = taalVan(this._h, this._c), L = uiL(lg);
    if (this._bpEl) return;
    var groups = this._groepen(r), g = groups[gi]; if (!g) return;
    var sel = 0, sc = document.createElement('div'), pn = document.createElement('div');
    sc.setAttribute('style', 'position:fixed;inset:0;z-index:' + Z_POP + ';background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px');
    pn.setAttribute('style', 'width:100%;max-width:640px;max-height:88vh;overflow:auto;border-radius:12px;background:var(--primary-background-color);box-shadow:0 8px 30px rgba(0,0,0,.5);padding:8px;display:flex;flex-direction:column;gap:8px;box-sizing:border-box');
    var kop = document.createElement('div'); kop.setAttribute('style', 'position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between');
    var mkb = function (tx) { var b = document.createElement('span'); b.textContent = tx; b.setAttribute('style', 'cursor:pointer;font-size:13px;color:var(--primary-color);padding:3px 12px;border:1px solid var(--divider-color);border-radius:999px'); return b; };
    var terug = mkb('‹ ' + t.terug), kruis = mkb('✕'), body = document.createElement('div'), velden = document.createElement('hesc-v4t-velden');
    var sluit = function () { document.removeEventListener('keydown', onKey); sc.remove(); self._bpEl = null; self._bpGeldt = null; }, onKey = function (e) { if (e.key === 'Escape') sluit(); };
    terug.addEventListener('click', sluit); kruis.addEventListener('click', sluit); sc.addEventListener('click', function (e) { if (e.target === sc) sluit(); });
    kop.appendChild(terug); kop.appendChild(kruis); pn.appendChild(kop); pn.appendChild(body); pn.appendChild(velden); sc.appendChild(pn);
    var knop = function (tx, fn) { var b = document.createElement('button'); b.textContent = tx; b.setAttribute('style', 'font:inherit;font-size:13px;padding:7px 16px;border-radius:999px;border:1.5px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer'); b.addEventListener('click', fn); return b; };
    var teken = function () {
      var it = g.items, x = it[sel], titel = it.length > 1 ? it.length + ' × Marstek' : x.u.naam;
      body.innerHTML = '<div style="font-size:18px;font-weight:700;display:flex;align-items:center;gap:10px">' + eigenIc('thuisbatterij') + '<span style="flex:1">' + esc(titel) + '</span>' + infoIc('data-i="1"', t.hoeLees) + '</div>' +
        '<div style="font-size:12px;color:var(--secondary-text-color);margin:4px 0 8px">' + esc(L('Per veld het getal dat Pro zelf vond. Verander je iets, dan staat er eigen waarde.', 'Per field the number Pro found itself. Change something and it says own value.', 'Pro zeigt pro Feld den Wert, den es selbst gefunden hat. Änderst du etwas, steht dort eigener Wert.')) + '</div>' +
        (it.length > 1 ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px">' + it.map(function (q, k) { return '<span data-u="' + k + '" style="cursor:pointer;font-size:13px;padding:4px 14px;border-radius:999px;border:1px solid ' + (k === sel ? '#0e7490' : 'var(--divider-color)') + ';background:' + (k === sel ? '#0e7490' : 'transparent') + ';color:' + (k === sel ? '#fff' : 'var(--secondary-text-color)') + '">' + esc(q.u.naam) + '</span>'; }).join('') + '</div>' : '') +
        '<div data-werk style="font-size:12px;margin:0 0 8px;padding:6px 10px;border-radius:8px;border:1px solid var(--divider-color)"></div><div data-mon style="font-size:13px;margin:0 0 8px;padding:6px 10px;border-radius:8px;border:1px solid var(--divider-color);display:none"></div><div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>';
      var vul = function () { var wk = body.querySelector('[data-werk]'), at = ((self._h.states || {})[x.u.grenzen] || {}).attributes || {}, wt = self._werkTekst(at, L); if (wk) { wk.textContent = wt; wk.style.display = wt ? '' : 'none'; }
        var mo = body.querySelector('[data-mon]'); if (mo) { var mt = self._monitorHtml(at.monitor, L); mo.innerHTML = mt; mo.style.display = mt ? '' : 'none'; } };
      self._bpGeldt = vul; vul();
      var ib = body.querySelector('[data-i]'); if (ib) ib.addEventListener('click', function () { infoVenster(body, t, t.hoeLees, L('In dit venster staan de gegevens van één batterij of van een groep gelijke batterijen. Pro leest zelf uit de batterij wat het kan vinden; daar staat dan **automatisch** bij en het volgt de batterij en wat Pro leert. Pas je een getal aan, dan staat er **eigen waarde**. Met **Alles terug naar automatisch** zet je eigen waarden terug. Kan Pro iets niet vinden, dan staat er **onbekend, vul in**.\n\nBij een groep kies je bovenaan de batterij die je aanpast en kun je de waarden met **Toepassen op alle** naar de andere gelijke batterijen kopiëren.', 'This window holds the data of one battery or of a group of equal batteries. Pro reads from the battery what it can find; it says **automatic** and follows the battery and what Pro learns. Change a number and it says **own value**. **Everything back to automatic** puts own values back. If Pro cannot find something it says **unknown, fill in**.\n\nFor a group you choose the battery you change at the top and can copy the values to the other equal batteries with **Apply to all**.', 'Dieses Fenster zeigt die Daten einer Batterie oder einer Gruppe gleicher Batterien. Pro liest aus der Batterie, was es finden kann; dann steht **automatisch** dabei und es folgt der Batterie und dem, was Pro lernt. Änderst du eine Zahl, steht dort **eigener Wert**. **Alles zurück auf automatisch** setzt eigene Werte zurück. Findet Pro etwas nicht, steht dort **unbekannt, eintragen**.\n\nBei einer Gruppe wählst du oben die Batterie, die du änderst, und kannst die Werte mit **Auf alle anwenden** auf die anderen gleichen Batterien kopieren.')); });
      body.querySelectorAll('[data-u]').forEach(function (el) { el.addEventListener('click', function () { sel = Number(el.getAttribute('data-u')); teken(); }); });
      var acts = body.querySelector('.acts');
      acts.appendChild(knop(L('Alles terug naar automatisch', 'Everything back to automatic', 'Alles zurück auf automatisch'), function () { x.u.rows.forEach(function (rw) { if (rw.entity.indexOf('number.') === 0) self._set('number', 'set_value', { entity_id: rw.entity, value: /_standby_w$/.test(rw.entity) ? UI_STANDBY : 0 }); }); }));
      if (it.length > 1) acts.appendChild(knop(L('Toepassen op alle ' + it.length, 'Apply to all ' + it.length, 'Auf alle ' + it.length + ' anwenden'), function () {
        var H = self._h.states; it.forEach(function (o, k) { if (k === sel) return; x.u.rows.forEach(function (rw, ri) { var von = H[rw.entity], naar = o.u.rows[ri]; if (!von || !naar) return;
          if (rw.entity.indexOf('number.') === 0) self._set('number', 'set_value', { entity_id: naar.entity, value: Number(von.state) }); else if (rw.entity.indexOf('switch.') === 0) self._set('switch', von.state === 'on' ? 'turn_on' : 'turn_off', { entity_id: naar.entity }); }); });
      }));
      var stuurRij = x.u.rows[x.u.rows.length - 1];
      velden.setConfig({ taal: lg, rows: x.u.rows.filter(function (rw) { return !(x.gevonden && rw === stuurRij); }).map(function (rw) {
        return rw === stuurRij ? Object.assign({}, rw, { name: L('Pro mag deze batterij sturen', 'Pro may steer this battery', 'Pro darf diese Batterie steuern') }) : uiVeld(rw.entity) ? { type: 'autoveld', entity: rw.entity, grenzen: x.u.grenzen } : rw; }) });
      velden.hass = self._h;
      var oud = pn.querySelector('[data-conf]'); if (oud) oud.remove();
      if (x.gevonden) {  // a battery Pro found itself: Pro steers it only after you confirmed it (for this very device); here you switch that on or off per battery
        var cf = document.createElement('div'); cf.setAttribute('data-conf', '1'); cf.setAttribute('style', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:1px solid var(--divider-color)');
        var lab = document.createElement('span'); lab.textContent = L('Pro mag deze batterij sturen', 'Pro may steer this battery', 'Pro darf diese Batterie steuern'); lab.setAttribute('style', 'flex:1;font-size:13px'); cf.appendChild(lab);
        var knopK = function (aan, tx) { var b2 = document.createElement('button'); b2.textContent = tx; b2.setAttribute('data-conf-' + (aan ? 'aan' : 'uit'), '1'); b2.addEventListener('click', function () {
          self._set('text', 'set_value', { entity_id: 'text.hesc_v4t_bevestigd_' + x.u.key.toLowerCase(), value: aan ? x.apparaat : '' }); if (aan) self._set('switch', 'turn_on', { entity_id: stuurRij.entity }); }); return b2; };
        var kAan = knopK(true, L('Ja', 'Yes', 'Ja')), kUit = knopK(false, L('Nee (Schaduw)', 'No (Shadow)', 'Nein (Schatten)'));
        var ver = function () { var a = (((self._h.states || {})['sensor.hesc_v4t_live'] || {}).attributes || {}).eenheden || [], e = (Array.isArray(a) ? a : []).filter(function (q) { return q.id === x.u.key; })[0] || {};
          [[kAan, !!e.bevestigd], [kUit, !e.bevestigd]].forEach(function (p) { p[0].setAttribute('style', 'font:inherit;font-size:13px;padding:5px 14px;border-radius:999px;cursor:pointer;border:1.5px solid #0e7490;background:' + (p[1] ? '#0e7490' : 'transparent') + ';color:' + (p[1] ? '#fff' : 'var(--primary-text-color)')); }); };
        cf.appendChild(kAan); cf.appendChild(kUit); pn.insertBefore(cf, velden); ver();
        self._bpGeldt = function () { vul(); ver(); };
      }
    };
    document.body.appendChild(sc); document.addEventListener('keydown', onKey); this._bpEl = velden; this._bpClose = sluit; teken();
  };

  // EMS-START (21-11-2026, ; demo board first): koppeling v1.1 stap A. The tile Aansluiten op EMS: the question "Zal ik aansluiten op het EMS?" (only when Pro found another SatScan app or a sensor with ems_naam,
  // and it was not answered yet) with Ja / Nee, and the switch. Pro itself looks for something to connect to; this element only shows what Pro says (the attribute ems of the sensor Bronnen) and changes Pro's own two switches
  // (Aansluiten op EMS, and "the question was answered") through uiSet. Ja = both switches on, Nee = only the answered one: it stays off and is not asked again. The register Bronnen says 'via EMS' or 'eigen waarde'.
  var emsGev = function (H) { return ((((H || {})['sensor.hesc_v4t_bronnen'] || {}).attributes || {}).ems) || {}; };
  var emsAppNaam = function (d) { return { hesc_v4: 'EV-Control Pro', marstek_capacity_monitor: 'Marstek Capacity Monitor', satscan_hub: 'EMS Command Pro' }[d] || 'SatScan'; };  // (21-11-2026) the three apps are named; any other is just a SatScan app
  var emsBron = function (h, c, b) { var L = uiL(taalVan(h, c)); return b === 'ems' ? ' (' + L('via EMS', 'via EMS', 'über EMS') + ')' : b === 'eigen' ? ' (' + L('eigen waarde', 'own value', 'eigener Wert') + ')' : ''; };
  var emsCycli = function (h, c) { return uiL(taalVan(h, c))('Cycli', 'Cycles', 'Zyklen'); };
  class BatterijplanProEms extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; if (this._h) this._render(); }
    getCardSize() { return 5; }
    set hass(h) {
      this._h = h; if (!this._c) return;
      var H = h.states || {}, sig = JSON.stringify([emsGev(H), (H['switch.hesc_v4t_ems_aansluiten'] || {}).state, taalVan(h, this._c), h.themes && h.themes.darkMode]);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var self = this, h = this._h, H = h.states || {}, L = uiL(taalVan(h, this._c)), G = emsGev(H), aan = (H['switch.hesc_v4t_ems_aansluiten'] || {}).state === 'on';
      var gev = (G.apps && G.apps.length) ? G.apps.map(emsAppNaam).join(', ') : (G.ems_namen ? L('een sensor met het kenmerk ems_naam', 'a sensor with the attribute ems_naam', 'ein Sensor mit dem Attribut ems_naam') : '');
      var vraag = G.vraag ? '<div class="q"><b>' + esc(L('Zal ik aansluiten op het EMS?', 'Shall I connect to the EMS?', 'Soll ich mich mit dem EMS verbinden?')) + '</b><div class="u">' + esc(L('Pro vond: ', 'Pro found: ', 'Pro fand: ') + gev + '. ' +
        L('Bij ja deelt Pro zijn plan, voordeel, ruimte en de waarde van opslaan met de andere apps en leest hij de capaciteit en de cycli van de batterijen daar. Bij nee blijft alles zoals het is.', 'With yes, Pro shares its plan, benefit, room and the value of storing with the other apps and reads the capacity and cycles of the batteries there. With no, everything stays as it is.', 'Bei Ja teilt Pro seinen Plan, Vorteil, Platz und den Wert des Speicherns mit den anderen Apps und liest dort Kapazität und Zyklen der Batterien. Bei Nein bleibt alles wie es ist.')) + '</div>' +
        '<div class="sg"><button data-ja>' + esc(L('Ja', 'Yes', 'Ja')) + '</button><button data-nee>' + esc(L('Nee', 'No', 'Nein')) + '</button></div></div>' : '';
      var stand = aan ? L('Aangesloten: Pro publiceert zijn gedeelde gegevens (plan, voordeel vandaag, voordeel totaal, ruimte, waarde opslaan nu) en leest de capaciteit en de cycli per batterij van andere apps en rekent ermee (de gemeten capaciteit in het plan, de cycli in slijtage en garantie). Ontbreekt zo\'n gegeven of is het niet actueel, dan gebruikt Pro zijn eigen waarde.',
        'Connected: Pro publishes its shared data (plan, benefit today, benefit total, room, value of storing now) and reads the capacity and cycles per battery from other apps and calculates with them (the measured capacity in the plan, the cycles in wear and warranty). If such a figure is missing or not current, Pro uses its own value.',
        'Verbunden: Pro veröffentlicht seine gemeinsamen Daten (Plan, Vorteil heute, Vorteil gesamt, Platz, Wert des Speicherns jetzt) und liest Kapazität und Zyklen je Batterie aus anderen Apps und rechnet damit (die gemessene Kapazität im Plan, die Zyklen bei Verschleiß und Garantie). Fehlt ein solcher Wert oder ist er nicht aktuell, nutzt Pro seinen eigenen Wert.')
        : L('Uit: Pro werkt los van andere apps, zonder extra sensoren en zonder iets van andere apps te lezen.', 'Off: Pro works on its own, without extra sensors and without reading anything from other apps.', 'Aus: Pro arbeitet für sich, ohne zusätzliche Sensoren und ohne etwas aus anderen Apps zu lesen.');
      this.shadowRoot.innerHTML = '<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:14px 16px}h3{margin:0 0 6px;font-size:17px}.u{font-size:12px;color:var(--secondary-text-color);margin-top:4px}.r{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;padding:6px 0}' +
        '.q{margin:10px 0;padding:10px 12px;border-radius:12px;border:1.5px solid #0e7490;background:color-mix(in srgb,#0e7490 10%,transparent)}' +
        '.tg{width:44px;height:24px;border-radius:12px;border:0;background:rgba(148,163,184,.4);position:relative;cursor:pointer}.tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.tg.on{background:#0e7490}.tg.on::after{left:23px}' +
        '.sg{display:flex;gap:8px;margin:10px 0 2px}.sg button{font:inherit;font-size:13px;padding:7px 22px;border-radius:999px;border:1.5px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer}.sg button[data-ja]{background:color-mix(in srgb,#0e7490 25%,transparent);font-weight:600}</style>' +
        '<ha-card><h3>' + esc(L('Aansluiten op EMS', 'Connect to the EMS', 'Mit dem EMS verbinden')) + '</h3>' + vraag +
        '<div class="r"><span>' + esc(L('Aansluiten op EMS', 'Connect to the EMS', 'Mit dem EMS verbinden')) + '</span><button class="tg' + (aan ? ' on' : '') + '" role="switch" aria-checked="' + aan + '" data-aan="1"></button></div>' +
        '<div class="u">' + esc(stand) + '</div>' + (gev && !G.vraag ? '<div class="u">' + esc(L('Gevonden: ', 'Found: ', 'Gefunden: ') + gev) + '</div>' : '') + '</ha-card>';
      var R = this.shadowRoot, sw = function (e, on) { uiSet(h, 'switch', on ? 'turn_on' : 'turn_off', { entity_id: 'switch.hesc_v4t_' + e }); };
      R.querySelector('[data-aan]').addEventListener('click', function () { sw('ems_gevraagd', true); sw('ems_aansluiten', !aan); });  // the first call stores that the question is answered; connecting reloads Pro, so it goes second
      var ja = R.querySelector('[data-ja]'), nee = R.querySelector('[data-nee]');
      if (ja) ja.addEventListener('click', function () { sw('ems_gevraagd', true); sw('ems_aansluiten', true); });
      if (nee) nee.addEventListener('click', function () { sw('ems_gevraagd', true); });
    }
  }
  if (!customElements.get('hesc-v4t-ems')) customElements.define('hesc-v4t-ems', BatterijplanProEms);
  // EMS-EINDE

  // (8) Slijtage verdelen: the pop-up of the tile. Season, which battery leads now, the next switch and the way of every month (a tap goes round: week, half hour, day)
  class BatterijplanProWissel extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; if (this._h) this._render(); }
    getCardSize() { return 6; }
    set hass(h) {
      this._h = h; if (!this._c) return;
      var H = h.states || {}, sig = JSON.stringify([(H['switch.hesc_v4t_slijtage_aan'] || {}).state, (H['select.hesc_v4t_slijtage_wissel'] || {}).state, uiPlan(H, 'sensor.hesc_v4t_plan', 'wissel'), (H['sensor.hesc_v4t_live'] || {}).attributes && H['sensor.hesc_v4t_live'].attributes.eenheden, taalVan(h, this._c)]);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var self = this, h = this._h, H = h.states || {}, lg = taalVan(h, this._c), L = uiL(lg), t = TXT[lg], w = uiPlan(H, 'sensor.hesc_v4t_plan', 'wissel'), aan = (H['switch.hesc_v4t_slijtage_aan'] || {}).state === 'on';
      var wis = (H['select.hesc_v4t_slijtage_wissel'] || {}).state === 'week' ? 'week' : 'dag', gr = w.grenzen || {}, wk = w.werkend || {};
      var rit = { dag: L('per dag', 'per day', 'pro Tag'), week: L('per week', 'per week', 'pro Woche') };
      var nm = function (ids) { return ids && ids.length ? ids.map(function (k) { return uiNaam(H, k); }).join(' + ') : L('geen', 'none', 'keine'); };
      var volg = !w.volgende_ts ? '–' : new Date(Number(w.volgende_ts) * 1000).toLocaleString(t.loc, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      var kw = function (x) { return x ? Math.round(x).toLocaleString(t.loc) + ' W' : '–'; };
      var stand = !aan ? '<div class="u" style="margin:10px 0">' + esc(L('Slijtage verdelen is uit. Alle batterijen helpen dan samen, zonder om beurten voor te gaan.', 'Wear balancing is off. All batteries then help together, without taking turns to lead.', 'Verschleißverteilung ist aus. Alle Batterien helfen dann zusammen, ohne abwechselnd zu führen.')) + '</div>' :
        '<div style="display:grid;gap:6px;margin:10px 0">' +
        '<div class="r"><span>' + esc(L('Nu voorop', 'Leading now', 'Jetzt vorn')) + '</span><b>' + (w.voorgaand ? esc(uiNaam(H, w.voorgaand)) : '–') + '</b></div>' +
        '<div class="r"><span>' + esc(L('Volgende wissel van voorop', 'Next change of leader', 'Nächster Wechsel der Führung')) + '</span><b>' + esc(volg) + '</b></div>' +
        Object.keys(w.cycli || {}).sort().map(function (k) { var c = w.cycli[k] || {}; if (c.totaal === null || c.totaal === undefined) return ''; return '<div class="r"><span>' + esc(L('Cycli', 'Cycles', 'Zyklen') + ' ' + uiNaam(H, k)) + '</span><b>' + esc(Number(c.totaal).toLocaleString(t.loc, { maximumFractionDigits: 1 }) + (c.garantie ? ' ' + L('van', 'of', 'von') + ' ' + Number(c.garantie).toLocaleString(t.loc, { maximumFractionDigits: 0 }) : '') + (c.bron === 'ems' ? ' (' + t.vrEms + ')' : '')) + '</b></div>'; }).join('') +
        (w.minste_cycli_vaker ? '<div class="u" style="margin:2px 0 4px">' + esc(uiNaam(H, w.minste_cycli_vaker) + ' ' + L('heeft de minste cycli en gaat daarom iets vaker voorop (binnen dezelfde wisselregels: per dag of per week).', 'has the fewest cycles and therefore leads a little more often (within the same rules: per day or per week).', 'hat die wenigsten Zyklen und führt deshalb etwas öfter (innerhalb derselben Regeln: pro Tag oder pro Woche).')) + '</div>' : '') +
        '<div class="r"><span>' + esc(L('Nu aan het werk, ontladen', 'Working now, discharging', 'Jetzt im Einsatz, Entladen')) + '</span><b>' + esc(nm(wk.ontladen)) + '</b></div>' +
        '<div class="r"><span>' + esc(L('Nu aan het werk, laden', 'Working now, charging', 'Jetzt im Einsatz, Laden')) + '</span><b>' + esc(nm(wk.laden)) + '</b></div>' +
        '<div class="r"><span>' + esc(L('Tweede batterij erbij boven', 'Second battery joins above', 'Zweite Batterie kommt dazu ab')) + '</span><b>' + esc(kw(gr.ontladen_w) + ' ' + L('ontladen', 'discharging', 'Entladen') + ' · ' + kw(gr.laden_w) + ' ' + L('laden', 'charging', 'Laden')) + ' (' + esc(L('automatisch', 'automatic', 'automatisch')) + ')</b></div>' +
        '<div class="r"><span>' + esc(L('Eruit weer onder', 'Leaves again below', 'Geht wieder raus unter')) + '</span><b>' + esc((gr.terug_pct || 70) + ' % ' + L('van die grens', 'of that limit', 'dieser Grenze')) + '</b></div>' +
        '<div class="r"><span>' + esc(L('Minimaal tussen wissels', 'At least between switches', 'Mindestens zwischen Wechseln')) + '</span><b>' + esc((gr.min_wissel_min || 10) + ' min') + '</b></div></div>';
      this.shadowRoot.innerHTML = '<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:14px 16px}h3{margin:0 0 6px;font-size:17px}.u{font-size:12px;color:var(--secondary-text-color)}.r{display:flex;justify-content:space-between;gap:12px;font-size:14px;border-bottom:1px solid var(--divider-color);padding:4px 0}.r span{color:var(--secondary-text-color)}' +
        '.tg{width:44px;height:24px;border-radius:12px;border:0;background:rgba(148,163,184,.4);position:relative;cursor:pointer}.tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.tg.on{background:#0e7490}.tg.on::after{left:23px}' +
        '.sg{display:flex;gap:8px;margin:8px 0}.sg button{font:inherit;font-size:13px;padding:7px 18px;border-radius:999px;border:1.5px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer}.sg button.on{background:color-mix(in srgb,#0e7490 25%,transparent);font-weight:600}</style><ha-card>' +
        '<h3>' + esc(L('Slijtage verdelen', 'Balance the wear', 'Verschleiß verteilen')) + '</h3><div class="u">' + esc(L('Bij lage vraag werkt één batterij, want één batterij op hoger vermogen verliest minder dan twee op laag vermogen. De tweede komt erbij als de vraag hoger wordt, zodat het vermogen er altijd is. Welke batterij voorop gaat wisselt, zodat ze evenveel werk doen.', 'At low demand one battery works, because one battery at higher power loses less than two at low power. The second joins when the demand gets higher, so the power is always there. Which battery leads changes, so they do the same amount of work.', 'Bei niedrigem Bedarf arbeitet eine Batterie, denn eine Batterie bei höherer Leistung verliert weniger als zwei bei niedriger Leistung. Die zweite kommt dazu, wenn der Bedarf steigt, damit die Leistung immer da ist. Welche Batterie vorangeht, wechselt, damit sie gleich viel arbeiten.')) + '</div>' +
        '<div class="r" style="margin-top:8px"><span>' + esc(L('Slijtage verdelen', 'Balance the wear', 'Verschleiß verteilen')) + '</span><button class="tg' + (aan ? ' on' : '') + '" role="switch" aria-checked="' + aan + '" data-aan="1"></button></div>' + stand +
        '<div class="u" style="margin-top:10px">' + esc(L('Welke batterij voorop gaat, wisselt', 'Which battery leads, changes', 'Welche Batterie vorangeht, wechselt')) + '</div>' +
        '<div class="sg"><button data-w="dag" class="' + (wis === 'dag' ? 'on' : '') + '">' + esc(L('Per dag', 'Per day', 'Pro Tag')) + '</button><button data-w="week" class="' + (wis === 'week' ? 'on' : '') + '">' + esc(L('Per week', 'Per week', 'Pro Woche')) + '</button></div>' + uiStdKnop(this._c) + '</ha-card>';
      var R = this.shadowRoot, set = function (d, s, e, v) { uiSet(h, d, s, v === undefined ? { entity_id: e } : { entity_id: e, option: v }); };
      R.querySelector('[data-aan]').addEventListener('click', function () { set('switch', aan ? 'turn_off' : 'turn_on', 'switch.hesc_v4t_slijtage_aan'); });
      R.querySelectorAll('[data-w]').forEach(function (b) { b.addEventListener('click', function () { set('select', 'select_option', 'select.hesc_v4t_slijtage_wissel', b.dataset.w); }); });
      uiStdKlik(R, this._c, function (d) { (d.acties || []).forEach(function (a) { uiSet(h, a.domein, a.dienst, a.data || {}); }); });
    }
  }
  if (!customElements.get('hesc-v4t-wissel')) customElements.define('hesc-v4t-wissel', BatterijplanProWissel);

  // (3) the window Rapport en back-up: the report page, when it was made, the last back-up, and Melden (bug, wish or new device) to the repo
  class BatterijplanProRapport extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '', uitvoering: 'sensor.hesc_v4t_uitvoering', backup: 'sensor.hesc_v4t_laatste_backup' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; if (this._h) this._render(); }
    getCardSize() { return 6; }
    disconnectedCallback() { if (this._sluitMeld) this._sluitMeld(); }
    set hass(h) {
      this._h = h; if (!this._c) return;
      var H = h.states || {}, sig = JSON.stringify([(H[this._c.uitvoering] || {}).attributes && [H[this._c.uitvoering].attributes.rapport_gemaakt, H[this._c.uitvoering].attributes.rapport, H[this._c.uitvoering].attributes.meld_url], H[this._c.backup], taalVan(h, this._c)]);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _tijd(txt, sep) {  // day-month and the time, written the same way in every browser; null when there is no date
      var d = txt && txt !== 'unknown' && txt !== 'unavailable' ? new Date(txt) : null, p2 = function (n) { return ('0' + n).slice(-2); };
      return d && isFinite(d.getTime()) ? p2(d.getDate()) + sep + p2(d.getMonth() + 1) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : null;
    }
    _render() {
      var self = this, h = this._h, H = h.states || {}, lg = taalVan(h, this._c), L = uiL(lg), t = TXT[lg], ua = ((H[this._c.uitvoering] || {}).attributes) || {}, bk = H[this._c.backup], sep = t.loc === 'de-DE' ? '.' : t.loc === 'en-GB' ? '/' : '-';
      var gemaakt = this._tijd(ua.rapport_gemaakt, sep), bt = bk ? this._tijd(bk.state, sep) : null;
      var btx = bt ? bt + ((bk.attributes || {}).aantal ? ' · ' + bk.attributes.aantal + ' ' + t.bkAantal : '') : t.bkGeen;
      this.shadowRoot.innerHTML = '<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:14px 16px}h3{margin:0 0 8px;font-size:17px}h4{margin:14px 0 6px;font-size:14px;color:var(--secondary-text-color)}.u{font-size:12px;color:var(--secondary-text-color)}' +
        '.r{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;border-bottom:1px solid var(--divider-color);padding:6px 0}.r span{color:var(--secondary-text-color)}.b{font:inherit;font-size:13px;padding:8px 18px;border-radius:999px;border:1.5px solid #0e7490;background:#0e7490;color:#fff;cursor:pointer;margin-top:8px}.b.l{background:transparent;color:var(--primary-text-color)}</style><ha-card>' +
        '<h3>' + esc(L('Rapport', 'Report', 'Bericht')) + '</h3>' +
        '<div class="r"><span>' + esc(L('Rapport gemaakt', 'Report made', 'Bericht erstellt')) + '</span><b>' + esc(gemaakt || L('nog niet gemaakt', 'not made yet', 'noch nicht erstellt')) + '</b></div>' +
        '<div class="u" style="margin-top:6px">' + esc(L('Het rapport wordt gemaakt op het moment dat je het opent; er wordt niets bewaard. Het bevat sensornamen: lees het na voordat je het deelt.', 'The report is made the moment you open it; nothing is stored. It holds sensor names: read it before you share it.', 'Der Bericht wird beim Öffnen erstellt; es wird nichts gespeichert. Er enthält Sensornamen: lies ihn, bevor du ihn teilst.')) + '</div>' +
        '<button class="b" data-rap="open">' + esc(L('Rapport openen', 'Open report', 'Bericht öffnen')) + '</button><div class="u" data-fout style="color:#ff9800;margin-top:6px"></div>' +
        '<h4>' + esc(L('Melden', 'Report to the developer', 'Melden')) + '</h4><div class="u">' + esc(L('Een bug, een wens of een nieuw apparaat dat Pro nog niet kent: meld het in de repo van Pro.', 'A bug, a wish or a new device Pro does not know yet: report it in the repo of Pro.', 'Ein Fehler, ein Wunsch oder ein neues Gerät, das Pro noch nicht kennt: melde es im Repo von Pro.')) + '</div>' +
        '<button class="b l" data-meld="1">' + esc(L('Iets melden', 'Report something', 'Etwas melden')) + '</button></ha-card>';
      var R = this.shadowRoot;
      R.querySelector('[data-rap]').addEventListener('click', function () {
        var pad = String(ua.rapport || ''), fout = function () { var f = R.querySelector('[data-fout]'); if (f) f.textContent = t.rpFout; }, wnd;
        if (!/^\/api\/hesc_v4t\/report\/[A-Za-z0-9]+\/full$/.test(pad)) { fout(); return; }
        wnd = window.open('about:blank', '_blank');
        h.callWS({ type: 'auth/sign_path', path: pad, expires: 600 }).then(function (r) { if (wnd) wnd.location.href = r.path; else window.location.href = r.path; }).catch(function () { if (wnd) wnd.close(); fout(); });
      });
      R.querySelector('[data-meld]').addEventListener('click', function () { self._meld(ua, L, lg); });
    }
    _meld(ua, L, lg, delen) {  // the pop-up: kind, text (and the model for a new device); the button opens the new-message page of the repo with the message filled in. No names, no addresses.
      if (document.querySelector('[data-hv4t-meldpop]')) return;
      var self = this, soort = delen ? 'apparaat' : 'bug', tekst = '', model = delen ? String(delen.merk || '') + ' ' + String(delen.model || '') : '', pop = document.createElement('div');
      var SOORT = [['bug', L('Bug', 'Bug', 'Fehler'), L('Bug', 'Bug', 'Fehler')], ['wens', L('Wens', 'Wish', 'Wunsch'), L('Wens', 'Wish', 'Wunsch')], ['apparaat', L('Nieuw apparaat', 'New device', 'Neues Gerät'), L('Nieuw apparaat', 'New device', 'Neues Gerät')]];
      pop.setAttribute('data-hv4t-meldpop', '1'); pop.setAttribute('style', uiPopStijl);
      var sluit = function () { document.removeEventListener('keydown', onKey); pop.remove(); self._sluitMeld = null; }, onKey = function (e) { if (e.key === 'Escape') sluit(); };
      this._sluitMeld = sluit;
      var teken = function () {
        pop.innerHTML = '<div style="' + uiPanStijl + '"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><button data-terug="1" style="' + uiPil + '">‹ ' + esc(L('Terug', 'Back', 'Zurück')) + '</button><button data-x="1" aria-label="' + esc(L('Sluiten', 'Close', 'Schließen')) + '" style="font:inherit;font-size:18px;background:none;border:0;color:var(--primary-text-color);cursor:pointer">✕</button></div>' +
          '<div style="font-size:17px;font-weight:600;margin-bottom:8px">' + esc(L('Iets melden', 'Report something', 'Etwas melden')) + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + SOORT.map(function (s) { return '<button data-soort="' + s[0] + '" style="' + uiPil + (s[0] === soort ? ';background:#0e7490;border-color:#0e7490;color:#fff' : '') + '">' + esc(s[1]) + '</button>'; }).join('') + '</div>' +
          (soort === 'apparaat' ? '<input data-model="1" placeholder="' + esc(L('Merk en model van de batterij', 'Make and model of the battery', 'Marke und Modell der Batterie')) + '" style="width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);margin-bottom:8px" value="' + esc(model) + '">' : '') +
          '<textarea data-tekst="1" rows="5" placeholder="' + esc(soort === 'bug' ? L('Wat ging er mis? Wat verwachtte je?', 'What went wrong? What did you expect?', 'Was ging schief? Was hast du erwartet?') : soort === 'wens' ? L('Wat wil je dat Pro kan?', 'What do you want Pro to do?', 'Was soll Pro können?') : L('Wat voor apparaat is het en wat moet Pro ermee?', 'What kind of device is it and what should Pro do with it?', 'Was für ein Gerät ist es und was soll Pro damit tun?')) + '" style="width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color)">' + esc(tekst) + '</textarea>' +
          (delen && soort === 'apparaat' ? '<div style="font-size:12px;margin:8px 0 2px"><b>' + esc(L('Dit wordt gedeeld (anoniem):', 'This is shared (anonymous):', 'Das wird geteilt (anonym):')) + '</b></div><pre data-delen style="font-size:11px;max-height:160px;overflow:auto;margin:0;padding:8px;border-radius:8px;background:rgba(148,163,184,.12)">' + esc(JSON.stringify(delen, null, 1)) + '</pre>' : '') +
          '<div style="font-size:12px;color:var(--secondary-text-color);margin:8px 0">' + esc(L('Er staan geen namen of adressen in de melding, alleen wat je hier typt en de versie van Pro. Je kunt hem nog aanpassen voor je hem verstuurt.', 'The message holds no names or addresses, only what you type here and the version of Pro. You can still edit it before you send it.', 'Die Meldung enthält keine Namen oder Adressen, nur was du hier tippst und die Version von Pro. Du kannst sie vor dem Senden noch ändern.')) + '</div>' +
          '<button data-stuur="1" style="font:inherit;font-size:14px;padding:9px 20px;border-radius:999px;border:0;background:#0e7490;color:#fff;cursor:pointer">' + esc(L('Openen in de repo', 'Open in the repo', 'Im Repo öffnen')) + '</button></div>';
        var knop = pop.querySelector('[data-stuur]'), ok = function () { knop.disabled = !tekst.trim() || (soort === 'apparaat' && !model.trim()); knop.style.opacity = knop.disabled ? '.45' : '1'; }; ok();
        pop.querySelector('[data-terug]').addEventListener('click', sluit); pop.querySelector('[data-x]').addEventListener('click', sluit);
        pop.querySelectorAll('[data-soort]').forEach(function (b) { b.addEventListener('click', function () { soort = b.dataset.soort; teken(); }); });
        pop.querySelector('[data-tekst]').addEventListener('input', function (e) { tekst = e.target.value; ok(); });
        var mo = pop.querySelector('[data-model]'); if (mo) mo.addEventListener('input', function (e) { model = e.target.value; ok(); });
        knop.addEventListener('click', function () {
          if (knop.disabled || !/^https?:\/\//.test(String(ua.meld_url || ''))) return;
          var s = SOORT.filter(function (q) { return q[0] === soort; })[0], kort = tekst.trim().split('\n')[0].slice(0, 60);
          var body = tekst.trim() + (soort === 'apparaat' ? '\n\n' + L('Merk en model: ', 'Make and model: ', 'Marke und Modell: ') + model.trim() : '') + (delen && soort === 'apparaat' ? '\n\n```json\n' + JSON.stringify(delen, null, 1) + '\n```' : '') + '\n\n---\nBatterijplan Pro ' + String(ua.versie || '') + ' · ' + lg;
          window.open(ua.meld_url + '?title=' + encodeURIComponent('[' + s[2] + '] ' + kort) + '&body=' + encodeURIComponent(body), '_blank', 'noopener'); sluit();
        });
      };
      pop.addEventListener('click', function (e) { if (e.target === pop) sluit(); });
      document.addEventListener('keydown', onKey); document.body.appendChild(pop); teken();
    }
  }
  if (!customElements.get('hesc-v4t-rapport')) customElements.define('hesc-v4t-rapport', BatterijplanProRapport);

  // CONTRACTMODEL-START (klus F, ; demo board first): the contract model of docs 11 as rows of one tile. The blocks (bonus, floor, network tariff, ...) are shown only when they
  // are relevant for the country of Home Assistant (or the choice in the settings), the region in Belgium and the contract, or when "Alles tonen" is on, or when one of their settings is already in use.
  // The table of blocks and the supplier profiles come with the rows (made from the same data as the tests); a profile sets its values in one go and the rows say "automatisch" or "eigen waarde".
  var cmSt = function (h, id) { var s = ((h || {}).states || {})[id]; return s ? String(s.state) : ''; };
  var cmLand = function (h) { var v = cmSt(h, 'select.hesc_v4t_prijs_land'); return /^[a-z]{2}$/.test(v) ? v : String((((h || {}).config || {}).country) || 'nl').toLowerCase(); };
  var cmGelijk = function (a, b) { if (typeof b === 'boolean') return (a === 'on') === b; var na = parseFloat(a); if (typeof b === 'number' && isFinite(na)) return Math.abs(na - b) < 1e-6; return String(a) === String(b); };
  var cmCm = function (rows) { return (rows || []).filter(function (x) { return x && x.type === 'cm'; })[0] || null; };
  var cmRegio = function (h, cm, land) { return land === 'be' ? (cmSt(h, cm.vl) === 'on' ? 'vlaanderen' : 'wallonie') : ''; };
  var cmZichtbaar = function (h, cm, b) {  // (26-11-2026) Alles tonen follows the country and the kind of contract too; it only shows both Belgian regions (contractmodel.visible)
    var land = cmLand(h), ct = cmSt(h, cm.contract) === 'dynamisch' ? 'dynamisch' : 'vast', cts = b.contracten ? b.contracten.split(',') : [];
    if (cts.length && cts.indexOf(ct) < 0) return false;
    var gebruikt = Object.keys(b.neutraal || {}).some(function (e) { var s = cmSt(h, e); return s !== '' && s !== 'unknown' && s !== 'unavailable' && !cmGelijk(s, b.neutraal[e]); });
    if (gebruikt) return true;
    var lds = b.landen ? b.landen.split(',') : []; if (lds.length && lds.indexOf(land) < 0) return false;
    if (cmSt(h, cm.tonen) === 'on') return true;
    return !b.regio || land !== 'be' || cmRegio(h, cm, land) === b.regio;  // the region only splits Belgium
  };
  var cmToon = function (h, r, cm) {
    if (!r || !r.toon || !cm || !h) return true;
    var b = r.toon.blok && cm.blokken.filter(function (x) { return x.id === r.toon.blok; })[0];
    if (b && !cmZichtbaar(h, cm, b)) return false;
    if (!r.toon.als) return true;
    var als = function (ruim) { return r.toon.als.some(function (g) { return g.every(function (c) {
      if (ruim && c.entity !== '@land' && c.entity !== cm.contract) return true;  // Alles tonen: only the country and the kind of contract still count
      var v = c.entity === '@land' ? cmLand(h) : cmSt(h, c.entity);
      if (c.state) return c.state.indexOf(v) >= 0;
      return v !== '' && v !== 'unknown' && v !== 'unavailable' && (c.niet || []).every(function (n) { return !cmGelijk(v, n); });
    }); }); };
    if (als(false)) return true;
    // (26-11-2026) Alles tonen opens the rows of the blocks of stap 2 (never the rows of stap 1: they have no block), but only those of this country and kind of contract
    if (cmSt(h, cm.tonen) !== 'on' || !r.toon.blok) return false;
    if (r.landen && r.landen.indexOf(cmLand(h)) < 0) return false;
    return als(true);
  };
  var cmPas = function (self, cm, naam) {  // a profile sets every block of the model; the name is kept in the text of the supplier
    var h = self._h, p = cm.profielen.filter(function (q) { return q.naam === naam; })[0];
    uiSet(h, 'text', 'set_value', { entity_id: cm.lev, value: naam || '' });
    if (!p) {  // (26-11-2026, besluit B) no profile: Pro fills in the VAT and the energy tax from its own table for the country and this year (only what the table knows)
      var tabL = (cm.belasting || {})[cmLand(h)] || {}, js = Object.keys(tabL).sort(), tw = tabL[String(new Date().getFullYear())] || (js.length ? tabL[js[js.length - 1]] : {}) || {};  // this year, else the latest known year
      if (tw.btw !== undefined) uiSet(h, 'number', 'set_value', { entity_id: 'number.hesc_v4t_btw', value: tw.btw });
      if (tw.energiebelasting !== undefined) uiSet(h, 'number', 'set_value', { entity_id: 'number.hesc_v4t_energiebelasting', value: tw.energiebelasting });
      return;
    }
    Object.keys(p.waarden).forEach(function (e) {
      var d = e.split('.')[0], v = p.waarden[e];
      if (d === 'number') uiSet(h, 'number', 'set_value', { entity_id: e, value: v }); else if (d === 'switch') uiSet(h, 'switch', v ? 'turn_on' : 'turn_off', { entity_id: e }); else if (d === 'select') uiSet(h, 'select', 'select_option', { entity_id: e, option: v });
    });
  };
  var rowsC0 = VPU._rows;
  VPU._rows = function (all) {  // the rows that are not relevant are not drawn at all
    var rs = rowsC0.call(this, all), cm = cmCm(rs); this._cm = cm;
    if (!cm || !this._h) return rs;
    var self = this; return rs.filter(function (r) { return cmToon(self._h, r, cm); });
  };
  var rowC0 = VPU._row;
  VPU._row = function (r, i) {
    if (r && r.type === 'cm') return this._rijProfiel(r, i);
    if (r && r.type === 'prijsbasis') return this._rijPrijsbasis(r, i);
    if (r && r.type === 'regio') return this._rijRegio(r, i);
    if (r && r.type === 'cmkort') return this._rijKort(r, i);
    var out = rowC0.call(this, r, i), cm = this._cm, prHint = false;
    if (r && r.nul && r.entity && ((this._h.states || {})[r.entity] || {}).state !== undefined && +this._h.states[r.entity].state === 0) out = out.replace(/(<b[^>]*>)[^<]*(<\/b>)/, function (_m, o, c) { return o + esc(r.nul) + c; });  // (21-11-2026) 0 says what it means in plain words ("geen plafond") instead of 0,000
    if (cm && r && r.entity && !r.type && r.toon) {  // under a value that comes from the chosen supplier profile: "automatisch", or "eigen waarde" when it was changed afterwards
      var p = cm.profielen.filter(function (q) { return q.naam === cmSt(this._h, cm.lev); }, this)[0];
      if (p && p.waarden[r.entity] !== undefined) {
        var L = uiL(taalVan(this._h, this._c)), gel = cmGelijk(cmSt(this._h, r.entity), p.waarden[r.entity]);
        out += '<div class="hulp" data-cmbron="' + (gel ? 'automatisch' : 'eigen') + '" style="padding:0 2px 6px;margin-top:-4px;font-size:11px;color:' + (gel ? 'var(--secondary-text-color)' : '#0e7490') + '">' + esc(gel ? L('automatisch (profiel ', 'automatic (profile ', 'automatisch (Profil ') + (p.label || p.naam) + ')' : L('eigen waarde', 'own value', 'eigener Wert')) + '</div>';
        prHint = true;
      }
    }
    if (cm && r && r.pro && !prHint && cm.belasting) {  // (26-11-2026, , besluit B) btw and energy tax: "door Pro ingevuld" when the value is the one of Pro's table for the country and this year, else "eigen waarde (Pro: x)"
      var Lp = uiL(taalVan(this._h, this._c)), landP = cmLand(this._h), tabP = cm.belasting[landP] || {}, nuJ = String(new Date().getFullYear());
      var jaren = Object.keys(tabP).filter(function (y) { return tabP[y][r.pro] !== undefined; }).sort(), val = cmSt(this._h, r.entity);
      if (jaren.length) {  // the same rule as the engine (energy_tax_years): the value of any known year is Pro's value; the year shown is this year when the table has it, else the latest known one
        var jaarP = jaren.indexOf(nuJ) >= 0 ? nuJ : jaren[jaren.length - 1], tw = tabP[jaarP][r.pro], gelP = jaren.some(function (y) { return cmGelijk(val, tabP[y][r.pro]); });
        out += '<div class="hulp" data-cmbron="' + (gelP ? 'pro' : 'eigen') + '" style="padding:0 2px 6px;margin-top:-4px;font-size:11px;color:' + (gelP ? 'var(--secondary-text-color)' : '#0e7490') + '">' + esc(gelP ? Lp('door Pro ingevuld (', 'filled in by Pro (', 'von Pro ausgefüllt (') + landP.toUpperCase() + ' ' + jaarP + ')' : Lp('eigen waarde (Pro: ', 'own value (Pro: ', 'eigener Wert (Pro: ') + String(tw).replace('.', Lp(',', '.', ',')) + ')') + '</div>';
      }
    }
    return out;
  };
  VPU._rijKort = function (r, i) {  // (26-11-2026) stap 2 of the contract: one line that says which contract it is (the choice itself is in the tile Contract, stap 1)
    var h = this._h, L = uiL(taalVan(h, this._c)), t = this._t(), c = cmSt(h, r.contract), k = cmSt(h, r.soort), lev = cmSt(h, r.lev);
    var soort = c === 'dynamisch' ? L('Dynamisch', 'Dynamic', 'Dynamisch') : (k === 'variabel' ? L('Variabel', 'Variable', 'Variabel') : L('Vast', 'Fixed', 'Fest'));
    var p = cmCm(this._rows()) || {}, prof = (p.profielen || []).filter(function (q) { return q.naam === lev; })[0];
    var levTx = c !== 'dynamisch' ? '' : (prof ? ', ' + (prof.label || prof.naam) + ' ' + L('(profiel)', '(profile)', '(Profil)') : (lev && lev !== 'unknown' ? ', ' + lev : ', ' + L('geen profiel', 'no profile', 'kein Profil')));
    return '<div class="f wide"><div class="nm" style="flex:0 0 auto"><div>' + esc(r.name || '') + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div></div><b data-cmkort="1">' + esc(soort + levTx) + '</b></div>';
  };
  VPU._rijProfiel = function (r, i) {
    var h = this._h, L = uiL(taalVan(h, this._c)), t = this._t(), land = cmLand(h), tonen = cmSt(h, r.tonen) === 'on', huidig = cmSt(h, r.lev);
    var lijst = r.profielen.filter(function (p) { return p.land === land || p.naam === huidig; }), prof = r.profielen.filter(function (p) { return p.naam === huidig; })[0];
    var opts = '<option value="">' + esc(L('Geen profiel (eigen invoer)', 'No profile (own entry)', 'Kein Profil (eigene Eingabe)')) + '</option>' + lijst.map(function (p) { return '<option value="' + esc(p.naam) + '"' + (p.naam === huidig ? ' selected' : '') + '>' + esc(p.label || p.naam) + '</option>'; }).join('');
    return '<div class="f wide"><div class="nm" style="flex:0 0 auto"><div>' + esc(L('Leverancier (profiel)', 'Supplier (profile)', 'Lieferant (Profil)')) + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div>' +
      '<small>' + esc(L('Startwaarden van ', 'Start values of ', 'Startwerte vom ') + r.stand + '. ' + L('Een waarde uit het profiel heet automatisch; pas je hem aan, dan heet hij eigen waarde.', 'A value from the profile is called automatic; if you change it, it is called own value.', 'Ein Wert aus dem Profil heißt automatisch; änderst du ihn, heißt er eigener Wert.')) + '</small></div></div>' +
      '<div class="f"><select data-cmp="1" style="font:inherit;font-size:14px;padding:6px 10px;border-radius:12px;border:1px solid var(--divider-color);background:var(--card-background-color,#fff);color:var(--primary-text-color);max-width:100%">' + opts + '</select>' +
      (prof ? '<button data-cmo="1" style="' + uiPil + ';margin-left:8px">' + esc(L('Opnieuw toepassen', 'Apply again', 'Erneut anwenden')) + '</button>' : '') + '</div>' +
      (prof && prof.notitie ? '<div class="hulp" style="padding:0 2px 8px">' + esc(prof.notitie) + '</div>' : '');
  };
  VPU._rijPrijsbasis = function (r, i) {  // dynamic per quarter / variable / fixed: one choice over the two settings (contract, kind of fixed contract)
    var h = this._h, L = uiL(taalVan(h, this._c)), t = this._t(), c = cmSt(h, r.contract), k = cmSt(h, r.soort), act = c === 'dynamisch' ? 'dynamisch' : (k === 'variabel' ? 'variabel' : 'vast');
    var chip = function (kk, tx) { return '<button class="chip' + (act === kk ? ' on' : '') + '" data-cpb="' + kk + '">' + esc(tx) + '</button>'; };
    return '<div class="f wide"><div class="nm" style="flex:0 0 auto"><div>' + esc(r.name || '') + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div></div></div><div class="chips" style="margin:0 0 8px">' +
      chip('dynamisch', L('Dynamisch (per kwartier)', 'Dynamic (per quarter)', 'Dynamisch (pro Viertelstunde)')) + chip('variabel', L('Variabel', 'Variable', 'Variabel')) + chip('vast', L('Vast', 'Fixed', 'Fest')) + '</div>';
  };
  VPU._rijRegio = function (r, i) {  // Belgium: the region; Vlaanderen = the capacity tariff of the tile Vlaanderen, Wallonië = the time-dependent network tariff
    var h = this._h, L = uiL(taalVan(h, this._c)), t = this._t(), vl = cmSt(h, r.vl) === 'on';
    var chip = function (kk, on, tx) { return '<button class="chip' + (on ? ' on' : '') + '" data-crg="' + kk + '">' + esc(tx) + '</button>'; };
    return '<div class="f wide"><div class="nm" style="flex:0 0 auto"><div>' + esc(r.name || '') + (r.info ? ' ' + infoIc('data-ri="' + i + '"', t.hoeLees) : '') + '</div></div></div><div class="chips" style="margin:0 0 4px">' +
      chip('vlaanderen', vl, L('Vlaanderen', 'Flanders', 'Flandern')) + chip('wallonie', !vl, L('Wallonië', 'Wallonia', 'Wallonien')) + '</div>' +
      '<div class="hulp" style="padding:0 2px 8px">' + esc(vl ? L('Het capaciteitstarief staat in de tegel Vlaanderen.', 'The capacity tariff is in the tile Vlaanderen.', 'Der Kapazitätstarif steht in der Kachel Vlaanderen.') : L('Voor Wallonië staat hierboven het tijdsafhankelijke nettarief.', 'For Wallonia the time-dependent network tariff is above.', 'Für Wallonien steht oben das zeitabhängige Netzentgelt.')) + '</div>';
  };
  var wireC0 = VPU._wire;
  VPU._wire = function (rows) {
    wireC0.call(this, rows);
    var self = this, R = this.shadowRoot, cm = cmCm(rows), pb = rows.filter(function (q) { return q && q.type === 'prijsbasis'; })[0], rg = rows.filter(function (q) { return q && q.type === 'regio'; })[0];
    R.querySelectorAll('select[data-cmp]').forEach(function (b) { b.addEventListener('change', function () { if (cm) cmPas(self, cm, b.value); }); });
    R.querySelectorAll('[data-cmo]').forEach(function (b) { b.addEventListener('click', function () { if (cm) cmPas(self, cm, cmSt(self._h, cm.lev)); }); });
    R.querySelectorAll('[data-cpb]').forEach(function (b) { b.addEventListener('click', function () {
      if (!pb) return; var k = b.dataset.cpb;
      uiSet(self._h, 'select', 'select_option', { entity_id: pb.contract, option: k === 'dynamisch' ? 'dynamisch' : 'vast' });
      if (k !== 'dynamisch') uiSet(self._h, 'select', 'select_option', { entity_id: pb.soort, option: k });
    }); });
    R.querySelectorAll('[data-crg]').forEach(function (b) { b.addEventListener('click', function () { if (rg) uiSet(self._h, 'switch', b.dataset.crg === 'vlaanderen' ? 'turn_on' : 'turn_off', { entity_id: rg.vl }); }); });
  };
  // CONTRACTMODEL-EINDE
  // APPARATEN-START (klus G, ; demo board first): the tile Batterijprofielen. Per battery found: its profile, the kind of control (set point, forced charge or discharge, work mode, read only),
  // how fast it reacts and whether Nul op de Meter can regulate per second or only per quarter, and what is still unknown. A device of an unknown model is described here (entities, kind, numbers); a battery on
  // an own Modbus connection (Anker) gets its address here; "Nieuw apparaat melden" shows the anonymous message before anything leaves; (on the demo board only: the SIMULATION shows up to nine imitation batteries that can never
  // be steered). The only service this element calls itself is hesc_v4t.apparaten with one of the actions below (it changes Pro's own record of devices, nothing else); the numbers the user fills in (capacity, powers) go through uiSet, which only touches Pro's own settings (OWN_SETTING, the same numbers as the settings per battery).
  var APP_ACTIES = ['eigen_toevoegen', 'eigen_verwijderen', 'teken', 'modbus_instellen', 'modbus_verwijderen'];
  var uiApp = function (h, actie, gegevens) { if (h && APP_ACTIES.indexOf(actie) >= 0) h.callService('hesc_v4t', 'apparaten', { actie: actie, gegevens: gegevens || {} }); };
  var APP_BRON = 'sensor.hesc_v4t_bronnen';
  var appGev = function (H) { return ((((H || {})[APP_BRON] || {}).attributes || {}).gevonden) || {}; };
  var appOpt = function (opts) {  // the option of a select for charge, discharge, stop: only from what the entity itself offers (nothing is invented)
    var out = { charge: '', discharge: '', stop: '' }, W = { discharge: /discharg|ontlad/i, charge: /charg|lad/i, stop: /stop|idle|standby|stand_by|hold|vasthoud|off|uit/i };
    (opts || []).forEach(function (o) {
      if (W.discharge.test(o)) { if (!out.discharge) out.discharge = o; }
      else if (W.charge.test(o)) { if (!out.charge) out.charge = o; }
      else if (W.stop.test(o)) { if (!out.stop) out.stop = o; }
    });
    return out;
  };
  class BatterijplanProApparaten extends HTMLElement {
    constructor() { super(); if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._f = { merk: '', model: '', soort: '1', ent: {}, opt: {}, num: {}, teken: '+laden', tekenIns: '+laden', lev: false }; this._mb = { id: 'anker1', host: '', profiel: '' }; this._kies = ''; this._open = {}; }
    setConfig(c) { this._c = c || {}; }
    set hass(h) {
      this._h = h; if (!this._c) return;
      var G = appGev(h.states), vals = (G.batterij_profielen || []).map(function (r) { return Object.keys(r.invul || {}).map(function (k) { return ((h.states || {})[r.invul[k]] || {}).state; }).concat([((h.states || {})[r.stuurschakelaar] || {}).state]); }), sig = JSON.stringify([G, (h.language || ''), vals, ((h.states || {})['select.hesc_v4t_stuurmodus'] || {}).state]);
      var a = this.shadowRoot.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;  // never redraw while someone types
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var self = this, h = this._h, H = h.states || {}, lg = taalVan(h, this._c), L = uiL(lg), G = appGev(H), f = this._f;
      var SOORT = { 1: L('instelpunt', 'set point', 'Sollwert'), 2: L('geforceerd laden of ontladen', 'forced charge or discharge', 'erzwungenes Laden oder Entladen'), 3: L('werkmodus en grenzen', 'work mode and limits', 'Betriebsmodus und Grenzen'), 4: L('alleen uitlezen', 'read only', 'nur lesen') };
      var REDEN = { leverancier: L('gestuurd door je leverancier', 'steered by your supplier', 'vom Anbieter gesteuert'), alleen_uitlezen: L('alleen uitlezen', 'read only', 'nur lesen'), teken_onbekend: L('teken van het instelpunt onbekend: kies hieronder', 'sign of the set point unknown: choose below', 'Vorzeichen des Sollwerts unbekannt: unten wählen'),
        instelpunt_ontbreekt: L('instelpunt ontbreekt', 'set point entity missing', 'Sollwert-Entität fehlt'), entiteiten_ontbreken: L('besturingsentiteiten ontbreken', 'control entities missing', 'Steuer-Entitäten fehlen'), geen_besturing: L('geen besturing', 'no control', 'keine Steuerung') };
      var NOM = function (v) { return v === true ? L('Nul op de Meter per seconde mogelijk', 'Zero Grid per second possible', 'Nulleinspeisung pro Sekunde möglich') : v === false ? L('Nul op de Meter alleen per kwartier, met trage bijsturing', 'Zero Grid only per quarter, with slow follow-up', 'Nulleinspeisung nur pro Viertelstunde, mit träger Nachregelung') : '–'; };
      var onb = L('onbekend, vul in', 'unknown, fill in', 'unbekannt, eintragen'), t_ok = L('OK', 'OK', 'OK');
      var chip = function (t, k) { return '<span style="font-size:11px;padding:1px 8px;border-radius:999px;margin-left:6px;background:' + (k === 'warn' ? 'rgba(245,158,11,.22)' : k === 'ok' ? 'rgba(102,187,106,.22)' : 'rgba(148,163,184,.25)') + '">' + esc(t) + '</span>'; };
      var sec = function (k, titel, inhoud) { return '<div style="border-top:1px solid var(--divider-color);padding:10px 0"><button data-sec="' + k + '" style="' + uiPil + ';border:0;padding:2px 0;font-size:15px;font-weight:600">' + (self._open[k] ? '▾ ' : '▸ ') + esc(titel) + '</button>' + (self._open[k] ? inhoud : '') + '</div>'; };
      var rij = function (a, b) { return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;margin:3px 0"><span style="color:var(--secondary-text-color)">' + a + '</span><b style="text-align:right">' + b + '</b></div>'; };
      var inp = 'width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color,#fff);color:var(--primary-text-color)';
      // 1. the batteries found
      var getal = function (r, p, veld, eh, lab, dev) {  // a number of the profile: from the profile ("automatisch"), from what the user filled in ("eigen waarde"), or unknown: "onbekend, vul in" opens an input (the own setting of this battery, 0 = automatic)
        var ent = (r.invul || {})[veld], cur = ent && H[ent] ? Number(H[ent].state) : 0, pv = p[veld], wijzig = self._vul === dev + '|' + veld;
        var knop = function (tx) { return ' <button data-vul="' + esc(dev + '|' + veld) + '" style="' + uiPil + ';padding:1px 10px;font-size:12px">' + esc(tx) + '</button>'; };
        var inhoud;
        if (wijzig && ent) inhoud = '<input data-vulin="1" type="text" inputmode="decimal" autocomplete="off" value="' + esc(cur > 0 ? String(cur) : (pv ? String(pv) : '')) + '" style="' + inp + ';width:90px"> <button data-vulok="' + esc(ent) + '" style="' + uiPil + ';background:#0e7490;border-color:#0e7490;color:#fff;padding:2px 12px">' + esc(t_ok) + '</button> <button data-vulx="1" style="' + uiPil + ';padding:2px 10px">✕</button>';
        else if (cur > 0) inhoud = esc(String(cur) + eh) + chip(L('eigen waarde', 'own value', 'eigener Wert')) + knop(L('wijzig', 'change', 'ändern'));
        else if (pv) inhoud = esc(String(pv) + eh) + chip(L('automatisch', 'automatic', 'automatisch'), 'ok') + (ent ? knop(L('eigen waarde', 'own value', 'eigener Wert')) : '');
        else inhoud = ent ? '<button data-vul="' + esc(dev + '|' + veld) + '" style="' + uiPil + ';color:#ff9800;border-color:#ff9800">' + esc(onb) + '</button>' : esc(onb);
        return rij(lab, inhoud);
      };
      var rows = (G.batterij_profielen || []), bats = G.batterijen || [];
      var gev = bats.length ? bats.map(function (b) {
        var r = rows.filter(function (x) { return x.apparaat === b.device_id; })[0] || {}, p = r.profiel_info, tp = r.tempo || {}, t = [];
        var stuurt = (H['select.hesc_v4t_stuurmodus'] || {}).state === 'sturen' && (!r.stuurschakelaar || (H[r.stuurschakelaar] || {}).state === 'on');  // the main switch AND the switch of this battery
        var meel = Math.ceil((r.meelezen_s || 0) / 60), status = r.leverancier ? chip(L('gestuurd door je leverancier', 'steered by your supplier', 'vom Anbieter gesteuert'), 'warn') : (r.kan_sturen && meel > 0 ? chip(L('Pro leest alleen mee: nog ' + meel + ' min, daarna pas sturen', 'Pro only reads along: ' + meel + ' min to go, then it may steer', 'Pro liest nur mit: noch ' + meel + ' Min., danach darf er steuern'), 'warn') : r.kan_sturen ? (r.handmatig ? chip(stuurt ? L('Pro stuurt deze batterij', 'Pro steers this battery', 'Pro steuert diese Batterie') : L('Pro rekent mee en stuurt nog niet (schaduw)', 'Pro calculates along and does not steer yet (shadow)', 'Pro rechnet mit und steuert noch nicht (Schatten)'), 'ok') : chip(L('kan sturen na bevestiging', 'can steer after confirmation', 'steuerbar nach Bestätigung'), 'ok')) : chip(REDEN[r.reden_niet] || (p ? L('nog niet te sturen', 'cannot be steered yet', 'noch nicht steuerbar') : onb), 'warn'));
        t.push('<div style="margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(148,163,184,.12)"><b>' + esc(b.naam || b.device_id) + '</b>' + status);
        t.push(rij(L('Profiel', 'Profile', 'Profil'), p ? esc(p.label) + (r.herkend === 'automatisch' ? chip(L('automatisch herkend', 'recognised automatically', 'automatisch erkannt'), 'ok') : r.herkend === 'eigen' ? chip(L('eigen waarde', 'own value', 'eigener Wert')) : r.herkend === 'ingesteld' ? chip(L('ingesteld', 'set', 'eingestellt')) : '') + (p.gecontroleerd ? '' : chip(L('niet gecontroleerd', 'not checked', 'nicht geprüft'))) : onb));
        if (p) t.push(rij(L('Soort aansturing', 'Kind of control', 'Art der Steuerung'), esc(SOORT[p.soort] || '–')));
        if (tp.soort) t.push(rij(L('Reactietijd (ontwerpwaarde)', 'Reaction time (design value)', 'Reaktionszeit (Entwurfswert)'), tp.reactie_s ? '± ' + esc(String(tp.reactie_s)) + ' s' : '–') + rij(L('Regelen', 'Regulating', 'Regeln'), esc(NOM(tp.per_seconde))));
        if (p) t.push(getal(r, p, 'capacity_kwh', ' kWh', L('Capaciteit', 'Capacity', 'Kapazität'), b.device_id) + getal(r, p, 'max_charge_w', ' W', L('Maximaal laden', 'Maximum charge', 'Maximal Laden'), b.device_id) + getal(r, p, 'max_discharge_w', ' W', L('Maximaal ontladen', 'Maximum discharge', 'Maximal Entladen'), b.device_id));
        if (p && p.bijzonderheden) t.push('<div style="font-size:12px;color:var(--secondary-text-color);margin-top:4px">' + esc(p.bijzonderheden) + '</div>');
        if (r.reden_niet === 'teken_onbekend') t.push('<div style="margin-top:6px;font-size:13px">' + esc(L('Een positief instelpunt is:', 'A positive set point means:', 'Ein positiver Sollwert bedeutet:')) + ' <button data-teken="+laden" data-dev="' + esc(b.device_id) + '" style="' + uiPil + '">' + esc(L('laden', 'charging', 'Laden')) + '</button> <button data-teken="-laden" data-dev="' + esc(b.device_id) + '" style="' + uiPil + '">' + esc(L('ontladen', 'discharging', 'Entladen')) + '</button></div>');
        if (r.delen) t.push('<button data-delen="' + esc(b.device_id) + '" style="' + uiPil + ';margin-top:6px">' + esc(L('Nieuw apparaat melden', 'Report new device', 'Neues Gerät melden')) + '</button>');
        if (/^eigen:/.test(b.device_id)) t.push('<button data-weg="' + esc(b.device_id.replace(/^eigen:/, '')) + '" style="' + uiPil + ';margin-top:6px;margin-left:6px">' + esc(L('Verwijderen', 'Remove', 'Entfernen')) + '</button>');
        return t.join('') + '</div>';
      }).join('') : '<div class="u">' + esc(L('Geen batterijen gevonden.', 'No batteries found.', 'Keine Batterien gefunden.')) + '</div>';
      // 2. a device of an unknown model
      var veld = function (rol, d, lab) {  // an entity of the domain d: type to search, tap one of the matches (no datalist: a phone does not show one)
        return '<div style="margin-top:6px"><label style="display:block;font-size:12px">' + esc(lab) + '<input data-ent="' + rol + '" data-dom="' + d + '" autocomplete="off" spellcheck="false" placeholder="' + esc(L('typ om te zoeken', 'type to search', 'tippen zum Suchen')) + '" value="' + esc(f.ent[rol] || '') + '" style="' + inp + '"></label><div data-lijst="' + rol + '" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px"></div></div>';
      };
      var kiesOpt = function (rol, wat, lab) {
        var s = H[f.ent[rol]], o = (s && s.attributes && s.attributes.options) || [];
        if (!o.length) return '';
        return '<label style="display:block;font-size:12px;margin-top:6px">' + esc(lab) + '<select data-opt="' + wat + '" style="' + inp + '"><option value="">–</option>' + o.map(function (x) { return '<option' + (f.opt[wat] === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
      };
      var num = function (k, lab) { return '<label style="display:block;font-size:12px;margin-top:6px">' + esc(lab) + '<input data-num="' + k + '" type="number" min="0" value="' + esc(f.num[k] || '') + '" style="' + inp + '"></label>'; };
      var s = f.soort;
      var form = '<div style="font-size:12px;color:var(--secondary-text-color);margin:6px 0">' + esc(L('Kies je eigen entiteiten. Pro werkt meteen (meelezen en meerekenen); sturen kan pas na jouw bevestiging.', 'Choose your own entities. Pro works at once (reading and calculating along); steering is only possible after your confirmation.', 'Wähle deine eigenen Entitäten. Pro arbeitet sofort (mitlesen und mitrechnen); Steuern erst nach deiner Bestätigung.')) + '</div>' +
        '<label style="display:block;font-size:12px">' + esc(L('Begin met een profiel', 'Start from a profile', 'Mit einem Profil beginnen')) + '<select data-prof="1" style="' + inp + '"><option value="">' + esc(L('Eigen waarden (alles zelf invullen)', 'Own values (fill in everything)', 'Eigene Werte (alles selbst eintragen)')) + '</option>' + (G.profielen || []).filter(function (q) { return q.merk !== 'marstek' && q.transport !== 'modbus'; }).map(function (q) { return '<option value="' + esc(q.key) + '"' + (f.prof === q.key ? ' selected' : '') + '>' + esc(q.label) + '</option>'; }).join('') + '</select></label>' +
        '<div style="font-size:11px;color:var(--secondary-text-color);margin:2px 0 4px">' + esc(L('Een profiel vult merk, model, soort aansturing, optieteksten en bekende getallen alvast in; de entiteiten kies je zelf. Alles blijft aan te passen.', 'A profile fills in brand, model, kind of control, option texts and known numbers; you choose the entities yourself. Everything can still be changed.', 'Ein Profil trägt Marke, Modell, Art der Steuerung, Optionstexte und bekannte Zahlen vor; die Entitäten wählst du selbst. Alles bleibt änderbar.')) + '</div>' +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Merk', 'Make', 'Marke')) + '<input data-f="merk" value="' + esc(f.merk) + '" style="' + inp + '"></label>' +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Model', 'Model', 'Modell')) + '<input data-f="model" value="' + esc(f.model) + '" style="' + inp + '"></label>' +
        '<label style="display:block;font-size:12px;margin-top:8px"><input type="checkbox" data-lev="1"' + (f.lev ? ' checked' : '') + '> ' + esc(L('Gestuurd door mijn leverancier (Pro schrijft niets en rekent het gedrag mee)', 'Steered by my supplier (Pro writes nothing and calculates the behaviour along)', 'Vom Anbieter gesteuert (Pro schreibt nichts und rechnet das Verhalten mit)')) + '</label>' +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Soort aansturing', 'Kind of control', 'Art der Steuerung')) + '<select data-f="soort" style="' + inp + '">' + [1, 2, 3, 4].map(function (k) { return '<option value="' + k + '"' + (String(k) === s ? ' selected' : '') + '>' + k + ' · ' + esc(SOORT[k]) + '</option>'; }).join('') + '</select></label>' +
        veld('soc', 'sensor', L('Laadniveau (sensor)', 'Charge level (sensor)', 'Ladestand (Sensor)')) + veld('power', 'sensor', L('Vermogen (sensor)', 'Power (sensor)', 'Leistung (Sensor)')) +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Plus bij het vermogen is', 'Plus on the power means', 'Plus bei der Leistung bedeutet')) + '<select data-f="teken" style="' + inp + '"><option value="+laden"' + (f.teken === '+laden' ? ' selected' : '') + '>' + esc(L('laden', 'charging', 'Laden')) + '</option><option value="-laden"' + (f.teken === '-laden' ? ' selected' : '') + '>' + esc(L('ontladen', 'discharging', 'Entladen')) + '</option></select></label>' +
        (s === '1' ? veld('ctl_setpoint_w', 'number', L('Instelpunt (number)', 'Set point (number)', 'Sollwert (Number)')) + '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Plus bij het instelpunt is', 'Plus on the set point means', 'Plus beim Sollwert bedeutet')) + '<select data-f="tekenIns" style="' + inp + '"><option value="+laden"' + (f.tekenIns === '+laden' ? ' selected' : '') + '>' + esc(L('laden', 'charging', 'Laden')) + '</option><option value="-laden"' + (f.tekenIns === '-laden' ? ' selected' : '') + '>' + esc(L('ontladen', 'discharging', 'Entladen')) + '</option></select></label>' + veld('ctl_work_mode', 'select', L('Werkmodus (select, mag leeg)', 'Work mode (select, may be empty)', 'Betriebsmodus (Select, darf leer sein)')) : '') +
        (s === '2' ? veld('ctl_action', 'select', L('Laden/ontladen/stop (select)', 'Charge/discharge/stop (select)', 'Laden/Entladen/Stopp (Select)')) + veld('ctl_power_w', 'number', L('Vermogen (number)', 'Power (number)', 'Leistung (Number)')) + veld('ctl_work_mode', 'select', L('Werkmodus (select, mag leeg)', 'Work mode (select, may be empty)', 'Betriebsmodus (Select, darf leer sein)')) : '') +
        (s === '3' ? veld('ctl_work_mode', 'select', L('Werkmodus (select)', 'Work mode (select)', 'Betriebsmodus (Select)')) + veld('ctl_limit_charge_w', 'number', L('Grens laden (number)', 'Charge limit (number)', 'Ladegrenze (Number)')) + veld('ctl_limit_discharge_w', 'number', L('Grens ontladen (number)', 'Discharge limit (number)', 'Entladegrenze (Number)')) : '') +
        (s !== '4' ? kiesOpt(s === '2' ? 'ctl_action' : 'ctl_work_mode', 'charge', L('Optie voor laden', 'Option for charging', 'Option für Laden')) + kiesOpt(s === '2' ? 'ctl_action' : 'ctl_work_mode', 'discharge', L('Optie voor ontladen', 'Option for discharging', 'Option für Entladen')) + kiesOpt(s === '2' ? 'ctl_action' : 'ctl_work_mode', 'stop', L('Optie voor stoppen', 'Option for stopping', 'Option für Stopp')) : '') +
        (s === '1' || s === '2' ? kiesOpt('ctl_work_mode', 'sturen', L('Optie die de besturing aan Pro geeft', 'Option that gives control to Pro', 'Option, die Pro die Steuerung gibt')) : '') +
        num('capacity_kwh', L('Capaciteit (kWh), leeg = onbekend', 'Capacity (kWh), empty = unknown', 'Kapazität (kWh), leer = unbekannt')) + num('max_charge_w', L('Maximaal laden (W), leeg = onbekend', 'Maximum charge (W), empty = unknown', 'Maximal Laden (W), leer = unbekannt')) + num('max_discharge_w', L('Maximaal ontladen (W), leeg = onbekend', 'Maximum discharge (W), empty = unknown', 'Maximal Entladen (W), leer = unbekannt')) +
        '<button data-voeg="1" style="font:inherit;font-size:14px;padding:8px 18px;border-radius:999px;border:0;background:#0e7490;color:#fff;cursor:pointer;margin-top:10px">' + esc(L('Toevoegen', 'Add', 'Hinzufügen')) + '</button>';
      // 3. own Modbus connection (Anker)
      var A = G.apparaten || {}, mbs = A.modbus || {}, mst = A.modbus_status || {}, mbp = (G.profielen || []).filter(function (p) { return p.transport === 'modbus'; });
      var mbHtml = '<div style="font-size:12px;color:var(--secondary-text-color);margin:6px 0">' + esc(L('Aangeleverd registeroverzicht, niet op hardware getest. De batterij laat maar één Modbus-verbinding tegelijk toe: gebruikt een ander programma die al, dan meldt Pro "bezet" en dringt niet door.', 'Register map as delivered, not tested on hardware. The battery allows only one Modbus connection at a time: when another program uses it, Pro reports "busy" and does not force it.', 'Gelieferte Registerübersicht, nicht auf Hardware getestet. Die Batterie erlaubt nur eine Modbus-Verbindung gleichzeitig: ist sie belegt, meldet Pro „belegt“ und drängt nicht.')) + '</div>' +
        Object.keys(mbs).map(function (k) { var st = (mst[k] || {}).status || 'uit'; return rij(esc(k) + ' · ' + esc(mbs[k].host), esc({ ok: L('verbonden', 'connected', 'verbunden'), bezet: L('bezet (een ander programma?)', 'busy (another program?)', 'belegt (anderes Programm?)'), geen_antwoord: L('geen antwoord', 'no answer', 'keine Antwort'), fout: L('fout', 'error', 'Fehler'), uit: L('nog niet gelezen', 'not read yet', 'noch nicht gelesen') }[st] || st)) + '<button data-mbweg="' + esc(k) + '" style="' + uiPil + ';margin-bottom:4px">' + esc(L('Verwijderen', 'Remove', 'Entfernen')) + '</button>'; }).join('') +
        '<label style="font-size:12px">' + esc(L('Naam (kleine letters en cijfers)', 'Name (lower case letters and digits)', 'Name (Kleinbuchstaben und Ziffern)')) + '<input data-mb="id" value="' + esc(this._mb.id) + '" style="' + inp + '"></label>' +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Adres van de batterij', 'Address of the battery', 'Adresse der Batterie')) + '<input data-mb="host" value="' + esc(this._mb.host) + '" placeholder="battery.local" style="' + inp + '"></label>' +
        '<label style="display:block;font-size:12px;margin-top:6px">' + esc(L('Model', 'Model', 'Modell')) + '<select data-mb="profiel" style="' + inp + '">' + mbp.map(function (p) { return '<option value="' + esc(p.key) + '"' + (self._mb.profiel === p.key ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('') + '</select></label>' +
        '<button data-mbzet="1" style="font:inherit;font-size:14px;padding:8px 18px;border-radius:999px;border:0;background:#0e7490;color:#fff;cursor:pointer;margin-top:10px">' + esc(L('Opslaan', 'Save', 'Speichern')) + '</button>';
      var simSec = '';
      this.shadowRoot.innerHTML = '<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:14px 16px}h3{margin:0 0 6px;font-size:17px}.u{font-size:12px;color:var(--secondary-text-color)}</style><ha-card><h3>' + esc(L('Batterijprofielen', 'Battery profiles', 'Batterieprofile')) + '</h3>' +
        '<div class="u">' + esc(L('Pro herkent het merk en weet wat het kan; wat niet bekend is, staat er als "onbekend, vul in". Er wordt nooit met een verzonnen getal gerekend.', 'Pro recognises the brand and knows what it can do; what is not known shows as "unknown, fill in". Pro never calculates with an invented number.', 'Pro erkennt die Marke und weiß, was sie kann; Unbekanntes steht als „unbekannt, eintragen“. Pro rechnet nie mit einer erfundenen Zahl.')) + '</div>' +
        gev + sec('app', L('Apparaat van een onbekend model toevoegen', 'Add a device of an unknown model', 'Gerät unbekannten Modells hinzufügen'), form) + sec('mb', L('Anker via Modbus (eigen verbinding)', 'Anker over Modbus (own connection)', 'Anker über Modbus (eigene Verbindung)'), mbHtml) + simSec + '</ha-card>';
      var R = this.shadowRoot, rer = function () { self._sig = null; self._render(); };
      R.querySelectorAll('[data-sec]').forEach(function (b) { b.addEventListener('click', function () { self._open[b.dataset.sec] = !self._open[b.dataset.sec]; rer(); }); });
      R.querySelectorAll('[data-teken]').forEach(function (b) { b.addEventListener('click', function () { uiApp(h, 'teken', { apparaat: b.dataset.dev, teken_instelpunt: b.dataset.teken }); }); });
      R.querySelectorAll('[data-weg]').forEach(function (b) { b.addEventListener('click', function () { uiApp(h, 'eigen_verwijderen', { id: b.dataset.weg }); }); });
      R.querySelectorAll('[data-mbweg]').forEach(function (b) { b.addEventListener('click', function () { uiApp(h, 'modbus_verwijderen', { id: b.dataset.mbweg }); }); });
      R.querySelectorAll('[data-delen]').forEach(function (b) {
        b.addEventListener('click', function () {
          var r = rows.filter(function (x) { return x.apparaat === b.dataset.delen; })[0], rp = document.createElement('hesc-v4t-rapport');
          rp.setConfig({ taal: self._c.taal }); rp.hass = h; rp._meld(((H['sensor.hesc_v4t_uitvoering'] || {}).attributes) || {}, L, lg, r && r.delen);
        });
      });
      R.querySelectorAll('[data-f]').forEach(function (e) { e.addEventListener('change', function () { f[e.dataset.f] = e.value; if (e.dataset.f === 'soort') rer(); }); });
      R.querySelectorAll('[data-vul]').forEach(function (b) { b.addEventListener('click', function () { self._vul = b.dataset.vul; rer(); }); });
      R.querySelectorAll('[data-vulx]').forEach(function (b) { b.addEventListener('click', function () { self._vul = ''; rer(); }); });
      var vulOk = function (b) { var x = R.querySelector('[data-vulin]'), v = x && String(x.value).trim() !== '' ? Number(String(x.value).trim().replace(',', '.')) : NaN; if (isFinite(v) && v >= 0) uiSet(h, 'number', 'set_value', { entity_id: b.dataset.vulok, value: v }); self._vul = ''; rer(); };
      R.querySelectorAll('[data-vulok]').forEach(function (b) { b.addEventListener('click', function () { vulOk(b); }); });
      R.querySelectorAll('[data-vulin]').forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = R.querySelector('[data-vulok]'); if (b) vulOk(b); } }); });
      var pf = R.querySelector('[data-prof]');
      if (pf) pf.addEventListener('change', function () {  // a profile fills the form in; the entities stay the user's own choice
        var q = (G.profielen || []).filter(function (x) { return x.key === pf.value; })[0]; f.prof = pf.value;
        if (q) { f.merk = q.merk_label || ''; f.model = [q.model, q.variant].filter(Boolean).join(' '); f.soort = String(q.soort); f.lev = !!q.leverancier; f.opt = {}; Object.keys(q.opties || {}).forEach(function (k) { if (/^(charge|discharge|stop|self|sturen|los)$/.test(k)) f.opt[k] = q.opties[k]; });
          f.num = {}; ['capacity_kwh', 'max_charge_w', 'max_discharge_w'].forEach(function (k) { if (q[k]) f.num[k] = String(q[k]); }); if (q.teken === '+laden' || q.teken === '-laden') f.teken = q.teken; }
        rer();
      });
      var kandEnt = function (d, typed) {  // the entities of the domain d that fit what is typed (id or name), the ones with a value first; at most eight
        var tk = String(typed || '').toLowerCase().split(/\s+/).filter(Boolean), uit = [];
        Object.keys(H).forEach(function (id) { if (id.split('.')[0] !== d || id.indexOf('hesc_v4t') >= 0) return; var tx = (id + ' ' + String(((H[id] || {}).attributes || {}).friendly_name || '')).toLowerCase(); if (tk.every(function (w) { return tx.indexOf(w) >= 0; })) uit.push({ id: id, ok: !/^(unavailable|unknown)$/.test(String((H[id] || {}).state)) }); });
        uit.sort(function (a, b) { return (b.ok - a.ok) || a.id.localeCompare(b.id); }); return uit.slice(0, 8);
      };
      var zetEnt = function (e) {
        f.ent[e.dataset.ent] = e.value.trim();
        var st = H[f.ent[e.dataset.ent]], o = st && st.attributes && st.attributes.options;
        if (o && o.length && /^ctl_(action|work_mode)$/.test(e.dataset.ent)) { var pp = appOpt(o); ['charge', 'discharge', 'stop'].forEach(function (k) { if (!f.opt[k] && pp[k]) f.opt[k] = pp[k]; }); }  // proposed from the options the entity itself offers
        rer();
      };
      var vulLijst = function (e) {
        var box = R.querySelector('[data-lijst="' + e.dataset.ent + '"]'); if (!box) return;
        box.innerHTML = kandEnt(e.dataset.dom, e.value).map(function (k) { return '<button data-kiesent="' + esc(k.id) + '" style="' + uiPil + ';padding:2px 10px;font-size:12px">' + esc(k.id) + '</button>'; }).join('');
        box.querySelectorAll('[data-kiesent]').forEach(function (b) {
          b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });  // the input keeps its focus: no redraw before the tap arrives
          b.addEventListener('click', function () { e.value = b.dataset.kiesent; zetEnt(e); });
        });
      };
      R.querySelectorAll('[data-ent]').forEach(function (e) {
        e.addEventListener('input', function () { f.ent[e.dataset.ent] = e.value.trim(); vulLijst(e); });
        e.addEventListener('focus', function () { vulLijst(e); });
        e.addEventListener('change', function () { f.ent[e.dataset.ent] = e.value.trim(); if (H[e.value.trim()]) zetEnt(e); });
      });
      var lv = R.querySelector('[data-lev]'); if (lv) lv.addEventListener('change', function () { f.lev = lv.checked; });
      R.querySelectorAll('[data-opt]').forEach(function (e) { e.addEventListener('change', function () { f.opt[e.dataset.opt] = e.value; }); });
      R.querySelectorAll('[data-num]').forEach(function (e) { e.addEventListener('change', function () { f.num[e.dataset.num] = e.value; }); });
      R.querySelectorAll('[data-mb]').forEach(function (e) { e.addEventListener('change', function () { self._mb[e.dataset.mb] = e.value.trim(); }); });
      var voeg = R.querySelector('[data-voeg]');
      if (voeg) voeg.addEventListener('click', function () {
        if (!f.merk.trim() || !f.model.trim() || !f.ent.soc || !f.ent.power) return;
        var g = { merk: f.merk.trim(), model: f.model.trim(), soort: Number(f.soort), entiteiten: {}, opties: {}, teken: f.teken, teken_instelpunt: f.tekenIns };
        if (f.lev) g.leverancier = true;
        Object.keys(f.ent).forEach(function (k) { if (f.ent[k]) g.entiteiten[k] = f.ent[k]; });
        Object.keys(f.opt).forEach(function (k) { if (f.opt[k]) g.opties[k] = f.opt[k]; });
        Object.keys(f.num).forEach(function (k) { if (Number(f.num[k]) > 0) g[k] = Number(f.num[k]); });
        uiApp(h, 'eigen_toevoegen', g); self._f = { merk: '', model: '', soort: '1', ent: {}, opt: {}, num: {}, teken: '+laden', tekenIns: '+laden', lev: false };
      });
      var mbz = R.querySelector('[data-mbzet]');
      if (mbz) mbz.addEventListener('click', function () { var m = self._mb; if (!m.host) return; uiApp(h, 'modbus_instellen', { id: m.id || 'anker1', host: m.host, poort: 502, profiel: m.profiel || (mbp[0] && mbp[0].key) || 'anker_solarbank_max_ac' }); });
    }
  }
  if (!customElements.get('hesc-v4t-apparaten')) customElements.define('hesc-v4t-apparaten', BatterijplanProApparaten);
  // APPARATEN-EINDE
  // MELDINGEN-START (klus H, ; demo board first): the tile Meldingen. Messages to the mobile app: the phones (found from the notify actions of the mobile apps), one switch per kind of
  // problem, the daily update with its time, and a test message. The only thing this element may call is the service hesc_v4t.meldingen with one of the two actions below (it changes Pro's own choices or
  // sends the test message to the phones the user chose; the card never calls a notify action itself). A tap on a message opens this dashboard on the right window: see the address handling in the buttons row.
  var MELD_ACTIES = ['instellen', 'test'];
  var uiMeld = function (h, actie, gegevens) { if (h && MELD_ACTIES.indexOf(actie) >= 0) h.callService('hesc_v4t', 'meldingen', { actie: actie, gegevens: gegevens || {} }); };
  var meldGev = function (H) { return ((((H || {})['sensor.hesc_v4t_bronnen'] || {}).attributes || {}).meldingen) || {}; };  // (21-11-2026) its own address: this block does not lean on the block Batterijprofielen
  var meldPad = function () { var p = String((window.location && window.location.pathname) || '').split('/')[1] || ''; return /^[a-z0-9][a-z0-9-]{0,59}$/.test(p) ? p : ''; };  // the address of the dashboard this card is on: where a tap on a message goes
  class BatterijplanProMeldingen extends HTMLElement {
    constructor() { super(); if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._fb = ''; this._fbT = 0; }
    setConfig(c) { this._c = c || {}; }
    set hass(h) {
      this._h = h; if (!this._c) return;
      var G = meldGev(h.states), sig = JSON.stringify([G, (h.language || ''), this._fb]);
      var a = this.shadowRoot.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;  // never redraw while someone types
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var self = this, h = this._h, lg = taalVan(h, this._c), L = uiL(lg), G = meldGev(h.states), tl = G.toestellen || [], aan = G.aan || {}, lopend = G.lopend || [], pad = meldPad();
      var gekozen = tl.filter(function (t) { return t.gekozen; }).map(function (t) { return t.dienst; });
      var knopStijl = 'font:inherit;font-size:14px;padding:8px 18px;border-radius:999px;border:0;background:#0e7490;color:#fff;cursor:pointer';
      var inp = 'font:inherit;font-size:14px;padding:6px 8px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color,#fff);color:var(--primary-text-color)';
      var kop = function (t) { return '<div style="border-top:1px solid var(--divider-color);margin-top:12px;padding-top:10px;font-size:15px;font-weight:600">' + esc(t) + '</div>'; };
      var schak = function (k, aanUit) { return '<button data-sw="' + k + '" role="switch" aria-checked="' + (aanUit ? 'true' : 'false') + '" style="flex:none;width:44px;height:24px;border-radius:12px;border:0;cursor:pointer;background:' + (aanUit ? '#0e7490' : 'rgba(148,163,184,.4)') + ';color:#fff;font-size:10px">' + (aanUit ? L('AAN', 'ON', 'AN') : L('UIT', 'OFF', 'AUS')) + '</button>'; };
      var SOORT = {
        bron: [L('Sensor of bron weg of verouderd', 'Sensor or source gone or outdated', 'Sensor oder Quelle weg oder veraltet'), L('De net-, zon- of laadpaalsensor geeft geen waarde of wordt niet meer bijgewerkt.', 'The grid, solar or EV charger sensor gives no value or is not updated any more.', 'Der Netz-, Solar- oder Ladestationssensor liefert keinen Wert oder wird nicht mehr aktualisiert.')],
        netmeter: [L('Netmeter weg (batterijen op stand-by)', 'Grid meter gone (batteries on standby)', 'Netzzähler weg (Batterien im Standby)'), L('Zonder netmeter laat Pro de batterijen veilig in stand-by.', 'Without a grid meter Pro keeps the batteries safely on standby.', 'Ohne Netzzähler lässt Pro die Batterien sicher im Standby.')],
        batterij: [L('Batterij onbekend of niet bereikbaar', 'Battery unknown or not reachable', 'Batterie unbekannt oder nicht erreichbar'), L('Een batterij is langer dan tien minuten weg of geeft geen waarde.', 'A battery has been away, or has given no value, for more than ten minutes.', 'Eine Batterie ist länger als zehn Minuten weg oder liefert keinen Wert.')],
        sturing: [L('Sturing mislukt (opdracht niet uitgevoerd)', 'Control failed (command not carried out)', 'Steuerung fehlgeschlagen (Befehl nicht ausgeführt)'), L('Een opdracht van Pro komt een minuut lang niet aan bij een batterij.', 'A command from Pro does not reach a battery for a minute.', 'Ein Befehl von Pro kommt eine Minute lang nicht bei einer Batterie an.')],
        modbus: [L('Tweede Modbus-verbinding (bezet)', 'Second Modbus connection (busy)', 'Zweite Modbus-Verbindung (belegt)'), L('Een ander programma houdt de enige verbinding van een batterij bezet.', 'Another program keeps the only connection of a battery busy.', 'Ein anderes Programm belegt die einzige Verbindung einer Batterie.')],
        onder_nom: [L('Besparing onder Nul op de Meter', 'Saving under Zero Grid', 'Ersparnis unter Null am Zähler'), L('Gisteren was het huis met Pro meer dan 5 cent duurder dan met Nul op de Meter.', 'Yesterday the house cost more than 5 cents more with Pro than with Zero Grid.', 'Gestern war das Haus mit Pro mehr als 5 Cent teurer als mit Null am Zähler.')]
      };
      var phones = tl.length ? tl.map(function (t) {
        var on = t.gekozen;
        return '<button data-ph="' + esc(t.dienst) + '" aria-pressed="' + (on ? 'true' : 'false') + '" style="' + uiPil + ';margin:3px 6px 3px 0;padding:6px 14px' + (on ? ';background:#0e7490;border-color:#0e7490;color:#fff' : '') + '">' + (on ? '✓ ' : '') + esc(t.naam) + (t.gevonden ? '' : ' · ' + esc(L('niet gevonden', 'not found', 'nicht gefunden'))) + '</button>';
      }).join('') : '<div style="font-size:13px;color:var(--secondary-text-color)">' + esc(L('Geen mobiele app gevonden. Installeer de Home Assistant-app op je telefoon en log in; daarna verschijnt hij hier.', 'No mobile app found. Install the Home Assistant app on your phone and sign in; it then shows up here.', 'Keine mobile App gefunden. Installiere die Home-Assistant-App auf deinem Telefon und melde dich an; dann erscheint sie hier.')) + '</div>';
      var soorten = (G.soorten || Object.keys(SOORT)).map(function (k) {
        var s = SOORT[k]; if (!s) return '';
        var nu = lopend.some(function (x) { return x === k || x.indexOf(k + ':') === 0; });
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0"><div><div style="font-size:14px">' + esc(s[0]) + (nu ? ' <span style="color:#ffb74d;font-size:12px">⚠ ' + esc(L('speelt nu', 'ongoing now', 'läuft jetzt')) + '</span>' : '') + '</div><div style="font-size:12px;color:var(--secondary-text-color)">' + esc(s[1]) + '</div></div>' + schak(k, aan[k] !== false) + '</div>';
      }).join('');
      var t = G.test, vers = t && Date.now() / 1000 - Number(t.ts) < 120, nieuw = t && this._sent && t.ts !== this._ts0;  // (21-11-2026) the button shows the answer of Pro itself: sent to whom, or why not
      var naamVan = function (d) { var x = tl.filter(function (q) { return q.dienst === d; })[0]; return x ? x.naam : d; };
      var REDEN = { geen_toestel: L('kies eerst een toestel', 'choose a device first', 'wähle zuerst ein Gerät'), niet_gevonden: L('toestel niet gevonden (is de app nog aangemeld?)', 'device not found (is the app still signed in?)', 'Gerät nicht gefunden (ist die App noch angemeldet?)'), time_out: L('geen antwoord binnen 30 seconden', 'no answer within 30 seconds', 'keine Antwort innerhalb von 30 Sekunden'), ongeldig: L('ongeldig toestel', 'invalid device', 'ungültiges Gerät'), pad: L('ongeldig adres van dit dashboard', 'invalid address of this dashboard', 'ungültige Adresse dieses Dashboards'), niet_verstuurd: L('niet verstuurd', 'not sent', 'nicht gesendet') };
      var uitslag = function (r) {
        var ok = (r.naar || []).filter(function (x) { return x.ok; }).map(function (x) { return naamVan(x.dienst); }), mis = (r.naar || []).filter(function (x) { return !x.ok; });
        var misTx = mis.map(function (x) { return naamVan(x.dienst) + ': ' + (REDEN[x.reden] || x.reden); }).join('; ');
        if (r.verstuurd > 0) return L('Verstuurd naar ', 'Sent to ', 'Gesendet an ') + ok.join(', ') + (misTx ? ' · ' + L('mislukt bij ', 'failed for ', 'fehlgeschlagen bei ') + misTx : '') + '.';
        return L('Mislukt: ', 'Failed: ', 'Fehlgeschlagen: ') + (misTx || REDEN[r.reden] || r.reden || REDEN.niet_verstuurd) + '.';
      };
      var wacht = this._sent && !nieuw && Date.now() - this._sent < 20000, stil = this._sent && !nieuw && !wacht;
      var fb = this._fb || (nieuw || (!this._sent && vers) ? uitslag(t) : wacht ? L('Bezig met versturen…', 'Sending…', 'Wird gesendet…') : stil ? L('Mislukt: geen antwoord van Pro (de dienst hesc_v4t.meldingen is niet bereikt).', 'Failed: no answer from Pro (the service hesc_v4t.meldingen was not reached).', 'Fehlgeschlagen: keine Antwort von Pro (der Dienst hesc_v4t.meldingen wurde nicht erreicht).') : '');
      this.shadowRoot.innerHTML = '<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:14px 16px}h3{margin:0 0 6px;font-size:17px}.u{font-size:12px;color:var(--secondary-text-color)}.cq{container-type:inline-size}.kol2{display:block}@container (min-width:724px){.kol2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 32px;align-items:start}}</style><ha-card><h3>' + esc(L('Meldingen', 'Notifications', 'Benachrichtigungen')) + '</h3>' +
        '<div class="u">' + esc(L('Pro stuurt meldingen naar de mobiele app als er iets mis is en elke dag een korte update. Zolang er geen toestel gekozen is, wordt er niets verstuurd.', 'Pro sends messages to the mobile app when something is wrong, and a short update every day. As long as no device is chosen, nothing is sent.', 'Pro sendet Meldungen an die mobile App, wenn etwas nicht stimmt, und täglich ein kurzes Update. Solange kein Gerät gewählt ist, wird nichts gesendet.')) + '</div>' +
        // (21-11-2026) a wide window: two columns, left the devices, the daily update and the test, right the messages about problems (the long list); one column under each other on a narrow screen
        '<div class="cq"><div class="kol2"><div class="kol">' + kop(L('Naar welke toestellen', 'To which devices', 'An welche Geräte')) + '<div style="margin:6px 0">' + phones + '</div>' +
        kop(L('Dagelijkse update', 'Daily update', 'Tägliches Update')) + '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0"><div><div style="font-size:14px">' + esc(L('Elke dag een overzicht', 'An overview every day', 'Jeden Tag eine Übersicht')) + '</div><div style="font-size:12px;color:var(--secondary-text-color)">' +
        esc(L('Gisteren: besparing ten opzichte van Nul op de Meter, geladen en ontladen kWh en cycli per batterij. En kort het plan voor vandaag.', 'Yesterday: saving compared with Zero Grid, kWh charged and discharged and cycles per battery. And briefly the plan for today.', 'Gestern: Ersparnis gegenüber Null am Zähler, geladene und entladene kWh und Zyklen pro Batterie. Und kurz der Plan für heute.')) + '</div></div>' + schak('dag', G.dag_aan !== false) + '</div>' +
        '<label style="display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;margin:8px 0">' + esc(L('Hoe laat', 'At what time', 'Um wie viel Uhr')) + '<input data-tijd="1" type="time" step="60" value="' + esc(G.dag_tijd || '08:00') + '" style="' + inp + '"></label>' +
        kop(L('Testmelding', 'Test message', 'Testnachricht')) + '<div class="u">' + esc(L('Stuur een testmelding om te zien of het aankomt. Tik op de melding: dat opent Pro.', 'Send a test message to see whether it arrives. Tap the message: it opens Pro.', 'Sende eine Testnachricht, um zu sehen, ob sie ankommt. Tippe auf die Nachricht: sie öffnet Pro.')) + '</div>' +
        '<div style="margin:8px 0"><button data-test="1" style="' + knopStijl + (gekozen.length ? '' : ';opacity:.5') + '">' + esc(L('Testmelding sturen', 'Send test message', 'Testnachricht senden')) + '</button> <span data-fb="1" style="font-size:13px;margin-left:8px">' + esc(fb) + '</span></div>' +
        (gekozen.length ? '' : '<div class="u">' + esc(L('Kies eerst een toestel.', 'Choose a device first.', 'Wähle zuerst ein Gerät.')) + '</div>') + '</div>' +
        '<div class="kol">' + kop(L('Meldingen bij problemen', 'Messages about problems', 'Meldungen bei Problemen')) + '<div class="u">' + esc(L('Elke melding komt één keer. Is het weer goed, dan volgt een melding dat het weer werkt.', 'Each message comes once. When it is fine again, a message follows that it works again.', 'Jede Meldung kommt einmal. Ist es wieder in Ordnung, folgt eine Meldung, dass es wieder funktioniert.')) + '</div>' + soorten + '</div></div></div>' + uiStdKnop(this._c) + '</ha-card>';
      var R = this.shadowRoot;
      uiStdKlik(R, this._c, function (d) { uiMeld(h, 'instellen', Object.assign({}, d.meldingen || {}, { pad: pad })); });  // the phones the user chose stay: only the kinds of message, the daily update and its time go back
      R.querySelectorAll('[data-ph]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = b.dataset.ph, nieuw = gekozen.indexOf(d) >= 0 ? gekozen.filter(function (x) { return x !== d; }) : gekozen.concat([d]);
          uiMeld(h, 'instellen', { toestellen: nieuw, pad: pad });
        });
      });
      R.querySelectorAll('[data-sw]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.dataset.sw;
          if (k === 'dag') uiMeld(h, 'instellen', { dag_aan: G.dag_aan === false, pad: pad });
          else { var a = {}; a[k] = aan[k] === false; uiMeld(h, 'instellen', { aan: a, pad: pad }); }
        });
      });
      var ti = R.querySelector('[data-tijd]');
      if (ti) ti.addEventListener('change', function () { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(ti.value)) uiMeld(h, 'instellen', { dag_tijd: ti.value, pad: pad }); });
      var tb = R.querySelector('[data-test]');
      if (tb) tb.addEventListener('click', function () {
        if (!gekozen.length) { self._fb = L('Kies eerst een toestel.', 'Choose a device first.', 'Wähle zuerst ein Gerät.'); self._sig = null; self._render(); return; }
        self._fb = ''; self._ts0 = (G.test || {}).ts; self._sent = Date.now(); self._sig = null; self._render();
        uiMeld(h, 'test', { pad: pad });
        setTimeout(function () { self._sig = null; if (self._h) self._render(); }, 20500);  // no answer of Pro by then: the button says so (the answer itself arrives in the sensor attribute test)
      });
    }
  }
  if (!customElements.get('hesc-v4t-meldingen')) customElements.define('hesc-v4t-meldingen', BatterijplanProMeldingen);
  // MELDINGEN-EINDE
  // UIRONDE-EINDE
  // ---- 17-11-2026: day card (the pop-up behind the saving above the chart, like 2.x): already saved / still to be expected / day total
  // Already saved = the benefit of today so far (sensor verschil_vandaag). Still to be expected = from now until 24:00 over the quarters of the plan: the cost of the
  // reference minus the cost of Pro, plus the difference in what the battery holds at 24:00 valued at the end value of the plan. Calculated here from what the plan sensor lists.
  var TXC = {
    nl: { cjContract: 'Dit contractjaar', cjJaar: 'Dit kalenderjaar', cjSinds: 'sinds', cjDagen: 'dagen', cjEerste: 'eerste dag met gegevens', cjGaatIn: 'Contract gaat in op', belasting: 'energiebelasting', opslagPct: 'teruglevering marktprijs +' },
    en: { cjContract: 'This contract year', cjJaar: 'This calendar year', cjSinds: 'since', cjDagen: 'days', cjEerste: 'first day with data', cjGaatIn: 'Contract starts on', belasting: 'energy tax', opslagPct: 'feed-in market price +' },
    de: { cjContract: 'Dieses Vertragsjahr', cjJaar: 'Dieses Kalenderjahr', cjSinds: 'seit', cjDagen: 'Tage', cjEerste: 'erster Tag mit Daten', cjGaatIn: 'Vertrag beginnt am', belasting: 'Energiesteuer', opslagPct: 'Einspeisung Marktpreis +' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TXC[l]); });
  var TX9 = {
    nl: { dgTitel: 'Vandaag', dgBesp: 'Al bespaard', dgBespSub: 'van 00:00 tot nu, tegenover Nul op de Meter', dgNog: 'Nog te verwachten', dgNogSub: 'van nu tot 24:00 volgens het plan', dgTot: 'Dagtotaal', dgTotSub: 'al bespaard + nog te verwachten', dgZonder: 'tegenover alleen net', dgWacht: 'Nog geen plan: het stuk "nog te verwachten" volgt na de volgende berekening.', dgTik: 'Tik voor al bespaard, nog te verwachten en het dagtotaal' },
    en: { dgTitel: 'Today', dgBesp: 'Already saved', dgBespSub: 'from 00:00 until now, versus Zero Grid', dgNog: 'Still to be expected', dgNogSub: 'from now until 24:00 according to the plan', dgTot: 'Day total', dgTotSub: 'already saved + still to be expected', dgZonder: 'versus grid only', dgWacht: 'No plan yet: the "still to be expected" part follows after the next calculation.', dgTik: 'Tap for already saved, still to be expected and the day total' },
    de: { dgTitel: 'Heute', dgBesp: 'Schon gespart', dgBespSub: 'von 00:00 bis jetzt, gegenüber Null am Zähler', dgNog: 'Noch zu erwarten', dgNogSub: 'von jetzt bis 24:00 laut Plan', dgTot: 'Tagessumme', dgTotSub: 'schon gespart + noch zu erwarten', dgZonder: 'gegenüber nur Netz', dgWacht: 'Noch kein Plan: der Teil "noch zu erwarten" folgt nach der nächsten Berechnung.', dgTik: 'Tippen für schon gespart, noch zu erwarten und die Tagessumme' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TX9[l]); });
  function dagRest(S) {  // what is still to be expected today (EUR): versus the ordinary battery and versus grid only; null without a plan
    var p = S['sensor.hesc_v4t_plan'], pa = (p && p.attributes) || {}, pts = lijstPts(pa.punten), ref = lijstPts(pa.referentie);
    if (!pts.length || !ref.length) return null;
    var mid = new Date(); mid.setHours(24, 0, 0, 0);
    var m = mid.getTime() / 1000, ev = Number(pa.eindwaarde) || 0, b = S['sensor.hesc_v4t_batterij'], lv0 = b ? Number(b.state) : NaN, map = {}, sg = 0, sz = 0, n = 0, lp = null, lr = null;
    ref.forEach(function (r) { map[r[0]] = r; });
    pts.forEach(function (q) { var r = map[q[0]]; if (q[0] >= m || !r) return; sg += Number(r[3]) - Number(q[10]); sz += Number(r[4]) - Number(q[10]); n++; lp = Number(q[7]); lr = Number(r[2]); });
    if (!n) return { gewoon: 0, zonder: 0, n: 0 };
    return { gewoon: sg + (lp - lr) * ev, zonder: sz + (isFinite(lv0) ? (lp - lv0) * ev : 0), n: n };
  }
  class BatterijplanProDag extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 3; }
    set hass(h) {
      this._h = h; var S = h.states || {};
      var sig = ['sensor.hesc_v4t_plan', 'sensor.hesc_v4t_verschil_vandaag', 'sensor.hesc_v4t_batterij'].map(function (k) { var s = S[k]; return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + taalVan(h, this._c) + (h.themes && h.themes.darkMode);
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _render() {
      var h = this._h, S = h.states || {}, t = TXT[taalVan(h, this._c)], K = lvKl(h);
      var v = S['sensor.hesc_v4t_verschil_vandaag'], va = (v && v.attributes) || {}, bg = v && num(v.state) !== null ? num(v.state) : null, bz = num(va.voordeel_zonder), rest = dagRest(S);
      var eu = function (x) { return (x >= 0 ? '+ € ' : '– € ') + Math.abs(x).toLocaleString(t.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      var kl = function (x) { return x === null ? 'var(--secondary-text-color)' : x > 0.005 ? K.BAT : x < -0.005 ? K.DOEL : 'var(--secondary-text-color)'; };
      var tg = bg !== null && rest !== null ? bg + rest.gewoon : null, tz = bz !== null && rest !== null ? bz + rest.zonder : null;
      var blok = function (x, xz, lab, sub, groot) { return '<div class="b' + (groot ? ' t' : '') + '"><div class="g" style="color:' + kl(x) + '">' + esc(x === null ? '–' : eu(x)) + '</div><div class="o">' + esc(lab) + '</div><div class="s">' + esc(sub) + '</div>' + (xz !== null ? '<div class="s">' + esc(t.dgZonder) + ' ' + esc(eu(xz)) + '</div>' : '') + '</div>'; };
      var pct = tg !== null && tg > 0.005 && bg !== null ? Math.max(0, Math.min(100, Math.round(bg / tg * 100))) : null;
      var datum = new Date().toLocaleDateString(t.loc, { weekday: 'long', day: 'numeric', month: 'long' });
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.k{display:flex;align-items:baseline;gap:6px 14px;flex-wrap:wrap;margin-bottom:6px}.tt{font-size:16px;font-weight:600;color:var(--primary-text-color)}.dt{font-size:13px;color:var(--secondary-text-color)}' +
        '.r{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}@media (max-width:560px){.r{grid-template-columns:1fr}}.b{border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:8px 12px}.b.t{border-color:rgba(6,182,212,.6)}.g{font-size:22px;font-weight:600}.o{font-size:13px;color:var(--primary-text-color)}.s{font-size:12px;color:var(--secondary-text-color)}' +
        '.bar{height:6px;border-radius:3px;background:rgba(148,163,184,.25);margin:10px 0 2px}.bar i{display:block;height:6px;border-radius:3px;background:' + K.BAT + '}.w{font-size:12px;color:var(--secondary-text-color);margin-top:8px}</style>' +
        '<ha-card><div class="k"><span class="tt">' + esc(t.dgTitel) + '</span><span class="dt">' + esc(datum) + ' · 00:00–24:00</span></div><div class="r">' +
        blok(bg, bz, t.dgBesp, t.dgBespSub, false) + blok(rest === null ? null : rest.gewoon, rest === null ? null : rest.zonder, t.dgNog, t.dgNogSub, false) + blok(tg, tz, t.dgTot, t.dgTotSub, true) + '</div>' +
        (pct !== null ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '') + (rest === null ? '<div class="w">' + esc(t.dgWacht) + '</div>' : '') + '</ha-card>';
    }
  }
  // ---- 17-11-2026: window Insight (like "Advice HBC" of 2.x, but for Pro itself): look along with how Pro learned and chose; only insight, it controls nothing
  var TXA = {
    nl: { izTitel: 'Advies', izWacht: 'Pro leert eerst 7 dagen hoeveel stroom je huis per uur van de dag gebruikt. Tot dan zijn de keuzes voorlopig. Eerste volledige advies rond {d}.', izNuIng: 'Nu ingesteld: veiligheidsmarge {m} kWh.', izNu: 'nu', izAdv: 'advies', izTeDoen: 'Hier kun je iets aanpassen', izNiets: 'geen',  izGeen7: 'Nog te weinig dagen om te vergelijken.',
      izSpreadNaam: 'Prijsverschil om te ontladen', izSpreadSub: 'instelling onder Expert, Pro leert die zelf', izSpreadAuto: 'Pro past dit zelf aan', izSpreadAutoWacht: 'Pro past dit zelf aan vanaf 7 dagen', izSpreadHand: 'alleen advies, jij bepaalt (instelling onder Expert)', izSpreadWhy: 'De laatste {n} dagen opnieuw doorgerekend (met een slijtagepost van {w} ct per ontladen kWh): {x} ct had {e} beter uitgepakt dan nu.', izSpreadOk: 'Past bij de laatste {n} dagen (slijtage {w} ct per ontladen kWh).', izMargeNaam: 'Veiligheidsmarge', izMargeSub: 'Instelling onder Expert', izMargeWhy: 'De voorspelling van je verbruik is {p} % betrouwbaar. Daar past een marge van {m} kWh bij.', izMargeOk: 'Past bij de betrouwbaarheid van de voorspelling ({p} %).',
      izCapNaam: 'Bruikbare capaciteit', izCapSub: 'Experiment: zie Rapport', izCapWhy: 'Gevraagd per dag: gemiddeld {g} kWh. Het ideaal is de gemiddelde vraag, naar boven afgerond.', izCapOk: 'Past bij wat je per dag gemiddeld vraagt ({g} kWh).',
      izGoedAdvNaam: 'Goedkoop laden tot', izGoedAdvSub: 'Pro kiest dit zelf per plan', izGoedAdvWhy: 'Gemiddeld laadde Pro de laatste {n} dagen van het net tot {x} ct.', izGoedAdvOk: 'Zoals de laatste {n} dagen (tot {x} ct).',
      izDuurAdvNaam: 'Ontladen vanaf', izDuurAdvSub: 'Pro kiest dit zelf per plan', izDuurAdvWhy: 'Gemiddeld ontlaadde Pro de laatste {n} dagen vanaf {x} ct.', izDuurAdvOk: 'Zoals de laatste {n} dagen (vanaf {x} ct).',
      izZonAdvNaam: 'Zon direct naar het huis', izZonAdvSub: 'kWh per dag', izZonAdvWhy: 'Gemiddeld ging de laatste {n} dagen {x} kWh zon per dag direct naar het huis.', izZonAdvOk: 'Zoals de laatste {n} dagen ({x} kWh per dag).',
      izDetails: 'Zo koos Pro dit plan', izUitleg2: 'Een oranje stip betekent: wat nu geldt wijkt af van wat bij de laatste 7 dagen past. Pro past zijn eigen keuzes zelf aan; dit venster is alleen inzicht.', izSub: 'Zo leerde en koos Pro zijn instellingen', izInfo: 'Het **Advies** laat zien hoe Pro denkt en of je erop kunt vertrouwen.\n\nPro leert je verbruik per uur van de dag. De eerste 7 dagen is dat "aan het leren" en zijn de keuzes voorlopig. Daarna blijft Pro elk kwartier bijleren ("continu leren"). De grafiek toont wat Pro heeft geleerd.\n\nHieronder staan de veiligheidsmarge (alleen als die afwijkt van het advies), de goedkope en dure kwartieren van het plan en hoeveel zon direct naar het huis gaat. Een oranje stip betekent dat het advies afwijkt van wat nu is ingesteld.\n\n**Zo verbruikt je huis** laat zien hoeveel stroom je huis gebruikt, verdeeld over de dag rond de dure uren.\n\nDit venster toont alleen; er wordt niets mee gestuurd of ingesteld. Het advies over meer of minder opslag staat bij Capaciteit.', izCapVerw: 'Capaciteitsadvies (meer of minder opslag): zie Capaciteit.', izLeren: 'Verbruik leren', izNogLeren: 'Nog aan het leren: dag {x} van 7', izKlaar: 'Continu leren', izVoorsp: 'voorspelling', izVoorl: 'voorlopig', izLerenSub: 'Pro leert per uur van de dag hoeveel je huis gebruikt en blijft elk kwartier bijleren. In de eerste 7 dagen rekent hij met wat hij tot nu toe zag, dus de keuzes hieronder zijn dan nog voorlopig.',
      izProfiel: 'Zo heeft Pro je huisverbruik geleerd (W per uur van de dag)', izKeuze: 'Wat Pro nu gekozen heeft', izNu: 'nu', izGeen: 'Nog geen plan: de keuzes verschijnen na de volgende berekening.',
      izGoedNaam: 'Goedkope kwartieren (laden van het net)', izGoedWaarde: '{n} kwartieren, tot {p} ct', izGoedNul: 'geen', izGoedWhy: 'Pro laadt van het net in de kwartieren waar de prijs laag genoeg is om de energie later duurder te gebruiken. Hoger dan {p} ct is het niet de moeite.', izGoedNulWhy: 'Het prijsverschil in de komende uren is te klein om te laden: laden van het net kost meer dan het later oplevert.',
      izDuurNaam: 'Dure kwartieren (ontladen en terugleveren)', izDuurWaarde: '{n} kwartieren, vanaf {p} ct', izDuurWhy: 'In deze kwartieren levert de batterij aan het huis of het net: daar loont de opgeslagen energie het meest.', izDuurNulWhy: 'Geen kwartier is duur genoeg om de batterij voor te bewaren; Pro gebruikt hem voor zelfverbruik.',
      izZonNaam: 'Zon voor het huis', izZonWaarde: '{z} kWh zon verwacht: {h} kWh direct naar het huis, {b} kWh de batterij in, {u} kWh naar het net', izZonWhy: 'Zon gaat eerst naar wat het huis op dat moment nodig heeft; wat overblijft laadt de batterij als dat loont, de rest gaat naar het net.',
      
      
      
      izVoordNaam: 'Verwacht voordeel in dit plan', izVoordWaarde: '{v} tegenover Nul op de Meter', izVoordWhy: 'Zo veel goedkoper (plus) of duurder (min) is het plan van Pro dan Nul op de Meter, over de kwartieren van het plan.',
      izNoot: 'Dit venster laat alleen zien hoe Pro denkt: er wordt niets mee gestuurd of ingesteld.', izKw: 'kwartieren' },
    en: { izTitel: 'Advice', izWacht: 'Pro first learns for 7 days how much power your house uses per hour of the day. Until then the choices are provisional. First full advice around {d}.', izNuIng: 'Currently set: safety margin {m} kWh.', izNu: 'now', izAdv: 'advice', izTeDoen: 'You can change something here', izNiets: 'none', izGeen7: 'Too few days yet to compare.',
      izSpreadNaam: 'Price difference to discharge', izSpreadSub: 'setting under Expert, Pro learns it itself', izSpreadAuto: 'Pro adjusts this by itself', izSpreadAutoWacht: 'Pro adjusts this by itself from 7 days on', izSpreadHand: 'advice only, you decide (setting under Expert)', izSpreadWhy: 'The last {n} days calculated again (with a wear post of {w} ct per discharged kWh): {x} ct would have done {e} better than now.', izSpreadOk: 'Fits the last {n} days (wear {w} ct per discharged kWh).', izMargeNaam: 'Safety margin', izMargeSub: 'Setting under Expert', izMargeWhy: 'Your use forecast is {p} % reliable. A margin of {m} kWh fits that.', izMargeOk: 'Fits the reliability of the forecast ({p} %).',
      izCapNaam: 'Usable capacity', izCapSub: 'Experiment: see Report', izCapWhy: 'Asked per day: on average {g} kWh. The ideal is the average demand, rounded up.', izCapOk: 'Fits what you ask per day on average ({g} kWh).',
      izGoedAdvNaam: 'Charge cheaply up to', izGoedAdvSub: 'Pro chooses this per plan', izGoedAdvWhy: 'On average Pro charged from the grid up to {x} ct over the last {n} days.', izGoedAdvOk: 'As in the last {n} days (up to {x} ct).',
      izDuurAdvNaam: 'Discharge from', izDuurAdvSub: 'Pro chooses this per plan', izDuurAdvWhy: 'On average Pro discharged from {x} ct over the last {n} days.', izDuurAdvOk: 'As in the last {n} days (from {x} ct).',
      izZonAdvNaam: 'Solar straight to the house', izZonAdvSub: 'kWh per day', izZonAdvWhy: 'On average {x} kWh of solar per day went straight to the house over the last {n} days.', izZonAdvOk: 'As in the last {n} days ({x} kWh per day).',
      izDetails: 'How Pro chose this plan', izUitleg2: 'An orange dot means: what applies now differs from what fits the last 7 days. Pro adjusts its own choices by itself; this window is insight only.', izSub: 'How Pro learned and chose its settings', izInfo: 'The **Advice** shows how Pro thinks and whether you can rely on it.\n\nPro learns your use per hour of the day. For the first 7 days that is "learning" and the choices are provisional. After that Pro keeps learning every quarter ("learning continuously"). The chart shows what Pro has learned.\n\nBelow are the safety margin (only when it differs from the advice), the cheap and expensive quarters of the plan and how much solar goes straight to the house. An orange dot means that the advice differs from what is set now.\n\n**How your house uses power** shows how much power your house uses, spread over the day around the dear hours.\n\nThis window only shows; nothing is controlled or set with it. The advice about more or less storage is under Capacity.', izCapVerw: 'Capacity advice (more or less storage): see Capacity.', izLeren: 'Learning use', izNogLeren: 'Still learning: day {x} of 7', izKlaar: 'Learning continuously', izVoorsp: 'forecast', izVoorl: 'provisional', izLerenSub: 'Pro learns per hour of the day how much your house uses and keeps learning every quarter. In the first 7 days it works with what it has seen so far, so the choices below are still provisional.',
      izProfiel: 'This is how Pro learned your house use (W per hour of the day)', izKeuze: 'What Pro has chosen now', izNu: 'now', izGeen: 'No plan yet: the choices appear after the next calculation.',
      izGoedNaam: 'Cheap quarters (charging from the grid)', izGoedWaarde: '{n} quarters, up to {p} ct', izGoedNul: 'none', izGoedWhy: 'Pro charges from the grid in the quarters where the price is low enough to use the energy later at a higher price. Above {p} ct it is not worth it.', izGoedNulWhy: 'The price difference in the coming hours is too small to charge: charging from the grid costs more than it gains later.',
      izDuurNaam: 'Expensive quarters (discharging and feeding in)', izDuurWaarde: '{n} quarters, from {p} ct', izDuurWhy: 'In these quarters the battery supplies the house or the grid: the stored energy is worth most there.', izDuurNulWhy: 'No quarter is expensive enough to save the battery for; Pro uses it for self-consumption.',
      izZonNaam: 'Solar for the house', izZonWaarde: '{z} kWh solar expected: {h} kWh straight to the house, {b} kWh into the battery, {u} kWh to the grid', izZonWhy: 'Solar goes first to what the house needs at that moment; what is left charges the battery when that pays, the rest goes to the grid.',
      
      
      
      izVoordNaam: 'Expected benefit in this plan', izVoordWaarde: '{v} versus Zero Grid', izVoordWhy: 'This much cheaper (plus) or more expensive (minus) is the plan of Pro than Zero Grid, over the quarters of the plan.',
      izNoot: 'This window only shows how Pro thinks: nothing is controlled or set with it.', izKw: 'quarters' },
    de: { izTitel: 'Empfehlung', izWacht: 'Pro lernt zuerst 7 Tage, wie viel Strom dein Haus je Stunde des Tages verbraucht. Bis dahin sind die Entscheidungen vorläufig. Erste vollständige Empfehlung um den {d}.', izNuIng: 'Aktuell eingestellt: Sicherheitsmarge {m} kWh.', izNu: 'jetzt', izAdv: 'Empfehlung', izTeDoen: 'Hier kannst du etwas anpassen', izNiets: 'keine', izGeen7: 'Noch zu wenige Tage zum Vergleichen.',
      izSpreadNaam: 'Preisunterschied zum Entladen', izSpreadSub: 'Einstellung unter Experte, Pro lernt sie selbst', izSpreadAuto: 'Pro passt dies selbst an', izSpreadAutoWacht: 'Pro passt dies selbst an ab 7 Tagen', izSpreadHand: 'nur ein Rat, Sie entscheiden (Einstellung unter Experte)', izSpreadWhy: 'Die letzten {n} Tage neu gerechnet (mit einem Verschleißposten von {w} ct je entladener kWh): {x} ct hätte {e} besser abgeschnitten als jetzt.', izSpreadOk: 'Passt zu den letzten {n} Tagen (Verschleiß {w} ct je entladener kWh).', izMargeNaam: 'Sicherheitsmarge', izMargeSub: 'Einstellung unter Experte', izMargeWhy: 'Deine Verbrauchsprognose ist zu {p} % zuverlässig. Dazu passt eine Marge von {m} kWh.', izMargeOk: 'Passt zur Zuverlässigkeit der Prognose ({p} %).',
      izCapNaam: 'Nutzbare Kapazität', izCapSub: 'Experiment: siehe Bericht', izCapWhy: 'Gefragt pro Tag: im Schnitt {g} kWh. Das Ideal ist der durchschnittliche Bedarf, aufgerundet.', izCapOk: 'Passt zu dem, was du pro Tag im Schnitt fragst ({g} kWh).',
      izGoedAdvNaam: 'Günstig laden bis', izGoedAdvSub: 'Pro wählt das je Plan selbst', izGoedAdvWhy: 'Im Schnitt lud Pro in den letzten {n} Tagen bis {x} ct aus dem Netz.', izGoedAdvOk: 'Wie in den letzten {n} Tagen (bis {x} ct).',
      izDuurAdvNaam: 'Entladen ab', izDuurAdvSub: 'Pro wählt das je Plan selbst', izDuurAdvWhy: 'Im Schnitt entlud Pro in den letzten {n} Tagen ab {x} ct.', izDuurAdvOk: 'Wie in den letzten {n} Tagen (ab {x} ct).',
      izZonAdvNaam: 'Solar direkt ins Haus', izZonAdvSub: 'kWh pro Tag', izZonAdvWhy: 'Im Schnitt gingen in den letzten {n} Tagen {x} kWh Solar pro Tag direkt ins Haus.', izZonAdvOk: 'Wie in den letzten {n} Tagen ({x} kWh pro Tag).',
      izDetails: 'So wählte Pro diesen Plan', izUitleg2: 'Ein oranger Punkt heißt: was jetzt gilt, weicht von dem ab, was zu den letzten 7 Tagen passt. Pro passt seine eigenen Entscheidungen selbst an; dieses Fenster ist nur Einblick.', izSub: 'So hat Pro seine Einstellungen gelernt und gewählt', izInfo: 'Die **Empfehlung** zeigt, wie Pro denkt und ob du dich darauf verlassen kannst.\n\nPro lernt deinen Verbrauch je Stunde des Tages. In den ersten 7 Tagen heißt das "lernt noch" und die Entscheidungen sind vorläufig. Danach lernt Pro jede Viertelstunde weiter ("lernt laufend"). Das Diagramm zeigt, was Pro gelernt hat.\n\nDarunter stehen die Sicherheitsmarge (nur wenn sie von der Empfehlung abweicht), die günstigen und teuren Viertelstunden des Plans und wie viel Solar direkt ins Haus geht. Ein oranger Punkt heißt, dass die Empfehlung von der aktuellen Einstellung abweicht.\n\n**So verbraucht dein Haus** zeigt, wie viel Strom dein Haus verbraucht, verteilt über den Tag rund um die teuren Stunden.\n\nDieses Fenster zeigt nur; damit wird nichts gesteuert oder eingestellt. Die Empfehlung zu mehr oder weniger Speicher steht bei Kapazität.', izCapVerw: 'Kapazitätsempfehlung (mehr oder weniger Speicher): siehe Kapazität.', izLeren: 'Verbrauch lernen', izNogLeren: 'Lernt noch: Tag {x} von 7', izKlaar: 'Lernt laufend', izVoorsp: 'Prognose', izVoorl: 'vorläufig', izLerenSub: 'Pro lernt je Stunde des Tages, wie viel dein Haus verbraucht, und lernt jede Viertelstunde weiter. In den ersten 7 Tagen rechnet er mit dem, was er bisher sah, die Entscheidungen unten sind dann noch vorläufig.',
      izProfiel: 'So hat Pro deinen Hausverbrauch gelernt (W je Stunde des Tages)', izKeuze: 'Was Pro jetzt gewählt hat', izNu: 'jetzt', izGeen: 'Noch kein Plan: die Entscheidungen erscheinen nach der nächsten Berechnung.',
      izGoedNaam: 'Günstige Viertelstunden (Laden aus dem Netz)', izGoedWaarde: '{n} Viertelstunden, bis {p} ct', izGoedNul: 'keine', izGoedWhy: 'Pro lädt aus dem Netz in den Viertelstunden, in denen der Preis niedrig genug ist, die Energie später teurer zu nutzen. Über {p} ct lohnt es sich nicht.', izGoedNulWhy: 'Der Preisunterschied in den kommenden Stunden ist zu klein zum Laden: Laden aus dem Netz kostet mehr, als es später bringt.',
      izDuurNaam: 'Teure Viertelstunden (Entladen und Einspeisen)', izDuurWaarde: '{n} Viertelstunden, ab {p} ct', izDuurWhy: 'In diesen Viertelstunden versorgt die Batterie das Haus oder das Netz: dort ist die gespeicherte Energie am meisten wert.', izDuurNulWhy: 'Keine Viertelstunde ist teuer genug, um die Batterie dafür aufzuheben; Pro nutzt sie für den Eigenverbrauch.',
      izZonNaam: 'Solar fürs Haus', izZonWaarde: '{z} kWh Solar erwartet: {h} kWh direkt ins Haus, {b} kWh in die Batterie, {u} kWh ins Netz', izZonWhy: 'Solar geht zuerst an das, was das Haus in dem Moment braucht; der Rest lädt die Batterie, wenn es sich lohnt, der Rest geht ins Netz.',
      
      
      
      izVoordNaam: 'Erwarteter Vorteil in diesem Plan', izVoordWaarde: '{v} gegenüber Null am Zähler', izVoordWhy: 'So viel günstiger (Plus) oder teurer (Minus) ist der Plan von Pro als Null am Zähler, über die Viertelstunden des Plans.',
      izNoot: 'Dieses Fenster zeigt nur, wie Pro denkt: damit wird nichts gesteuert oder eingestellt.', izKw: 'Viertelstunden' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TXA[l]); });
  TXT.nl.kNaam.inzicht = 'Inzicht'; TXT.en.kNaam.inzicht = 'Insight'; TXT.de.kNaam.inzicht = 'Einblick';
  function izFill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function izStats(pa) {  // what the plan says, counted from its points: [t, buy, sell, use, solar, dk, action, level, soc, net, cost]
    var pts = lijstPts(pa.punten), st = { n: pts.length, L: [], O: [], zon: 0, direct: 0, accu: 0, uit: 0 }, mn = Infinity;
    pts.forEach(function (q) {
      var buy = Number(q[1]) * 100, use = Number(q[3]), sol = Number(q[4]), act = q[6];
      mn = Math.min(mn, buy);
      if (act === 'L') st.L.push(buy); else if (act === 'O' || act === 'V') st.O.push(buy);
      st.zon += sol; st.direct += Math.min(sol, use);
      st.accu += Math.min(Math.max(Number(q[5]) || 0, 0), Math.max(sol - use, 0));  // q[5] = change of the battery in kWh; only the part that the solar surplus covers
    });
    st.uit = Math.max(st.zon - st.direct - st.accu, 0); st.min = isFinite(mn) ? mn : null;
    return st;
  }
  class BatterijplanProInzicht extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; }
    getCardSize() { return 8; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h; var S = h.states || {};
      var sig = ['sensor.hesc_v4t_plan', 'sensor.hesc_v4t_dag'].map(function (k) { var s = S[k]; return s ? s.last_updated + '|' + s.state : '-'; }).join('#') + taalVan(h, this._c) + (h.themes && h.themes.darkMode) + new Date().getHours();
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _huis(t, K, dg) {  // moved here from Meters, same content  // "How your house uses power": house use per block of the day, newest first; Pro's engine did the sums, this only draws
      return this._huisDrie(t);  // BLOKKEN-HAAK: 20-11-2026 three fixed parts with the average per day, from the learned hour profile of the plan; the old table below is not used on the demo board any more
      var hp = dg && dg.attributes && dg.attributes.huis_periodes, vb = false;
      if ((!hp || !(hp.n_klaar >= 1)) && this._vb()) { hp = lvVbPeriodes(); vb = true; }
      if (!hp || !Array.isArray(hp.perioden)) return '';
      var dagNaam = function (iso, i) { return i === 0 ? t.hvVandaag : i === 1 ? t.hvGisteren : new Date(iso + 'T12:00:00').toLocaleDateString(t.loc, { weekday: 'short', day: 'numeric' }); };
      var tr = function (x) {
        if (!x) return '<span style="opacity:.5">–</span>';
        var pc = (x.pct > 0 ? '+' : x.pct < 0 ? '−' : '') + Math.abs(x.pct) + ' %';
        return x.richting === 'op' ? '▲ ' + pc : x.richting === 'neer' ? '▼ ' + pc : '► ' + esc(t.hvGelijk);
      };
      var kop = '<tr><th></th><th>' + esc(t.hvTrend) + '</th>' + hp.dagen.map(function (d, i) { return '<th>' + esc(dagNaam(d, i)) + '</th>'; }).join('') + '</tr>';
      var rows = hp.perioden.map(function (r) {
        return '<tr><td>' + esc((t.hvNaam || {})[r.id] || r.id) + ' <span class="dt">' + ('0' + r.van).slice(-2) + '–' + ('0' + r.tot).slice(-2) + '</span></td><td class="tr">' + tr(r.trend) + '</td>' +
          r.cellen.map(function (c) { return '<td' + (c.status === 'loopt' ? ' class="lp" title="' + esc(t.hvLoopt) + '"' : '') + '>' + (c.kwh === null || c.kwh === undefined ? '–' : (c.status === 'deels' ? '~ ' : '') + getal(t, c.kwh, 1)) + '</td>'; }).join('') + '</tr>';
      }).join('');
      return '<div class="gt">' + esc(t.hvTitel) + (vb ? ' <span class="vb">' + esc(t.hvVoorbeeld) + '</span>' : '') + ' ' + infoIc('data-i="iLiveHuis"', t.hoeLees) + '</div><div class="sc"><table class="ht">' + kop + rows + '</table></div><div class="w">' + esc(t.hvNoot) + '</div>';
    }
    // BLOKKEN-METHODE-START
    _huisDrie(t) {  // 20-11-2026: Day 07-18, Evening 18-23, Night 23-07: ONE figure per part = the average house use per day in kWh (without the EV charger) over the learned period, from the learned hour profile (W per hour of the day) of the plan; small: over how many days. No day columns, no trend, no accent colour
      var S = (this._h || {}).states || {}, le = ((S['sensor.hesc_v4t_plan'] || {}).attributes || {}).leren || {}, pr = Array.isArray(le.profiel) ? le.profiel : [], n = Number(le.dagen), vb = false;
      var ok = function (x) { return typeof x === 'number' && isFinite(x); };
      if (!pr.some(ok) && this._vb()) { pr = lvVbProfiel(); n = 14; vb = true; }
      if (!pr.some(ok)) return '';
      var uu = function (h) { return ('0' + h).slice(-2); }, DEEL = [['dag', 7, 18], ['avond', 18, 23], ['nacht', 23, 7]];
      var rows = DEEL.map(function (d) {
        var som = 0, goed = true, h = d[1], k;
        for (k = 0; k < (d[2] - d[1] + 24) % 24; k++) { var w = pr[(h + k) % 24]; if (ok(w)) som += w / 1000; else goed = false; }  // W of an hour = kWh in that hour
        return '<tr><td>' + esc((t.hvDrie || {})[d[0]] || d[0]) + ' <span class="dt">' + uu(d[1]) + '–' + uu(d[2]) + '</span></td><td style="text-align:right;font-weight:600">' + (goed ? getal(t, som, 1) + ' kWh' : '–') + '</td></tr>';
      }).join('');
      var over = n >= 1 ? ' ' + (n === 1 ? t.hvOver1 : String(t.hvOverN).replace('{n}', String(Math.round(n)))) : '';
      return '<div class="gt">' + esc(t.hvTitel) + (vb ? ' <span class="vb">' + esc(t.hvVoorbeeld) + '</span>' : '') + ' ' + infoIc('data-i="iLiveHuisC"', t.hoeLees) + '</div><table class="ht">' + rows + '</table><div class="w">' + esc(t.hvNoot) + '<span class="dt">' + esc(over) + '</span></div>';
    }
    // BLOKKEN-METHODE-EINDE
    _vb() { return !!(this._c && this._c.voorbeeld); }  // sample data only on the demo board (voorbeeld: true)
    _profiel(t, K, le) {
      var p = Array.isArray(le.profiel) ? le.profiel : [];
      if (!p.some(function (x) { return typeof x === 'number'; })) return '';
      var W = 640, H = 120, L = 34, B = 18, T = 8, mx = Math.max.apply(null, [100].concat(p.filter(function (x) { return typeof x === 'number'; }))), bw = (W - L - 6) / 24, s = '', nu = new Date().getHours(), k;
      mx = Math.ceil(mx / 100) * 100;
      for (k = 0; k <= mx; k += Math.max(100, Math.round(mx / 3 / 100) * 100)) s += '<line x1="' + L + '" x2="' + (W - 6) + '" y1="' + (H - B - (H - B - T) * k / mx).toFixed(1) + '" y2="' + (H - B - (H - B - T) * k / mx).toFixed(1) + '" stroke="rgba(148,163,184,.14)" stroke-dasharray="2 4"/><text x="' + (L - 4) + '" y="' + (H - B - (H - B - T) * k / mx + 3).toFixed(1) + '" font-size="9" text-anchor="end" fill="var(--secondary-text-color)">' + k + '</text>';
      p.forEach(function (v, i) {
        if (typeof v !== 'number') return;
        var h2 = (H - B - T) * v / mx;
        s += '<rect x="' + (L + i * bw + 1).toFixed(1) + '" y="' + (H - B - h2).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + h2.toFixed(1) + '" rx="2" fill="' + (i === nu ? K.DOEL : K.BAT) + '" opacity="' + (i === nu ? 1 : 0.75) + '"><title>' + esc(('0' + i).slice(-2) + ':00 · ' + v + ' W') + '</title></rect>';
        if (i % 3 === 0) s += '<text x="' + (L + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" font-size="9" text-anchor="middle" fill="var(--secondary-text-color)">' + ('0' + i).slice(-2) + '</text>';
      });
      return '<div class="gt">' + esc(t.izProfiel) + '</div><svg viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>';
    }
    _render() {
      var h = this._h, S = h.states || {}, t = TXT[taalVan(h, this._c)], K = lvKl(h), self = this, loc = t.loc;
      var pa = ((S['sensor.hesc_v4t_plan'] || {}).attributes) || {}, le = pa.leren || {}, inst = pa.instellingen || {}, bt = inst.batterij || {}, vg = pa.vergelijking || {};
      var f = function (x, d) { return getal(t, x, d); }, prima = le.staat === 'prima', dg = Math.min(Math.floor(Number(le.dagen) || 0) + 1, 7), klaar = Math.min(Math.floor(Number(le.dagen) || 0), 7);
      var ov = le.overname || {}, dmy = function (d) { return String(d || '').split('-').reverse().join('-'); };
      var adv = pa.advies || {}, capA = ((S['sensor.hesc_v4t_verschil_totaal'] || {}).attributes || {}).capaciteit || {}, nWeek = Number(adv.dagen_data) || 0, pun = lijstPts(pa.punten);
      var eerste = new Date(Date.now() + Math.max(1, 7 - klaar) * 86400000).toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' });
      var kop = (prima ? '<div style="font-size:15px;font-weight:600;margin-top:10px;color:' + K.BAT + '">' + esc(t.izKlaar) + '</div>' : '<div style="font-size:20px;font-weight:400;margin-top:10px;color:var(--secondary-text-color)">' + esc(izFill(t.izNogLeren, { x: dg })) + '</div><div class="s" style="font-size:13px;margin-top:4px">' + esc(izFill(t.izWacht, { d: eerste })) + '</div><div class="s" style="font-size:13px;margin-top:4px">' + esc(izFill(t.izNuIng, { m: f(inst.marge, 1) })) + '</div>') +
        '<div style="display:flex;gap:4px;margin:10px 0 4px">' + [0, 1, 2, 3, 4, 5, 6].map(function (k) { return '<span style="flex:1;height:6px;border-radius:3px;background:' + (prima || k < klaar ? K.LAAD : 'var(--divider-color)') + '"></span>'; }).join('') + '</div>' +
        '<div class="s">' + esc(t.izVoorsp) + ': ' + esc((t.oordeel || {})[le.oordeel] || le.oordeel || '–') + (ov.bron === '2.x' && le.overname_melding !== false ? ' · ' + esc(t.overn) + ' ' + esc(dmy(ov.datum)) : (le.gestart ? ' · ' + esc(t.zelfLeert) + ' ' + esc(dmy(le.gestart)) : '')) + '</div>';
      // the rows like "Advice for HBC" of 2.x: setting, now, advice, an orange dot when they differ, a short reason
      var vandaag = new Date(); vandaag.setHours(0, 0, 0, 0); var dagEind = vandaag.getTime() / 1000 + 86400, zonNu = 0, hasZ = false, Lp = [], Op = [];
      pun.forEach(function (q) { if (q[6] === 'L') Lp.push(q[1] * 100); if (q[6] === 'O' || q[6] === 'V') Op.push(q[1] * 100); if (q[0] < dagEind) { zonNu += Math.min(Number(q[4]), Number(q[3])); hasZ = true; } });
      var ad = function (naam, sub, nu, adviesTxt, verschil, reden) { return { naam: naam, sub: sub, nu: nu, adv: adviesTxt, vs: verschil, reden: reden }; };
      var kw = function (x, d) { return f(x, d) + ' kWh'; }, ct = function (x) { return f(x, 1) + ' ct'; }, rA = [];
      var pct = adv.betrouwbaarheid, mnu = Number(adv.marge_nu), mad = adv.marge_advies;
      // learned like the other settings: now / advice, an orange dot from 2 ct difference; before 7 days "too few days yet"
      var ps = adv.prijsverschil || {}, psA = ps.advies === null || ps.advies === undefined ? null : Number(ps.advies);
      // 20-11-2026: the price difference is one readable line: "name - now 8 ct (setting under Expert, Pro learns it itself), advice 12 ct." or, with too few days, "... Too few days yet to compare."
      var spreadHtml = '';
      if (ps.status) {
        var spAdv = psA === null ? '.' + ' ' + esc(t.izGeen7) : ', ' + esc(t.izAdv) + ' <b' + (ps.afwijking ? ' style="color:#ff9800"' : '') + '>' + esc(f(psA, 0) + ' ct') + '</b>' + (ps.afwijking ? ' <span title="' + esc(t.izTeDoen) + '" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff9800;vertical-align:middle"></span>' : '') + '.';
        spreadHtml = '<div class="ar1">' + esc(t.izSpreadNaam) + ' — ' + esc(t.izNu) + ' <b>' + esc(f(Number(ps.nu), 0) + ' ct') + '</b> (' + esc(ps.auto === undefined ? t.izSpreadSub : ps.auto ? (psA === null ? t.izSpreadAutoWacht : t.izSpreadAuto) : t.izSpreadHand) + ')' + spAdv + '</div>';
      }
      // the window is insight only: the safety margin shows only when it differs from what the reliability of the forecast asks (an orange dot); the other advice rows are gone from the window
      if (mad !== null && mad !== undefined && Math.abs(mad - mnu) >= 0.2 - 1e-9) rA.push(ad(t.izMargeNaam, t.izMargeSub, kw(mnu, 1), kw(mad, 1), true, izFill(t.izMargeWhy, { p: pct, m: f(mad, 1) })));
      var advHtml = spreadHtml + rA.map(function (r) {
        return '<div class="ar"><div class="an">' + esc(r.naam) + '<div class="s">' + esc(r.sub) + '</div></div><div class="ac"><span class="s">' + esc(t.izNu) + '</span> <b>' + esc(r.nu) + '</b></div><div class="ac"><span class="s">' + esc(t.izAdv) + '</span> <b' + (r.vs ? ' style="color:#ff9800"' : '') + '>' + esc(r.adv) + '</b>' + (r.vs ? ' <span title="' + esc(t.izTeDoen) + '" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff9800;vertical-align:middle"></span>' : '') + '</div>' + (r.reden ? '<div class="s ay">' + esc(r.reden) + '</div>' : '') + '</div>';
      }).join('');
      var st = izStats(pa), rijen = [];
      if (st.n) {
        var pr = function (x) { return f(x, 1); };
        rijen.push([t.izGoedNaam, st.L.length ? izFill(t.izGoedWaarde, { n: st.L.length, p: pr(Math.max.apply(null, st.L)) }) : t.izGoedNul, '']);
        rijen.push([t.izDuurNaam, st.O.length ? izFill(t.izDuurWaarde, { n: st.O.length, p: pr(Math.min.apply(null, st.O)) }) : t.izGoedNul, '']);
        rijen.push([t.izZonNaam, izFill(t.izZonWaarde, { z: f(st.zon, 1), h: f(st.direct, 1), b: f(st.accu, 1), u: f(st.uit, 1) }), t.izZonWhy]);
      }
      var rhtml = rijen.length ? rijen.map(function (r) { return '<div class="rj"><div class="n">' + esc(r[0]) + (prima ? '' : ' <span class="vl">' + esc(t.izVoorl) + '</span>') + '</div><div class="v">' + esc(r[1]) + '</div><div class="y">' + esc(r[2]) + '</div></div>'; }).join('') : '<div class="s">' + esc(t.izGeen) + '</div>';
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.tt{font-size:16px;font-weight:600;color:var(--primary-text-color);margin-bottom:8px}.s{font-size:12px;color:var(--secondary-text-color)}.gt{font-size:13px;font-weight:600;color:var(--primary-text-color);margin:16px 0 4px}svg{width:100%;height:auto;display:block}' +
        '.ar1{padding:9px 0;border-top:1px solid var(--divider-color);font-size:14px}.ar{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,.7fr) minmax(0,.9fr);gap:4px 10px;align-items:baseline;padding:9px 0;border-top:1px solid var(--divider-color);font-size:14px}.ar .ac{text-align:right}.ar .ay{grid-column:1/-1}.rj{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.8fr);gap:2px 14px;padding:8px 0;border-top:1px solid var(--divider-color);font-size:14px}.rj .n{color:var(--primary-text-color)}.rj .v{font-weight:600;text-align:right}.rj .y{grid-column:1/-1;font-size:12px;color:var(--secondary-text-color)}.vl{font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#f59e0b;border:1px solid #f59e0b;border-radius:12px;padding:0 6px;margin-left:4px}' +
        '.i{--mdc-icon-size:16px;color:#8ab4f8;cursor:pointer;vertical-align:-3px}.w{font-size:12px;color:var(--secondary-text-color);margin-top:10px}.sc{overflow-x:auto}.dt{font-size:12px;color:var(--secondary-text-color)}table{width:100%;border-collapse:collapse;font-size:13px}.ht{font-size:12px}.ht th{font-weight:600;color:var(--secondary-text-color);text-align:right;padding:3px 5px}.ht td{text-align:right;white-space:nowrap;padding:4px 5px;border-bottom:1px solid rgba(148,163,184,.15)}.ht th:first-child,.ht td:first-child,.ht td.tr{text-align:left}.ht td.tr{font-weight:600}.ht td.lp{font-style:italic;opacity:.7}.vb{font-size:11px;font-weight:600;color:#f59e0b;border:1px solid #f59e0b;border-radius:10px;padding:0 7px;margin-left:6px}</style><ha-card><div class="tt" style="display:flex;align-items:center;gap:10px">' + eigenIc('schuifregelaars') + '<span style="flex:1">' + esc(t.izTitel) + '</span>' + infoIc('data-info="1"', t.hoeLees) + '</div><div class="s">' + esc(t.izSub) + '</div>' + kop + '<div style="height:6px"></div>' + advHtml +
        this._profiel(t, K, le) + rhtml + this._huis(t, K, S['sensor.hesc_v4t_dag']) + '</ha-card>';  // 20-11-2026: no orange-dot sentence, no heading "Zo koos Pro dit plan", no capacity line and no closing sentence
      var ib = this.shadowRoot.querySelector('[data-info]'); if (ib) ib.addEventListener('click', function () { infoVenster(self.shadowRoot, t, t.hoeLees, t.izInfo); });
      this.shadowRoot.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { infoVenster(self.shadowRoot, t, t.hoeLees, t[b.dataset.i]); }); });
    }
  }
  // ---- 19-11-2026: the Capacity screen is a one-to-one copy of the 2.x card (hesc-v4t-capaciteit-card.js, doc 06-capacity): title with the EXPERIMENT label,
  // the area chart (Available orange line with area, Needed purple area, Ideal needed green dashed rolling average with its figure), the legend, the four lines and the table
  // "How well does your battery fit?" per year / quarter / month with trend, newest first. Only the data come from Pro: the attribute 'capaciteit' of the total sensor (Pro's own
  // days and the days taken over from 2.x together). Every difference with 2.x is marked // PRO:. Pro's own bar chart, euro curve, "Per period" block and the separate
  // "taken over" / "together" blocks are gone (2.x has none of them).
  var TXCAP = {
    nl: { titel: 'Capaciteit', exp: 'experiment', sub: 'Wat de dure kwartieren per dag nodig hadden, naast wat je batterij kon leveren',
      nodig: 'Nodig', besch: 'Beschikbaar', gem: 'gemiddeld, rolling', opt: 'Ideaal nodig', kwh: 'kWh',
      weinig: 'Nog te weinig dagen: {n} van minimaal {min}. Vanaf {min} dagen volgt een eerste schatting.',
      leeg: 'Nog geen gegevens. De eerste dag verschijnt na middernacht.',
      f1: 'Op {a} van {n} dagen was er minder beschikbaar dan nodig.',
      f2: 'Op {a} van {n} dagen bleef meer dan {p}% van de capaciteit ongebruikt.',
      f3: 'Nodig per dag: gemiddeld {g} kWh, hoogste {m} kWh.',
      f4: 'Nu beschikbaar: {b} kWh. Ideaal nodig (gemiddeld): {o} kWh.',
      voet1: 'Experiment: eerste schatting op {n} dagen. Degelijk vanaf {goed} dagen.',
      voet2: 'Het advies geldt voor het seizoen waarin je het meet; in de zomer ziet het er anders uit.',
      ptit: 'Hoe goed past je batterij?', week: 'Week', maand: 'Maand', kwartaal: 'Kwartaal', jaar: 'Jaar', wk: 'wk', kw: 'K', dg: 'dg',
      puitleg: 'Opgebracht = wat Batterijplan met jouw batterij bespaarde. Mogelijk = met de optimale capaciteit van die periode. Benut = opgebracht gedeeld door mogelijk. Alleen echte dagbedragen, niets doorgerekend. Grijs = minder dan de helft van de dagen gemeten.', hBat: 'Jouw batterij', hOp: 'Opgebracht', hMog: 'Mogelijk', hBen: 'Benut', hGem: 'Gemist', hOpt: 'Optimum', ruim: 'past ruim', onvolledig: 'onvolledig' },
    en: { titel: 'Capacity', exp: 'experiment', sub: 'What the expensive quarters needed each day, next to what your battery could deliver',
      nodig: 'Needed', besch: 'Available', gem: 'average, rolling', opt: 'Ideal needed', kwh: 'kWh',
      weinig: 'Too few days yet: {n} of at least {min}. A first estimate follows from {min} days.',
      leeg: 'No data yet. The first day appears after midnight.',
      f1: 'On {a} of {n} days less was available than needed.',
      f2: 'On {a} of {n} days more than {p}% of the capacity stayed unused.',
      f3: 'Needed per day: on average {g} kWh, highest {m} kWh.',
      f4: 'Available now: {b} kWh. Ideal needed (average): {o} kWh.',
      voet1: 'Experiment: first estimate on {n} days. Solid from {goed} days.',
      voet2: 'The advice applies to the season in which you measure it; summer will look different.',
      ptit: 'How well does your battery fit?', week: 'Week', maand: 'Month', kwartaal: 'Quarter', jaar: 'Year', wk: 'wk', kw: 'Q', dg: 'd',
      puitleg: 'Earned = what Batterijplan saved with your battery. Possible = with the optimal capacity of that period. Used = earned divided by possible. Only real day amounts, nothing extrapolated. Grey = less than half of the days measured.', hBat: 'Your battery', hOp: 'Earned', hMog: 'Possible', hBen: 'Used', hGem: 'Missed', hOpt: 'Optimum', ruim: 'fits', onvolledig: 'incomplete' },
    de: { titel: 'Kapazität', exp: 'Experiment', sub: 'Was die teuren Viertelstunden pro Tag brauchten, neben dem, was deine Batterie liefern konnte',
      nodig: 'Benötigt', besch: 'Verfügbar', gem: 'Durchschnitt, rollierend', opt: 'Ideal benötigt', kwh: 'kWh',
      weinig: 'Noch zu wenige Tage: {n} von mindestens {min}. Ab {min} Tagen folgt eine erste Schätzung.',
      leeg: 'Noch keine Daten. Der erste Tag erscheint nach Mitternacht.',
      f1: 'An {a} von {n} Tagen war weniger verfügbar als benötigt.',
      f2: 'An {a} von {n} Tagen blieb mehr als {p}% der Kapazität ungenutzt.',
      f3: 'Benötigt pro Tag: im Schnitt {g} kWh, höchstens {m} kWh.',
      f4: 'Jetzt verfügbar: {b} kWh. Ideal benötigt (Durchschnitt): {o} kWh.',
      voet1: 'Experiment: erste Schätzung auf {n} Tagen. Belastbar ab {goed} Tagen.',
      voet2: 'Die Empfehlung gilt für die Jahreszeit, in der du misst; im Sommer sieht es anders aus.',
      ptit: 'Wie gut passt deine Batterie?', week: 'Woche', maand: 'Monat', kwartaal: 'Quartal', jaar: 'Jahr', wk: 'KW', kw: 'Q', dg: 'T',
      puitleg: 'Gebracht = was Batterijplan mit deiner Batterie gespart hat. Möglich = mit der optimalen Kapazität dieses Zeitraums. Genutzt = gebracht geteilt durch möglich. Nur echte Tagesbeträge, nichts hochgerechnet. Grau = weniger als die Hälfte der Tage gemessen.', hBat: 'Deine Batterie', hOp: 'Gebracht', hMog: 'Möglich', hBen: 'Genutzt', hGem: 'Verpasst', hOpt: 'Optimum', ruim: 'passt', onvolledig: 'unvollständig' }
  };
  TXT.nl.kNaam.capaciteit = 'Capaciteit'; TXT.en.kNaam.capaciteit = 'Capacity'; TXT.de.kNaam.capaciteit = 'Kapazität';
  // Colours as the sun chart of the house style: expected/ideal = purple (background), what you have = yellow/orange (foreground)
  var CP_PAARS = '#8B5CF6', CP_GEEL = '#F59E0B', CP_OPTK = '#22C55E';
  class BatterijplanProCapaciteit extends HTMLElement {
    setConfig(c) {
      this._c = Object.assign({ taal: '' }, c || {}); this.style.display = 'block';  // PRO: display and the redraw fix of the phone, as on every Pro card
      if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' }));
      this._sig = null;
    }
    getCardSize() { return 6; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }  // PRO: as the other Pro cards
    _lng() { return taalVan(this._h, this._c); }  // PRO: Pro's language choice
    _t() { return TXCAP[this._lng()] || TXCAP.nl; }
    _num(v, d) { return Number(v).toLocaleString(this._lng(), { minimumFractionDigits: d, maximumFractionDigits: d }); }
    _eur(v) { return (v < 0 ? '-' : '') + '€ ' + this._num(Math.abs(v), 2); }
    _fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
    _state(h) { return (h.states || {})['sensor.hesc_v4t_verschil_totaal'] || null; }  // PRO: the figures come from Pro's total sensor, attribute 'capaciteit'
    set hass(h) {
      this._h = h;
      var s = this._state(h);
      var sig = (s ? s.last_updated : '') + '|' + this._lng() + '|' + (h.themes && h.themes.darkMode);
      if (sig === this._sig) return;
      this._sig = sig;
      this._render(s);
    }
    _rolling(reeks) {
      // Ideal needed = average of what the expensive quarters needed, over the complete days up to and including that day (min. 3, growing to 28). Incomplete days are excluded.
      var out = [];
      for (var i = 0; i < reeks.length; i++) {
        var win = reeks.slice(Math.max(0, i - 27), i + 1).filter(function (r) { return !r[6]; });
        if (win.length < 3) { out.push(null); continue; }
        out.push(win.reduce(function (s, r) { return s + r[1]; }, 0) / win.length);
      }
      return out;
    }
    _chart(reeks, ideal, t) {
      // Areas as the sun chart of the house style: purple (needed/ideal) in the background, yellow (available) in the front
      var W = 700, H = 230, L = 40, R = 12, T = 14, B = 32, n = reeks.length, self = this;
      var mx = 1;
      reeks.forEach(function (r) { mx = Math.max(mx, r[1], r[2]); });
      ideal.forEach(function (v) { if (v !== null) mx = Math.max(mx, v); });
      mx = Math.ceil(mx / 2) * 2;
      var pw = W - L - R, ph = H - T - B, bw = pw / n;
      function y(v) { return T + ph - (v / mx) * ph; }
      function px(i) { return n === 1 ? L + pw / 2 : L + bw / 2 + i * (pw - bw) / (n - 1); }
      function pad(idx, v) { return [px(idx), y(v)]; }
      function curve(pts) {
        if (pts.length < 2) return 'M' + pts[0][0] + ',' + pts[0][1];
        var d = 'M' + pts[0][0] + ',' + pts[0][1];
        for (var i = 0; i < pts.length - 1; i++) {
          var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
          var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
          var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
          var lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
          c1y = Math.min(Math.max(c1y, lo), hi); c2y = Math.min(Math.max(c2y, lo), hi);
          d += ' C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + p2[0] + ',' + p2[1];
        }
        return d;
      }
      var nod = reeks.map(function (r, i) { return pad(i, r[1]); });
      var bes = reeks.map(function (r, i) { return pad(i, r[2]); });
      var base0 = y(0);
      function area(pts, col, op) {
        return '<path d="' + curve(pts) + ' L' + pts[pts.length - 1][0] + ',' + base0 + ' L' + pts[0][0] + ',' + base0 + ' Z" fill="' + col + '" fill-opacity="' + op + '"/>';
      }
      var o = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img">';
      for (var g = 0; g <= 4; g++) {
        var gv = mx * g / 4;
        o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(gv) + '" y2="' + y(gv) + '" stroke="#ffffff" stroke-opacity=".08"/>';
        o += '<text x="' + (L - 6) + '" y="' + (y(gv) + 4) + '" text-anchor="end" font-size="11" fill="#9ca3af">' + this._num(gv, 0) + '</text>';
      }
      o += area(nod, CP_PAARS, 0.45);
      // the battery is the constant, so it is drawn light (thin fill + line); 'needed' stays the eye-catcher
      o += area(bes, CP_GEEL, 0.22);
      o += '<path d="' + curve(bes) + '" fill="none" stroke="' + CP_GEEL + '" stroke-width="1.5" stroke-opacity=".8"/>';
      // the purple 'needed' line on top of the yellow, so it stays visible on days that needed less than the battery holds
      o += '<path d="' + curve(nod) + '" fill="none" stroke="' + CP_PAARS + '" stroke-width="2.2"/>';
      var gp = [];
      ideal.forEach(function (v, i) { if (v !== null) gp.push(pad(i, v)); });
      if (gp.length >= 2) {
        o += '<path d="' + curve(gp) + '" fill="none" stroke="' + CP_OPTK + '" stroke-width="2.2" stroke-dasharray="7 4"/>';
        var lw = gp[gp.length - 1], lv = ideal[ideal.length - 1];
        o += '<text x="' + (W - R - 4) + '" y="' + (lw[1] - 8) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="' + CP_OPTK + '">' + esc(t.opt) + ' ' + self._num(lv, 1) + ' ' + t.kwh + '</text>';
      }
      reeks.forEach(function (r, i) {
        var x = L + i * bw, onv = r[6];
        if (onv) o += '<rect x="' + x + '" y="' + T + '" width="' + bw + '" height="' + ph + '" fill="#6b7280" fill-opacity=".12" stroke="#6b7280" stroke-opacity=".25" stroke-dasharray="4 3"/>';
        var label = r[0] + ': ' + t.nodig + ' ' + self._num(r[1], 1) + ' kWh, ' + t.besch + ' ' + self._num(r[2], 1) + ' kWh' + (onv ? ' (' + (t.onvolledig || 'onvolledig') + ')' : '');
        o += '<rect x="' + x + '" y="' + T + '" width="' + bw + '" height="' + ph + '" fill="transparent"><title>' + esc(label) + '</title></rect>';
        if (n <= 14) o += '<circle cx="' + px(i) + '" cy="' + y(r[1]) + '" r="3" fill="' + (onv ? '#6b7280' : CP_PAARS) + '"/>';
        var stap = Math.ceil(n / 14);
        if (n <= 14 || (i % stap === 0 && n - 1 - i >= stap) || i === n - 1) {
          var p = String(r[0]).split('-');
          o += '<text x="' + px(i) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="10.5" fill="' + (onv ? '#6b7280' : '#9ca3af') + '"' + (onv ? ' text-decoration="line-through"' : '') + '>' + p[2] + '-' + p[1] + '</text>';
        }
      });
      o += '</svg>';
      return o;
    }
    _perioden(p, t) {
      // one row per period, newest first, trend first - how well the battery you had fitted that period
      var self = this, lng = this._lng();
      var naam = function (k, pk) {
        if (k === 'maand') return new Date(+pk.slice(0, 4), +pk.slice(5, 7) - 1, 1).toLocaleDateString(lng, { month: 'short', year: 'numeric' });
        if (k === 'kwartaal') return t.kw + pk.split('-Q')[1] + ' ' + pk.slice(0, 4);
        return pk;
      };
      var kwh = function (v) { return self._num(v, 0) + ' kWh'; };
      var blok = function (k, titel) {
        var r = lijstPts(p[k]);  // PRO: tolerant reading of the rows
        if (!r.length) return '';
        var rows = r.map(function (c, i) {
          var o = r[i + 1], tr = '';
          var leeg = c[4] === null || c[5] === null || c[4] === undefined || c[5] === undefined;  // PRO: a period without an own day has no euros (the cost without battery of a taken-over day is not known and is never estimated)
          if (!leeg && o && o[4] !== null && o[5] !== null && c[5] > 0 && o[5] > 0) { var x = c[4] / c[5], y = o[4] / o[5]; tr = x > y + 0.02 ? '▲' : (x < y - 0.02 ? '▼' : '='); }
          var ruim = !leeg && c[5] <= c[4] + 0.005, benut = !leeg && c[5] > 0 ? Math.min(100, Math.round(c[4] / c[5] * 100)) : null;
          var bat = c[7] ? (c[7][0] === c[7][1] ? kwh(c[7][0]) : self._num(c[7][0], 0) + ' → ' + kwh(c[7][1])) : '–';
          var deel = c[1] < c[2] ? ' <span class="ps">' + c[1] + '/' + c[2] + ' ' + esc(t.dg) + '</span>' : '';
          var onv = i > 0 && c[1] < c[2] / 2;
          return '<tr' + (onv ? ' class="grijs"' : '') + '><th>' + esc(naam(k, c[0])) + deel + '</th><td class="tr">' + tr + '</td><td>' + esc(bat) + '</td><td>' + esc(leeg ? '–' : self._eur(c[4])) + '</td><td>' + esc(leeg ? '–' : self._eur(Math.max(c[5], c[4]))) +
            '</td><td class="pv">' + (leeg ? '–' : ruim ? '100 %' : benut === null ? '–' : benut + ' %') + '</td><td>' + esc(leeg ? '–' : ruim ? t.ruim : self._eur(c[6])) + '</td><td>' + esc(kwh(c[3])) + '</td></tr>';
        }).join('');
        return '<div class="psub">' + esc(titel) + '</div><div class="pwrap"><table class="per"><tr class="phd"><th></th><th></th><th>' + esc(t.hBat) + '</th><th>' + esc(t.hOp) + '</th><th>' + esc(t.hMog) + '</th><th>' + esc(t.hBen) + '</th><th>' + esc(t.hGem) + '</th><th>' + esc(t.hOpt) + '</th></tr>' + rows + '</table></div>';
      };
      var html = blok('jaar', t.jaar) + blok('kwartaal', t.kwartaal) + blok('maand', t.maand);
      if (!html) return '';
      return '<div class="ptit">' + esc(t.ptit) + '</div>' + html + '<div class="voet">' + esc(t.puitleg) + '</div>';
    }
    _render(s) {
      var t = this._t(), a = (s && s.attributes && s.attributes.capaciteit) || {}, st = a.status || '', n = a.dagen || 0, reeks = lijstPts(a.reeks);  // PRO: the state of 2.x is the attribute 'status' here
      var kop = '<div class="kop"><span class="titel">' + esc(t.titel) + '</span><span class="exp">' + esc(t.exp) + '</span></div><div class="sub">' + esc(t.sub) + '</div>';
      var body = '';
      if (!s || !reeks.length) {
        body = '<div class="tekst">' + esc(t.leeg) + '</div>';
      } else {
        var opt = a.optimaal || 0, ideal = this._rolling(reeks);
        body += this._chart(reeks, ideal, t);
        body += '<div class="leg"><span><i style="background:' + CP_GEEL + ';opacity:.45"></i>' + esc(t.besch) + '</span><span><i style="background:' + CP_PAARS + ';opacity:.6"></i>' + esc(t.nodig) + '</span>' +
          (ideal.some(function (v) { return v !== null; }) ? '<span><i style="background:' + CP_OPTK + '"></i>' + esc(t.opt) + ' (' + t.gem + ')</span>' : '') + '</div>';
        if (st === 'te_weinig_dagen') {
          body += '<div class="tekst">' + esc(this._fill(t.weinig, { n: n, min: a.min_dagen || 7 })) + '</div>';
        } else {
          var f = this._fill.bind(this);
          body += '<ul>' +
            '<li>' + esc(f(t.f1, { a: a.dagen_te_weinig, n: n })) + '</li>' +
            '<li>' + esc(f(t.f2, { a: a.dagen_over, n: n, p: 15 })) + '</li>' +
            '<li>' + esc(f(t.f3, { g: this._num(a.nodig_gem, 1), m: this._num(a.nodig_max, 1) })) + '</li>' +
            '<li><b>' + esc(f(t.f4, { b: this._num(a.beschikbaar, 1), o: this._num(ideal[ideal.length - 1] || a.nodig_gem || 0, 1) })) + '</b></li></ul>';
        }
        if (a.perioden) body += this._perioden(a.perioden, t);
        body += '<div class="voet">' + esc(this._fill(t.voet1, { n: n, goed: a.goed_dagen || 28 })) + '<br>' + esc(t.voet2) + '</div>';
      }
      this.shadowRoot.innerHTML = '<style>:host{display:block}.ptit{margin-top:14px;font-weight:600;color:var(--primary-text-color,#fff)}.pwrap{overflow-x:auto}.per{border-collapse:collapse;width:100%;font-size:13px;margin-top:6px}.per th{text-align:left;padding:6px 8px 6px 0;color:var(--secondary-text-color);font-weight:500}.per td{padding:6px 8px;vertical-align:top;white-space:nowrap}.per .tr{font-size:14px;color:var(--secondary-text-color)}.pv{font-weight:600}.psub{margin-top:12px;font-size:13px;font-weight:600;color:var(--secondary-text-color)}.per tr.phd th{font-size:11px;font-weight:500;padding:2px 8px 4px 0;white-space:normal;vertical-align:bottom}.per tr.grijs{opacity:.5}.ps{font-size:11px;color:var(--secondary-text-color)}ha-card{padding:16px 18px;box-sizing:border-box}' +
        '.kop{display:flex;align-items:baseline;gap:10px}.titel{font-size:18px;font-weight:600;color:var(--primary-text-color,#fff)}' +
        '.exp{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#f59e0b;border:1px solid #f59e0b;border-radius:10px;padding:1px 8px}' +
        '.sub{font-size:12.5px;color:var(--secondary-text-color,#9ca3af);margin:2px 0 8px}' +
        '.leg{display:flex;gap:16px;font-size:12px;color:var(--secondary-text-color,#9ca3af);margin:4px 0 8px}.leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}' +
        'ul{margin:6px 0 8px;padding-left:18px;font-size:14px;line-height:1.55;color:var(--primary-text-color,#fff)}' +
        '.tekst{font-size:13px;line-height:1.5;color:var(--primary-text-color,#fff);margin:6px 0}.klein{font-size:12.5px;color:var(--secondary-text-color,#9ca3af)}' +
        '.voet{font-size:11.5px;line-height:1.5;color:var(--secondary-text-color,#9ca3af);border-top:1px solid #ffffff14;margin-top:10px;padding-top:8px}</style>' +
        '<ha-card>' + kop + body + '</ha-card>';
    }
  }
  // ---- 18-11-2026: window Earnings (like "Wat levert het op" of 2.x): periods, totals, period cards with trend and bar, CSV export. The benefit is Pro against the
  // Zero on the Meter (and, small, against grid only); weeks, months, quarters and years come from the long day ledger of Pro (5 years).
  var TXO = {
    nl: { opTitel: 'Wat levert het op', opDagen: 'Dagen', opWeken: 'Weken', opMaanden: 'Maanden', opKwartalen: 'Kwartalen', opJaar: 'Jaar', opTot: 'Totalen', opLaatste: 'laatste', opSinds: 'geteld sinds', opOpg: 'Opgeleverd', opGem: 'Gemiddeld per dag', opBeste: 'Beste dag',
      opWerk: 'Werkelijk gemeten', opWerkSub: 'laatste 35 dagen, tegenover alleen net', opCj: 'Dit contractjaar', opCjSub: 'sinds', opKal: 'Dit kalenderjaar', opActies: 'Kwartieren ontladen / vastgehouden / teruggeleverd', opWeek: 'Week', opZonder: 'tegenover alleen net', opLeeg: 'Nog geen afgeronde dagen. De eerste verschijnt na middernacht.',
      opLegenda: '▲ meer opgeleverd dan de periode ervoor · ▼ minder · = ongeveer gelijk. Balk: opbrengst vergeleken met de beste getoonde periode. Opbrengst = Pro tegenover Nul op de Meter.', opCsv: 'Exporteren naar spreadsheet (CSV)', opCsvTx: 'Eén regel per dag, sinds de start van het dagboek. Wordt gedownload naar dit apparaat.', opCsvKop: 'dag;voordeel tegenover Nul op de Meter (EUR);voordeel tegenover alleen net (EUR);vergeleken kwartieren;kosten Pro (EUR);kosten werkelijk (EUR)',
      opInfo: 'De **opbrengst** is wat Pro per dag, week, maand, kwartaal of jaar goedkoper was dan een batterij die alleen zonoverschot opslaat en een tekort dekt (nul op de meter). Klein eronder staat het voordeel tegenover helemaal geen batterij.\n\n**Werkelijk gemeten** telt wat de batterijen echt deden, tegenover alleen net, over de laatste 35 dagen (daarvan bewaart Pro de kwartieren). Weken, maanden, kwartalen en jaren komen uit het dagboek van Pro (5 jaar, begonnen op de dag dat het werd ingevoerd).\n\nIn een kaartje geeft de pijl aan of de periode meer of minder opleverde dan de periode ervoor.' },
    en: { opTitel: 'What does it earn', opDagen: 'Days', opWeken: 'Weeks', opMaanden: 'Months', opKwartalen: 'Quarters', opJaar: 'Year', opTot: 'Totals', opLaatste: 'last', opSinds: 'counted since', opOpg: 'Earned', opGem: 'Average per day', opBeste: 'Best day',
      opWerk: 'Really measured', opWerkSub: 'last 35 days, versus grid only', opCj: 'This contract year', opCjSub: 'since', opKal: 'This calendar year', opActies: 'Quarters discharged / held / fed in', opWeek: 'Week', opZonder: 'versus grid only', opLeeg: 'No complete days yet. The first appears after midnight.',
      opLegenda: '▲ earned more than the period before · ▼ less · = about equal. Bar: earnings compared with the best period shown. Earnings = Pro versus Zero Grid.', opCsv: 'Export to spreadsheet (CSV)', opCsvTx: 'One line per day, since the start of the ledger. Downloaded to this device.', opCsvKop: 'day;benefit versus Zero Grid (EUR);benefit versus grid only (EUR);compared quarters;cost Pro (EUR);cost real (EUR)',
      opInfo: 'The **earnings** are how much cheaper Pro was per day, week, month, quarter or year than a battery that only stores the solar surplus and covers a shortage (Zero Grid). Small below it is the benefit versus grid only.\n\n**Really measured** counts what the batteries really did, versus grid only, over the last 35 days (Pro keeps the quarters of those). Weeks, months, quarters and years come from the ledger of Pro (5 years, started on the day it was introduced).\n\nIn a card the arrow shows whether the period earned more or less than the period before.' },
    de: { opTitel: 'Was bringt es', opDagen: 'Tage', opWeken: 'Wochen', opMaanden: 'Monate', opKwartalen: 'Quartale', opJaar: 'Jahr', opTot: 'Summen', opLaatste: 'letzte', opSinds: 'gezählt seit', opOpg: 'Ertrag', opGem: 'Durchschnitt pro Tag', opBeste: 'Bester Tag',
      opWerk: 'Tatsächlich gemessen', opWerkSub: 'letzte 35 Tage, gegenüber nur Netz', opCj: 'Dieses Vertragsjahr', opCjSub: 'seit', opKal: 'Dieses Kalenderjahr', opActies: 'Viertelstunden entladen / gehalten / eingespeist', opWeek: 'Woche', opZonder: 'gegenüber nur Netz', opLeeg: 'Noch keine abgeschlossenen Tage. Der erste erscheint nach Mitternacht.',
      opLegenda: '▲ mehr Ertrag als der Zeitraum davor · ▼ weniger · = etwa gleich. Balken: Ertrag im Vergleich zum besten gezeigten Zeitraum. Ertrag = Pro gegenüber Null am Zähler.', opCsv: 'In Tabelle exportieren (CSV)', opCsvTx: 'Eine Zeile pro Tag, seit Beginn des Tagebuchs. Wird auf dieses Gerät heruntergeladen.', opCsvKop: 'Tag;Vorteil gegenüber Null am Zähler (EUR);Vorteil gegenüber nur Netz (EUR);verglichene Viertelstunden;Kosten Pro (EUR);Kosten tatsächlich (EUR)',
      opInfo: 'Der **Ertrag** ist, wie viel günstiger Pro pro Tag, Woche, Monat, Quartal oder Jahr war als eine Batterie, die nur Solarüberschuss speichert und einen Fehlbetrag deckt (Null am Zähler). Klein darunter steht der Vorteil gegenüber gar keiner Batterie.\n\n**Tatsächlich gemessen** zählt, was die Batterien wirklich taten, gegenüber nur Netz, über die letzten 35 Tage (davon bewahrt Pro die Viertelstunden). Wochen, Monate, Quartale und Jahre kommen aus dem Tagebuch von Pro (5 Jahre, begonnen am Tag der Einführung).\n\nIn einer Karte zeigt der Pfeil, ob der Zeitraum mehr oder weniger brachte als der Zeitraum davor.' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TXO[l]); });
  class BatterijplanProOpbrengst extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '', periode: 'week' }, c || {}); this.style.display = 'block'; if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._sig = null; this._per = this._per || this._c.periode; }
    getCardSize() { return 6; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h; var s = (h.states || {})['sensor.hesc_v4t_verschil_totaal'];
      var sig = (s ? s.last_updated : '-') + taalVan(h, this._c) + (h.themes && h.themes.darkMode) + this._per;
      if (sig === this._sig) return; this._sig = sig; this._render();
    }
    _rijen() {  // [key, days, benefit, benefit versus grid only] newest first, for the chosen period
      var a = ((((this._h || {}).states || {})['sensor.hesc_v4t_verschil_totaal'] || {}).attributes) || {}, per = this._per;
      if (per === 'dag') return lijstDagen(a.dagen).map(function (d) { return [d.dag, 1, d.voordeel, d.voordeel_zonder]; }).filter(function (r) { return r[1]; });
      var p = a.perioden; if (typeof p === 'string') { try { p = JSON.parse(p.replace(/'/g, '"')); } catch (e) { p = {}; } }
      return lijstPts((p || {})[per]);
    }
    csv(t) {
      var a = ((((this._h || {}).states || {})['sensor.hesc_v4t_verschil_totaal'] || {}).attributes) || {}, boek = lijstPts(a.dagboek), dg = {};
      lijstDagen(a.dagen).forEach(function (d) { dg[d.dag] = d; });
      var f = function (x) { return x === null || x === undefined || !isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100) / 100).replace('.', ','); };
      var out = [t.opCsvKop];
      boek.slice().reverse().forEach(function (r) { var d = dg[r[0]]; out.push([r[0], f(r[1]), f(r[2]), r[3], d ? f(d.pro) : '', d ? f(d.echt) : ''].join(';')); });
      return out.join('\r\n');
    }
    _render() {
      var h = this._h, S = h.states || {}, t = TXT[taalVan(h, this._c)], K = lvKl(h), self = this, per = this._per, loc = t.loc;
      var a = ((S['sensor.hesc_v4t_verschil_totaal'] || {}).attributes) || {}, rows = this._rijen(), dagen = lijstDagen(a.dagen), cj = a.contractjaar || {}, acties = a.acties || {};
      var eu = function (x) { return (x >= 0.005 ? '+ € ' : x <= -0.005 ? '– € ' : '€ ') + Math.abs(x).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      var kl = function (x) { return x >= 0.005 ? K.BAT : x <= -0.005 ? K.DOEL : 'var(--secondary-text-color)'; };
      var lab = function (key) {
        var m;
        if (per === 'dag') return new Date(key + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' });
        if ((m = /^(\d{4})-W(\d{2})$/.exec(key))) return t.opWeek + ' ' + Number(m[2]) + ' · ' + m[1];
        if ((m = /^(\d{4})-(\d{2})$/.exec(key))) return new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
        if ((m = /^(\d{4})-Q(\d)$/.exec(key))) return 'Q' + m[2] + ' ' + m[1];
        return key;
      };
      var pills = [['dag', t.opDagen], ['week', t.opWeken], ['maand', t.opMaanden], ['kwartaal', t.opKwartalen], ['jaar', t.opJaar]].map(function (x) { return '<span class="pl' + (x[0] === per ? ' on' : '') + '" data-per="' + x[0] + '">' + esc(x[1]) + '</span>'; }).join('');
      var sum = rows.reduce(function (q, r) { return [q[0] + Number(r[2]), q[1] + Number(r[3]), q[2] + Number(r[1])]; }, [0, 0, 0]), best = a.beste_dag;
      var comp = dagen.filter(function (d) { return d.vergeleken > 0; }), werk = comp.length ? comp.reduce(function (q, d) { return q + (Number(d.zonder) - Number(d.echt)); }, 0) : null;
      var eerste = rows.length ? rows[rows.length - 1][0] : '', sinds = String(eerste).length === 10 ? String(eerste).split('-').reverse().join('-') : lab(eerste);
      var blok = function (k, v, sub, kleur) { return '<div class="bk"><div class="o">' + esc(k) + '</div><div class="g" style="color:' + (kleur || 'var(--primary-text-color)') + '">' + esc(v) + '</div>' + (sub ? '<div class="s">' + esc(sub) + '</div>' : '') + '</div>'; };
      var tot = rows.length ? '<div class="tot"><div class="s">' + esc(t.opTot) + ' · ' + esc(t.opLaatste) + ' ' + rows.length + ' · ' + esc(t.opSinds) + ' ' + esc(sinds) + '</div><div class="bks">' +
        blok(t.opOpg, eu(sum[0]), t.opZonder + ' ' + eu(sum[1]), kl(sum[0])) + blok(t.opGem, sum[2] ? eu(sum[0] / sum[2]) : '–', '', kl(sum[0])) +
        blok(t.opBeste, best ? eu(best[1]) : '–', best ? new Date(best[0] + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }) : '', best ? K.BAT : '') +
        blok(t.opWerk, werk === null ? '–' : eu(werk), werk === null ? '' : t.opWerkSub, werk === null ? '' : kl(werk)) +
        (cj && cj.nog_niet_ingegaan ? blok(t.opCj, t.cjGaatIn + ' ' + String(cj.nog_niet_ingegaan).split('-').reverse().join('-'), '', '') : cj && typeof cj.voordeel === 'number' && cj.dagen > 0 ? blok(cj.bekend ? t.opCj : t.opKal, eu(cj.voordeel), t.opCjSub + ' ' + String(cj.vanaf || '').split('-').reverse().join('-'), kl(cj.voordeel)) : '') + '</div>' +
        '<div class="s" style="margin-top:6px">' + esc(t.opActies) + ': ' + (Number(acties.O) || 0) + ' / ' + (Number(acties.H) || 0) + ' / ' + (Number(acties.V) || 0) + '</div></div>' : '';
      var mx = rows.reduce(function (q, r) { return Math.max(q, Math.abs(Number(r[2]))); }, 0.01);
      var kaarten = rows.map(function (r, i) {
        var v = Number(r[2]), ouder = rows[i + 1], pijl = ouder === undefined ? '·' : v > Number(ouder[2]) + 0.005 ? '▲' : v < Number(ouder[2]) - 0.005 ? '▼' : '=', pk = pijl === '▲' ? K.BAT : pijl === '▼' ? K.DOEL : 'var(--secondary-text-color)';
        return '<div class="kt"><div class="s"><span style="color:' + pk + '">' + pijl + '</span> ' + esc(lab(r[0])) + '</div><div class="bar"><i style="width:' + Math.max(Math.round(Math.abs(v) / mx * 100), 3) + '%;background:' + kl(v) + '"></i></div><div class="g" style="color:' + kl(v) + '">' + esc(eu(v)) + '</div><div class="s">' + esc(eu(Number(r[3]))) + ' ' + esc(t.opZonder) + '</div></div>';
      }).join('');
      this.shadowRoot.innerHTML = '<style>ha-card{padding:12px 14px}.tt{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:var(--primary-text-color)}.s{font-size:12px;color:var(--secondary-text-color)}.o{font-size:13px;color:var(--secondary-text-color)}.g{font-size:22px;font-weight:600}' +
        '.pls{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:8px;margin:12px 0}.pl{text-align:center;font-weight:600;padding:9px 6px;border-radius:12px;border:1px solid var(--divider-color);color:var(--primary-text-color);cursor:pointer}.pl.on{background:#22c55e;border-color:#22c55e;color:#0b1a10}' +
        '.tot{border:1px solid var(--divider-color);border-radius:12px;padding:12px;margin-bottom:12px}.bks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:8px}.bk .s{font-weight:600}' +
        '.kts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.kt{border:1px solid var(--divider-color);border-radius:12px;padding:10px 12px}.bar{height:8px;border-radius:4px;background:rgba(148,163,184,.25);margin:8px 0}.bar i{display:block;height:8px;border-radius:4px}.kt .g{font-size:18px}' +
        '.leg{font-size:12px;color:var(--secondary-text-color);margin:12px 0}.exp{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.knop{font:inherit;font-size:14px;padding:9px 18px;border-radius:999px;border:2px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer}</style>' +
        '<ha-card><div class="tt">' + eigenIc('staafdiagram') + '<span style="flex:1">' + esc(t.opTitel) + '</span>' + infoIc('data-info="1"', t.hoeLees) + '</div><div class="pls">' + pills + '</div>' +
        (rows.length ? tot + '<div class="kts">' + kaarten + '</div><div class="leg">' + esc(t.opLegenda) + '</div><div class="exp"><button class="knop" data-csv="1">' + esc(t.opCsv) + '</button><span class="s">' + esc(t.opCsvTx) + '</span></div>' : '<div class="s">' + esc(t.opLeeg) + '</div>') + '</ha-card>';
      var R = this.shadowRoot;
      R.querySelectorAll('[data-per]').forEach(function (el) { el.addEventListener('click', function () { self._per = el.getAttribute('data-per'); self._sig = null; self._render(); }); });
      var ib = R.querySelector('[data-info]'); if (ib) ib.addEventListener('click', function () { infoVenster(R, t, t.hoeLees, t.opInfo); });
      var cb = R.querySelector('[data-csv]'); if (cb) cb.addEventListener('click', function () {
        var d = new Date(), p2 = function (n) { return ('0' + n).slice(-2); }, naam = 'hesc-v4t-opbrengst-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '.csv';
        var url = URL.createObjectURL(new Blob(['﻿' + self.csv(t)], { type: 'text/csv;charset=utf-8' })), an = document.createElement('a'); an.href = url; an.download = naam; document.body.appendChild(an); an.click(); an.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      });
    }
  }
  // ---- 18-11-2026: the report is a full HTML page that the integration serves itself (/api/hesc_v4t/report/<entry id>/full), like the report of Marstek
  // Capacity Monitor. The button Report in the row opens it: the tab is opened within the click (no pop-up blocker), then the path is signed (behind the login of
  // Home Assistant, valid for ten minutes) and loaded there. The path comes from the sensor Uitvoering and must have exactly the form of the report address.
  var TXR = {
    nl: { rpFout: 'Het rapport kon niet worden geopend (alleen een beheerder kan het openen).' },
    en: { rpFout: 'The report could not be opened (only an administrator can open it).' },
    de: { rpFout: 'Der Bericht konnte nicht geöffnet werden (nur ein Administrator kann ihn öffnen).' }
  };
  ['nl', 'en', 'de'].forEach(function (l) { Object.assign(TXT[l], TXR[l]); });
  // ---- 18-11-2026: the first start: the Home Assistant window only asks "Install?"; the questions come here, one per screen, and Pro finds the rest by itself.
  // It shows only while the switch "first start finished" is off (a missing switch counts as finished) and it changes only Pro's own setting entities.
  // ---- sensor candidates (the first start and the settings use the same): only the sensors that fit the question (the right kind and unit: W for power, kWh for a forecast, a price list for the price),
  // the most logical first, and the one Pro would choose is marked as the proposal. A candidate list is never "everything": the words and the exclusions decide which sensors are in it.
  var KAND = {
    net: { eenh: ['w', 'kw'], klasse: 'power', woorden: ['p1', 'net', 'grid', 'meter', 'smart', 'dsmr', 'homewizard', 'slimme', 'netvermogen', 'active_power'],
      uit: /batter|marstek|venus|accu|forecast|voorspel|prognos|solar|zon|(^|_)pv|omvormer|inverter|wallbox|laad|charger|(^|_)ev(_|$)|max|piek|peak|gemiddeld|average|phase|fase_?l|production|productie|teruglever|export|import|consum|verbruik|huis|house|error|limit|setpoint|socket|stekker|plug|hwe-skt|hwe-kwh/ },
    zon: { eenh: ['w', 'kw'], klasse: 'power', woorden: ['pv', 'zon', 'zonne', 'solar', 'omvormer', 'inverter', 'goodwe', 'hoymiles', 'sma', 'growatt', 'solis', 'sungrow', 'huawei', 'fronius', 'solaredge', 'enphase'], plus: /total|totaal|som|sum/,
      uit: /forecast|voorspel|prognos|solcast|batter|marstek|venus|accu|laad|charg|wallbox|(^|_)ev(_|$)|grid|export|import|consum|verbruik|huis|house|error|limit|setpoint|max|piek|peak|gemiddeld|average|phase|fase_?l|socket|stekker|plug/ },
    ev: { eenh: ['w', 'kw'], klasse: 'power', woorden: ['wallbox', 'laad', 'ev', 'charger', 'easee', 'zappi', 'alfen', 'peblar', 'goe', 'evse'],
      uit: /batter|marstek|venus|accu|forecast|voorspel|prognos|solar|zon|(^|_)pv|omvormer|inverter|grid|(^|_)net(_|$)|p1|max|piek|peak|gemiddeld|average|error|limit|setpoint/ },
    zon_vandaag: { eenh: ['kwh', 'wh', 'mwh'], vooraf: /forecast|solcast|verwacht|voorspel|prognos|predict/, woorden: ['today', 'vandaag', 'heute'], uit: /price|prijs|tomorrow|morgen|remaining|resterend/ },
    zon_morgen: { eenh: ['kwh', 'wh', 'mwh'], vooraf: /forecast|solcast|verwacht|voorspel|prognos|predict/, woorden: ['tomorrow', 'morgen'], uit: /price|prijs|today|vandaag/ },
    zon_prognose: { eenh: ['kwh', 'wh', 'mwh'], vooraf: /forecast|solcast|verwacht|voorspel|prognos|predict/, woorden: ['today', 'vandaag', 'tomorrow', 'morgen', 'heute'], uit: /price|prijs/ },
    prijs: { lijst: true, woorden: ['nordpool', 'nord_pool', 'epex', 'entsoe', 'energi', 'price', 'prijs', 'tibber', 'easyenergy', 'energyzero'] },
    // Flanders, optional: the monthly peak of the meter or the grid operator (e.g. sensor.maximum_month_demand): a power sensor with month / maximum / demand / peak in its name; the ones that say month come first
    maandpiek: { eenh: ['w', 'kw'], klasse: 'power', woorden: ['maand', 'month', 'monthly', 'maximum', 'maximale', 'max', 'demand', 'piek', 'peak', 'vraag', 'capacity', 'capaciteit'], plus: /month|maand/,
      uit: /batter|marstek|venus|accu|forecast|voorspel|prognos|solar|zon|(^|_)pv|omvormer|inverter|wallbox|laad|charg|(^|_)ev(_|$)|error|setpoint|limit|price|prijs|gas|water|average|gemiddeld|production|productie|teruglever|export|import/ }
  };
  // 20-11-2026: the on/off sensor of the car (binary_sensor or input_boolean, on = the car really charges): no unit; the words of a charger or a car in its name decide, the ones that say charging come first
  KAND.ev_aan = { aanuit: true, woorden: ['ev', 'auto', 'car', 'laad', 'laden', 'laadt', 'laadpaal', 'charge', 'charging', 'charger', 'wallbox', 'evse', 'easee', 'zappi', 'alfen', 'peblar', 'goe'], plus: /actief|active|charging|laadt|laden|laad|charge/,
    uit: /batter|marstek|venus|accu|forecast|voorspel|solar|zon|(^|_)pv|omvormer|inverter|problem|probleem|error|fout|connectiv|update|door|deur|window|raam|motion|beweging|occupancy|aanwezig|tamper|vacation|vakantie|away|afwezig/ };
  KAND.net_eigen = KAND.net; KAND.zon_eigen = KAND.zon; KAND.ev_eigen = KAND.ev;
  var PRIJS_LIJST = ['raw_today', 'prices_today', 'prices', 'data', 'forecast', 'rates', 'forecasts'];
  function tokens(t) { return String(t).split(/[^a-z0-9]+/).filter(Boolean); }  // a name as whole words: "Dishwasher Device Power" is not about an EV, "Smart Plug" is not about solar
  function woord(tk, w) { return tk.some(function (x) { return x === w || (w.length >= 4 && x.indexOf(w) === 0); }); }  // a short word (ev, pv, p1, net, sma, zon) must be a whole word; a longer one may be the start of a word (laad = laadpaal)
  function kandidaten(S, soort, huidig, extra) {  // extra: more words that make a sensor more likely (the settings pass the words of the row)
    var k = KAND[soort] || KAND.net, kand = [], woorden = k.woorden.concat((extra || []).map(function (w) { return String(w).toLowerCase(); }));
    Object.keys(S).forEach(function (id) {
      if (k.aanuit ? !(/^(binary_sensor|input_boolean)\./.test(id)) || id.indexOf('.hesc_v4t') > 0 : (id.indexOf('sensor.') !== 0 || id.indexOf('sensor.hesc_v4t') === 0)) return;
      var a = (S[id] || {}).attributes || {}, u = String(a.unit_of_measurement || '').toLowerCase(), tekst = (id + ' ' + String(a.friendly_name || '')).toLowerCase(), st = String((S[id] || {}).state), nu = id === huidig;
      if (!nu && (st === 'unavailable' || st === 'unknown')) return;
      if (k.aanuit) { if (st !== 'on' && st !== 'off' && !nu) return; if (!nu && k.uit && k.uit.test(tekst)) return; }  // an on/off sensor: it must say on or off; no unit to look at
      else if (k.lijst) { if (!PRIJS_LIJST.some(function (n) { return Array.isArray(a[n]) && a[n].length; })) return; }
      else {
        if (!(k.eenh.indexOf(u) >= 0 || (k.klasse && a.device_class === k.klasse) || (k.vooraf && Array.isArray(a.detailedForecast) && a.detailedForecast.length))) return;  // the right unit or kind; a forecast may also be recognised by its detailed forecast
        if (k.vooraf && !k.vooraf.test(tekst)) return;
        if (!nu && k.uit && k.uit.test(tekst)) return;
      }
      var tk = tokens(tekst), treffers = woorden.reduce(function (n, w) { return n + (woord(tk, w) ? 1 : 0); }, 0);
      if (!k.lijst && !k.vooraf && !treffers && !nu) return;  // power sensors need a word of the question in their name (a grid meter, a solar sensor, a charger); a price list or a forecast is recognised by what it carries
      var score = treffers * 2 + (k.plus && k.plus.test(tekst) ? 2 : 0) + (Array.isArray(a.detailedForecast) && a.detailedForecast.length ? 2 : 0) + (isFinite(parseFloat(st)) || k.lijst ? 0.5 : 0) + (nu ? 10 : 0);
      kand.push({ id: id, naam: String(a.friendly_name || id), score: score, reden: treffers > 0 || nu, v: st + (a.unit_of_measurement ? ' ' + a.unit_of_measurement : '') });
    });
    kand.sort(function (p, q) { return q.score - p.score || p.naam.localeCompare(q.naam); });
    var top = kand[0];  // the proposal: the best one, when it has a reason (a word of the question in its name, or it is the one in use)
    return { lijst: kand.slice(0, 12), voorstel: top && top.reden ? top.id : '', duidelijk: !!top && top.reden && (kand.length === 1 || top.score > kand[1].score) };
  }
  class BatterijplanProStart extends HTMLElement {
    setConfig(c) { this._c = Object.assign({ taal: '' }, c || {}); if (!this.shadowRoot) bewaarRoot(this.attachShadow({ mode: 'open' })); this._st = this._st || { stap: 'contract', hulp: null, modus: 'schaduw' }; this._sig = null; }
    getCardSize() { return 4; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    _id(p, k) { return p + '.hesc_v4t_' + k; }
    _w(p, k) { var s = ((this._h || {}).states || {})[this._id(p, k)]; return s ? s.state : undefined; }
    _zet(d, sv, data) { if (!OWN_SETTING.test(String(data.entity_id || '')) || data.entity_id.split('.')[0] !== d) return; this._h.callService(d, sv, data); }
    set hass(h) {
      this._h = h; var S = h.states || {}, done = S[this._id('switch', 'setup_done')];
      if (done && (done.state === 'unavailable' || done.state === 'unknown')) return;  // Pro reloads after some choices (a country, a price sensor): keep the screen and the step as they are
      if (!done || done.state !== 'off') { if (this.style.display !== 'none') { this.style.display = 'none'; if (this.shadowRoot) this.shadowRoot.innerHTML = ''; this._sig = null; } return; }
      if (this.style.display !== 'block') this._st = { stap: 'contract', hulp: null, modus: (S[this._id('select', 'stuurmodus')] || {}).state === 'sturen' ? 'sturen' : 'schaduw' };  // every time the first installation shows: from the first screen, with the mode as it is now (never silently back to Shadow)
      this.style.display = 'block';
      var sig = Object.keys(S).filter(function (k) { return /hesc_v4t_(contract_soort|tarief|prijs_|terugleverprijs|vlaanderen|capaciteitstarief|eigen_grens|teruglever_|sensor_|bronnen|stuurmodus|leverancier|opslag|energiebelasting|btw)/.test(k); }).map(function (k) { return S[k].state + '|' + S[k].last_updated; }).join('#') + this._st.stap + this._st.hulp + this._st.modus + taalVan(h, this._c) + (h.themes && h.themes.darkMode);
      if (sig === this._sig || this._editing) return; this._sig = sig; this._render();
    }
    _eenheden() { var a = ((((this._h || {}).states || {})['sensor.hesc_v4t_live'] || {}).attributes || {}).eenheden; return Array.isArray(a) ? a : []; }  // the battery units with the values in use (the live sensor)
    _gevonden() { return ((((this._h || {}).states || {})['sensor.hesc_v4t_bronnen'] || {}).attributes || {}).gevonden || {}; }  // what Pro found by itself (the sensor Sources publishes it)
    _stappen() {  // Pro only asks what it cannot find: the contract, the prices of a fixed contract, the costs of a dynamic one; Flanders only where it can be (Belgium) or is on; the rest is in "Dit heb ik gevonden"
      var v = this._w('select', 'contract_soort') === 'vast', land = this._gevonden().land || '', vl = this._w('switch', 'vlaanderen') === 'on';
      return ['contract'].concat(v ? ['tarief'] : []).concat(['prijzen']).concat(v ? [] : ['kosten']).concat(land === '' || land === 'be' || vl ? ['vlaanderen'] : []).concat(['gevonden']).concat(this._eenheden().length ? ['batterijen'] : []).concat(['start', 'klaar']);
    }
    _volg(d) { var l = this._stappen(), i = l.indexOf(this._st.stap); this._st.stap = l[Math.max(0, Math.min(l.length - 1, i + d))]; this._sig = null; this._render(); }
    _render() {
      var h = this._h, S = h.states || {}, lg = taalVan(h, this._c), t = TXT[lg], self = this, L = function (nl, en, de) { return lg === 'en' ? en : lg === 'de' ? de : nl; }, st = this._st;
      var stappen = this._stappen(), nr = stappen.indexOf(st.stap) + 1, W = function (p, k) { return self._w(p, k); };
      var chips = function (opts, cur, attr) { return '<div class="ch">' + opts.map(function (o) { return '<button class="c' + (o[0] === cur ? ' on' : '') + '" ' + attr + '="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
      var infos = {};  // the (i) texts of the fields on this screen
      var num = function (k, label, stp, unit, uitl) {  // a number field of the house style: a stepper (− / +) with tap-to-type, and an (i) with the explanation
        var v = W('number', k); if (uitl) infos[k] = [label, uitl];
        return '<div class="nf"><label>' + esc(label) + (uitl ? ' ' + infoIc('data-ninfo="' + k + '"', t.hoeLees) : '') + '</label><span class="stw"><button class="sb" data-step="' + k + '|-1|' + stp + '" aria-label="−">−</button><input type="number" step="any" data-n="' + k + '" value="' + esc(v === undefined || v === 'unknown' ? '' : v) + '"><button class="sb" data-step="' + k + '|1|' + stp + '" aria-label="+">+</button> ' + esc(unit) + '</span></div>';
      };
      var uitleg = '', inh = '', titel = '', vraag = '', info = '';
      var bron = {}; ((((S['sensor.hesc_v4t_bronnen'] || {}).attributes) || {}).bronnen || []).forEach(function (x) { bron[x.soort] = x; });
      var contract = W('select', 'contract_soort'), tarief = W('select', 'tarief');
      if (st.stap === 'contract') {
        titel = L('Contract', 'Contract', 'Vertrag'); vraag = L('Heb je een vast of een dynamisch energiecontract?', 'Do you have a fixed or a dynamic energy contract?', 'Hast du einen festen oder einen dynamischen Energievertrag?');
        info = L('Bij een **vast** contract betaal je altijd dezelfde prijs per kWh (of een dag- en nachtprijs). Bij een **dynamisch** contract volgt je prijs de uurprijs of kwartierprijs van de markt (Nord Pool). Pro vulde dynamisch alvast in als hij Nord Pool vond.', 'With a **fixed** contract you always pay the same price per kWh (or a day and a night price). With a **dynamic** contract your price follows the hourly or quarter-hourly market price (Nord Pool). Pro filled in dynamic if it found Nord Pool.', 'Bei einem **festen** Vertrag zahlst du immer denselben Preis je kWh (oder einen Tag- und Nachtpreis). Bei einem **dynamischen** Vertrag folgt dein Preis dem Stunden- oder Viertelstundenpreis des Marktes (Nord Pool). Pro hat dynamisch vorausgewählt, wenn er Nord Pool fand.');
        inh = chips([['vast', L('Vast', 'Fixed', 'Fest')], ['dynamisch', L('Dynamisch', 'Dynamic', 'Dynamisch')]], contract, 'data-contract') + (bron.prijs && bron.prijs.kwaliteit !== 'ontbreekt' ? '<div class="s">' + esc(L('Nord Pool gevonden.', 'Nord Pool found.', 'Nord Pool gefunden.')) + '</div>' : '');
      } else if (st.stap === 'tarief') {
        titel = L('Tarief', 'Rate', 'Tarif'); vraag = L('Heb je een enkel of een dubbel tarief?', 'Do you have a single or a dual rate?', 'Hast du einen Ein- oder einen Zweitarif?');
        info = L('**Enkel**: één prijs de hele dag. **Dubbel**: een normaaltarief overdag en een lager daltarief in de nacht en in het weekend.', '**Single**: one price all day. **Dual**: a normal rate in the day and a lower off-peak rate at night and in the weekend.', '**Ein**: ein Preis den ganzen Tag. **Zwei**: ein Normaltarif tagsüber und ein niedrigerer Niedertarif nachts und am Wochenende.');
        inh = chips([['enkel', L('Enkel', 'Single', 'Ein')], ['dubbel', L('Dubbel', 'Dual', 'Zwei')]], tarief, 'data-tarief');
      } else if (st.stap === 'prijzen') {
        titel = L('Prijzen', 'Prices', 'Preise'); info = L('Alle prijzen **inclusief btw**, per kWh. Pro rekent hiermee wat laden en ontladen oplevert. De daluren (nacht, weekend) neemt Pro van je land.', 'All prices **including VAT**, per kWh. Pro uses them to calculate what charging and discharging gain. The off-peak hours (night, weekend) come from your country.', 'Alle Preise **inklusive MwSt.**, je kWh. Pro rechnet damit, was Laden und Entladen bringen. Die Niedertarifzeiten (Nacht, Wochenende) kommen von deinem Land.');
        if (contract === 'vast') {
          vraag = L('Wat betaal je per kWh?', 'What do you pay per kWh?', 'Was zahlst du je kWh?');
          inh = (tarief === 'dubbel' ? num('prijs_dag', L('Normaaltarief', 'Normal rate', 'Normaltarif'), '0.00001', '€') + num('prijs_nacht', L('Daltarief', 'Off-peak rate', 'Niedertarif'), '0.00001', '€') : num('prijs_vast', L('Prijs per kWh', 'Price per kWh', 'Preis je kWh'), '0.00001', '€')) + num('terugleverprijs_vast', L('Terugleververgoeding per kWh', 'Feed-in price per kWh', 'Einspeisevergütung je kWh'), '0.00001', '€');
        } else {
          var gv = this._gevonden(), basis = W('select', 'prijs_basis'), gvPrijs = gv.prijs, lees = (gvPrijs || []).map(function (x) { return Object.assign({}, x, { label: x.label + (x.via_actie ? L(' (prijzen opgevraagd)', ' (prices requested)', ' (Preise abgefragt)') : '') }); });  // every source found is read: from its list in a sensor, or by asking it for the prices
          var curP = W('text', 'prijs_sensor') || gv.prijs_sensor || '', eigenP = kandidaten(S, 'prijs', curP).lijst.filter(function (x) { return !(gvPrijs || []).some(function (f) { return f.sensor === x.id; }); });
          vraag = L('Waar haalt Pro de marktprijs vandaan?', 'Where does Pro get the market price?', 'Woher bekommt Pro den Marktpreis?');
          info = L('Pro zoekt zelf de prijsbron in Home Assistant. Vindt Pro er één, dan hoef je niets te kiezen; vindt Pro er meer dan één, dan kies je er één (Nord Pool staat bovenaan). Pro leest bronnen die de prijslijst in een sensor zetten en vraagt de prijzen op bij EnergyZero, EasyEnergy, Tibber en het officiële Nord Pool (alleen prijzen opvragen, niets anders).',
            'Pro looks for the price source in Home Assistant by itself. If it finds one you choose nothing; if it finds more than one you pick one (Nord Pool is on top). Pro reads sources that put the price list in a sensor and asks EnergyZero, EasyEnergy, Tibber and the official Nord Pool for the prices (it only asks for prices, nothing else).',
            'Pro sucht die Preisquelle selbst in Home Assistant. Findet Pro eine, wählst du nichts; findet Pro mehrere, wählst du eine (Nord Pool steht oben). Pro liest Quellen, die die Preisliste in einem Sensor ablegen, und fragt bei EnergyZero, EasyEnergy, Tibber und dem offiziellen Nord Pool die Preise ab (nur Preise, sonst nichts).');
          var bronTxt = '';
          if (gvPrijs === undefined) bronTxt = bron.prijs && bron.prijs.kwaliteit !== 'ontbreekt' ? '<div class="s">' + esc(L('Nord Pool gevonden.', 'Nord Pool found.', 'Nord Pool gefunden.')) + '</div>' : '';
          else if (lees.length > 1) bronTxt = '<div class="q">' + esc(L('Pro vond meer dan één prijsbron. Welke gebruikt Pro?', 'Pro found more than one price source. Which one does Pro use?', 'Pro fand mehr als eine Preisquelle. Welche nutzt Pro?')) + '</div>' + chips(lees.map(function (x) { return [x.sensor, x.label]; }), curP, 'data-psens');
          else if (lees.length === 1) bronTxt = '<div class="s">' + esc(lees[0].label + ' ' + L('gevonden: Pro gebruikt deze prijsbron.', 'found: Pro uses this price source.', 'gefunden: Pro nutzt diese Preisquelle.')) + '</div>';
          if (gvPrijs !== undefined && !lees.length) bronTxt = '<div class="s" style="color:#ff9800">' + esc(L('Geen prijsbron gevonden. Installeer Nord Pool (HACS) of kies hieronder een sensor met een prijslijst.', 'No price source found. Install Nord Pool (HACS) or choose a sensor with a price list below.', 'Keine Preisquelle gefunden. Installiere Nord Pool (HACS) oder wähle unten einen Sensor mit Preisliste.')) + '</div>';
          if (gvPrijs !== undefined && eigenP.length && lees.length < 2) bronTxt += '<div class="q">' + esc(L('Een sensor van jezelf met een prijslijst:', 'A sensor of your own with a price list:', 'Ein eigener Sensor mit Preisliste:')) + '</div><div class="ch">' + eigenP.slice(0, 5).map(function (x) { return '<button class="c' + (x.id === curP ? ' on' : '') + '" data-psens="' + esc(x.id) + '">' + esc(x.naam) + '</button>'; }).join('') + '</div>';
          var hintK = gv.prijs_basis_hint || '', hint = hintK ? '<div class="s">' + esc(L('Deze bron geeft de prijs ' + ({ incl: 'inclusief btw', excl: 'zonder btw', 'all-in': 'als totaalprijs (alles inbegrepen)' })[hintK] + '. Kies hieronder de bijpassende regel.', 'This source gives the price ' + ({ incl: 'including VAT', excl: 'without VAT', 'all-in': 'as a total price (everything included)' })[hintK] + '. Choose the matching line below.', 'Diese Quelle liefert den Preis ' + ({ incl: 'inklusive MwSt.', excl: 'ohne MwSt.', 'all-in': 'als Gesamtpreis (alles inklusive)' })[hintK] + '. Wähle unten die passende Zeile.')) + '</div>' : '', nordHacs = gv.prijs_bron === 'nordpool_hacs' || gv.prijs_bron === 'ems';  // the price of Nord Pool from HACS: what it contains follows from the Nord Pool settings, so it is not asked
          inh = bronTxt + (nordHacs ? '' : hint + '<div class="q">' + esc(L('Wat bevat de prijs die Pro ziet?', 'What does the price that Pro sees contain?', 'Was enthält der Preis, den Pro sieht?')) + '</div>' + chips(Object.keys(t.basis || {}).map(function (k) { return [k, t.basis[k]]; }), basis, 'data-basis'));
        }
      } else if (st.stap === 'kosten') {
        var pct = Number(W('number', 'teruglever_opslag_pct')) || 0, lev = W('text', 'leverancier') || '', pctJa = (pct !== 0 || st.pct === 'ja') && st.pct !== 'nee';
        titel = L('Kosten', 'Costs', 'Kosten'); vraag = L('Wat rekent je leverancier?', 'What does your supplier charge?', 'Was berechnet dein Lieferant?');
        info = L('Dit staat op je contract of je jaaroverzicht. Pro rekent hiermee uit wat een kWh jou echt kost en oplevert. Alle bedragen **per kWh, zonder btw**. Weet je een bedrag niet? Laat het staan: Pro rekent dan met wat er al staat.', 'This is on your contract or your annual statement. Pro uses it to work out what a kWh really costs you and earns you. All amounts **per kWh, excluding VAT**. Do not know an amount? Leave it: Pro then uses what is already there.', 'Das steht in deinem Vertrag oder deiner Jahresabrechnung. Pro rechnet damit aus, was eine kWh dich wirklich kostet und einbringt. Alle Beträge **je kWh, ohne MwSt.** Einen Betrag nicht bekannt? Lass ihn stehen: Pro rechnet dann mit dem, was schon dasteht.');
        inh = '<div class="nf"><label>' + esc(L('Leverancier (alleen ter info)', 'Supplier (shown only)', 'Lieferant (nur zur Anzeige)')) + ' ' + infoIc('data-ninfo="leverancier"', t.hoeLees) + '</label><span><input type="text" maxlength="60" data-tx="leverancier" value="' + esc(lev) + '" style="width:170px;text-align:left"></span></div>' +
          num('opslag', L('Opslag van je leverancier (kijk of de belasting er al in zit)', 'Your supplier mark-up (check whether the tax is already in it)', 'Aufschlag deines Lieferanten (prüfe, ob die Steuer schon enthalten ist)'), '0.001', '€', L('Wat je leverancier per kWh bovenop de marktprijs rekent (inkoopopslag), zonder btw. Dit staat op je contract. Is je prijs al all-in (alles inbegrepen)? Laat dit dan op 0.', 'What your supplier charges per kWh on top of the market price (purchase mark-up), excluding VAT. It is on your contract. Is your price already all-in (everything included)? Then leave this at 0.', 'Was dein Lieferant je kWh auf den Marktpreis aufschlägt (Einkaufsaufschlag), ohne MwSt. Steht in deinem Vertrag. Ist dein Preis schon all-in (alles inklusive)? Dann lass es bei 0.')) +
          num('energiebelasting', L('Energiebelasting (0 = zit al in je prijs of opslag)', 'Energy tax (0 = already in your price or mark-up)', 'Energiesteuer (0 = schon in Preis oder Aufschlag)'), '0.001', '€', L('De energiebelasting per kWh, zonder btw. Zit die al in je prijs of in je opslag? Laat dit dan op 0. Voor Nederland vult Pro bij een nieuwe installatie het tarief van 2026 in (0,0916 per kWh zonder btw); dat verandert elk jaar op 1 januari, controleer het dus op je jaarafrekening.', 'The energy tax per kWh, excluding VAT. Is it already in your price or in your mark-up? Then leave this at 0. For the Netherlands, a new installation starts with the 2026 rate (0.0916 per kWh excluding VAT); it changes every 1 January, so check it on your annual statement.', 'Die Energiesteuer je kWh, ohne MwSt. Ist sie schon in deinem Preis oder Aufschlag enthalten? Dann lass es bei 0. Für die Niederlande beginnt eine neue Installation mit dem Satz von 2026 (0,0916 je kWh ohne MwSt.); er ändert sich jedes Jahr am 1. Januar, prüfe ihn also auf deiner Abrechnung.')) +
          num('btw', L('Btw', 'VAT', 'MwSt.'), '0.5', '%', L('Het btw-percentage van je land. Pro vulde het standaardtarief van je land in.', 'The VAT rate of your country. Pro filled in the standard rate of your country.', 'Der MwSt.-Satz deines Landes. Pro hat den Standardsatz deines Landes eingetragen.')) +
          num('teruglever_toeslag', L('Terugleververgoeding bovenop de marktprijs', 'Feed-in compensation on top of the market price', 'Einspeisevergütung auf den Marktpreis'), '0.001', '€', L('Wat je per kWh bij teruglevering extra krijgt (plus) of kwijt bent (min) bovenop de marktprijs. Rekent je leverancier terugleverkosten? Vul dan een negatief bedrag in, bijvoorbeeld −0,02.', 'What you get extra (plus) or lose (minus) per kWh on top of the market price when you feed in. Does your supplier charge feed-in costs? Then enter a negative amount, for example −0.02.', 'Was du je kWh bei Einspeisung zusätzlich bekommst (plus) oder verlierst (minus) auf den Marktpreis. Berechnet dein Lieferant Einspeisekosten? Dann trage einen negativen Betrag ein, zum Beispiel −0,02.')) +
          '<div class="q">' + esc(L('Betaalt je contract bij teruglevering de marktprijs plus een percentage?', 'Does your contract pay the market price plus a percentage for feed-in?', 'Zahlt dein Vertrag bei Einspeisung den Marktpreis plus einen Prozentsatz?')) + '</div>' +
          chips([['nee', L('Nee', 'No', 'Nein')], ['ja', L('Ja', 'Yes', 'Ja')]], pctJa ? 'ja' : 'nee', 'data-pct') + (pctJa ? num('teruglever_opslag_pct', L('Percentage bovenop de marktprijs', 'Percentage on top of the market price', 'Prozentsatz auf den Marktpreis'), '0.1', '%', L('Sommige contracten betalen bij teruglevering de marktprijs plus een percentage, bijvoorbeeld 10 %. Dat percentage telt alleen als de marktprijs positief is.', 'Some contracts pay the market price plus a percentage for feed-in, for example 10 %. The percentage only counts when the market price is positive.', 'Manche Verträge zahlen bei Einspeisung den Marktpreis plus einen Prozentsatz, zum Beispiel 10 %. Der Prozentsatz zählt nur bei positivem Marktpreis.')) : '');
        infos.leverancier = [L('Leverancier', 'Supplier', 'Lieferant'), L('De naam van je energieleverancier. Alleen om te tonen: Pro rekent met de bedragen hieronder, niet met de naam.', 'The name of your energy supplier. Shown only: Pro calculates with the amounts below, not with the name.', 'Der Name deines Energielieferanten. Nur zur Anzeige: Pro rechnet mit den Beträgen unten, nicht mit dem Namen.')];
      } else if (st.stap === 'vlaanderen') {
        titel = L('Vlaanderen', 'Flanders', 'Flandern'); vraag = L('Heb je het Vlaamse capaciteitstarief (betalen op je maandpiek)?', 'Do you have the Flemish capacity tariff (paying on your monthly peak)?', 'Hast du den flämischen Kapazitätstarif (Zahlung auf die Monatsspitze)?');
        info = L('In Vlaanderen betaal je mee op de hoogste kwartierpiek van de maand. Zet je dit aan, dan helpt Pro die piek laag te houden. Buiten Vlaanderen: nee.', 'In Flanders you also pay on the highest quarter-hour peak of the month. If you switch this on, Pro helps keep that peak low. Outside Flanders: no.', 'In Flandern zahlst du auch auf die höchste Viertelstundenspitze des Monats. Schaltest du das ein, hilft Pro, diese Spitze niedrig zu halten. Außerhalb Flanderns: nein.');
        var vl = W('switch', 'vlaanderen') === 'on';
        inh = chips([['uit', L('Nee', 'No', 'Nein')], ['aan', L('Ja', 'Yes', 'Ja')]], vl ? 'aan' : 'uit', 'data-vl') + (vl ? num('capaciteitstarief', L('Tarief per kW per jaar', 'Tariff per kW per year', 'Tarif je kW und Jahr'), '0.01', '€') + num('eigen_grens', L('Eigen afnamegrens (0 = geen)', 'Own import limit (0 = none)', 'Eigene Bezugsgrenze (0 = keine)'), '0.1', 'kW') : '');
      } else if (st.stap === 'gevonden') {
        titel = L('Dit heb ik gevonden', 'What I found', 'Das habe ich gefunden'); vraag = L('Klopt dit?', 'Is this right?', 'Stimmt das?');
        info = L('Pro zoekt zelf je stroommeter, zonnepanelen, laadpaal, de prijsbron, de zonvoorspelling en je batterijen. Staat er een keuzelijst, dan vond Pro meer dan één kandidaat: kies de goede. Staat er niets, dan legt Pro uit wat er nodig is. Pro ondersteunt nu de Marstek Venus-batterijen; andere merken staan nog niet in Pro (komt later).', 'Pro looks for your grid meter, solar panels, charger, the price source, the solar forecast and your batteries by itself. A list means Pro found more than one candidate: choose the right one. If there is nothing, Pro explains what is needed. Pro supports the Marstek Venus batteries for now; other brands are not in Pro yet (comes later).', 'Pro sucht selbst deinen Stromzähler, Solaranlage, Ladestation, die Preisquelle, die Solarprognose und deine Batterien. Eine Liste heißt: Pro fand mehr als einen Kandidaten, wähle den richtigen. Steht nichts da, erklärt Pro, was nötig ist. Pro unterstützt vorerst die Marstek-Venus-Batterien; andere Marken sind noch nicht in Pro (kommt später).');
        var regel = function (naam, ok, waarde, extra) { return '<div class="rg"><span class="n">' + esc(naam) + '</span><span class="v" style="color:' + (ok ? '#66bb6a' : '#ff9800') + '">' + esc(waarde) + '</span>' + (extra || '') + '</div>'; };
        var kies = function (soort, tk, leeg, uitleg2) {  // a sensor question: only the candidates that fit (kandidaten), the proposal on top and already chosen, the others folded away; a filled-in choice is never overwritten
          var cur = W('text', tk) || '', kd = kandidaten(S, soort, cur), vs = kd.voorstel, wijzig = '<div class="ch"><button class="c" data-wijzig="' + tk + '">' + esc(L('Wijzigen', 'Change', 'Ändern')) + '</button></div>';
          if (cur) return regel(leeg[0], true, (((S[cur] || {}).attributes || {}).friendly_name || cur) + ' · ' + ((S[cur] || {}).state || '?'), wijzig);
          if (!(st.w || {})[tk] && vs && kd.duidelijk) { var vx = kd.lijst.filter(function (x) { return x.id === vs; })[0]; setTimeout(function () { self._zet('text', 'set_value', { entity_id: self._id('text', tk), value: vs }); }, 0); return regel(leeg[0], true, vx.naam + ' · ' + vx.v); }
          if (!kd.lijst.length) return regel(leeg[0], false, L('niet gevonden', 'not found', 'nicht gefunden'), '<div class="s">' + esc(uitleg2) + '</div>');
          var rij = function (x) { return '<button class="c" data-kies="' + tk + '|' + esc(x.id) + '">' + (x.id === vs ? '✓ ' + esc(L('voorstel', 'proposal', 'Vorschlag')) + ': ' : '') + esc(x.naam) + ' · ' + esc(x.v) + '</button>'; }, top = kd.lijst.slice(0, 1), rest = kd.lijst.slice(1);
          return regel(leeg[0], false, L('kies er een', 'choose one', 'wähle eine'), '<div class="ch">' + top.map(rij).join('') + '</div>' + (rest.length ? '<details><summary class="s">' + esc(L('Andere', 'Others', 'Andere') + ' (' + rest.length + ')') + '</summary><div class="ch">' + rest.map(rij).join('') + '</div></details>' : ''));
        };
        var gv2 = self._gevonden(), land = gv2.land || '', landSet = W('select', 'prijs_land') || 'auto', pl = (gv2.prijs || []).filter(function (x) { return x.sensor === gv2.prijs_sensor; })[0];
        var prijsNaam = pl ? pl.label : gv2.prijs_bron === 'ems' ? L('EMS-prijs (Nord Pool)', 'EMS price (Nord Pool)', 'EMS-Preis (Nord Pool)') : (gv2.prijs_sensor ? L('Eigen sensor', 'Own sensor', 'Eigener Sensor') : 'Nord Pool'), LN = { nl: L('Nederland', 'Netherlands', 'Niederlande'), be: L('België', 'Belgium', 'Belgien'), de: L('Duitsland', 'Germany', 'Deutschland'), at: L('Oostenrijk', 'Austria', 'Österreich'), fr: L('Frankrijk', 'France', 'Frankreich'), es: L('Spanje', 'Spain', 'Spanien'), fi: 'Finland' };
        var landRegel = !land ? '' : regel(L('Land', 'Country', 'Land'), true, (LN[land] || land.toUpperCase()) + (landSet === 'auto' ? L(' (uit Home Assistant)', ' (from Home Assistant)', ' (aus Home Assistant)') : ''),
          st.landKies ? chips([['auto', L('Automatisch', 'Automatic', 'Automatisch')]].concat(Object.keys(LN).map(function (c) { return [c, LN[c]]; })), landSet, 'data-land') : '<div class="ch"><button class="c" data-landkies="1">' + esc(L('Wijzigen', 'Change', 'Ändern')) + '</button></div>');
        var netId = W('text', 'sensor_net') || '', netNu = netId && S[netId] ? S[netId].state + ' ' + ((S[netId].attributes || {}).unit_of_measurement || '') : '';
        inh = landRegel + kies('net', 'sensor_net', [L('Stroommeter (net)', 'Grid meter', 'Stromzähler (Netz)')], L('Pro heeft de vermogenssensor van je slimme meter (P1) nodig. Installeer de integratie van je meter in Home Assistant.', 'Pro needs the power sensor of your smart meter (P1). Install your meter\'s integration in Home Assistant.', 'Pro braucht den Leistungssensor deines Smart Meters (P1). Installiere die Integration deines Zählers in Home Assistant.')) +
          (netId && st.hulp !== 'ja' ? '<div class="q">' + esc(L('Nu: ', 'Now: ', 'Jetzt: ') + netNu + '. ' + L('Gaat dit getal omhoog als je stroom afneemt (zet bijvoorbeeld de waterkoker aan)?', 'Does this number go up when you draw power (switch the kettle on, for example)?', 'Steigt diese Zahl, wenn du Strom beziehst (z. B. Wasserkocher einschalten)?')) + '</div>' + chips([['ja', L('Ja', 'Yes', 'Ja')], ['nee', L('Nee', 'No', 'Nein')], ['weet', L('Weet ik niet', 'I do not know', 'Weiß ich nicht')]], st.hulp, 'data-hulp') + (st.hulp === 'nee' ? '<div class="s" style="color:#ff9800">' + esc(L('Pro rekent met afname als plus. Kies een andere sensor van je meter (afname als plus), anders klopt het plan niet.', 'Pro counts drawing power as plus. Choose another sensor of your meter (import as plus), otherwise the plan will not be right.', 'Pro zählt Bezug als Plus. Wähle einen anderen Sensor deines Zählers (Bezug als Plus), sonst stimmt der Plan nicht.')) + '</div>' : '') : '') +
          kies('zon', 'sensor_zon', [L('Zonnepanelen', 'Solar panels', 'Solaranlage')], L('Geen zonnevermogen gevonden. Heb je geen zonnepanelen, dan is dat goed; anders: installeer de integratie van je omvormer.', 'No solar power found. If you have no solar panels that is fine; otherwise install your inverter\'s integration.', 'Keine Solarleistung gefunden. Ohne Solaranlage ist das in Ordnung; sonst installiere die Integration deines Wechselrichters.')) +
          kies('ev', 'sensor_ev', [L('Laadpaal (optioneel)', 'Charger (optional)', 'Ladestation (optional)')], L('Geen laadpaal gevonden. Heb je er geen, dan is dat goed.', 'No charger found. If you have none that is fine.', 'Keine Ladestation gefunden. Ohne ist das in Ordnung.')) +
          regel(L('Prijsbron', 'Price source', 'Preisquelle'), !!bron.prijs && bron.prijs.kwaliteit !== 'ontbreekt' && !(gv2.prijs_actie && !gv2.prijs_rijen), bron.prijs && bron.prijs.kwaliteit !== 'ontbreekt' ? prijsNaam + (gv2.prijs_actie ? (gv2.prijs_rijen ? L(' (prijzen opgevraagd)', ' (prices requested)', ' (Preise abgefragt)') : L(' · nog geen prijzen ontvangen', ' · no prices received yet', ' · noch keine Preise erhalten')) : '') : contract === 'vast' ? L('niet nodig bij een vast contract', 'not needed with a fixed contract', 'bei Festvertrag nicht nötig') : L('niet gevonden', 'not found', 'nicht gefunden'), bron.prijs && bron.prijs.kwaliteit !== 'ontbreekt' || contract === 'vast' ? '' : '<div class="s">' + esc(L('Installeer de Nord Pool-integratie in Home Assistant voor de prijzen.', 'Install the Nord Pool integration in Home Assistant for the prices.', 'Installiere die Nord-Pool-Integration in Home Assistant für die Preise.')) + '</div>') +
          regel(L('Zonvoorspelling', 'Solar forecast', 'Solarprognose'), !!bron.zonvoorspelling && bron.zonvoorspelling.kwaliteit !== 'ontbreekt', bron.zonvoorspelling && bron.zonvoorspelling.kwaliteit !== 'ontbreekt' ? 'Solcast' : L('niet gevonden (mag leeg blijven)', 'not found (may stay empty)', 'nicht gefunden (darf leer bleiben)'), '');
        var bats = Object.keys(bron).filter(function (k) { return k.indexOf('batterij_') === 0 && bron[k].kwaliteit !== 'ontbreekt'; }), eigen = Object.keys(bron).map(function (k) { return String(bron[k].entiteit || ''); }).join(' ');
        var andere = Object.keys(S).filter(function (id) { return /^sensor\./.test(id) && /(marstek|venus)/.test(id) && /state_of_charge|_soc/.test(id) && eigen.indexOf(id) < 0; });
        var nf2 = function (x) { return String(Math.round(x * 100) / 100).replace('.', lg === 'en' ? '.' : ','); };
        var batDetail = (gv2.batterijen || []).map(function (b) { return '<div class="s">' + esc(b.naam + (b.type ? ' · ' + b.type : '') + (b.type_kwh ? ' · ' + nf2(b.type_kwh) + ' kWh' : '')) + '</div>'; }).join('') + (gv2.batterijen_meer > 0 ? '<div class="s">' + esc(L('Pro gebruikt er twee; de rest wordt nog niet meegenomen.', 'Pro uses two; the rest is not included yet.', 'Pro nutzt zwei; der Rest wird noch nicht einbezogen.')) + '</div>' : '') + ((gv2.batterijen_in_gebruik || []).length ? '<div class="s">' + esc(L('Zelf gevonden: Pro rekent mee in Schaduw en stuurt deze batterijen nog niet.', 'Found by Pro: it calculates along in Shadow and does not steer these batteries yet.', 'Von Pro gefunden: er rechnet im Schatten mit und steuert diese Batterien noch nicht.')) + '</div>' : '');
        inh += regel(L('Batterijen', 'Batteries', 'Batterien'), bats.length > 0, bats.length ? bats.length + ' ' + L('Marstek-batterij(en) gevonden', 'Marstek battery(ies) found', 'Marstek-Batterie(n) gefunden') : L('geen ondersteunde batterij gevonden', 'no supported battery found', 'keine unterstützte Batterie gefunden'),
          batDetail + (andere.length ? '<div class="s">' + esc(L('Ook gevonden maar nog niet gekoppeld: ', 'Also found but not linked yet: ', 'Auch gefunden, aber noch nicht gekoppelt: ') + andere.slice(0, 3).join(', ')) + '</div>' : '') + (bats.length ? '' : '<div class="s">' + esc(L('Pro ondersteunt nu de Marstek Venus-batterijen. Andere merken: nog niet ondersteund (komt later).', 'Pro supports the Marstek Venus batteries for now. Other brands: not supported yet (comes later).', 'Pro unterstützt vorerst die Marstek-Venus-Batterien. Andere Marken: noch nicht unterstützt (kommt später).')) + '</div>'));
      } else if (st.stap === 'batterijen') {  // per battery: the highest charge and discharge power (already filled in from the battery itself) and, for a battery Pro found itself, whether Pro may steer it
        titel = L('Batterijen', 'Batteries', 'Batterien'); vraag = L('Klopt het vermogen van je batterijen?', 'Is the power of your batteries right?', 'Stimmt die Leistung deiner Batterien?');
        info = L('Pro vult per batterij in wat de batterij zelf aangeeft. Je kunt het lager zetten; hoger dan de batterij zelf toestaat kan niet. Later pas je het aan onder Instellingen, per batterij. Een batterij die Pro zelf vond, stuurt Pro pas nadat je hier **Ja** kiest; tot dan rekent Pro alleen mee (Schaduw). Je kunt dat later per batterij aan of uit zetten.', 'Pro fills in, per battery, what the battery itself reports. You can set it lower; higher than the battery itself allows is not possible. You change it later under Settings, per battery. A battery that Pro found by itself is steered only after you choose **Yes** here; until then Pro only calculates along (Shadow). You can switch that on or off per battery later.', 'Pro trägt je Batterie ein, was die Batterie selbst angibt. Du kannst es niedriger setzen; höher als die Batterie selbst erlaubt geht nicht. Später änderst du es unter Einstellungen, je Batterie. Eine Batterie, die Pro selbst fand, steuert Pro erst, nachdem du hier **Ja** wählst; bis dahin rechnet Pro nur mit (Schatten). Du kannst das später je Batterie ein- oder ausschalten.');
        st.bv = st.bv || {};
        var w0 = function (x) { var n = Number(x); return isFinite(n) && n > 0 ? n : null; }, nw = function (x) { return String(Math.round(x)); };
        inh = self._eenheden().map(function (e) {
          var k = e.id, gl = w0(e.grens_laden_w), go = w0(e.grens_ontladen_w);
          var b = st.bv[k] = st.bv[k] || { laden: Math.min(w0(e.max_laden_w) || gl || 2500, gl || 1e9), ontl: Math.min(w0(e.max_ontladen_w) || go || 2500, go || 1e9), sturen: !!e.bevestigd };
          var regel2 = function (veld, label, waarde, gr) { return '<div class="nf"><label>' + esc(label) + '</label><span class="stw"><button class="sb" data-bv="' + k + '|' + veld + '|-1" aria-label="−">−</button><b>' + nw(waarde) + ' W</b><button class="sb" data-bv="' + k + '|' + veld + '|1" aria-label="+">+</button></span>' + (gr ? '<div class="s">' + esc(L('De batterij zelf staat maximaal ' + nw(gr) + ' W toe.', 'The battery itself allows at most ' + nw(gr) + ' W.', 'Die Batterie selbst erlaubt höchstens ' + nw(gr) + ' W.')) + '</div>' : '') + '</div>'; };
          var sturen = e.gevonden ? '<div class="q">' + esc(L('Pro mag deze batterij sturen', 'Pro may steer this battery', 'Pro darf diese Batterie steuern')) + '</div>' + chips([[k + '|ja', L('Ja', 'Yes', 'Ja')], [k + '|nee', L('Nee, alleen meerekenen (Schaduw)', 'No, only calculate along (Shadow)', 'Nein, nur mitrechnen (Schatten)')]], k + '|' + (b.sturen ? 'ja' : 'nee'), 'data-bs') : '<div class="s">' + esc(L('Deze batterij stuurt Pro al mee (bevestigd bij de installatie).', 'Pro already steers this battery (confirmed when it was set up).', 'Pro steuert diese Batterie bereits (bei der Einrichtung bestätigt).')) + '</div>';
          return '<div class="bat2"><div class="vr">' + esc(e.naam || k) + '</div>' + regel2('laden', L('Maximaal laden', 'Highest charge power', 'Höchste Ladeleistung'), b.laden, gl) + regel2('ontl', L('Maximaal ontladen', 'Highest discharge power', 'Höchste Entladeleistung'), b.ontl, go) + sturen + '</div>';
        }).join('');
      } else if (st.stap === 'start') {
        titel = L('Starten', 'Start', 'Starten'); vraag = L('Hoe wil je starten?', 'How do you want to start?', 'Wie möchtest du starten?');
        info = L('In **Schaduw** rekent Pro mee en vergelijkt hij met wat er echt gebeurt, maar hij stuurt niets. Dat is veilig om eerst een tijd te kijken. Bij **Sturen** stuurt Pro de batterijen echt. Je kunt dit altijd later veranderen met de schakelaar bovenaan.', 'In **Shadow** Pro calculates along and compares with what really happens, but controls nothing. That is the safe way to watch for a while first. With **Steer** Pro really controls the batteries. You can always change this later with the switch at the top.', 'Im **Schatten** rechnet Pro mit und vergleicht mit dem, was wirklich geschieht, steuert aber nichts. Das ist der sichere Weg, erst eine Weile zuzuschauen. Bei **Steuern** steuert Pro die Batterien wirklich. Du kannst das später jederzeit mit dem Schalter oben ändern.');
        inh = chips([['schaduw', L('Schaduw (aanbevolen)', 'Shadow (recommended)', 'Schatten (empfohlen)')], ['sturen', L('Sturen', 'Steer', 'Steuern')]], st.modus, 'data-modus') + '<div class="s">' + esc(st.modus === 'sturen' ? L('Pro stuurt de batterijen zodra de controles kloppen.', 'Pro controls the batteries as soon as the checks are right.', 'Pro steuert die Batterien, sobald die Prüfungen stimmen.') : L('Pro rekent mee en stuurt niets.', 'Pro calculates along and controls nothing.', 'Pro rechnet mit und steuert nichts.')) + '</div>';
      } else {
        titel = L('Klaar', 'Done', 'Fertig'); vraag = L('Pro is klaar om te beginnen.', 'Pro is ready to start.', 'Pro ist bereit.');
        info = L('Pro leert eerst 7 dagen je verbruik per uur van de dag; tot dan zijn zijn keuzes voorlopig. Wat je ingaf, kun je altijd aanpassen onder Instellingen.', 'Pro first learns your use per hour of the day for 7 days; until then its choices are provisional. You can change what you entered under Settings at any time.', 'Pro lernt zuerst 7 Tage deinen Verbrauch je Stunde des Tages; bis dahin sind seine Entscheidungen vorläufig. Was du eingegeben hast, kannst du jederzeit unter Einstellungen ändern.');
        inh = '<div class="s">' + esc(L('Contract: ', 'Contract: ', 'Vertrag: ') + (contract === 'vast' ? L('vast', 'fixed', 'fest') : L('dynamisch', 'dynamic', 'dynamisch')) + ' · ' + L('start in ', 'start in ', 'Start im ') + (W('select', 'stuurmodus') === 'sturen' ? L('Sturen', 'Steer', 'Steuern') : L('Schaduw', 'Shadow', 'Schatten'))) + '</div><div class="s">' + esc(L('Pro leert eerst 7 dagen je verbruik.', 'Pro first learns your use for 7 days.', 'Pro lernt zuerst 7 Tage deinen Verbrauch.')) + '</div>';
      }
      var laatste = st.stap === 'klaar', eerste = st.stap === 'contract';
      this.shadowRoot.innerHTML = '<style>ha-card{padding:14px 16px;max-width:640px;margin:0 auto}.tt{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:var(--primary-text-color)}.s{font-size:12px;color:var(--secondary-text-color);margin-top:6px}.vr{font-size:16px;font-weight:600;margin:12px 0 8px}.q{font-size:14px;margin:12px 0 6px}' +
        '.ch{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.c{font:inherit;font-size:14px;padding:8px 16px;border-radius:999px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer}.c.on{background:#0e7490;border-color:#0e7490;color:#fff}' +
        '.nf{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--divider-color)}.stw{display:inline-flex;align-items:center;gap:6px}.sb{font:inherit;width:30px;height:30px;padding:0;border-radius:50%;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);cursor:pointer}details summary{cursor:pointer;margin-top:6px}.nf input{font:inherit;width:110px;padding:6px 8px;border-radius:12px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);text-align:right}' +
        '.rg{padding:8px 0;border-top:1px solid var(--divider-color);display:grid;grid-template-columns:minmax(110px,1fr) 2fr;gap:2px 10px;font-size:14px}.rg .n{color:var(--secondary-text-color)}.rg .v{font-weight:600}.rg>div{grid-column:1/-1}' +
        '.nav{display:flex;justify-content:space-between;align-items:center;margin-top:16px}.kn{font:inherit;font-size:14px;padding:9px 20px;border-radius:999px;border:1.5px solid #0e7490;background:transparent;color:var(--primary-text-color);cursor:pointer}.kn.vol{background:#0e7490;color:#fff;font-weight:600}.kn[disabled]{opacity:.4;cursor:default}' +
        '.dots{display:flex;gap:5px}.dots i{width:8px;height:8px;border-radius:50%;background:var(--divider-color)}.dots i.on{background:#0e7490}</style>' +
        '<ha-card><div class="tt">' + eigenIc('bliksem') + '<span style="flex:1">' + esc(L('Batterijplan Pro instellen', 'Set up Batterijplan Pro', 'Batterijplan Pro einrichten')) + '</span>' + infoIc('data-info="1"', t.hoeLees) + '</div>' +
        '<div class="s">' + esc(titel) + ' · ' + esc(L('stap ', 'step ', 'Schritt ')) + nr + ' ' + esc(L('van', 'of', 'von')) + ' ' + stappen.length + '</div><div class="vr">' + esc(vraag) + '</div>' + inh +
        '<div class="nav"><button class="kn" data-nav="-1"' + (eerste ? ' disabled' : '') + '>‹ ' + esc(t.terug) + '</button><span class="dots">' + stappen.map(function (x) { return '<i class="' + (x === st.stap ? 'on' : '') + '"></i>'; }).join('') + '</span><button class="kn vol" data-nav="1">' + esc(laatste ? L('Naar het hoofdscherm', 'To the main screen', 'Zum Hauptbildschirm') : L('Volgende', 'Next', 'Weiter')) + '</button></div></ha-card>';
      var R = this.shadowRoot, on = function (q, fn) { R.querySelectorAll(q).forEach(function (el) { el.addEventListener('click', function () { fn(el); }); }); };
      on('[data-contract]', function (el) { self._zet('select', 'select_option', { entity_id: self._id('select', 'contract_soort'), option: el.getAttribute('data-contract') }); });
      on('[data-tarief]', function (el) { self._zet('select', 'select_option', { entity_id: self._id('select', 'tarief'), option: el.getAttribute('data-tarief') }); });
      on('[data-basis]', function (el) { self._zet('select', 'select_option', { entity_id: self._id('select', 'prijs_basis'), option: el.getAttribute('data-basis') }); });
      on('[data-psens]', function (el) { self._zet('text', 'set_value', { entity_id: self._id('text', 'prijs_sensor'), value: el.getAttribute('data-psens') }); });
      on('[data-land]', function (el) { self._st.landKies = false; self._zet('select', 'select_option', { entity_id: self._id('select', 'prijs_land'), option: el.getAttribute('data-land') }); self._sig = null; self._render(); });
      on('[data-landkies]', function () { self._st.landKies = true; self._sig = null; self._render(); });
      on('[data-step]', function (el) { var p = el.getAttribute('data-step').split('|'), v = Number(W('number', p[0])) || 0, nv = Math.round((v + Number(p[1]) * Number(p[2])) * 1e6) / 1e6; self._zet('number', 'set_value', { entity_id: self._id('number', p[0]), value: nv }); });
      on('[data-ninfo]', function (el) { var x = infos[el.getAttribute('data-ninfo')]; if (x) infoVenster(R, t, x[0], x[1]); });
      R.querySelectorAll('[data-tx]').forEach(function (el) {
        el.addEventListener('focus', function () { self._editing = true; }); el.addEventListener('blur', function () { self._editing = false; });
        el.addEventListener('change', function () { self._zet('text', 'set_value', { entity_id: self._id('text', el.getAttribute('data-tx')), value: String(el.value).trim() }); self._editing = false; });
      });
      on('[data-pct]', function (el) { var v = el.getAttribute('data-pct'); self._st.pct = v; if (v === 'nee') self._zet('number', 'set_value', { entity_id: self._id('number', 'teruglever_opslag_pct'), value: 0 }); self._sig = null; self._render(); });
      on('[data-vl]', function (el) { self._zet('switch', el.getAttribute('data-vl') === 'aan' ? 'turn_on' : 'turn_off', { entity_id: self._id('switch', 'vlaanderen') }); });
      on('[data-hulp]', function (el) { self._st.hulp = el.getAttribute('data-hulp'); self._sig = null; self._render(); });
      on('[data-kies]', function (el) { var p = el.getAttribute('data-kies').split('|'); self._zet('text', 'set_value', { entity_id: self._id('text', p[0]), value: p[1] }); });
      on('[data-wijzig]', function (el) { var k = el.getAttribute('data-wijzig'); self._st.w = self._st.w || {}; self._st.w[k] = true; self._zet('text', 'set_value', { entity_id: self._id('text', k), value: '' }); self._sig = null; self._render(); });
      on('[data-bv]', function (el) {
        var p = el.getAttribute('data-bv').split('|'), e = self._eenheden().filter(function (x) { return x.id === p[0]; })[0] || {}, b = (self._st.bv || {})[p[0]]; if (!b) return;
        var gr = Number(p[1] === 'laden' ? e.grens_laden_w : e.grens_ontladen_w), top = isFinite(gr) && gr > 0 ? gr : 25000;
        b[p[1]] = Math.max(50, Math.min(top, Math.round((b[p[1]] + Number(p[2]) * 50) / 50) * 50)); self._sig = null; self._render();
      });
      on('[data-bs]', function (el) { var p = el.getAttribute('data-bs').split('|'); if (self._st.bv && self._st.bv[p[0]]) { self._st.bv[p[0]].sturen = p[1] === 'ja'; self._sig = null; self._render(); } });
      on('[data-modus]', function (el) { self._st.modus = el.getAttribute('data-modus'); self._sig = null; self._render(); });
      R.querySelectorAll('[data-n]').forEach(function (el) {
        el.addEventListener('focus', function () { self._editing = true; }); el.addEventListener('blur', function () { self._editing = false; });
        el.addEventListener('change', function () { if (String(el.value).trim() === '') { self._editing = false; return; } var v = Number(String(el.value).replace(',', '.')); if (isFinite(v)) self._zet('number', 'set_value', { entity_id: self._id('number', el.getAttribute('data-n')), value: v }); self._editing = false; });
      });
      var ib = R.querySelector('[data-info]'); if (ib) ib.addEventListener('click', function () { infoVenster(R, t, t.hoeLees, info); });
      on('[data-nav]', function (el) {
        var d = Number(el.getAttribute('data-nav'));
        if (d > 0 && self._st.stap === 'start') {  // the chosen mode goes through the same switch as the main button, with the same question for Steer
          var nu = W('select', 'stuurmodus') || 'schaduw';
          if (self._st.modus === 'sturen' && nu !== 'sturen') { if (!window.confirm(t.mConfirm)) return; self._zet('select', 'select_option', { entity_id: self._id('select', 'stuurmodus'), option: 'sturen' }); }
          else if (self._st.modus === 'schaduw' && nu !== 'schaduw') self._zet('select', 'select_option', { entity_id: self._id('select', 'stuurmodus'), option: 'schaduw' });
        }
        if (d > 0 && self._st.stap === 'batterijen') {  // what was confirmed here goes into Pro's own settings per battery (never above what the battery itself allows); a found battery is confirmed for this very device
          self._eenheden().forEach(function (e) {
            var b = (self._st.bv || {})[e.id], lo = String(e.id).toLowerCase(); if (!b) return;
            var gl = Number(e.grens_laden_w), go = Number(e.grens_ontladen_w);
            self._zet('number', 'set_value', { entity_id: self._id('number', lo + '_max_laden_w'), value: isFinite(gl) && gl > 0 ? Math.min(b.laden, gl) : b.laden });
            self._zet('number', 'set_value', { entity_id: self._id('number', lo + '_max_ontladen_w'), value: isFinite(go) && go > 0 ? Math.min(b.ontl, go) : b.ontl });
            if (e.gevonden) {
              self._zet('text', 'set_value', { entity_id: self._id('text', 'bevestigd_' + lo), value: b.sturen ? String(e.apparaat || '') : '' });
              if (b.sturen) self._zet('switch', 'turn_on', { entity_id: self._id('switch', 'stuur_' + lo) });
            }
          });
        }
        if (d > 0 && self._st.stap === 'klaar') { self._zet('switch', 'turn_on', { entity_id: self._id('switch', 'setup_done') }); return; }
        self._volg(d);
      });
    }
  }
  if (!customElements.get('hesc-v4t-status')) customElements.define('hesc-v4t-status', BatterijplanProStatus);
  if (!customElements.get('hesc-v4t-start')) customElements.define('hesc-v4t-start', BatterijplanProStart);
    if (!customElements.get('hesc-v4t-opbrengst')) customElements.define('hesc-v4t-opbrengst', BatterijplanProOpbrengst);
  if (!customElements.get('hesc-v4t-capaciteit')) customElements.define('hesc-v4t-capaciteit', BatterijplanProCapaciteit);
  if (!customElements.get('hesc-v4t-inzicht')) customElements.define('hesc-v4t-inzicht', BatterijplanProInzicht);
  if (!customElements.get('hesc-v4t-dag')) customElements.define('hesc-v4t-dag', BatterijplanProDag);
  if (!customElements.get('hesc-v4t-velden')) customElements.define('hesc-v4t-velden', BatterijplanProVelden);
  if (!customElements.get('hesc-v4t-bronnen')) customElements.define('hesc-v4t-bronnen', BatterijplanProBronnen);
  if (!customElements.get('hesc-v4t-live')) customElements.define('hesc-v4t-live', BatterijplanProLive);
  if (!customElements.get('hesc-v4t-plan')) customElements.define('hesc-v4t-plan', BatterijplanProPlan);
  if (!customElements.get('hesc-v4t-kwartier')) customElements.define('hesc-v4t-kwartier', BatterijplanProKwartier);
  if (!customElements.get('hesc-v4t-knoppen')) customElements.define('hesc-v4t-knoppen', BatterijplanProKnoppen);
  if (!customElements.get('hesc-v4t-card')) customElements.define('hesc-v4t-card', BatterijplanProCard);
  window.customCards = window.customCards || [];
})();

// 17-12-2026: the "Configuration error" after a restart. A dashboard that is built while the cards are still loading shows an error card
// for each EV-Control Pro card, and Home Assistant does not always replace it. Every EV-Control Pro file asks those cards to build again,
// for up to 60 seconds, until they are there (once per page, whichever file comes first).
(function () {
  if (window.__hescRescue) return;
  window.__hescRescue = true;
  var rescue = function (root) {
    root.querySelectorAll("hui-error-card").forEach(function (el) {
      var cfg = "";
      try { cfg = JSON.stringify(el._config || el.config || {}); } catch (e) { /* ignore */ }
      var m = /"type":"custom:(hesc-[a-z0-9-]+)"/.exec(cfg);
      if (m ? !!customElements.get(m[1]) : /\bhesc-[a-z-]+/.test(cfg)) el.dispatchEvent(new Event("ll-rebuild", { bubbles: true, composed: true }));
    });
    root.querySelectorAll("*").forEach(function (el) { if (el.shadowRoot) rescue(el.shadowRoot); });
  };
  [300, 1000, 2500, 5000, 10000, 15000, 20000, 30000, 40000, 50000, 60000].forEach(function (ms) { setTimeout(function () { rescue(document); }, ms); });
})();
