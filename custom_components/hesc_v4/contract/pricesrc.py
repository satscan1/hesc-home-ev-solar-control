"""The price sources Pro can recognise in Home Assistant (no Home Assistant imports).

Pro finds the price source by itself: it looks at the entities of the price integrations and says per source whether Pro can READ the prices now.

* readable: a sensor that carries the price list in an attribute (Nord Pool from HACS, Energi Data Service, EPEX Spot, ENTSO-e, or a sensor of your own with such a list);
* found, read through an action: the integrations that hand out their prices only through an action (EnergyZero, EasyEnergy, Tibber, the official Nord Pool). Pro reads them with
  the one price call of ``pricefetch.py``; ``fetch_plan`` and ``fetch_rows`` here describe that call (nothing in this file makes it) and ``fetch_div`` the unit of the answer.

An entity is given as ``{"entity_id", "platform", "attrs"}``. A new price source is one line in ``SOURCES``.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

try:  # package import (Home Assistant) or flat import (offline tests)
    from .prices import LIST_ATTRS
except ImportError:  # pragma: no cover
    from prices import LIST_ATTRS  # type: ignore[no-redef]

NORDPOOL = "nordpool_hacs"
OWN = "eigen"  # a sensor of your own that carries a price list


@dataclass(frozen=True)
class Source:
    key: str
    label: str
    platforms: tuple[str, ...]  # the integration (platform) of its entities
    readable: bool  # the prices stand in an attribute of a sensor
    attrs: tuple[str, ...] = ()  # the attribute that must be there for the source to be this one (readable sources)
    action: str = ""  # the action that hands out the prices (not readable sources): domain.service


# Order = preference when more than one is found: Nord Pool first (the price source Pro was made for), then the other readable sources, then those Pro cannot read yet.
SOURCES: tuple[Source, ...] = (
    Source(NORDPOOL, "Nord Pool (HACS)", ("nordpool",), True, ("raw_today",)),
    Source("energidataservice", "Energi Data Service", ("energidataservice", "energi_data_service"), True, ("raw_today",)),
    Source("epex_spot", "EPEX Spot", ("epex_spot",), True, ("data",)),
    Source("entsoe", "ENTSO-e", ("entsoe", "entso_e"), True, ("prices_today", "prices")),
    Source("nordpool_officieel", "Nord Pool (officieel)", ("nordpool",), False, action="nordpool.get_prices_for_date"),
    Source("energyzero", "EnergyZero", ("energyzero", "anwb_energie"), False, action="energyzero.get_energy_prices"),
    Source("easyenergy", "EasyEnergy", ("easyenergy",), False, action="easyenergy.get_energy_usage_prices"),
    Source("tibber", "Tibber", ("tibber",), False, action="tibber.get_prices"),
)
BY_KEY = {s.key: s for s in SOURCES}
_NOW = re.compile(r"current_hour_price|current_price|price_now|current_electricity")


def has_list(attrs: dict[str, Any]) -> bool:
    """Does a sensor carry a price list in one of the known layouts?"""
    return any(isinstance(attrs.get(a), (list, tuple)) and len(attrs.get(a)) > 0 for pair in LIST_ATTRS for a in pair)


def detect(entities: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The price sources found, in order of preference: [{key, label, leesbaar, sensor, actie}]. ``sensor`` is the sensor Pro reads (readable) or one sensor of the integration (not readable)."""
    found: dict[str, dict[str, Any]] = {}
    for e in sorted(entities, key=lambda x: (not _NOW.search(str(x.get("entity_id"))), str(x.get("entity_id")))):
        attrs = e.get("attrs") or {}
        for s in SOURCES:
            if e.get("platform") not in s.platforms or s.key in found:
                continue
            # does this sensor carry the price list of a readable source of the same integration? Then it is that source (Nord Pool from HACS), never the action-only one
            listed = any(a in attrs for r in SOURCES if r.readable and e.get("platform") in r.platforms for a in r.attrs)
            if s.readable and not any(a in attrs for a in s.attrs) or (not s.readable and listed):
                continue
            found[s.key] = {"key": s.key, "label": s.label, "leesbaar": s.readable, "sensor": e["entity_id"], "actie": s.action}
    return [found[s.key] for s in SOURCES if s.key in found]


def best(found: list[dict[str, Any]], chosen: str = "") -> str:
    """The sensor Pro reads: the one you chose (any sensor with a price list, also your own), else the first readable source found, else the first source that is read through an action, else nothing."""
    if chosen:
        return chosen
    return next((f["sensor"] for f in found if f["leesbaar"]), next((f["sensor"] for f in found), ""))


def action_source(found: list[dict[str, Any]], platform: str, attrs: dict[str, Any]) -> str:
    """The key of the source that is read through an action for a price sensor of this integration (platform), "" when the sensor carries a price list itself or is no such source.
    Any sensor of the integration counts (the one you chose may be another one than Pro found)."""
    if has_list(attrs):
        return ""
    s = next((x for x in SOURCES if not x.readable and platform in x.platforms and any(f["key"] == x.key for f in found)), None)
    return s.key if s else ""


def fetch_div(key: str) -> float:
    """What the listed values of the answer are divided by to get EUR/kWh: the official Nord Pool lists EUR/MWh, the others EUR/kWh."""
    return 1000.0 if key == "nordpool_officieel" else 1.0


# What the price of an action source contains, from what the call asks for (EnergyZero and EasyEnergy are asked "incl_vat": True; Tibber lists the total price; the official Nord Pool the market price without VAT)
BASIS_HINT = {"energyzero": "incl", "easyenergy": "incl", "tibber": "all-in", "nordpool_officieel": "excl"}


def source_of(found: list[dict[str, Any]], sensor: str) -> str:
    """The key of the source behind a sensor: a found source, or ``eigen`` for a sensor of your own."""
    return next((f["key"] for f in found if f["sensor"] == sensor), OWN if sensor else "")


# ---- the action of the sources that are not readable (described only, see the top of this file)

def fetch_plan(key: str, entry_id: str, now: datetime, tz: str) -> tuple[str, dict[str, Any], dict[str, Any]] | None:
    """(action, data for today, data for tomorrow) for a source that is not readable, None for any other source. ``entry_id``: the config entry of the integration."""
    s = BY_KEY.get(key)
    if s is None or s.readable:
        return None
    z = ZoneInfo(tz)
    t0 = now.astimezone(z).replace(hour=0, minute=0, second=0, microsecond=0)
    t0s, t2s = t0.isoformat(), (t0 + timedelta(days=2)).isoformat()
    d0, d1 = t0.date().isoformat(), (t0 + timedelta(days=1)).date().isoformat()
    if key == "tibber":
        d: dict[str, Any] = {"start": t0s, "end": t2s}
        return s.action, d, d
    if key == "nordpool_officieel":
        return s.action, {"config_entry": entry_id, "date": d0}, {"config_entry": entry_id, "date": d1}
    d = {"config_entry": entry_id, "incl_vat": True, "start": t0s, "end": t2s}
    return s.action, d, d


def fetch_rows(r1: Any, r2: Any) -> list[Any]:
    """The price list of both answers of the action as one list of rows, whatever their wrapping."""
    out: list[Any] = []
    for r in (r1 if r1 is not None else {}, r2 if r2 is not None else {}):
        x = r
        if isinstance(x, dict) and x.get("prices") is not None:
            x = x.get("prices")
        if isinstance(x, dict):
            x = list(x.values())[0] if x else []
        if isinstance(x, (list, tuple)):
            out += list(x)
    return out
