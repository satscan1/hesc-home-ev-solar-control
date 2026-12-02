"""The settings of Batterijplan Pro as entities (numbers, selects, switches, texts), like the setting entities of Batterijplan 2.x.

Every entity here only reads and writes Pro's OWN settings (the options of Pro's own config entry). None of them controls a battery,
ESPHome, or any other entity: Pro stays a shadow. ``async_set_setting`` is the only function that writes, and it only writes Pro's entry.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Any

try:  # package import (Home Assistant) or flat import (offline tests)
    from . import const as C
except ImportError:  # pragma: no cover
    import const as C  # type: ignore[no-redef]

# keys whose change needs a reload (sources that are tracked, the battery adapter built at start); every other change is applied live
RELOAD_KEYS = (C.CONF_SENSOR_NET, C.CONF_SENSOR_SOLAR, C.CONF_SENSOR_EV, C.CONF_SENSOR_EV_ON, C.CONF_SENSOR_NET_OWN, C.CONF_SENSOR_SOLAR_OWN, C.CONF_SENSOR_EV_OWN, C.CONF_SOLAR_TODAY, C.CONF_SOLAR_TOMORROW, C.CONF_PRICE_SENSOR,
               C.CONF_DEFAULT_POWER, C.CONF_COUNTRY, C.CONF_EMS_AANSLUITEN)


@dataclass(frozen=True)
class SettingDef:
    key: str  # entity key: batterijplan_pro_<key>; also the option key unless ``option`` says otherwise
    platform: str  # number | select | switch | text
    icon: str
    option: str = ""  # option key when it differs (eigen_grens is shown in kW, stored in W)
    unit: str | None = None
    lo: float = 0.0
    hi: float = 0.0
    step: float = 1.0
    scale: float = 1.0  # entity value = stored value x scale
    none_default: float | None = None  # shown when the option is None (night hours: country default is filled in by the engine)
    text_kind: str = "sensor"  # text entities: "sensor" (an entity id), "datum" (a date YYYY-MM-DD) or "vrij" (free text, 60 characters)
    domains: tuple[str, ...] = ("sensor",)  # text entities of kind "sensor": the entity domains that are allowed (the on/off sensor of the car: binary_sensor or input_boolean)
    runtime: bool = False  # not an option: a state the coordinator holds in memory (the main switch Shadow / Steer)

    @property
    def opt(self) -> str:
        return self.option or self.key


def _n(key: str, icon: str, unit: str, lo: float, hi: float, step: float, **kw: Any) -> SettingDef:
    return SettingDef(key, "number", icon, unit=unit, lo=lo, hi=hi, step=step, **kw)


EUR = "EUR/kWh"
SETTING_DEFS: tuple[SettingDef, ...] = (
    # the main switch: Shadow (default) / Steer; not an option: the coordinator keeps the choice in Pro's own storage and applies it after a restart
    SettingDef(C.CONF_STEER_MODE, "select", "mdi:steering", runtime=True),
    SettingDef(C.CONF_WEAR_ON, "switch", "mdi:battery-sync"), SettingDef(C.CONF_EXP_CAPACITY, "switch", "mdi:flask-outline"), SettingDef(C.CONF_EXP_WEAR, "switch", "mdi:flask-outline"), SettingDef(C.CONF_SPREAD_AUTO, "switch", "mdi:auto-fix"), SettingDef(C.CONF_BONUS_AUTO, "switch", "mdi:weather-sunset-up"), SettingDef(C.CONF_WEAR_ROTATION, "select", "mdi:calendar-sync"), SettingDef(C.CONF_SETUP_DONE, "switch", "mdi:flag-checkered"),
    SettingDef(C.CONF_STEER_MT1, "switch", "mdi:battery-check"), SettingDef(C.CONF_STEER_MT2, "switch", "mdi:battery-check-outline"),
    SettingDef(C.CONF_CONFIRMED_MT1, "text", "mdi:shield-check", text_kind="vrij"), SettingDef(C.CONF_CONFIRMED_MT2, "text", "mdi:shield-check-outline", text_kind="vrij"),
    # texts: sources
    SettingDef(C.CONF_SENSOR_NET, "text", "mdi:transmission-tower"), SettingDef(C.CONF_SENSOR_SOLAR, "text", "mdi:solar-power"),
    SettingDef(C.CONF_SENSOR_EV, "text", "mdi:ev-station"), SettingDef(C.CONF_SENSOR_EV_ON, "text", "mdi:ev-plug-type2", domains=("binary_sensor", "input_boolean")), SettingDef(C.CONF_SOLAR_TODAY, "text", "mdi:weather-sunny"),
    SettingDef(C.CONF_SOLAR_TOMORROW, "text", "mdi:weather-sunny-alert"), SettingDef(C.CONF_PRICE_SENSOR, "text", "mdi:currency-eur"),
    SettingDef(C.CONF_CONTRACT_START, "text", "mdi:calendar-start", text_kind="datum"), SettingDef(C.CONF_SUPPLIER, "text", "mdi:domain", text_kind="vrij"),
    SettingDef(C.CONF_SENSOR_PEAK, "text", "mdi:chart-line-variant"), SettingDef(C.CONF_SENSOR_NET_OWN, "text", "mdi:transmission-tower-off"), SettingDef(C.CONF_SENSOR_SOLAR_OWN, "text", "mdi:solar-power-variant"), SettingDef(C.CONF_SENSOR_EV_OWN, "text", "mdi:ev-station"),
    # numbers: battery
    _n(C.CONF_ROUND_TRIP, "mdi:swap-horizontal", "%", 50, 100, 1),
    _n(C.CONF_MIN_SPREAD, "mdi:cash-minus", "ct", 0, 30, 1), _n(C.CONF_MARGIN, "mdi:battery-lock", "kWh", 0, 3, 0.1), _n(C.CONF_RESERVE_KWH, "mdi:battery-heart-outline", "kWh", 0, 50, 0.1),
    _n(C.CONF_DEFAULT_POWER, "mdi:flash", "W", 100, 12000, 50),
    # one line per battery unit: capacity, charge power, discharge power, lowest and highest level (0 = from the unit's own entities)
    *(d for u in C.UNIT_KEYS for d in (
        _n(C.unit_opt(u, "capaciteit_kwh"), "mdi:battery", "kWh", 0, 100, 0.01), _n(C.unit_opt(u, "max_laden_w"), "mdi:battery-charging", "W", 0, 25000, 50),
        _n(C.unit_opt(u, "max_ontladen_w"), "mdi:battery-arrow-down", "W", 0, 25000, 50), _n(C.unit_opt(u, "soc_min"), "mdi:battery-low", "%", 0, 80, 1),
        _n(C.unit_opt(u, "soc_max"), "mdi:battery-high", "%", 0, 100, 1),
        _n(C.unit_opt(u, "garantie_cycli"), "mdi:battery-sync", "cycli", 0, 30000, 100), _n(C.unit_opt(u, "garantie_jaren"), "mdi:shield-check", "jaar", 0, 30, 1),
        _n(C.unit_opt(u, "standby_w"), "mdi:sleep", "W", 0, 200, 1), _n(C.unit_opt(u, "rendement"), "mdi:swap-horizontal", "%", 0, 100, 1))),
    # selects / switches: contract
    SettingDef(C.CONF_CONTRACT, "select", "mdi:file-document-outline"), SettingDef(C.CONF_TARIFF, "select", "mdi:clock-time-eight-outline"),
    SettingDef(C.CONF_PRICE_BASIS, "select", "mdi:percent"), SettingDef(C.CONF_COUNTRY, "select", "mdi:earth"),
    SettingDef(C.CONF_FLANDERS, "switch", "mdi:flag"),
    # numbers: fixed contract (step 0.00001: prices have five decimals)
    _n(C.CONF_PRICE_FIXED, "mdi:currency-eur", EUR, 0, 2, 0.00001), _n(C.CONF_PRICE_DAY, "mdi:white-balance-sunny", EUR, 0, 2, 0.00001),
    _n(C.CONF_PRICE_NIGHT, "mdi:weather-night", EUR, 0, 2, 0.00001), _n(C.CONF_FEED_IN_PRICE, "mdi:transmission-tower-export", EUR, 0, 1, 0.00001),
    # numbers: dynamic contract
    _n(C.CONF_VAT, "mdi:percent", "%", 0, 30, 0.5), _n(C.CONF_STORAGE_FEE, "mdi:plus-circle-outline", EUR, 0, 0.5, 0.00001),
    _n(C.CONF_ENERGY_TAX, "mdi:bank", EUR, 0, 0.5, 0.00001), _n(C.CONF_FEED_IN_MARKUP, "mdi:percent-outline", "%", -50, 100, 0.1),
    _n(C.CONF_FEED_IN_FEE, "mdi:transmission-tower-export", EUR, -0.5, 0.5, 0.00001), _n(C.CONF_FEED_IN_BONUS, "mdi:percent", "%", 0, 50, 1),
    _n(C.CONF_BONUS_FROM, "mdi:weather-sunny", "h", 0, 23, 1), _n(C.CONF_BONUS_TO, "mdi:weather-sunset", "h", 1, 24, 1),
    _n(C.CONF_FEED_IN_FIXED, "mdi:transmission-tower-export", EUR, 0, 0.5, 0.001),
    # contract model (klus F): the blocks are switches or values that are neutral at 0
    SettingDef(C.CONF_FIXED_KIND, "select", "mdi:calendar-sync-outline"), SettingDef(C.CONF_FEED_BASIS, "select", "mdi:transmission-tower-export"), SettingDef(C.CONF_BONUS_YEAR, "select", "mdi:calendar-range"),
    _n(C.CONF_FEED_MONTHLY, "mdi:calendar-month", EUR, 0, 1, 0.0001), _n(C.CONF_FEE_TIER_KWH, "mdi:stairs", "kWh", 0, 100000, 10), _n(C.CONF_FEE_ABOVE, "mdi:stairs-up", EUR, -0.5, 0.5, 0.00001),
    SettingDef(C.CONF_BONUS_ON, "switch", "mdi:percent-circle-outline"), SettingDef(C.CONF_BONUS_POSITIVE, "switch", "mdi:plus-circle-outline"), SettingDef(C.CONF_BONUS_BATTERY, "switch", "mdi:battery-arrow-down-outline"),
    _n(C.CONF_BONUS_CAP_KWH, "mdi:counter", "kWh", 0, 100000, 10), _n(C.CONF_BONUS_CAP_PRICE, "mdi:cash-lock", EUR, 0, 1, 0.001),
    SettingDef(C.CONF_FLOOR_ON, "switch", "mdi:arrow-collapse-down"), _n(C.CONF_FLOOR, "mdi:arrow-collapse-down", EUR, -0.5, 0.5, 0.00001),
    SettingDef(C.CONF_EEG_NO_NEGATIVE, "switch", "mdi:flash-off-outline"), _n(C.CONF_FEED_START_KWH, "mdi:counter", "kWh", 0, 100000, 1),
    SettingDef(C.CONF_NET_ON, "switch", "mdi:transmission-tower"), _n(C.CONF_NET_HIGH, "mdi:arrow-up-bold-circle-outline", EUR, 0, 0.5, 0.00001), _n(C.CONF_NET_LOW, "mdi:arrow-down-bold-circle-outline", EUR, 0, 0.5, 0.00001),
    _n(C.CONF_NET_FROM, "mdi:clock-start", "h", 0, 23, 1), _n(C.CONF_NET_TO, "mdi:clock-end", "h", 1, 24, 1),
    _n(C.CONF_FIXED_FEE, "mdi:cash-register", "EUR", 0, 200, 0.01), _n(C.CONF_FEED_LIMIT_PCT, "mdi:percent", "%", 0, 100, 1), _n(C.CONF_SOLAR_KWP, "mdi:solar-power", "kWp", 0, 100, 0.1),
    SettingDef(C.CONF_SHOW_ALL, "switch", "mdi:eye-outline"),
    SettingDef(C.CONF_EMS_AANSLUITEN, "switch", "mdi:lan-connect"), SettingDef(C.CONF_EMS_GEVRAAGD, "switch", "mdi:help-network-outline"),  # koppeling v1.1 stap A
    # numbers: Flanders (own limit shown in kW, stored in W)
    _n(C.CONF_CAP_TARIFF, "mdi:chart-areaspline", "EUR/kW/jaar", 0, 200, 0.01),
    _n("eigen_grens", "mdi:speedometer", "kW", 0, 25, 0.1, option=C.CONF_OWN_LIMIT, scale=0.001),
    # switches: rules
    SettingDef(C.CONF_RULE_CHARGE, "switch", "mdi:battery-charging-high"), SettingDef(C.CONF_RULE_DISCHARGE, "switch", "mdi:battery-arrow-down"),
    SettingDef(C.CONF_RULE_HOLD, "switch", "mdi:battery-lock"), SettingDef(C.CONF_RULE_FEED_IN, "switch", "mdi:transmission-tower-export"),
    SettingDef(C.CONF_RULE_PEAK, "switch", "mdi:chart-areaspline"),
    SettingDef(C.CONF_RULE_EV, "switch", "mdi:ev-station"),
    _n(C.CONF_EV_ON_W, "mdi:ev-plug-type2", "W", 100, 12000, 50), _n(C.CONF_EV_ON_S, "mdi:timer-play-outline", "s", 0, 600, 5),
    _n(C.CONF_EV_OFF_W, "mdi:ev-plug-type2", "W", 0, 12000, 50), _n(C.CONF_EV_OFF_MIN, "mdi:timer-stop-outline", "min", 0, 30, 1),
    # zero-on-the-meter regulation
    SettingDef(C.CONF_NOM_ON, "switch", "mdi:scale-balance"), _n(C.CONF_NOM_TARGET, "mdi:target", "W", -15000, 15000, 10),
    _n(C.CONF_NOM_HYST, "mdi:arrow-collapse-vertical", "W", 0, 200, 1), _n(C.CONF_NOM_IDLE, "mdi:timer-sand", "s", 0, 60, 1),
    _n(C.CONF_NOM_KP, "mdi:alpha-p-circle-outline", "", 0, 2, 0.05), _n(C.CONF_NOM_KI, "mdi:alpha-i-circle-outline", "", 0, 5, 0.05),
    _n(C.CONF_NOM_KD, "mdi:alpha-d-circle-outline", "", 0, 5, 0.05), _n(C.CONF_NOM_ERR_DAMP, "mdi:sine-wave", "%", 0, 90, 10),
    _n(C.CONF_NOM_OUT_DAMP, "mdi:sine-wave", "%", 0, 90, 10),
    SettingDef(C.CONF_NOM_HIST, "switch", "mdi:history"),
)
BY_KEY = {d.key: d for d in SETTING_DEFS}
BY_PLATFORM: dict[str, tuple[SettingDef, ...]] = {p: tuple(d for d in SETTING_DEFS if d.platform == p) for p in ("number", "select", "switch", "text")}


def validate(d: SettingDef, value: Any) -> Any:
    """The value to store for what an entity was given (clipped to its limits, scaled back, right type)."""
    if d.platform == "number":
        v = min(max(float(value), d.lo), d.hi) / d.scale
        v = round(v, 6)
        ints = (C.CONF_MIN_SPREAD, C.CONF_BONUS_FROM, C.CONF_BONUS_TO, C.CONF_NET_FROM, C.CONF_NET_TO, C.CONF_FEE_TIER_KWH, C.CONF_BONUS_CAP_KWH, C.CONF_FEED_START_KWH, C.CONF_FEED_LIMIT_PCT, C.CONF_NOM_TARGET,
                C.CONF_NOM_HYST, C.CONF_NOM_IDLE, C.CONF_NOM_ERR_DAMP, C.CONF_NOM_OUT_DAMP, C.CONF_EV_ON_W, C.CONF_EV_ON_S, C.CONF_EV_OFF_W, C.CONF_EV_OFF_MIN)
        return int(round(v)) if d.opt in ints else (round(v) if d.opt == C.CONF_OWN_LIMIT else v)
    if d.platform == "select":
        if value not in C.SELECT_OPTIONS[d.key]:
            raise ValueError(f"{value} is not an option of {d.key}")
        return str(value)
    if d.platform == "switch":
        return bool(value)
    v = str(value or "").strip()
    if d.text_kind == "vrij":
        return " ".join(v.split())[:60]  # free text: one line, 60 characters
    if d.text_kind == "datum":
        if v:
            try:
                date.fromisoformat(v)
            except ValueError:
                raise ValueError("a date as YYYY-MM-DD or empty") from None
        return v
    if v and not (any(v.startswith(f"{dom}.") and len(v) > len(dom) + 1 for dom in d.domains) and all(c.isalnum() or c in "._" for c in v)):
        raise ValueError(f"an entity id ({' / '.join(f'{dom}.xxx' for dom in d.domains)}) or empty")
    return v


async def async_set_settings(hass: Any, entry: Any, values: dict[str, Any]) -> None:
    """Store settings in the options of Pro's OWN entry (the only write Pro makes). ``values``: option key -> value, already validated."""
    if values:
        hass.config_entries.async_update_entry(entry, options={**dict(entry.options), **values})


async def async_set_setting(hass: Any, entry: Any, d: SettingDef, value: Any) -> None:
    """Store one setting in the options of Pro's OWN entry."""
    await async_set_settings(hass, entry, {d.opt: validate(d, value)})


def entity_value(d: SettingDef, settings: dict[str, Any]) -> Any:
    """What the entity shows for the current settings."""
    v = settings.get(d.opt, C.DEFAULTS.get(d.opt))
    if d.runtime:
        return str(v)
    if d.platform == "number":
        if v in (None, ""):
            v = d.none_default if d.none_default is not None else d.lo
        return round(float(v) * d.scale, 6)
    if d.platform == "switch":
        return bool(v)
    if d.platform == "select":
        return str(v)
    return str(v or "")
