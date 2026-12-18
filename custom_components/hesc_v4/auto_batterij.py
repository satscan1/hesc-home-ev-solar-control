"""The car at night from the home battery (experiment).

Batterijplan Pro shares ``ems.batterij.vrij_voor_auto`` (contract 1.1): how much the car may take from the home battery
tonight, per quarter, between 23:00 and 07:00. HESC only reads it and labels the quarters of its own charge plan: the part
of a charging quarter that fits in what Pro releases gets the source ``thuisbatterij``, the rest stays ``net``.

What this module never does:
- It never changes the charge plan (``plan.py``), the charger power or the chosen quarters: only ``ems.ev.laadplan`` is made
  from it. A plan with the experiment off, or without a usable value of Pro, is exactly the plan of before (all ``net``).
- It never delivers anything from the battery: Pro steers the battery. The source is a label that follows Pro's release.

A value of Pro is usable when ALL of these hold: the sensor exists and has a number, its quality is ``actueel``, its health
is ``gezond`` and it was worked out at most 30 minutes ago. Otherwise HESC falls back to what it did before.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from . import ids as hesc_ids

PRO_KEY = "ems_vrij_voor_auto"  # Pro's entity (unique id <entry>_ems_vrij_voor_auto) and its health sensor (… _health)
MAX_AGE_S = 1800  # older than this: not usable (fall back)
QUARTER = 900
BAD = ("unknown", "unavailable", "none", "", "nan")
EXPERIMENT_SWITCH = "switch.hesc_v4_experiment_auto_thuisbatterij"  # off by default (switch.py)

# why the value of Pro is not used (the window shows this text key; the texts are in the cards)
REDEN_GEEN_PRO = "geen_pro"
REDEN_GEEN_WAARDE = "geen_waarde"
REDEN_NIET_ACTUEEL = "niet_actueel"
REDEN_GEZONDHEID = "gezondheid"
REDEN_TE_OUD = "te_oud"


def _num(v: Any) -> float | None:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if x == x else None  # NaN is no number


def _ts(v: Any) -> float | None:
    """An ISO text (with or without a zone) as seconds; None when it is not a time."""
    if not isinstance(v, str) or not v:
        return None
    try:
        d = datetime.fromisoformat(v)
    except ValueError:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt_util.DEFAULT_TIME_ZONE)
    return d.timestamp()


def pro_ids(hass: HomeAssistant) -> tuple[str, str]:
    """(value, health) entity ids of Pro's shared datum; the registry knows the real ones (area prefix, renamed)."""
    from .contract_store import _pro_id  # noqa: PLC0415 - same lookup as the contract of Pro
    eid = _pro_id(hass, "sensor", PRO_KEY)
    return eid, _pro_id(hass, "sensor", PRO_KEY + "_health")


def kwartieren(raw: Any) -> list[dict[str, Any]]:
    """Pro's ``per_kwartier`` cleaned: [{from, till, kwh, w, t0, t1}] with t0/t1 in seconds; what is no quarter is left out."""
    uit: list[dict[str, Any]] = []
    for q in raw if isinstance(raw, list) else []:
        if not isinstance(q, dict):
            continue
        t0, t1, kwh = _ts(q.get("from")), _ts(q.get("till")), _num(q.get("kwh"))
        if t0 is None or t1 is None or kwh is None or t1 <= t0:
            continue
        w = _num(q.get("w"))
        uit.append({"from": q.get("from"), "till": q.get("till"), "kwh": max(kwh, 0.0), "w": None if w is None else max(w, 0.0), "t0": t0, "t1": t1})
    return sorted(uit, key=lambda x: x["t0"])


def lees(hass: HomeAssistant, now: float | None = None) -> dict[str, Any]:
    """What Pro shares now and whether it can be used. Always a dict; ``bruikbaar`` False says why under ``reden_niet``."""
    now = dt_util.utcnow().timestamp() if now is None else now
    eid, hid = pro_ids(hass)
    s, h = hass.states.get(eid), hass.states.get(hid)
    uit: dict[str, Any] = {"aanwezig": s is not None, "bruikbaar": False, "reden_niet": REDEN_GEEN_PRO, "sensor": eid, "gezondheid": None, "kwaliteit": None, "leeftijd_s": None}
    if h is not None:
        uit["gezondheid"] = h.state
    if s is None:
        return uit
    a = s.attributes or {}
    kwh = _num(s.state) if s.state not in BAD else None
    bij = _ts(a.get("bijgewerkt"))
    if bij is None:
        bij = s.last_updated.timestamp()
    uit.update({"kwh": kwh, "stand": a.get("stand"), "vermogen_w": _num(a.get("vermogen_w")), "van": a.get("van"), "tot": a.get("tot"),
                "per_kwartier": kwartieren(a.get("per_kwartier")), "reden": a.get("reden"), "prijs_grens": _num(a.get("prijs_grens")),
                "bijgewerkt": a.get("bijgewerkt"), "kwaliteit": a.get("kwaliteit"), "leeftijd_s": int(max(now - bij, 0))})
    if kwh is None:
        uit["reden_niet"] = REDEN_GEEN_WAARDE
    elif a.get("kwaliteit") != "actueel":
        uit["reden_niet"] = REDEN_NIET_ACTUEEL
    elif h is None or h.state != "gezond":
        uit["reden_niet"] = REDEN_GEZONDHEID
    elif now - bij > MAX_AGE_S:
        uit["reden_niet"] = REDEN_TE_OUD
    else:
        uit["bruikbaar"], uit["reden_niet"] = True, ""
    return uit


def ruimte_kwh(vrij: dict[str, Any], t: float) -> float:
    """What Pro releases in the quarter that starts at ``t`` (kWh): its kWh, held to its own power of that quarter; 0 outside its quarters
    and outside its window ``van``-``tot``."""
    v0, v1 = _ts(vrij.get("van")), _ts(vrij.get("tot"))
    if v0 is not None and v1 is not None and not (v0 <= t < v1):
        return 0.0
    for q in vrij.get("per_kwartier") or []:
        if q["t0"] <= t < q["t1"]:
            kwh = q["kwh"]
            if q["w"] is not None:
                kwh = min(kwh, q["w"] / 1000 * QUARTER / 3600)
            return max(kwh, 0.0)
    return 0.0


def laadplan(rijen: list[dict[str, Any]], vrij: dict[str, Any] | None, aan: bool) -> list[dict[str, Any]]:
    """``ems.ev.laadplan``: [{from, till, kw, bron}] from the charging quarters of the charge plan.

    ``rijen``: per charging quarter ``{"t": start seconds, "kwh": kWh of the quarter at the plan's power}`` (as ``ems.py`` builds them).
    With the experiment on and a usable value of Pro, each quarter is split in the part that fits in Pro's release (bron ``thuisbatterij``)
    and the rest (``net``); otherwise every quarter is all ``net``, like before. The sum of the kWh never changes."""
    uit: list[dict[str, Any]] = []
    gebruik = bool(aan and vrij and vrij.get("bruikbaar"))
    for r in sorted(rijen, key=lambda x: x["t"]):
        t, kwh = float(r["t"]), max(float(r["kwh"]), 0.0)
        if kwh <= 0:
            continue
        bat = min(kwh, ruimte_kwh(vrij, t)) if gebruik else 0.0  # type: ignore[arg-type]
        net = kwh - bat
        van = dt_util.as_local(dt_util.utc_from_timestamp(t)).isoformat()
        tot = dt_util.as_local(dt_util.utc_from_timestamp(t + QUARTER)).isoformat()
        if bat > 1e-6:
            uit.append({"from": van, "till": tot, "kw": round(bat * 4, 3), "bron": "thuisbatterij"})
        if net > 1e-6:
            uit.append({"from": van, "till": tot, "kw": round(net * 4, 3), "bron": "net"})
    return uit


def experiment_aan(hass: HomeAssistant) -> bool:
    s = hass.states.get(hesc_ids.real(hass, EXPERIMENT_SWITCH))
    return s is not None and s.state == "on"
