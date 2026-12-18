"""HESC 4.1.0 - sharing data within the SatScan EMS.

Follows "Koppelstandaard SatScan apps v1.0" and the EMS Compute Unit Contract v1.1
(Bouwspec HESC - koppeling v1.1). Off by default: only when the switch "Connect to EMS"
is on, HESC publishes three shared values, each with a health sensor:

  ems.ev.laadt            is the car charging (what HESC itself drives; paused = no)
  ems.ev.laadbehoefte     kWh still needed to reach the charge goal
  ems.ev.waarde_laden_nu  ct/kWh it costs if HESC does NOT charge this quarter
  ems.ev.plan             the car's charge plan per quarter, next 24 hours (coordinator C-01, 23-11-2026)
  ems.ev.laadprijs_dag    average all-in price per kWh charged today, ct/kWh (coordinator C-02/C-07, 23-11-2026)
  ems.prijs.verwachting   all-in price per quarter, known plus HESC's forecast (coordinator C-03, 23-11-2026)
  ems.ev.laadplan         the charge plan per quarter with the source of each part: net | thuisbatterij (experiment, 17-12-2026)

HESC only publishes here. It works directly with the other SatScan apps and needs no coordinating app.
With the switch off there are no extra sensors and HESC works exactly as before.
This module only reads HESC's own entities (and, for ems.ev.laadplan, the shared value of Batterijplan Pro: auto_batterij.py); it never changes charging.
"""

from __future__ import annotations

import json
import time
from datetime import datetime, timedelta
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.components.sensor import SensorEntity
from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.util import dt as dt_util

from . import auto_batterij as ab
from . import contract_config as cc
from . import ids as hesc_ids
from .const import DOMAIN
from .entity import device_info

OWNER = "hesc"
# the other SatScan apps: they count as "another SatScan app is there" (owner of a shared value, or set up in Home Assistant)
OTHER_APPS = {"batterijplan_pro": "Batterijplan Pro", "marstek_capacity_monitor": "Marstek Capacity Monitor"}
EMS_DOMAIN = "ev"
CONTRACT = "1.1"
CALC_VERSION = "4.1.0"
TICK = timedelta(seconds=30)
ASK_EVERY = timedelta(minutes=5)
BAD = ("unknown", "unavailable", "none", "", "nan")
CARS = ("ev1", "ev2")
QUARTER = 900
NOTIFY_ID = "hesc_ems_connect"

TEXT = {
    "nl": {
        "switch": "Aansluiten op EMS",
        "exp": "Auto 's nachts uit de thuisbatterij laden (experiment)",
        "ask_title": "EV-Control Pro: aansluiten op het EMS?",
        "ask": "EV-Control Pro ziet een andere SatScan-app in Home Assistant. Zal EV-Control Pro aansluiten op het EMS "
               "en zijn gegevens delen? Zet dan in EV-Control Pro de schakelaar \"Aansluiten op EMS\" aan.",
    },
    "de": {
        "switch": "Mit EMS verbinden",
        "exp": "Auto nachts aus dem Heimspeicher laden (Experiment)",
        "ask_title": "EV-Control Pro: mit dem EMS verbinden?",
        "ask": "EV-Control Pro sieht eine andere SatScan-App in Home Assistant. Soll EV-Control Pro sich mit dem EMS "
               "verbinden und seine Daten teilen? Dann schalte in EV-Control Pro \"Mit EMS verbinden\" ein.",
    },
    "en": {
        "switch": "Connect to EMS",
        "exp": "Charge the car at night from the home battery (experiment)",
        "ask_title": "EV-Control Pro: connect to the EMS?",
        "ask": "EV-Control Pro sees another SatScan app in Home Assistant. Should EV-Control Pro connect to the EMS "
               "and share its data? Then turn on the switch \"Connect to EMS\" in EV-Control Pro.",
    },
}

# key -> definition of one shared value (names follow the Bouwspec; cadence see README of ems)
SHARED: dict[str, dict[str, Any]] = {
    "laadt": {
        "ems": "ems.ev.laadt",
        "unit": "geen",
        "cad": 300,
        "cad_txt": "elke 5 minuten, en direct bij een wijziging",
        "name": "EV-Control Pro EMS laadt",
        "about": "Laadt de auto nu? Volgens wat EV-Control Pro zelf aanstuurt: gepauzeerd telt als nee.",
        "extra": ["laadvermogen", "auto"],
    },
    "laadbehoefte": {
        "ems": "ems.ev.laadbehoefte",
        "unit": "kWh",
        "cad": 900,
        "cad_txt": "elk kwartier, en direct bij een nieuw plan",
        "name": "EV-Control Pro EMS laadbehoefte",
        "about": "Hoeveel kWh er nog in de auto moet om het laaddoel te halen; 0 = geen behoefte.",
        "extra": ["deadline", "doel_soc", "huidige_soc", "max_laadvermogen", "auto"],
    },
    "waarde_laden_nu": {
        "ems": "ems.ev.waarde_laden_nu",
        "unit": "ct/kWh",
        "cad": 900,
        "cad_txt": "elk kwartier, en direct bij nieuwe prijzen of een nieuw plan",
        "name": "EV-Control Pro EMS waarde laden nu",
        "about": "Wat het kost als EV-Control Pro dit kwartier niet laadt: de prijs van het goedkoopste "
                 "andere kwartier voor de deadline dat EV-Control Pro dan moet gebruiken; dat kan een verwachte prijs "
                 "zijn (prijs_is_verwachting = ja). 0 = geen behoefte of EV-Control Pro wil nu niet laden. "
                 "zon_beschikbaar = ja als de lader nu op zon laadt.",
        "extra": ["prijs_nu", "alternatief_moment", "zon_beschikbaar", "deadline_in_gevaar", "auto", "prijsbasis",
                  "prijs_is_verwachting"],
    },
    # C-01 coordinator 23-11-2026. State = kWh HESC plans to charge from the grid in the coming 24 hours
    # (Suitebrief; fix 23-11-2026, was the number of quarters, now in the attribute aantal_kwartieren).
    "plan": {
        "ems": "ems.ev.plan",
        "unit": "kWh",
        "cad": 900,
        "cad_txt": "elk kwartier, en direct bij een nieuw plan of nieuwe prijzen",
        "name": "EV-Control Pro EMS laadplan",
        "about": "Het laadplan van de auto per kwartier voor de komende 24 uur, of zo ver als er prijzen "
                 "(bekend of verwacht) zijn. De waarde is het aantal kWh dat EV-Control Pro in die periode van het net laadt; "
                 "het aantal laadkwartieren staat in aantal_kwartieren. "
                 "EV-Control Pro plant alleen netladen per kwartier; laden op zon is geen kwartierplan, daarvan staat "
                 "alleen het totaal in zon_kwh. Prijzen all-in in ct/kWh.",
        "extra": ["kwartieren", "totaal_kwh", "aantal_kwartieren", "zon_kwh", "deadline", "tot", "buiten_horizon", "auto", "prijsbasis"],
    },
    # experiment "Auto 's nachts uit de thuisbatterij", next to "plan" (which stays as it is).
    "laadplan": {
        "ems": "ems.ev.laadplan",
        "unit": "kWh",
        "cad": 900,
        "cad_txt": "elke 30 seconden gecontroleerd, weggeschreven bij een wijziging en minstens elk kwartier",
        "name": "EV-Control Pro EMS laadplan met bron",
        "about": "Het laadplan van de auto (de kwartieren van ems.ev.plan) met per deel de bron: net of thuisbatterij. De waarde is het totaal "
                 "aantal kWh van het plan. Thuisbatterij komt alleen voor als de schakelaar 'Auto 's nachts uit de thuisbatterij laden' aan staat "
                 "en Batterijplan Pro een bruikbare vrijgave deelt (ems.batterij.vrij_voor_auto: actueel, gezond, hoogstens 30 minuten oud); "
                 "anders is elk deel net, zoals in ems.ev.plan. De bron is een label: Batterijplan Pro stuurt de batterij. "
                 "Zon staat er nog niet in.",
        "extra": ["kwartieren", "totaal_kwh", "kwh_thuisbatterij", "kwh_net", "experiment", "vrijgave_gebruikt", "reden_niet", "vrijgave", "auto"],
    },
    # C-02 coordinator 23-11-2026; C-07: every shared price in ct/kWh, amounts in euro.
    "laadprijs_dag": {
        "ems": "ems.ev.laadprijs_dag",
        "unit": "ct/kWh",
        "cad": 300,
        "cad_txt": "elke 5 minuten (zo vaak werkt EV-Control Pro de laadkosten bij), en direct bij een wijziging",
        "name": "EV-Control Pro EMS laadprijs dag",
        "about": "Gemiddelde prijs per kWh die vandaag in de auto is geladen, all-in in ct/kWh (bedragen in euro). "
                 "Zon-kWh tellen mee als 0 euro (er is niets voor betaald; gemiste terugleververgoeding telt "
                 "niet mee), dus de prijs = netkosten all-in / (zon-kWh + net-kWh). Net-kWh zonder bekende "
                 "prijs tellen niet mee. 0 = vandaag nog niet geladen (zie kwh_vandaag). Per dag staat in "
                 "dagen de prijsbasis: 'contract' = door EV-Control Pro zelf met het energiecontract geteld, "
                 "'contract, omgerekend' = oudere dag zonder die telling, achteraf omgerekend uit de "
                 "dagtotalen met het huidige energiecontract.",
        "extra": ["kwh_vandaag", "kwh_zon_vandaag", "kwh_net_vandaag", "kosten_vandaag", "dagen", "auto", "prijsbasis"],
    },
    # C-03 coordinator 23-11-2026. State = start of the last quarter with a known price: it changes only when
    # new day-ahead prices arrive and tells at once how far the sure prices reach; the counts are attributes.
    "prijs_verwachting": {
        "ems": "ems.prijs.verwachting",
        "domain": "prijs",
        "unit": "tijdstip",
        "cad": 900,
        "cad_txt": "elk kwartier, en direct bij nieuwe prijzen of een nieuwe verwachting",
        "name": "EV-Control Pro EMS prijsverwachting",
        "about": "Stroomprijs per kwartier vanaf nu, all-in in ct/kWh: eerst de bekende prijzen, daarna de "
                 "verwachting van EV-Control Pro. Per kwartier staat soort = bekend of verwachting. De waarde is het "
                 "begin van het laatste kwartier met een bekende prijs.",
        "extra": ["kwartieren", "bekend_tot", "verwachting_tot", "aantal_bekend", "aantal_verwachting", "prijsbasis"],
    },
}

# Koppelstandaard 4a: every shared price is what the user really pays, in ct/kWh,
# worked out with HESC's own contract settings (contract_store / contract_config).
PRICE_BASIS = "all-in (incl. energiebelasting, opslag, btw)"


def _lang(hass: HomeAssistant) -> str:
    lang = str(getattr(hass.config, "language", "en") or "en")[:2]
    return lang if lang in TEXT else "en"


def _iso(t: datetime | None) -> str:
    return dt_util.as_local(t).isoformat() if t else "onbekend"


def _num(value: Any) -> float | None:
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    return None if f != f else f


def _good(hass: HomeAssistant, eid: str | None):
    """The state of an entity, or None when it is missing or not usable."""
    if not eid:
        return None
    s = hass.states.get(eid)
    if s is None or str(s.state).lower() in BAD:
        return None
    return s


def _plan(hass: HomeAssistant, car: str):
    s = hass.states.get(hesc_ids.real(hass, f"sensor.hesc_v4_{car}_charge_plan"))
    if s is None:
        return None, None
    raw = s.attributes.get("plan")
    try:
        p = json.loads(raw) if isinstance(raw, str) else raw
    except ValueError:
        p = None
    return (p if isinstance(p, dict) else None), s


def _ts(value: Any) -> float | None:
    t = dt_util.parse_datetime(str(value)) if value else None
    return t.timestamp() if t else None


# ---------------------------------------------------------------- calculations


def _q(t: float) -> float:
    return t - (t % QUARTER)


def _price_quarters(hass: HomeAssistant, to_ct):
    """{quarter start (s): (all-in ct/kWh, expected)} from HESC's prices and, after the last known price,
    HESC's price forecast (same rule as the planner, plan.py). Returns (quarters, known_end, sources, used)."""
    out: dict[float, tuple[float, bool]] = {}
    sources, used = [], []
    known_end = None
    for eid, attrs, expected, need in (("sensor.hesc_v4_prices", ("raw_today", "raw_tomorrow"), False, True),
                                       ("sensor.hesc_v4_price_forecast", ("forecast",), True, False)):
        eid = hesc_ids.real(hass, eid)
        st = hass.states.get(eid)
        if st is None:
            continue
        sources.append({"id": eid, "soort": "afgeleid", "verplicht": need})
        rows = [r for a in attrs for r in list(st.attributes.get(a) or []) if isinstance(r, dict)]
        if rows:
            used.append(st)
        last = None
        for r in rows:
            a, b, v = _ts(r.get("start")), _ts(r.get("end")), _num(r.get("value"))
            if a is None or b is None or v is None:
                continue
            if expected and known_end is not None and a < known_end:
                continue  # a known price wins
            t = _q(a)
            while t < b:  # hourly rows count for each of their quarters
                if t not in out:
                    out[t] = (to_ct(v, t), expected)
                t += QUARTER
            last = b if last is None else max(last, b)
        if not expected:
            known_end = last
    return out, known_end, sources, used


def _calc_plan(hass: HomeAssistant, car: str = "ev1") -> dict[str, Any]:
    p, s = _plan(hass, car)
    sources = [{"id": s.entity_id, "soort": "afgeleid", "verplicht": True}] if s is not None else []
    if p is None:
        return {"ok": False, "missing": f"laadplan van EV-Control Pro (sensor.hesc_v4_{car}_charge_plan)",
                "sources": sources, "used": []}
    used = [s]
    to_ct, missing, _, _ = _all_in(hass)
    if to_ct is None:
        return {"ok": False, "missing": missing, "sources": sources, "used": used}
    prices, _known_end, psrc, pused = _price_quarters(hass, to_ct)
    sources += psrc
    if not prices:
        return {"ok": False, "missing": "prijzen van EV-Control Pro (sensor.hesc_v4_prices)", "sources": sources, "used": used}
    used += pused
    active = p.get("active") is True
    planned = sorted({_q(t) for t in (_ts(x) for x in (p.get("planned") or [])) if t is not None}) if active else []
    expected = {_q(t) for t in (_ts(x) for x in (p.get("planned_forecast") or [])) if t is not None}
    kw = max(_num(p.get("kw")) or 0.0, 0.0)
    grid = max(_num(p.get("grid_kwh")) or 0.0, 0.0)
    kwh_of: dict[float, float] = {}
    left = grid
    for t in planned:  # full quarters at the plan's power; the last one gets what is left (plan.py fit_kwh)
        k = min(kw * 0.25, max(left, 0.0))
        kwh_of[t] = k
        left -= k
    q0 = _q(time.time())
    end = min(q0 + 24 * 3600, max(prices) + QUARTER)
    rows, n, total = [], 0, 0.0
    t = q0
    while t < end:
        pr = prices.get(t)
        on = t in kwh_of
        k = kwh_of.get(t, 0.0)
        rows.append({"tijd": _iso(dt_util.utc_from_timestamp(t)), "laadt": on, "kw": round(kw, 2) if on else 0.0,
                     "kwh": round(k, 3), "bron": "net" if on else "geen",
                     "prijs": round(pr[0], 2) if pr else None,
                     "verwachting": bool((pr and pr[1]) or t in expected)})
        if on:
            n += 1
            total += k
        t += QUARTER
    extra = {"kwartieren": rows, "totaal_kwh": round(total, 2), "aantal_kwartieren": n,
             "zon_kwh": _num(p.get("solar_kwh")) if active and _num(p.get("solar_kwh")) is not None else 0.0,
             "deadline": p.get("deadline") or "geen", "tot": _iso(dt_util.utc_from_timestamp(end)),
             "buiten_horizon": sum(1 for x in planned if x >= end or x < q0), "auto": car.upper(),
             "prijsbasis": PRICE_BASIS}
    return {"ok": True, "state": round(total, 2), "sources": sources, "used": used, "extra": extra}


def _calc_laadplan(hass: HomeAssistant, car: str = "ev1") -> dict[str, Any]:
    """ems.ev.laadplan: the quarters of the charge plan (as ems.ev.plan), each part with its source. The plan itself is not changed."""
    base = _calc_plan(hass, car)
    if not base.get("ok"):
        return base
    rows = [{"t": t, "kwh": r["kwh"]} for r in base["extra"]["kwartieren"] if r.get("laadt") for t in [_ts(r.get("tijd"))] if t is not None]
    aan = ab.experiment_aan(hass)
    vrij = ab.lees(hass)  # read only (this runs only with the EMS connection on); with the experiment off it is only shown ('kijken')
    plan = ab.laadplan(rows, vrij, aan)
    kwh_bat = sum(p["kw"] for p in plan if p["bron"] == "thuisbatterij") / 4
    kwh_net = sum(p["kw"] for p in plan if p["bron"] == "net") / 4
    sources, used = list(base["sources"]), list(base["used"])
    if vrij.get("aanwezig"):
        sources.append({"id": vrij["sensor"], "soort": "canoniek", "verplicht": False})
        ps = hass.states.get(vrij["sensor"])
        if ps is not None:
            used.append(ps)
    vg = None
    if vrij.get("aanwezig"):
        vg = {k: vrij.get(k) for k in ("kwh", "stand", "vermogen_w", "van", "tot", "reden", "prijs_grens", "bijgewerkt", "kwaliteit", "gezondheid", "leeftijd_s")}
        vg["per_kwartier"] = [{k: q[k] for k in ("from", "till", "kwh", "w")} for q in vrij["per_kwartier"]]
    extra = {"kwartieren": plan, "totaal_kwh": round(kwh_bat + kwh_net, 2), "kwh_thuisbatterij": round(kwh_bat, 2), "kwh_net": round(kwh_net, 2),
             "experiment": "aan" if aan else "uit", "vrijgave_gebruikt": bool(vrij.get("bruikbaar") and aan),
             "reden_niet": (vrij.get("reden_niet") or ("" if aan else "experiment_uit")), "vrijgave": vg, "auto": car.upper()}
    return {"ok": True, "state": round(kwh_bat + kwh_net, 2), "sources": sources, "used": used, "extra": extra}


def _day_price(row: list[Any], to_ct) -> dict[str, Any] | None:
    """One day of HESC's charging costs [date, sun_kwh, grid_kwh, grid_cost_raw, grid_kwh_without_price,
    (grid_cost_allin)] -> {datum, kwh, kwh_zon, kwh_net, ct_per_kwh, kosten_eur, prijsbasis}."""
    if not isinstance(row, list) or len(row) < 5:
        return None
    sun, grid, raw, nop = (max(_num(x) or 0.0, 0.0) for x in row[1:5])
    priced = max(grid - nop, 0.0)
    if len(row) > 5 and _num(row[5]) is not None:
        cost, basis = _num(row[5]), "contract"
    else:  # before 21-11-2026: only the raw cost; all-in is linear in the raw price, so use the day's average
        noon = dt_util.parse_datetime(f"{row[0]}T12:00:00")
        t = dt_util.as_local(noon).timestamp() if noon else time.time()
        cost = to_ct(raw / priced, t) / 100.0 * priced if priced > 0 else 0.0
        basis = "contract, omgerekend"
    paid = sun + priced
    return {"datum": str(row[0]), "kwh": round(sun + grid, 3), "kwh_zon": round(sun, 3), "kwh_net": round(grid, 3),
            "ct_per_kwh": round(cost / paid * 100, 2) if paid > 0 else None, "kosten_eur": round(cost, 3),
            "prijsbasis": basis}


def _calc_laadprijs_dag(hass: HomeAssistant, car: str = "ev1") -> dict[str, Any]:
    eid = hesc_ids.real(hass, f"sensor.hesc_v4_{car}_charging_costs")
    s = hass.states.get(eid)
    sources = [{"id": eid, "soort": "afgeleid", "verplicht": True}] if s is not None else []
    if s is None or not isinstance(s.attributes.get("days"), list):
        return {"ok": False, "missing": f"laadkosten van EV-Control Pro ({eid})", "sources": sources, "used": []}
    to_ct, missing, _, _ = _all_in(hass)
    if to_ct is None:
        return {"ok": False, "missing": missing, "sources": sources, "used": [s]}
    today_key = dt_util.as_local(dt_util.utcnow()).date().isoformat()
    rows = {str(r[0]): r for r in s.attributes.get("days") if isinstance(r, list) and r}
    t_row = s.attributes.get("today")
    if isinstance(t_row, list) and t_row:
        rows[str(t_row[0])] = t_row  # the most recent figures of today
    days = [d for d in (_day_price(rows[k], to_ct) for k in sorted(rows, reverse=True)[:30]) if d is not None]
    today = next((d for d in days if d["datum"] == today_key), None)
    extra = {"kwh_vandaag": today["kwh"] if today else 0.0, "kwh_zon_vandaag": today["kwh_zon"] if today else 0.0,
             "kwh_net_vandaag": today["kwh_net"] if today else 0.0,
             "kosten_vandaag": today["kosten_eur"] if today else 0.0, "dagen": days, "auto": car.upper(),
             "prijsbasis": PRICE_BASIS}
    value = today["ct_per_kwh"] if today and today["ct_per_kwh"] is not None else 0.0
    return {"ok": True, "state": value, "sources": sources, "used": [s], "extra": extra}


def _calc_verwachting(hass: HomeAssistant) -> dict[str, Any]:
    to_ct, missing, _, _ = _all_in(hass)
    if to_ct is None:
        st = hass.states.get(hesc_ids.real(hass, "sensor.hesc_v4_prices"))
        src = [{"id": st.entity_id, "soort": "afgeleid", "verplicht": True}] if st is not None else []
        return {"ok": False, "missing": missing, "sources": src, "used": []}
    prices, known_end, sources, used = _price_quarters(hass, to_ct)
    if known_end is None:
        return {"ok": False, "missing": "prijzen van EV-Control Pro (sensor.hesc_v4_prices)", "sources": sources, "used": used}
    q0 = _q(time.time())
    rows = [{"tijd": _iso(dt_util.utc_from_timestamp(t)), "prijs": round(v, 2),
             "soort": "verwachting" if exp else "bekend"} for t, (v, exp) in sorted(prices.items()) if t >= q0]
    known = [t for t, (_, exp) in prices.items() if not exp]
    fc = [t for t, (_, exp) in prices.items() if exp]
    extra = {"kwartieren": rows, "bekend_tot": _iso(dt_util.utc_from_timestamp(known_end)),
             "verwachting_tot": _iso(dt_util.utc_from_timestamp(max(fc) + QUARTER)) if fc else "geen",
             "aantal_bekend": sum(1 for r in rows if r["soort"] == "bekend"),
             "aantal_verwachting": sum(1 for r in rows if r["soort"] == "verwachting"), "prijsbasis": PRICE_BASIS}
    return {"ok": True, "state": _iso(dt_util.utc_from_timestamp(max(known))), "sources": sources, "used": used,
            "extra": extra}


def _calc_laadt(hass: HomeAssistant) -> dict[str, Any]:
    setup = hass.states.get(hesc_ids.real(hass, "sensor.hesc_v4_setup"))
    start_stop = (setup.attributes.get("hesc_charger_start_stop_entity") if setup else None) or None
    sw = _good(hass, start_stop)
    paused = sw is not None and sw.state == "off"
    used, sources, found, best = [], [], False, None
    for car in CARS:
        eid = hesc_ids.real(hass, f"sensor.hesc_v4_{car}_ev_charging_power")
        if hass.states.get(eid) is None:
            continue
        sources.append({"id": eid, "soort": "afgeleid", "verplicht": True})
        s = _good(hass, eid)
        if s is None:
            continue
        found = True
        used.append(s)
        w = _num(s.state) or 0.0
        thr = None
        for tid in (hesc_ids.real(hass, "number.hesc_v4_charger1_ev_charging_threshold"), "input_number.hesc_ev_active_w"):
            t = _good(hass, tid)
            if t is not None:
                thr = _num(t.state)
                break
        thr = 400.0 if thr is None else thr
        on = (w > thr) and not paused
        if best is None or (on and not best[0]) or (on == best[0] and w > best[1]):
            best = (on, w, car)
    if start_stop and hass.states.get(start_stop) is not None:
        sources.append({"id": start_stop, "soort": "hardware", "verplicht": False})
        if sw is not None:
            used.append(sw)
    if not found:
        return {"ok": False, "missing": "laadvermogen van EV-Control Pro (sensor.hesc_v4_ev1_ev_charging_power)",
                "sources": sources, "used": used}
    on, w, car = best
    return {"ok": True, "state": "ja" if on else "nee", "sources": sources, "used": used,
            "extra": {"laadvermogen": round(0.0 if paused else w), "auto": car.upper() if on else "onbekend"}}


def _cars_with_plan(hass: HomeAssistant):
    out = []
    for car in CARS:
        p, s = _plan(hass, car)
        if s is not None:
            out.append((car, p, s))
    return out


def _need(p: dict[str, Any] | None) -> float:
    if not p or p.get("active") is not True:
        return 0.0
    return max(0.0, _num(p.get("need_kwh")) or 0.0)


def _first_car(plans):
    """The car whose plan needs charging first (earliest deadline)."""
    needy = [(car, p, s) for car, p, s in plans if _need(p) > 0]
    if not needy:
        return None
    return min(needy, key=lambda x: _ts(x[1].get("deadline")) or float("inf"))


def _calc_laadbehoefte(hass: HomeAssistant) -> dict[str, Any]:
    plans = _cars_with_plan(hass)
    sources = [{"id": s.entity_id, "soort": "afgeleid", "verplicht": True} for _, _, s in plans]
    if not plans or all(p is None for _, p, _ in plans):
        return {"ok": False, "missing": "laadplan van EV-Control Pro (sensor.hesc_v4_ev1_charge_plan)",
                "sources": sources, "used": []}
    used = [s for _, p, s in plans if p is not None]
    total = round(sum(_need(p) for _, p, _ in plans), 2)
    first = _first_car(plans)
    if first is None:
        extra = {"deadline": "geen", "doel_soc": "geen", "huidige_soc": "geen",
                 "max_laadvermogen": 0, "auto": "onbekend"}
    else:
        car, p, _ = first
        extra = {
            "deadline": p.get("deadline") or "geen",
            "doel_soc": _num(p.get("goal")) if _num(p.get("goal")) is not None else "geen",
            "huidige_soc": _num(p.get("soc")) if _num(p.get("soc")) is not None else "geen",
            "max_laadvermogen": round((_num(p.get("kw")) or 0.0) * 1000),
            "auto": car.upper(),
        }
    return {"ok": True, "state": total, "sources": sources, "used": used, "extra": extra}


def _sun_now(hass: HomeAssistant, car: str):
    """C-08: does the car charge on the sun right now? HESC's own signal: the charger is in solar mode.
    Returns (ja/nee, source, used state or None)."""
    eid = hesc_ids.real(hass, f"binary_sensor.hesc_v4_{car}_charger_in_solar_mode")
    st = hass.states.get(eid)
    if st is None:
        return "nee", None, None
    src = {"id": eid, "soort": "afgeleid", "verplicht": False}
    return ("ja" if st.state == "on" else "nee"), src, (st if _good(hass, eid) is not None else None)


def _calc_waarde(hass: HomeAssistant) -> dict[str, Any]:
    # C-08 coordinator 23-11-2026: a quarter the plan picked at an EXPECTED price is grid charging (plan.py:
    # planned_forecast is a part of planned), not sun; it was counted as sun before. Sun = the charger is in
    # solar mode. Expected prices (HESC's forecast after the last known price) are now candidates for the
    # alternative moment too, like in the planner, marked with prijs_is_verwachting.
    plans = _cars_with_plan(hass)
    sources = [{"id": s.entity_id, "soort": "afgeleid", "verplicht": True} for _, _, s in plans]
    if not plans or all(p is None for _, p, _ in plans):
        st = hass.states.get(hesc_ids.real(hass, "sensor.hesc_v4_prices"))
        if st is not None:
            sources.append({"id": st.entity_id, "soort": "afgeleid", "verplicht": True})
        return {"ok": False, "missing": "laadplan van EV-Control Pro (sensor.hesc_v4_ev1_charge_plan)",
                "sources": sources, "used": []}
    used = [s for _, p, s in plans if p is not None]
    to_ct, missing, price_sources, price_used = _all_in(hass)
    sources += price_sources
    if to_ct is None:
        st = hass.states.get(hesc_ids.real(hass, "sensor.hesc_v4_prices"))
        if st is not None:
            sources.append({"id": st.entity_id, "soort": "afgeleid", "verplicht": True})
        return {"ok": False, "missing": missing, "sources": sources, "used": used}
    used += price_used
    prices, known_end, psrc, pused = _price_quarters(hass, to_ct)
    sources += psrc
    used += pused
    first = _first_car(plans)
    car = first[0] if first is not None else plans[0][0]
    sun_now, sun_src, sun_used = _sun_now(hass, car)
    if sun_src is not None:
        sources.append(sun_src)
    if sun_used is not None:
        used.append(sun_used)
    q0 = _q(time.time())
    cur = prices.get(q0)
    prijs_nu = round(cur[0], 2) if cur is not None else "onbekend"
    if first is None:
        extra = {"prijs_nu": prijs_nu, "alternatief_moment": "geen", "zon_beschikbaar": sun_now,
                 "deadline_in_gevaar": "nee", "auto": "onbekend", "prijsbasis": PRICE_BASIS,
                 "prijs_is_verwachting": "nee"}
        return {"ok": True, "state": 0.0, "sources": sources, "used": used, "extra": extra}
    if known_end is None:
        return {"ok": False, "missing": "prijzen van EV-Control Pro (sensor.hesc_v4_prices)", "sources": sources, "used": used}
    car, p, _ = first
    grid = {_q(t) for t in (_ts(x) for x in (p.get("planned") or [])) if t is not None}  # all net, known or expected
    short = p.get("short_of_time") is True
    dl = _ts(p.get("deadline")) or float("inf")
    extra = {"prijs_nu": prijs_nu, "zon_beschikbaar": sun_now, "auto": car.upper(), "prijsbasis": PRICE_BASIS}
    if q0 not in grid:
        extra.update({"alternatief_moment": "geen", "deadline_in_gevaar": "ja" if short else "nee",
                      "prijs_is_verwachting": "nee"})
        return {"ok": True, "state": 0.0, "sources": sources, "used": used, "extra": extra}
    alts = [(v, t, exp) for t, (v, exp) in prices.items() if t > q0 and t + QUARTER <= dl and t not in grid]
    if alts:
        v, t, exp = min(alts)
        extra.update({"alternatief_moment": _iso(dt_util.utc_from_timestamp(t)),
                      "deadline_in_gevaar": "ja" if short else "nee", "prijs_is_verwachting": "ja" if exp else "nee"})
        value = v
    else:
        extra.update({"alternatief_moment": "geen", "deadline_in_gevaar": "ja",
                      "prijs_is_verwachting": "ja" if (cur is not None and cur[1]) else "nee"})
        value = cur[0] if cur is not None else 0.0
    return {"ok": True, "state": round(value, 2), "sources": sources, "used": used, "extra": extra}


def _all_in(hass: HomeAssistant):
    """(fn(price_eur, quarter_start) -> all-in ct/kWh, None, sources, used) or (None, missing, sources, used).

    Uses HESC's own contract settings and the contract rules copied 1-to-1 from Batterijplan Pro
    (contract_config / contract package), so the price is what the user really pays (Koppelstandaard 4a).
    """
    from .contract_store import _first
    s = _first(hass)
    if s is None or not s.loaded:
        return None, "contractinstellingen van EV-Control Pro nog niet geladen", [], []
    model = s.model()
    return (lambda v, t: cc.buy_ct(model, int(t), v)), None, [], []


CALC = {"laadt": _calc_laadt, "laadbehoefte": _calc_laadbehoefte, "waarde_laden_nu": _calc_waarde,
        "plan": _calc_plan, "laadplan": _calc_laadplan, "laadprijs_dag": _calc_laadprijs_dag, "prijs_verwachting": _calc_verwachting}


# ---------------------------------------------------------------- manager


class EmsManager:
    """Per config entry: switch state, the six shared sensors and the 30 s timer."""

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self.hass = hass
        self.entry = entry
        self.entry_id = entry.entry_id
        self.enabled: bool | None = None
        self.add_sensors = None
        self.values: dict[str, EmsValueSensor] = {}
        self.healths: dict[str, EmsHealthSensor] = {}
        self._unsub = None
        self._asked = False
        self.switch: SwitchEntity | None = None
        self._shown: dict[str, Any] | None = None
        self._unsub_ask = async_track_time_interval(hass, self._ask_tick, ASK_EVERY)
        entry.async_on_unload(self.stop)

    def uid(self, key: str, health: bool = False) -> str:
        return f"{self.entry_id}_ems_{key}{'_health' if health else ''}"

    @callback
    def stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        if self._unsub_ask:
            self._unsub_ask()
            self._unsub_ask = None

    def line_info(self) -> dict[str, Any]:
        """For the line "EMS connection" on the dashboard: the other SatScan apps that are set up, and whether HESC takes
        the energy contract of Batterijplan Pro now ("gelezen"), could but does not ("niet"), or there is nothing to take ("")."""
        found = [d for d in OTHER_APPS if self.hass.config_entries.async_entries(d)]
        contract = ""
        if self.enabled and "batterijplan_pro" in found:
            from .contract_store import pro_source_present
            contract = "gelezen" if pro_source_present(self.hass, True) else "niet"
        return {"apps": [OTHER_APPS[d] for d in found], "contract": contract}

    @callback
    def refresh_line(self) -> None:
        """Write the switch again when what the line shows has changed."""
        switch = getattr(self, "switch", None)
        if switch is not None and switch.hass is not None and self.line_info() != self._shown:
            switch.async_write_ha_state()

    @callback
    def set_enabled(self, on: bool) -> None:
        self.enabled = on
        if on:
            persistent_notification.async_dismiss(self.hass, NOTIFY_ID)
            self._add_entities()
            if self._unsub is None:
                self._unsub = async_track_time_interval(self.hass, self._tick, TICK)
            self.hass.async_create_task(self._first_tick())
        else:
            if self._unsub:
                self._unsub()
                self._unsub = None
            reg = er.async_get(self.hass)
            for key in SHARED:
                for health in (False, True):
                    eid = reg.async_get_entity_id("sensor", DOMAIN, self.uid(key, health))
                    if eid:
                        reg.async_remove(eid)
            self.values.clear()
            self.healths.clear()

    @callback
    def _add_entities(self) -> None:
        if self.add_sensors is None or self.values:
            return
        new: list[SensorEntity] = []
        for key in SHARED:
            v = EmsValueSensor(self, key)
            h = EmsHealthSensor(self, key)
            self.values[key], self.healths[key] = v, h
            new += [v, h]
        self.add_sensors(new)

    async def _first_tick(self) -> None:
        self._tick(dt_util.utcnow())

    @callback
    def _tick(self, _now=None) -> None:
        if not self.enabled:
            return
        self.refresh_line()
        from .contract_store import _first
        cs = _first(self.hass)
        if cs is not None and not cs.loaded:
            self.hass.async_create_task(cs.async_load())
        for key, fn in CALC.items():
            v, h = self.values.get(key), self.healths.get(key)
            if v is None or h is None or v.hass is None:
                continue
            start = time.monotonic()
            try:
                res = fn(self.hass)
            except Exception as err:  # noqa: BLE001 - a fault in this calculation must never stop HESC
                v.publish_fault()
                h.publish("gefaald", time.monotonic() - start, f"fout in de berekening: {err}", success=False)
                continue
            if res.get("ok"):
                v.publish_ok(res)
                h.publish("gezond", time.monotonic() - start, "geen", success=True)
            else:
                v.publish_blocked(res)
                h.publish("geblokkeerd", time.monotonic() - start, f"bron ontbreekt: {res.get('missing')}",
                          success=False)

    @callback
    def _ask_tick(self, _now=None) -> None:
        """Plug and play: another SatScan app shares data -> ask once whether HESC should connect."""
        self.refresh_line()
        if self.enabled is not False or self._asked:
            return
        for s in self.hass.states.async_all("sensor"):
            if s.attributes.get("ems_naam") and s.attributes.get("eigenaar") in OTHER_APPS:
                t = TEXT[_lang(self.hass)]
                persistent_notification.async_create(self.hass, t["ask"], t["ask_title"], NOTIFY_ID)
                self._asked = True  # once per Home Assistant start, so it never nags
                return


def get_manager(hass: HomeAssistant, entry) -> EmsManager:
    store = hass.data.setdefault(f"{DOMAIN}_ems", {})
    if entry.entry_id not in store:
        store[entry.entry_id] = EmsManager(hass, entry)
        def _drop() -> None:  # returns nothing: HA would try to run a returned value as a task (unload failed 21-11)
            store.pop(entry.entry_id, None)
        entry.async_on_unload(_drop)
    return store[entry.entry_id]


@callback
def register_sensor_platform(hass: HomeAssistant, entry, async_add_entities) -> None:
    m = get_manager(hass, entry)
    m.add_sensors = async_add_entities
    if m.enabled:
        m._add_entities()
        hass.async_create_task(m._first_tick())


# ---------------------------------------------------------------- entities


class EmsSwitch(SwitchEntity, RestoreEntity):
    """Connect to EMS: off by default (Koppelstandaard 1.2)."""

    _attr_should_poll = False
    _attr_icon = "mdi:lan-connect"

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._m = get_manager(hass, entry)
        self._attr_unique_id = f"{entry.entry_id}_ems_connect"
        self._attr_name = "EV-Control Pro " + TEXT[_lang(hass)]["switch"]
        self._attr_device_info = device_info(entry.entry_id)
        self.entity_id = "switch.hesc_v4_connect_to_ems"
        self._attr_is_on = False

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        self._m._shown = self._m.line_info()
        return self._m._shown

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        self._attr_is_on = bool(last and last.state == "on")
        self._m.set_enabled(self._attr_is_on)
        self._m.switch = self
        self._m._ask_tick()

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._attr_is_on = True
        self._m.set_enabled(True)
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._attr_is_on = False
        self._m.set_enabled(False)
        self.async_write_ha_state()


class ExperimentAutoSwitch(SwitchEntity, RestoreEntity):
    """Experiment "Auto 's nachts uit de thuisbatterij laden": OFF by default. Off = HESC only looks (the window shows
    what Batterijplan Pro releases) and ems.ev.laadplan says net everywhere; on = the parts of the plan that fit in Pro's release get the source thuisbatterij.
    It changes no charging: only the label in ems.ev.laadplan. It needs the EMS connection (the value of Pro is read there)."""

    _attr_should_poll = False
    _attr_icon = "mdi:flask-outline"

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_experiment_auto_thuisbatterij"
        self._attr_name = "EV-Control Pro " + TEXT[_lang(hass)]["exp"]
        self._attr_device_info = device_info(entry.entry_id)
        self.entity_id = ab.EXPERIMENT_SWITCH
        self._attr_is_on = False

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        self._attr_is_on = bool(last and last.state == "on")

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._attr_is_on = True
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._attr_is_on = False
        self.async_write_ha_state()


class _EmsBase(RestoreEntity, SensorEntity):
    _attr_should_poll = False
    _attr_has_entity_name = False
    # 23-11-2026: the per-quarter / per-day lists are read live; kept out of the recorder (16 KB limit)
    _unrecorded_attributes = frozenset({"kwartieren", "dagen", "vrijgave"})

    def __init__(self, m: EmsManager, key: str, health: bool) -> None:
        self._m = m
        self._key = key
        self._d = SHARED[key]
        self._attr_unique_id = m.uid(key, health)
        self._attr_device_info = device_info(m.entry_id)
        self.entity_id = f"sensor.hesc_ems_{key}{'_health' if health else ''}"
        self._last_write = 0.0
        self._attrs: dict[str, Any] = {}

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return self._attrs

    def _write(self, changed: bool) -> None:
        now = time.monotonic()
        if changed or now - self._last_write >= self._d["cad"]:
            self._last_write = now
            self.async_write_ha_state()


class EmsValueSensor(_EmsBase):
    """The shared value itself: no unit, device_class or state_class (contract 21)."""

    def __init__(self, m: EmsManager, key: str) -> None:
        super().__init__(m, key, False)
        self._attr_name = self._d["name"]
        self._attr_icon = "mdi:share-variant"
        self._value: Any = None

    @property
    def available(self) -> bool:
        return self._value is not None  # never a valid value yet -> unavailable (contract 17)

    @property
    def native_value(self) -> Any:
        return self._value

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None and str(last.state).lower() not in BAD:
            self._value = _num(last.state) if self._d["unit"] not in ("geen", "tijdstip") else last.state
            self._attrs = dict(last.attributes)
            self._attrs.pop("friendly_name", None)
            self._attrs.pop("icon", None)
            self._attrs["gebeurtenis"] = "herstel"

    def _base(self, kwaliteit: str, gebeurtenis: str, res: dict[str, Any] | None, bron_tot: str) -> dict[str, Any]:
        extras = ["ems_naam", "eenheid", *self._d["extra"]]
        attrs = {
            "laatst_berekend": _iso(dt_util.utcnow()),
            "bron_tot": bron_tot,
            "berekening_id": self._attr_unique_id,
            "berekening_versie": CALC_VERSION,
            "contract_versie": CONTRACT,
            "kwaliteit": kwaliteit,
            "gebeurtenis": gebeurtenis,
            "eigenaar": OWNER,
            "cadans_seconden": self._d["cad"],
            "cadans_omschrijving": self._d["cad_txt"],
            "bronnen": (res or {}).get("sources", self._attrs.get("bronnen", [])),
            "uitbreidingen": extras,
            "ems_naam": self._d["ems"],
            "eenheid": self._d["unit"],
        }
        for k in self._d["extra"]:
            attrs[k] = self._attrs.get(k, "onbekend")
        return attrs

    def publish_ok(self, res: dict[str, Any]) -> None:
        used = [s.last_updated for s in res.get("used", []) if s is not None]
        bron_tot = _iso(max(used)) if used else "onbekend"
        attrs = self._base("actueel", "regulier", res, bron_tot)
        attrs.update(res.get("extra", {}))
        changed = (res["state"] != self._value or attrs.get("kwaliteit") != self._attrs.get("kwaliteit")
                   or any(attrs.get(k) != self._attrs.get(k) for k in self._d["extra"]))
        self._value, self._attrs = res["state"], attrs
        self._write(changed)

    def publish_blocked(self, res: dict[str, Any]) -> None:
        used = [s.last_updated for s in res.get("used", []) if s is not None]
        bron_tot = _iso(max(used)) if used else "onbekend"
        changed = self._attrs.get("kwaliteit") != "niet-actueel"
        self._attrs = self._base("niet-actueel", "regulier", res, bron_tot)
        self._write(changed)  # the last value stays (contract 4.3)

    def publish_fault(self) -> None:
        changed = self._attrs.get("kwaliteit") != "niet-actueel"
        self._attrs = self._base("niet-actueel", "regulier", None, "onbekend")
        self._write(changed)


class EmsHealthSensor(_EmsBase):
    """Health of one shared value (contract 10/11)."""

    def __init__(self, m: EmsManager, key: str) -> None:
        super().__init__(m, key, True)
        self._attr_name = self._d["name"] + " health"
        self._attr_icon = "mdi:heart-pulse"
        self._state = "overgeslagen"
        self._restored = False
        self._success = "onbekend"

    @property
    def native_value(self) -> str:
        return self._state

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None:
            self._success = last.attributes.get("laatste_succes", "onbekend")
        self._state = "overgeslagen"
        self._attrs = self._attrs_for("herstel", 0.0, "geen")
        self.async_write_ha_state()

    def _attrs_for(self, gebeurtenis: str, duur: float, fout: str) -> dict[str, Any]:
        return {
            "laatste_uitvoering": _iso(dt_util.utcnow()),
            "laatste_succes": self._success,
            "duur": round(duur, 4),
            "aantal_bijgewerkte_entities": 1,
            "foutmelding": fout,
            "omschrijving": self._d["about"],
            "eigenaar": OWNER,
            "domein": self._d.get("domain", EMS_DOMAIN),
            "levensloop_status": "draft",
            "gebeurtenis": gebeurtenis,
            "contract_versie": CONTRACT,
            "ems_naam": self._d["ems"],
            "uitbreidingen": ["ems_naam"],
        }

    def publish(self, state: str, duur: float, fout: str, success: bool) -> None:
        if success:
            self._success = _iso(dt_util.utcnow())
        changed = state != self._state or fout != self._attrs.get("foutmelding")
        self._state = state
        self._attrs = self._attrs_for("regulier", duur, fout)
        self._write(changed)
