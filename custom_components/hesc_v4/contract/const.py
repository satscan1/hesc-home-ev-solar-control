"""Constants of the Batterijplan Pro integration (no Home Assistant imports)."""
from __future__ import annotations

DOMAIN = "batterijplan_pro"
NAME = "Batterijplan Pro"
VERSION = "1.0.0"
TWOX_DOMAIN = "batterijplan"  # Batterijplan 2.x: read once to take over settings and learned data (read only); Pro needs nothing of 2.x to run
FRONTEND_URL = "/hesc_v4_frontend"  # HESC's own folder and card file: these two lines differ from Pro's original (every app works on its own, decision 30-11-2026)
CARD_FILE = "hesc-v4-tegelkaart.js"
STORAGE_VERSION = 1
BACKUP_BUTTONS = ("backup_maken", "backup_terugzetten", "afstelling_standaard", "nom_leren_reset")  # back-up of Pro's own settings: make, put back, tuning back to standard values

# ---- Pro settings (config entry options). Key names equal those of Batterijplan 2.x where the meaning is the same.
CONF_SENSOR_NET = "sensor_net"
CONF_SENSOR_SOLAR = "sensor_zon"
CONF_SENSOR_EV = "sensor_ev"
CONF_SENSOR_NET_OWN = "sensor_net_eigen"  # own measurement to fall back on when the grid source is an EMS unit that fails
CONF_SENSOR_SOLAR_OWN = "sensor_zon_eigen"
CONF_SENSOR_EV_OWN = "sensor_ev_eigen"
CONF_SENSOR_EV_ON = "sensor_ev_aan"  # optional on/off sensor (binary_sensor or input_boolean): on = the car really charges; the main source of "the car charges", without delay (20-11-2026); empty = HESC session, then the power of the charger
CONF_SENSOR_PEAK = "sensor_maandpiek"  # Flanders, optional: a sensor with the monthly peak (of the meter or the grid operator, e.g. sensor.maximum_month_demand); empty = Pro keeps the peak itself
EMS_PREFIX = "sensor.ems_"  # a shared EMS Compute Unit: shown as "via EMS"
# The fixed names of the shared streams (rule 3 of the suite architecture; ; the table with units, signs and cadence is in
# ARCHITECTUUR.md). Pro reads a unit with such a name as soon as it exists, follows the contract and is fresh and fast enough, and falls back on its own
# measurement when not.
SUITE_MAP: dict[str, str] = {
    "net": "sensor.ems_net_vermogen_w",  # grid power in W, + import
    "zon": "sensor.ems_pv_vermogen_totaal_w",  # solar power in W (momentary value of all inverters)
    "huis": "sensor.ems_huis_vermogen_w",  # house use in W without the EV charger
    "laadpaal": "sensor.ems_laadpaal_vermogen_w",  # EV charger power in W
    "laadsessie": "sensor.ems_laadpaal_sessie",  # published by HESC: state "laadt" or "niet"
    "prijs": "sensor.ems_prijs_nordpool_kwh",  # price in EUR/kWh with the layout of the Nord Pool sensor (raw_today, raw_tomorrow)
    "zonvoorspelling": "sensor.ems_voorspelling_zon_kw",  # forecast with the layout of Solcast (detailedForecast)
}
SUITE_UNIT_MAP: dict[str, str] = {  # per battery unit ({unit} = the unit key in lower case: mt1, mt2, ...)
    "soc": "sensor.ems_batterij_{unit}_soc_pct", "vermogen": "sensor.ems_batterij_{unit}_vermogen_w",  # + charging
    "capaciteit_gemeten": "sensor.ems_batterij_{unit}_capaciteit_gemeten_kwh",  # real capacity from the battery monitor (shown only)
}
# step B (21-11-2026): when a unit with an ``ems_naam`` exists for a stream, Pro reads that one (found by ``ems_naam`` only); else the fixed name above, else its own measurement.
# The names below are the ones Pro looks for; nothing changes until a unit publishes one.
SUITE_EMS_NAMEN: dict[str, str] = {"net": "ems.net.vermogen", "zon": "ems.zon.vermogen", "huis": "ems.huis.vermogen", "laadpaal": "ems.ev.vermogen", "prijs": "ems.prijs.nordpool", "zonvoorspelling": "ems.zon.voorspelling"}
SUITE_EMS_NAMEN_EENHEID: dict[str, str] = {"soc": "ems.batterij.soc_{unit}", "vermogen": "ems.batterij.vermogen_{unit}"}
SUITE_MAX_CADANS: dict[str, int] = {  # the slowest cadence (seconds) Pro accepts per stream; a slower unit is shown but not used
    "net": 10, "zon": 15, "huis": 30, "laadpaal": 30, "laadsessie": 30, "batterij_soc": 10, "batterij_vermogen": 10, "capaciteit_gemeten": 86400, "prijs": 900, "zonvoorspelling": 3600}
CONF_SOLAR_TODAY = "sensor_zon_vandaag"
CONF_SOLAR_TOMORROW = "sensor_zon_morgen"
CONF_PRICE_SENSOR = "prijs_sensor"  # Nord Pool sensor with raw_today / raw_tomorrow (empty = first Nord Pool sensor found)
CONF_PRICE_BASIS = "prijs_basis"  # what the Nord Pool price contains: excl. VAT, incl. VAT, all-in
# battery
# Per battery unit its OWN line (decision 17-11-2026): capacity, charge power, discharge power, lowest and highest charge level. 0 = from the
# unit's own entities (the default). The total is calculated and only shown; the planner uses that total.
STANDBY_W_MARSTEK = 25  # default standby use (W) per battery unit (Marstek)
UNIT_KEYS = ("MT1", "MT2")  # same keys as battery.MARSTEK_UNITS (a test checks it); one line of settings per key
UNIT_FIELDS = ("capaciteit_kwh", "max_laden_w", "max_ontladen_w", "soc_min", "soc_max", "garantie_cycli", "garantie_jaren", "standby_w", "rendement")  # rendement: round trip of this unit in % (0 = automatic from its own counters, else the general value); garantie_*: the warranty (0 = automatic from the model), see warranty.py; terugleveren_tot: the level down to which THIS battery may feed in (0 = the general value, CONF_SELL_TO_SOC)


def unit_opt(unit: str, what: str) -> str:
    """Option key (and entity key) of one field of one unit, e.g. ``mt1_capaciteit_kwh``."""
    return f"{unit.lower()}_{what}"


CONF_DEFAULT_POWER = "standaard_vermogen_w"  # per unit without a power-limit entity
CONF_ROUND_TRIP = "rendement"  # % round trip
CONF_MIN_SPREAD = "prijsverschil"  # ct per kWh: Pro only discharges or feeds in when that earns at least this much after the losses of the battery (it replaced the old threshold of 3 ct; )
CONF_SPREAD_AUTO = "prijsverschil_auto"  # on (default): Pro itself sets the learned advice as the price difference (only with enough days; before that the value of the user stays); off: the value of the user counts and the advice is only shown (20-11-2026)
CONF_MARGIN = "marge"  # kWh kept in reserve on top of the lowest level
CONF_RESERVE_KWH = "minimale_reserve_kwh"  # (21-11-2026) kWh that the batteries together always keep available (0 = off); Pro spreads it over the batteries (battery.apply_reserve)
# contract
CONF_CONTRACT = "contract_soort"
CONF_TARIFF = "tarief"
CONF_PRICE_FIXED = "prijs_vast"
CONF_PRICE_DAY = "prijs_dag"
CONF_PRICE_NIGHT = "prijs_nacht"
CONF_FEED_IN_PRICE = "terugleverprijs_vast"  # EUR/kWh paid for feed-in under a fixed contract
# dynamic
CONF_VAT = "btw"  # %
CONF_STORAGE_FEE = "opslag"  # EUR/kWh excl. VAT supplier mark-up
CONF_FEED_IN_FEE = "teruglever_toeslag"  # EUR/kWh added to the exchange price when feeding in
CONF_FEED_IN_BONUS = "teruglever_bonus"  # % extra on a positive feed-in price in daytime
CONF_BONUS_FROM = "bonus_van"
CONF_BONUS_TO = "bonus_tot"
CONF_BONUS_AUTO = "bonus_auto"  # off (default): the daytime bonus counts between the fixed hours above; on: between sunrise and sunset of that day (sunlight.py, from the place of Home Assistant); 
CONF_ENERGY_TAX = "energiebelasting"  # EUR/kWh excl. VAT on imported energy (added to the purchase price, dynamic contract)
CONF_FEED_IN_MARKUP = "teruglever_opslag_pct"  # % on the market part of the feed-in price: feed-in = market price x (1 + x %), only when the market price is positive
CONF_CONTRACT_START = "contract_start"  # start date of the energy contract (YYYY-MM-DD, empty = unknown): the contract year of the totals
CONF_FEED_IN_FIXED = "teruglever_vast"  # EUR/kWh fixed feed-in tariff, only used when Home Assistant's country is Germany
CONF_COUNTRY = "prijs_land"  # the country the prices and the off-peak hours follow: "auto" = the country of Home Assistant
CONF_SUPPLIER = "leverancier"  # the name of the energy supplier, free text, only shown (Pro calculates with the mark-up, not with the name)
COUNTRY_AUTO = "auto"
COUNTRIES = ("nl", "be", "de", "at", "fr", "es", "fi")  # the countries with the euro, the only currency Pro prices in
VAT_BY_COUNTRY: dict[str, float] = {"nl": 21.0, "be": 21.0, "de": 19.0, "at": 20.0, "fr": 20.0, "es": 21.0, "fi": 25.5}  # standard VAT rate in %, the start value of a NEW installation
# Energy tax on electricity in EUR/kWh excl. VAT, the start value of a NEW installation (an existing installation keeps what it has; the tax changes every 1 January, so it can be changed).
# Netherlands 2026: 0.0916 (first bracket). No source for the other countries: they start at 0.
ENERGY_TAX_NEW: dict[str, float] = {"nl": 0.0916}


def effective_country(settings: "dict[str, object]", ha_country: "str | None") -> str:
    """The country the prices and the off-peak hours follow: the one chosen in the settings, else the country of Home Assistant (default nl)."""
    c = str(settings.get(CONF_COUNTRY) or COUNTRY_AUTO).lower()
    return c if c in COUNTRIES else str(ha_country or "nl").lower()


# Contract model (klus F, , docs 11): every block is a switch or a value that is neutral at 0; the demo board shows a block only when it is relevant for the country and the contract
CONF_FIXED_KIND = "vast_soort"  # fixed contract: "vast" (one price for the term) or "variabel" (the supplier changes the price per period; Pro prices both the same, the user keeps the price up to date)
CONF_FEED_BASIS = "teruglever_basis"  # automatisch (Germany: fixed, else market + add-on), markt, markt_opslag, vast, maandindex, afname_zonder_eb (purchase price without energy tax: market incl. VAT + add-on; Zonneplan)
CONF_FEED_MONTHLY = "teruglever_maandindex"  # EUR/kWh the monthly index pays (Belgium: injection on the monthly index; Pro has no source for the index, the user fills it in)
CONF_FEE_TIER_KWH = "toeslag_trap_kwh"  # kWh of feed-in per year up to which the add-on counts (0 = one add-on)
CONF_FEE_ABOVE = "toeslag_boven"  # EUR/kWh add-on above that (may be negative)
CONF_BONUS_ON = "bonus_aan"  # the block "bonus in percent"
CONF_BONUS_POSITIVE = "bonus_alleen_positief"  # the bonus only counts when the basis is positive
CONF_BONUS_CAP_KWH = "bonus_max_kwh"  # 0 = none: the bonus stops after this many kWh of feed-in per year
CONF_BONUS_YEAR = "bonus_jaar"  # "kalender" or "contract": which year the kWh above count in
CONF_BONUS_CAP_PRICE = "bonus_max_basis"  # 0 = none: the bonus is worked out over the basis up to this amount only (EUR/kWh)
CONF_BONUS_BATTERY = "bonus_ook_batterij"  # the bonus also counts for power from the battery (on by default: the meter does not see the difference)
CONF_FLOOR_ON = "teruglever_bodem_aan"  # the block "floor on the feed-in price"
CONF_FLOOR = "teruglever_bodem"  # EUR/kWh, 0 = never negative
CONF_EEG_NO_NEGATIVE = "eeg_geen_bij_negatief"  # Germany, fixed compensation: nothing for feed-in in quarters with a negative market price
CONF_FEED_START_KWH = "teruglever_beginstand_kwh"  # kWh already fed in this year before Pro counted (for the caps above)
CONF_NET_ON = "nettarief_aan"  # the block "time-dependent network tariff"
CONF_NET_HIGH = "nettarief_hoog"  # EUR/kWh excl. VAT inside the window
CONF_NET_LOW = "nettarief_laag"  # EUR/kWh excl. VAT outside the window
CONF_NET_FROM = "nettarief_van"
CONF_NET_TO = "nettarief_tot"
CONF_FIXED_FEE = "vaste_kosten_maand"  # EUR per month, shown only (it changes no choice of the plan)
CONF_FEED_LIMIT_PCT = "invoedgrens_pct"  # Germany: the feed-in limit as a percentage of the peak power of the panels (60 for new installations)
CONF_SOLAR_KWP = "zon_kwp"  # kWp of the panels, for the feed-in limit above
CONF_EMS_AANSLUITEN = "ems_aansluiten"  # koppeling v1.1 stap A: connect to the EMS (publish the shared data, read capacity and cycles of other apps); off by default
CONF_EMS_GEVRAAGD = "ems_gevraagd"  # the question "Zal ik aansluiten op het EMS?" was answered (yes or no): it is not asked again
CONF_SHOW_ALL = "alles_tonen"  # show every block of the contract model, also those for another country
FIXED_KINDS = ["vast", "variabel"]
FEED_BASES = ["automatisch", "markt", "markt_opslag", "vast", "maandindex", "afname_zonder_eb"]
SALDEREN_TOT = "2026-12-31"  # NL: the last day of saldering (the energy tax back on feed-in up to the own consumption); from 1-1-2027 never
BONUS_YEARS = ["kalender", "contract"]


# Flanders
CONF_FLANDERS = "vlaanderen"
CONF_CAP_TARIFF = "capaciteitstarief"  # EUR/kW/year
CONF_OWN_LIMIT = "eigen_grens_w"  # W (shown in kW)

# rules (switches on the dashboard, like the REGELS block of Batterijplan 2.x; all on by default)
CONF_RULE_CHARGE = "regel_laden"
CONF_RULE_DISCHARGE = "regel_ontladen"
CONF_RULE_HOLD = "regel_vasthouden"
CONF_RULE_FEED_IN = "regel_terugleveren"
CONF_RULE_PEAK = "regel_piekafvlakking"  # Flanders: keep the quarter average import under the target limit
CONF_RULE_EV = "regel_auto"  # while the car charges the battery does not discharge (it may charge with solar surplus)
CONF_EV_ON_W, CONF_EV_ON_S, CONF_EV_OFF_W, CONF_EV_OFF_MIN = "auto_aan_w", "auto_aan_s", "auto_uit_w", "auto_uit_min"  # when "the car charges" starts and stops
RULE_KEYS = (CONF_RULE_CHARGE, CONF_RULE_DISCHARGE, CONF_RULE_HOLD, CONF_RULE_FEED_IN, CONF_RULE_PEAK, CONF_RULE_EV)

# ---- control settings (the settings tab "Regelinstellingen"): targets, zero-on-the-meter regulation
# (21-11-2026) "Terugleveren tot (lading)" and the export limit are gone: the plan decides how far feeding in pays, the lowest level is that of the battery itself, and a power limit is set in the battery
# itself (Batterijprofielen: the maximum discharge power, read from the battery where there is an entity for it). See migrate.RETIRED_KEYS.
CONF_NOM_ON = "nom_aan"  # zero-on-the-meter regulation (PID) for self-consumption
CONF_NOM_TARGET = "nom_doel_w"  # W wanted grid power (+ = import)
CONF_NOM_HYST = "nom_hysterese_w"
CONF_NOM_IDLE = "nom_idle_s"  # seconds between two changes of the set-point
CONF_NOM_KP = "nom_kp"
CONF_NOM_KI = "nom_ki"
CONF_NOM_KD = "nom_kd"
CONF_NOM_ERR_DAMP = "nom_demping_fout"  # % damping of the error signal
CONF_NOM_OUT_DAMP = "nom_demping_uit"  # % damping of the output
CONF_SETUP_DONE = "setup_done"  # the first start in the panel is finished (a missing value counts as finished: entries made before the first start existed)
CONF_WEAR_ROTATION = "slijtage_wissel"  # how often the unit that leads changes: "dag" (default) or "week" (; replaces the month list of the half-hour rotation)
CONF_EXP_CAPACITY = "experiment_capaciteit"  # show the experiment Capaciteit (button in the menu); the feature itself keeps working (UI-ronde punt 6)
CONF_EXP_WEAR = "experiment_slijtage"  # show the experiment Slijtage verdelen (tile in Instellingen)
CONF_NOM_HIST = "nom_uurgeschiedenis"  # hour history of Nul op de Meter quality (Expert toggle, default on; )
CONF_WEAR_ON = "slijtage_aan"  # balance the wear between battery units (shares for units of equal power, hold level for a unit that was full long)
CONF_STEER_MODE = "stuurmodus"  # "schaduw" (default) | "sturen": the main switch. Not an option: the coordinator keeps the choice in Pro's own storage and applies it again after a restart (checks first).
CONF_STEER_MT1 = "stuur_mt1"  # steer unit MT1 when Pro steers
CONF_STEER_MT2 = "stuur_mt2"  # steer unit MT2: on by default like MT1
STEER_UNIT_KEYS = {"MT1": CONF_STEER_MT1, "MT2": CONF_STEER_MT2}
# A battery Pro found by itself is only steered after the user confirmed it: the setting holds the device id of the battery that was confirmed for this unit
# (empty = not confirmed = the battery stays in Shadow). A different battery behind the unit (another device) is not confirmed. The two units set up by hand are already confirmed.
CONF_CONFIRMED_MT1 = "bevestigd_mt1"
CONF_CONFIRMED_MT2 = "bevestigd_mt2"
CONFIRM_UNIT_KEYS = {"MT1": CONF_CONFIRMED_MT1, "MT2": CONF_CONFIRMED_MT2}
MODES = ["zelfverbruik", "laden_net", "laden_zon", "verkopen", "stand_by", "stop"]  # what the battery does (Pro's own words)
STEER_SHADOW = "schaduw"
STEER_ACTIVE = "sturen"

# Interlock (read only): while another controller may still drive the batteries, Pro will not steer. Pro never changes these.
INTERLOCK_2X_LIVE = "switch.batterijplan_live"  # Batterijplan 2.x: Live on = 2.x steers HBC
INTERLOCK_HBC_STRATEGY = "input_select.house_battery_strategy"  # HBC drives the batteries in every strategy except Full stop
INTERLOCK_HBC_FREE = ("Full stop",)
STEER_OPTIONS = [STEER_SHADOW, STEER_ACTIVE]


CONTRACT_DYNAMIC = "dynamisch"
CONTRACT_FIXED = "vast"
TARIFF_SINGLE = "enkel"
TARIFF_DUAL = "dubbel"
BASIS_EXCL = "excl"
BASIS_INCL = "incl"
BASIS_ALL_IN = "all-in"
CONTRACTS = [CONTRACT_FIXED, CONTRACT_DYNAMIC]
TARIFFS = [TARIFF_SINGLE, TARIFF_DUAL]
BASES = [BASIS_EXCL, BASIS_INCL, BASIS_ALL_IN]

DEFAULTS: dict[str, object] = {
    CONF_SENSOR_NET: "", CONF_SENSOR_SOLAR: "", CONF_SENSOR_EV: "", CONF_SENSOR_NET_OWN: "", CONF_SENSOR_SOLAR_OWN: "", CONF_SENSOR_EV_OWN: "", CONF_SENSOR_EV_ON: "", CONF_SENSOR_PEAK: "", CONF_SOLAR_TODAY: "", CONF_SOLAR_TOMORROW: "",
    CONF_PRICE_SENSOR: "", CONF_PRICE_BASIS: BASIS_INCL, CONF_COUNTRY: COUNTRY_AUTO, CONF_SUPPLIER: "",
    **{unit_opt(u, f): 0 for u in UNIT_KEYS for f in UNIT_FIELDS if f != "standby_w"},  # (rendement: 0 = automatic)
    **{unit_opt(u, "standby_w"): STANDBY_W_MARSTEK for u in UNIT_KEYS},  # standby use of a unit (W): what a resting battery draws is filtered out of the measured power (0 = no filter); 25 W for the Marstek units
    CONF_DEFAULT_POWER: 2500, CONF_ROUND_TRIP: 85, CONF_MIN_SPREAD: 10, CONF_SPREAD_AUTO: True, CONF_MARGIN: 0.3, CONF_RESERVE_KWH: 0.0,
    CONF_CONTRACT: CONTRACT_DYNAMIC, CONF_TARIFF: TARIFF_SINGLE, CONF_PRICE_FIXED: 0.30, CONF_PRICE_DAY: 0.35, CONF_PRICE_NIGHT: 0.25,
    CONF_FEED_IN_PRICE: 0.0,
    CONF_VAT: 21.0, CONF_STORAGE_FEE: 0.0, CONF_FEED_IN_FEE: 0.02, CONF_FEED_IN_BONUS: 10.0, CONF_BONUS_FROM: 8, CONF_BONUS_TO: 17, CONF_BONUS_AUTO: False,
    CONF_FEED_IN_FIXED: 0.077, CONF_ENERGY_TAX: 0.0, CONF_FEED_IN_MARKUP: 0.0, CONF_CONTRACT_START: "",
    CONF_FIXED_KIND: "vast", CONF_FEED_BASIS: "automatisch", CONF_FEED_MONTHLY: 0.0, CONF_FEE_TIER_KWH: 0, CONF_FEE_ABOVE: 0.0, CONF_BONUS_ON: True, CONF_BONUS_POSITIVE: True, CONF_BONUS_CAP_KWH: 0, CONF_BONUS_YEAR: "kalender",
    CONF_BONUS_CAP_PRICE: 0.0, CONF_BONUS_BATTERY: True, CONF_FLOOR_ON: False, CONF_FLOOR: 0.0, CONF_EEG_NO_NEGATIVE: True, CONF_FEED_START_KWH: 0, CONF_NET_ON: False, CONF_NET_HIGH: 0.0, CONF_NET_LOW: 0.0, CONF_NET_FROM: 7, CONF_NET_TO: 23,
    CONF_FIXED_FEE: 0.0, CONF_FEED_LIMIT_PCT: 100, CONF_SOLAR_KWP: 0.0, CONF_SHOW_ALL: False, CONF_EMS_AANSLUITEN: False, CONF_EMS_GEVRAAGD: False,
    CONF_FLANDERS: False, CONF_CAP_TARIFF: 55, CONF_OWN_LIMIT: 0,
    CONF_RULE_CHARGE: True, CONF_RULE_DISCHARGE: True, CONF_RULE_HOLD: True, CONF_RULE_FEED_IN: True,
    CONF_RULE_PEAK: True, CONF_RULE_EV: True, CONF_EV_ON_W: 1000, CONF_EV_ON_S: 60, CONF_EV_OFF_W: 500, CONF_EV_OFF_MIN: 3,
    CONF_NOM_ON: True, CONF_NOM_TARGET: 0, CONF_NOM_HYST: 15, CONF_NOM_IDLE: 5, CONF_NOM_KP: 0.3, CONF_NOM_KI: 0.3, CONF_NOM_KD: 0.1,
    CONF_NOM_ERR_DAMP: 20, CONF_NOM_OUT_DAMP: 0, CONF_NOM_HIST: True, CONF_WEAR_ON: True, CONF_WEAR_ROTATION: "dag", CONF_EXP_CAPACITY: True, CONF_EXP_WEAR: True, CONF_SETUP_DONE: True, CONF_STEER_MODE: STEER_SHADOW, CONF_STEER_MT1: True, CONF_STEER_MT2: True,
    CONF_CONFIRMED_MT1: "", CONF_CONFIRMED_MT2: "",
}

# Fields of every step of the settings flow (the flow builds its forms from this; a test checks every field has a label in NL, EN and DE)
STEP_FIELDS: dict[str, list[str]] = {
    "bronnen": [CONF_SENSOR_NET, CONF_SENSOR_SOLAR, CONF_SENSOR_EV, CONF_SENSOR_EV_ON, CONF_SOLAR_TODAY, CONF_SOLAR_TOMORROW, CONF_SENSOR_NET_OWN, CONF_SENSOR_SOLAR_OWN, CONF_SENSOR_EV_OWN],
    "batterij": [CONF_ROUND_TRIP, CONF_MIN_SPREAD, CONF_MARGIN, CONF_RESERVE_KWH, CONF_DEFAULT_POWER, *(unit_opt(u, f) for u in UNIT_KEYS for f in UNIT_FIELDS)],
    "contract": [CONF_CONTRACT, CONF_FLANDERS, CONF_CONTRACT_START],
    "vast": [CONF_TARIFF, CONF_FEED_IN_PRICE],
    "vast_enkel": [CONF_PRICE_FIXED],
    "vast_dubbel": [CONF_PRICE_DAY, CONF_PRICE_NIGHT],
    "dynamisch": [CONF_PRICE_SENSOR, CONF_PRICE_BASIS, CONF_VAT, CONF_STORAGE_FEE, CONF_ENERGY_TAX, CONF_FEED_IN_FEE, CONF_FEED_IN_MARKUP, CONF_FEED_IN_BONUS, CONF_BONUS_FROM,
                  CONF_BONUS_TO, CONF_FEED_IN_FIXED],
    "vlaanderen": [CONF_CAP_TARIFF, CONF_OWN_LIMIT, CONF_SENSOR_PEAK],
}
SELECT_OPTIONS: dict[str, list[str]] = {CONF_FIXED_KIND: FIXED_KINDS, CONF_FEED_BASIS: FEED_BASES, CONF_BONUS_YEAR: BONUS_YEARS, CONF_STEER_MODE: [STEER_SHADOW, STEER_ACTIVE], CONF_CONTRACT: CONTRACTS, CONF_TARIFF: TARIFFS, CONF_PRICE_BASIS: BASES, CONF_COUNTRY: [COUNTRY_AUTO, *COUNTRIES], CONF_WEAR_ROTATION: ["dag", "week"]}

# keys taken over once from Batterijplan 2.x (same meaning, same name)
TAKEOVER_KEYS = (CONF_SENSOR_NET, CONF_SENSOR_SOLAR, CONF_SENSOR_EV, CONF_SOLAR_TODAY, CONF_SOLAR_TOMORROW, CONF_MARGIN, CONF_CONTRACT,
                 CONF_TARIFF, CONF_PRICE_FIXED, CONF_PRICE_DAY, CONF_PRICE_NIGHT, CONF_FEED_IN_PRICE,
                 CONF_VAT, CONF_STORAGE_FEE, CONF_FEED_IN_FEE, CONF_FEED_IN_BONUS, CONF_BONUS_FROM, CONF_BONUS_TO,
                 CONF_FEED_IN_FIXED, CONF_FLANDERS, CONF_CAP_TARIFF, CONF_OWN_LIMIT)

# read-only sources
NORDPOOL_DOMAIN = "nordpool"  # the only live price source: its sensors carry raw_today / raw_tomorrow
PROFILE_ENTITY_2X = "sensor.batterijplan_verbruiksprofiel"  # one-time seed of the learned consumption profile
SOLCAST_FALLBACK = ["sensor.solcast_pv_forecast_forecast_today", "sensor.solcast_pv_forecast_forecast_tomorrow"]
CARD_VERSIONS_KEY = "batterijplan_pro_card_versions"  # hass.data: file name -> the version (hash) in the address of the file served since this start
ISSUE_TRACKER = "https://github.com/satscan1/hesc-home-ev-solar-control/issues"  # where "Melden" sends a message (bug, wish, new device): the issue_tracker of manifest.json (a test checks they are equal)
REPORT_URL = f"/api/{DOMAIN}/report"  # the report page: REPORT_URL/<entry id>/full
