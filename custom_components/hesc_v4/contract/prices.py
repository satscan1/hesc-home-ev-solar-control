"""Price per quarter for Batterijplan Pro (no Home Assistant imports).

One function gives, for every quarter, the price paid for imported energy (``buy``) and the price received for
exported energy (``sell``), in EUR/kWh including VAT. It covers every contract kind:

* dynamic : the Nord Pool price of the quarter (the only live price source), converted to what you pay and receive: VAT,
            supplier mark-up, feed-in fee and a daytime bonus on a positive feed-in price. The Nord Pool price can be
            excluding VAT, including VAT (as many price sensors are) or already all-in (``basis``);
* vast    : one fixed price, fixed feed-in price (a variable contract prices the same way: the price the user fills in);
* dag_nacht (fixed, dual rate): day price or night/weekend price (off-peak hours), fixed feed-in price.

The SAME function prices the plan and the real quarters, so plan and reality are always compared at equal prices.
Fixed contracts have a price for every quarter, so their horizon is always the end of tomorrow; a dynamic contract
reaches as far as the Nord Pool sensor lists (tomorrow appears after about 13:00; while it is not valid, today only).
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, Callable
from zoneinfo import ZoneInfo

try:  # package import (Home Assistant) or flat import (offline tests)
    from . import sunlight
except ImportError:  # pragma: no cover
    import sunlight  # type: ignore[no-redef]

QUARTER = 900
CONTRACT_DYNAMIC = "dynamisch"
CONTRACT_FIXED = "vast"
CONTRACT_DAYNIGHT = "dag_nacht"


@dataclass
class PriceModel:
    contract: str = CONTRACT_DYNAMIC
    time_zone: str = "Europe/Amsterdam"
    # fixed / dual rate (EUR/kWh incl. VAT)
    price_fixed: float = 0.30
    price_day: float = 0.35
    price_night: float = 0.25
    feed_in_price: float = 0.0  # fixed contract: EUR/kWh paid for feed-in
    is_dal: Callable[[datetime], bool] | None = None  # off-peak test for dual rate (daluren.is_dal with the settings)
    # dynamic
    basis: str = "incl"  # what the Nord Pool price contains: "excl" (excl. VAT), "incl" (incl. VAT), "all-in" (everything)
    vat: float = 0.21  # fraction
    storage_fee: float = 0.0  # EUR/kWh excl. VAT (supplier mark-up, "inkoopopslag")
    energy_tax: float = 0.0  # EUR/kWh excl. VAT on imported energy (energiebelasting); only for a Nord Pool price that does not hold it yet
    feed_in_markup: float = 0.0  # % on the market part of the feed-in price: feed-in = market price x (1 + x %), only when the market price is positive
    feed_in_fee: float = 0.02  # EUR/kWh added to the exchange price when feeding in
    feed_in_bonus: float = 10.0  # % extra on a positive feed-in price in daytime
    bonus_from: int = 8
    bonus_to: int = 17
    bonus_auto: bool = False  # True: the daytime is sunrise to sunset of that day (needs ``location``), the fixed hours above are then not used
    location: tuple[float, float] | None = None  # (latitude, longitude) of the home, for ``bonus_auto``
    fixed_feed_in: float | None = None  # EUR/kWh fixed feed-in tariff (Germany): replaces the market-based feed-in price
    # Contract model (klus F): every block is off or neutral at its default, so a model that does not set them prices exactly as before (see docs 11)
    feed_basis: str = "automatisch"  # "automatisch" (fixed when ``fixed_feed_in`` is set, else market + add-on: as before), "markt" (bare market price), "markt_opslag" (market + add-on), "vast" (fixed_feed_in), "maandindex" (feed_monthly, the same all month), "afname_zonder_eb" (market price incl. VAT + add-on, saldering: see below)
    feed_monthly: float = 0.0  # EUR/kWh the monthly index pays (basis "maandindex")
    fee_tier_kwh: float = 0.0  # 0 = one add-on; else the add-on above applies up to this many kWh of feed-in in the year, ``fee_above`` after that
    fee_above: float = 0.0  # EUR/kWh add-on after the tier (may be negative: feed-in costs)
    bonus_on: bool = True  # the block "bonus in percent" (feed_in_bonus with its window and conditions)
    bonus_positive_only: bool = True  # the bonus only counts when the basis is positive; off: the percentage counts over the size of the basis
    bonus_cap_kwh: float = 0.0  # 0 = none; else the bonus (and the add-on tier) stop after this many kWh of feed-in in the year (``ytd_kwh``)
    bonus_cap_price: float = 0.0  # 0 = none; else the bonus is worked out over the basis up to this amount only
    bonus_battery: bool = True  # False: the bonus only counts over the part of the feed-in that is solar surplus of the quarter (see ``prices_split``)
    floor_on: bool = False  # the block "floor": the feed-in price never goes below ``floor``
    floor: float = 0.0  # EUR/kWh, 0 = never negative
    eeg_no_negative: bool = False  # basis "vast" with a negative market price: no compensation (Germany, new installations)
    ytd_kwh: float = 0.0  # kWh fed in so far in the calendar or contract year (the engine sets it from its own counter)
    net_on: bool = False  # the block "time-dependent network tariff" (Wallonia, Germany Modul 3)
    net_hi: float = 0.0  # EUR/kWh excl. VAT added to the purchase price inside the window
    net_lo: float = 0.0  # EUR/kWh excl. VAT added outside the window
    net_from: int = 7
    net_to: int = 23
    # Saldering (Zonneplan): with basis "afname_zonder_eb" the energy tax comes on top of the feed-in price on quarters up to and including ``salder_tot`` (ISO day,
    # NL: 2026-12-31), but only while the own consumption of the period is not yet used up (``salder_ruimte_kwh`` = kWh taken from the grid minus kWh fed in, so far); after that never
    salder_tot: str = ""
    salder_ruimte_kwh: float = 0.0


def horizon_end(now_ts: float, tz: str) -> int:
    """Timestamp of the start of the day after tomorrow (local): the end of the fixed-contract horizon."""
    z = ZoneInfo(tz)
    d = datetime.fromtimestamp(now_ts, z).date() + timedelta(days=2)
    return int(datetime(d.year, d.month, d.day, tzinfo=z).timestamp())


def quarter_start(now_ts: float) -> int:
    """First quarter that still counts for a plan made now (the one that has not yet run for more than 1.5 minutes)."""
    return int((now_ts + 90) // QUARTER * QUARTER)


def _daytime(m: PriceModel, t: int, local: datetime) -> bool:
    """Is quarter start ``t`` in the daytime of the bonus: sunrise to sunset (automatic, when the place is known), else the fixed hours."""
    if m.bonus_auto and m.location is not None:
        day = sunlight.is_day(t, m.location[0], m.location[1], m.time_zone)
        if day is not None:
            return day
    return m.bonus_from <= local.hour < m.bonus_to


def _net_tariff(m: PriceModel, local: datetime) -> float:
    """EUR/kWh excl. VAT the time-dependent network tariff adds to the purchase price in this quarter (0 when the block is off)."""
    if not m.net_on:
        return 0.0
    h = local.hour
    inside = (m.net_from <= h < m.net_to) if m.net_from <= m.net_to else (h >= m.net_from or h < m.net_to)
    return m.net_hi if inside else m.net_lo


def _fee(m: PriceModel) -> float:
    return m.fee_above if (m.fee_tier_kwh > 0 and m.ytd_kwh >= m.fee_tier_kwh) else m.feed_in_fee


def _basis(m: PriceModel, ex: float) -> float:
    """The feed-in basis of a quarter (EUR/kWh): the bare market price, the market price plus the add-on (in two tiers when asked), or the monthly index.
    "afname_zonder_eb" (Zonneplan, 24-11-2026): the purchase price without the energy tax, so the market price WITH VAT plus the add-on (the add-on as the supplier names it, incl. VAT)."""
    if m.feed_basis == "markt":
        return ex
    if m.feed_basis == "maandindex":
        return m.feed_monthly
    if m.feed_basis == "afname_zonder_eb":
        return ex * (1 + m.vat) + _fee(m)
    return ex + _fee(m)


def salderen(m: PriceModel, local: datetime) -> bool:
    """Does the energy tax come on top of the feed-in price in this quarter (saldering: basis "afname_zonder_eb", up to and including ``salder_tot``, own consumption not used up)?"""
    return m.feed_basis == "afname_zonder_eb" and bool(m.salder_tot) and local.date().isoformat() <= m.salder_tot and m.salder_ruimte_kwh > 0


def feed_in_price(m: PriceModel, t: int, ex: float, solar: bool, local: datetime) -> tuple[float, float]:
    """(price for feed-in without the bonus, price with the bonus) in EUR/kWh, ``ex`` = the market price without VAT. Per quarter at most ONE percentage counts: inside the bonus window the
    bonus, outside it the percentage "market price plus" (``feed_in_markup``); never both (until 20-11-2026 they were stacked: 10 % and 10 % gave 21 % on the market part)."""
    if m.feed_basis in ("vast", "automatisch") and m.fixed_feed_in is not None:
        v = 0.0 if (m.eeg_no_negative and ex < 0) else m.fixed_feed_in  # no bonus on a fixed tariff
        return v, v
    base = _basis(m, ex)
    bbase = ex + _fee(m) if m.feed_basis == "afname_zonder_eb" else base  # the bonus is over the market price WITHOUT VAT plus the add-on (Zonneplan: 10 % of EPEX + 0,02), never over VAT or tax
    eb = m.energy_tax * (1 + m.vat) if salderen(m, local) else 0.0  # saldering: the energy tax back, incl. VAT (no bonus over it)
    base += eb
    plain = base + (ex * m.feed_in_markup / 100 if (ex > 0 and m.feed_in_markup) else 0.0)  # "market price plus a percentage": on the market part, only while that is positive
    full = plain
    window = solar or _daytime(m, t, local)
    if m.bonus_on and m.feed_in_bonus and window and not (m.bonus_cap_kwh > 0 and m.ytd_kwh >= m.bonus_cap_kwh) and (bbase > 0 or not m.bonus_positive_only):
        over = abs(bbase) if m.bonus_cap_price <= 0 else min(abs(bbase), m.bonus_cap_price)
        full = base + over * m.feed_in_bonus / 100  # the bonus replaces the percentage inside its window
    if m.floor_on:
        plain, full = max(plain, m.floor), max(full, m.floor)
    return plain, full


def prices_split(m: PriceModel, t: int, raw: float | None = None, solar: bool = False) -> tuple[float, float, float]:
    """(buy, sell, sell for the solar surplus) in EUR/kWh at quarter start ``t``. The last two are equal unless the switch "bonus also for battery power" is off: then ``sell`` is the price
    without the bonus (what the battery gets when it feeds in) and the third is the price with the bonus (what the solar surplus gets)."""
    local = datetime.fromtimestamp(t, ZoneInfo(m.time_zone))
    if m.contract == CONTRACT_FIXED:
        return m.price_fixed, m.feed_in_price, m.feed_in_price
    if m.contract == CONTRACT_DAYNIGHT:
        dal = bool(m.is_dal(local)) if m.is_dal else False
        return (m.price_night if dal else m.price_day), m.feed_in_price, m.feed_in_price
    p = float(raw or 0.0)
    net = _net_tariff(m, local)
    if m.basis == "all-in":
        buy, ex = p + net * (1 + m.vat), p
    elif m.basis == "excl":
        ex = p
        buy = (p + m.storage_fee + m.energy_tax + net) * (1 + m.vat)
    else:  # "incl": the price already holds VAT; strip it for the feed-in side, add VAT only on the mark-up
        ex = p / (1 + m.vat)
        buy = p + (m.storage_fee + m.energy_tax + net) * (1 + m.vat)
    plain, full = feed_in_price(m, t, ex, solar, local)
    return buy, (full if m.bonus_battery else plain), full


def prices_at(m: PriceModel, t: int, raw: float | None = None, solar: bool = False) -> tuple[float, float]:
    """(buy, sell) in EUR/kWh at quarter start ``t``. ``raw`` = the Nord Pool price in EUR/kWh as the sensor lists it
    (dynamic only); ``solar`` = there is solar production in the quarter (counts as daytime for the bonus)."""
    b, s, _ = prices_split(m, t, raw, solar)
    return b, s


def _ts(v: Any) -> float | None:
    """Timestamp of a Nord Pool start / end (ISO text or datetime)."""
    if isinstance(v, datetime):
        return v.timestamp()
    if isinstance(v, str):
        try:
            return datetime.fromisoformat(v).timestamp()
        except ValueError:
            return None
    return None


# attribute names of the price list in a sensor, per layout (today first, tomorrow second): the Nord Pool layout and the other layouts that are read the same way
LIST_ATTRS = (("raw_today", "raw_tomorrow"), ("prices_today", "prices_tomorrow"), ("prices", "tomorrow_prices"), ("data",), ("forecast",), ("rates",), ("forecasts",))
START_KEYS = ("start", "start_time", "from", "startsAt", "datetime", "time", "hour", "timestamp", "start_date")
END_KEYS = ("end", "end_time", "till", "to")
VALUE_KEYS = ("value", "price", "price_per_kwh", "value_inc_vat", "total", "electricity_price", "per_kwh")


def _entry_value(e: dict[str, Any]) -> float | None:
    for k in VALUE_KEYS:
        if e.get(k) is not None:
            v = e[k]
            if isinstance(v, dict):
                v = v.get("amount")
            try:
                return float(v)
            except (TypeError, ValueError):
                return None
    return None


def _entry_ts(e: dict[str, Any], keys: tuple[str, ...]) -> float | None:
    for k in keys:
        if e.get(k):
            return _ts(e[k])
    return None


def price_divisor(attrs: dict[str, Any]) -> float:
    """What the listed values are divided by to get EUR/kWh: 1000 for a unit per MWh, 100 for cents (``price_in_cents`` or a ``unit`` attribute like ct/kWh), else 1."""
    unit = str(attrs.get("unit_of_measurement") or "").lower()
    if "mwh" in unit:
        return 1000.0
    au = str(attrs.get("unit") or "").lower().replace(" ", "")
    if attrs.get("price_in_cents") or (not unit and au.startswith(("ct/", "cent/", "c/")) and au.endswith("kwh")):
        return 100.0
    return 1.0


def list_prices(attrs: dict[str, Any]) -> dict[int, float]:
    """Price (EUR/kWh) per quarter start from the price list of any sensor that carries one in an attribute (the Nord Pool layout ``raw_today`` / ``raw_tomorrow`` and the
    other layouts of ``LIST_ATTRS``): entries {start, end, value}. The tomorrow list only counts when ``tomorrow_valid`` is not false. 15-minute and 60-minute data both work:
    an entry fills every quarter from its start to its end (without an end: up to the next entry, an hour for the last). The unit is converted (see ``price_divisor``)."""
    div = price_divisor(attrs)
    pair: tuple[str, ...] = ()
    for cand in LIST_ATTRS:
        if any(isinstance(attrs.get(a), (list, tuple)) and attrs.get(a) for a in cand):
            pair = cand
            break
    lists = [attrs.get(pair[0])] if pair else []
    if len(pair) > 1 and attrs.get("tomorrow_valid") is not False:
        lists.append(attrs.get(pair[1]))
    rows: list[tuple[float, float | None, float]] = []
    for lst in lists:
        for e in lst if isinstance(lst, (list, tuple)) else []:
            if not isinstance(e, dict):
                continue
            st, en, v = _entry_ts(e, START_KEYS), _entry_ts(e, END_KEYS), _entry_value(e)
            if st is not None and v is not None:
                rows.append((st, en, v / div))
    rows.sort(key=lambda r: r[0])
    out: dict[int, float] = {}
    for i, (st, en, v) in enumerate(rows):
        t0 = int(st // QUARTER * QUARTER)
        nxt = rows[i + 1][0] if i + 1 < len(rows) and rows[i + 1][0] > st else None
        t1 = int(en) if en is not None and en > st else (int(nxt) if nxt is not None else t0 + 3600)
        t = t0
        while t < t1 and (t - t0) < 24 * 3600:
            out[t] = v
            t += QUARTER
    return out


def nordpool_prices(attrs: dict[str, Any]) -> dict[int, float]:
    """Price (EUR/kWh as listed) per quarter start from the attributes of a Nord Pool sensor (``raw_today`` / ``raw_tomorrow``); the same reading as ``list_prices``."""
    return list_prices(attrs)


def price_series(m: PriceModel, now_ts: float, raw: dict[int, float] | None = None,
                 solar_at: Callable[[int], bool] | None = None) -> list[tuple[int, float, float]]:
    """[(t, buy, sell)] for every quarter from now to the end of the known price window.

    Fixed / dual-rate: up to the end of tomorrow. Dynamic: the quarters ``raw`` lists (from now on, at most 36 h)."""
    t0 = quarter_start(now_ts)
    sol = solar_at or (lambda _t: False)
    out: list[tuple[int, float, float]] = []
    if m.contract in (CONTRACT_FIXED, CONTRACT_DAYNIGHT):
        t = t0
        end = horizon_end(now_ts, m.time_zone)
        while t < end:
            b, s = prices_at(m, t)
            out.append((t, b, s))
            t += QUARTER
        return out
    for t in sorted(raw or {}):
        if t0 <= t < t0 + 36 * 3600:
            b, s = prices_at(m, t, raw[t], sol(t))
            out.append((t, b, s))
    return out


def sell_solar_map(m: PriceModel, now_ts: float, raw: dict[int, float] | None, solar_at: Callable[[int], bool] | None = None) -> dict[int, float]:
    """{quarter: price for the solar surplus} for the quarters where it differs from ``sell`` (only when the switch "bonus also for battery power" is off)."""
    if m.contract != CONTRACT_DYNAMIC or m.bonus_battery:
        return {}
    t0 = quarter_start(now_ts)
    sol = solar_at or (lambda _t: False)
    out: dict[int, float] = {}
    for t in sorted(raw or {}):
        if t0 <= t < t0 + 36 * 3600:
            _, s, f = prices_split(m, t, raw[t], sol(t))
            if f != s:
                out[t] = f
    return out
