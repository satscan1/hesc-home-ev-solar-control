"""Charging costs: sun / grid into the EV, grid priced per quarter, plus the CSV export.

Line-by-line ports of v2.0.0's Node-RED function nodes "Charging costs (sun / grid)" (every
input round), "Load charging costs" / "Start with empty charging costs" (at start) and "Export
charging costs (CSV)" (button). Day totals per local day: [sun kWh, grid kWh, grid cost (raw),
grid kWh without price]. Proven identical to the original nodes on random runs
(`tests/integration/test_costs_parity.py`).

13-11-2026 (not in v2): charging outside the plan. Grid energy that goes into the car while HESC did not start
grid charging (no plan quarter, no charge now) is kept apart, in `costs["outside"][day] = [kWh, cost (raw),
kWh without price]`, and published as "outside_*" attributes; it is NOT in the day totals above (nothing is
counted twice). The 4-element day totals and everything that reads them stay as they were. It is only counted
when the coordinator passes `outside` (the charger's real power, see `run`); without it the run is v2's.
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

from .inputs import js_parse_float
from .jscompat import UNDEFINED, iso, js_json, js_number_str, js_to_fixed
from . import contract_price as cp  # contract price (21-11-2026)

BAD = ("unknown", "unavailable", "none", "")
DAY = 86400000
COLUMNS = ["date", "sun_kwh", "grid_kwh", "grid_cost_raw", "grid_kwh_without_price", "grid_cost_allin", "sun_value"]
# the value of the sun in the car comes from the energy contract (its feed-in price, per round),
# not from a separate HESC setting. Stored as the 6th value of a day; days from before have none and are valued at the
# contract's feed-in price of now (sun_value_of). Published rows always have all 7 columns (allin None when not known).


def sun_value_of(d: list[float], feed_now: float | None) -> float | None:
    """The value of a day's sun in EUR: counted with the contract (6th value), else its kWh at the feed-in price of now."""
    if len(d) > 5 and isinstance(d[5], (int, float)):
        return d[5]
    return d[0] * feed_now if feed_now is not None else None


def _row(d: list[float], feed_now: float | None) -> list[Any]:
    base = [(d[i] if len(d) > i else 0) for i in range(4)]
    allin = d[4] if len(d) > 4 and isinstance(d[4], (int, float)) else None
    sv = sun_value_of(d, feed_now)
    return [_r(v, 3) for v in base] + [None if allin is None else _r(allin, 3), None if sv is None else _r(sv, 3)]


def old_rule(S: dict[str, Any], raw_cost: float, kwh: float) -> float:
    """HESC's cost rule before the contract (21-11-2026): raw + mark-up, then VAT; all-in = as it is."""
    def n(eid: str) -> float:
        try:
            return float((S.get(eid) or {}).get("state"))
        except (TypeError, ValueError):
            return 0.0
    if (S.get("input_boolean.hesc_costs_all_in") or {}).get("state") == "on":
        return raw_cost
    return (raw_cost + n("input_number.hesc_costs_markup") * kwh) * (1 + n("input_number.hesc_costs_vat") / 100)


def allin_cost(S: dict[str, Any], d: list[float]) -> float:
    """Grid cost of a day or month as paid: counted with the contract (5th value), else the old rule."""
    if len(d) > 4 and isinstance(d[4], (int, float)):
        return d[4]
    return old_rule(S, d[2] if len(d) > 2 else 0, d[1] if len(d) > 1 else 0)


def _s(v: Any) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return js_number_str(v)
    return str(v)


def _truthy(v: Any) -> bool:
    """JavaScript truthiness (objects and arrays are always true)."""
    if v is None or v is False or v is UNDEFINED:
        return False
    if isinstance(v, (int, float)):
        return not (v == 0 or math.isnan(v))
    if isinstance(v, str):
        return v != ""
    return True


def _r(v: Any, d: int) -> float:
    """+Number(v || 0).toFixed(d)"""
    x = v if isinstance(v, (int, float)) and not isinstance(v, bool) and v and not math.isnan(v) else 0
    return float(js_to_fixed(x, d))


def _money(pa: dict[str, Any]) -> tuple[str, str, str, bool]:
    sym = pa.get("symbol") or "€"
    cur = pa.get("currency") or "EUR"
    after = _s(pa.get("symbol_after")) == "true" if pa.get("symbol_after") is not None else False
    dec = "." if pa.get("decimal") == "." else ","
    return sym, cur, dec, after


def load(text: str | None) -> dict[str, Any]:
    """v2 "Load charging costs" (file read) or "Start with empty charging costs" (no file: text None)."""
    if text is None:
        return {"version": 1, "days": {}}
    try:
        c = json.loads(text)
    except ValueError:
        c = None
    if not isinstance(c, dict) or not _truthy(c.get("days")):
        c = {"version": 1, "days": {}}
    return c


@dataclass
class Result:
    save: str | None = None  # charging_costs.json (None = not written)
    publish: dict[str, Any] | None = None  # sensor.hesc_charging_costs {"state", "attributes"}
    costs: dict[str, Any] = field(default_factory=dict)
    context: dict[str, Any] = field(default_factory=dict)
    status: str = ""
    ran: bool = True


OUTSIDE_MIN_SHARE = 0.5  # outside the plan: at least this part of the car's power comes from the grid ...
PAUSED_MIN_W = 1500  # ... and when the charger says "paused" its power is only believed above this (a paused
PAUSED_MIN_SHARE = 0.8  # charger reports its old power for minutes) and when the grid really delivers this part of it


def outside_grid_w(ev_raw: float | None, grid: float | None, ev_min: float, released: bool, paused_status: bool) -> float:
    """Grid power (W) that goes into the car outside the plan right now, else 0.

    ev_raw: the charger's REAL power (the view shows 0 W for a paused charger). released: HESC itself grid-charges
    (plan quarter, charge now) - then it is the plan's. The grid part is min(power, import), as for the normal
    totals; it only counts when the grid delivers at least half of the car's power (a car that charges on sun and
    pulls a little from the grid is solar charging). A charger that says "paused" while it reports power must be
    backed by the meter: at least PAUSED_MIN_W and PAUSED_MIN_SHARE of that power from the grid."""
    if released or ev_raw is None or grid is None or ev_raw < ev_min:
        return 0.0
    g = min(ev_raw, max(grid, 0.0))
    if g < ev_min or g < OUTSIDE_MIN_SHARE * ev_raw:
        return 0.0
    if paused_status and (g < PAUSED_MIN_W or g < PAUSED_MIN_SHARE * ev_raw):
        return 0.0
    return g


def run(S: dict[str, Any], costs: dict[str, Any] | None, context: dict[str, Any], now: int, tz: str,
        outside: dict[str, Any] | None = None) -> Result:
    """One run of "Charging costs (sun / grid)". costs: flow hescCosts (None = not loaded yet);
    tz: the time zone Node-RED runs in (HA's). outside (13-11-2026, optional): {"ev_raw_w": real charger power,
    "released": HESC grid-charges itself, "paused_status": the charger says paused}; None = v2's behaviour."""
    res = Result()
    ctx = dict(context)
    if costs is None:
        res.ran, res.context = False, ctx
        return res

    def st(i: Any) -> Any:
        return S[i].get("state") if i and i in S else UNDEFINED

    def attr(i: Any, a: str) -> Any:
        if i and i in S and S[i].get("attributes") is not None:
            return S[i]["attributes"].get(a, UNDEFINED)
        return UNDEFINED

    def num(v: Any) -> float | None:
        return js_parse_float(v)

    def txt(i: str) -> str:
        v = st(i)
        return "" if (v is UNDEFINED or v is None or v in BAD) else _s(v).strip()

    def low(v: Any) -> str:
        return ("" if (v is None or v is UNDEFINED or v == "" or v is False or v == 0) else _s(v)).lower()

    def pw(i: str) -> float | None:
        v = num(st(i))
        if v is None:
            return None
        u = low(attr(i, "unit_of_measurement"))
        return v * 1000 if u == "kw" else (v * 1e6 if u == "mw" else v)

    zone = ZoneInfo(tz)

    def day_key(t: float) -> str:
        return datetime.fromtimestamp(t / 1000, zone).strftime("%Y-%m-%d")

    pa = (S.get("sensor.hesc_prices") or {}).get("attributes") or {}
    sym, _cur, dec, after = _money(pa)

    def amt(v: float, d: int = 2) -> str:
        s = js_to_fixed(v, d).replace(".", dec, 1)
        return s + " " + sym if after else sym + ("" if dec == "." else " ") + s

    C = json.loads(js_json(costs)) if costs else {"version": 1, "days": {}}
    last = ctx.get("lastTs") or 0
    ctx["lastTs"] = now
    dt = (now - last) / 1000 if last else 0
    if dt <= 0 or dt > 120:
        dt = 0

    ev_id = txt("input_text.hesc_ev_power_sensor")
    grid_id = txt("input_text.hesc_grid_power_sensor")
    ev_min = num(st("input_number.hesc_ev_active_w")) or 400
    ev = max(0, pw(ev_id) or 0)
    grid_raw = pw(grid_id)
    grid = None if grid_raw is None else (-grid_raw if st("input_boolean.hesc_grid_export_positive") == "on" else grid_raw)
    price = num(st("sensor.hesc_prices"))
    k = day_key(now)
    days = C.setdefault("days", {})
    if not _truthy(days.get(k)):
        days[k] = [0, 0, 0, 0]
    out_w = 0.0
    if outside is not None and dt > 0:
        out_w = outside_grid_w(outside.get("ev_raw_w"), grid, ev_min, bool(outside.get("released")),
                               bool(outside.get("paused_status")))
    if out_w > 0:  # charging outside the plan: apart, not in the totals below
        o = C.setdefault("outside", {}).setdefault(k, [0, 0, 0])
        ok = out_w * dt / 3.6e6
        o[0] += ok
        if price is not None:
            o[1] += ok * price
        else:
            o[2] += ok
        ctx["dirty"] = True
    if ev >= ev_min and dt > 0:
        g_w = ev if grid is None else min(ev, max(grid, 0))
        s_w = ev - g_w
        g_w = max(g_w - out_w, 0)  # what went in outside the plan is counted there
        gk, sk = g_w * dt / 3.6e6, s_w * dt / 3.6e6
        d = days[k]
        d[0] += sk
        d[1] += gk
        if price is not None:
            d[2] += gk * price
            if len(d) < 5:  # 21-11-2026: from now on also the cost with the energy contract
                d.append(old_rule(S, d[2] - gk * price, d[1] - gk))
            a = cp.allin(price, now)
            d[4] += gk * a if a is not None else old_rule(S, gk * price, gk)
            f = cp.feed(price, now)  # 25-11-2026: the sun's value with the contract's feed-in price
            if f is not None:
                if len(d) < 6:  # first round with it today: the sun before it at this round's price
                    d.append((d[0] - sk) * f)
                d[5] += sk * f
        else:
            d[3] += gk
        ctx["dirty"] = True
    res.costs = C

    last_pub = ctx.get("lastPub") or 0
    last_day = ctx.get("lastDay") or ""
    if not (now - last_pub >= 300000 or last_day != k):
        res.context = ctx
        return res
    ctx["lastPub"], ctx["lastDay"] = now, k

    cutoff = day_key(now - 1100 * DAY)
    for key in sorted(days):
        if key < cutoff:
            del days[key]
    kept = sorted(days)
    since100 = day_key(now - 100 * DAY)
    feed_now = cp.feed(price, now)  # 25-11-2026: the contract's feed-in price now (days without their own value)
    recent = [[x] + _row(days[x], feed_now) for x in kept if x >= since100]
    months: dict[str, list[float]] = {}
    for x in kept:
        m = x[:7]
        months.setdefault(m, [0, 0, 0, 0, 0, 0])
        for i in range(4):
            months[m][i] += days[x][i]
        months[m][4] += allin_cost(S, days[x])  # 21-11-2026: as paid
        months[m][5] += sun_value_of(days[x], feed_now) or 0
    month_list = [[m] + [_r(v, 3) for v in months[m]] for m in sorted(months)]
    t = days[k]
    od = C.get("outside") or {}
    for key in sorted(od):
        if key < cutoff:
            del od[key]
    if ctx.get("dirty"):
        res.save = js_json(C)
    ctx["dirty"] = False
    res.publish = {"state": _s(_r(t[0] + t[1], 2)), "attributes": {
        "friendly_name": "HESC charging costs", "unit_of_measurement": "kWh", "icon": "mdi:cash-multiple",
        "since": kept[0] if kept else k, "updated": iso(now),
        "today": [k] + _row(t, feed_now),
        "days": recent, "months": month_list, "columns": list(COLUMNS),
        "feed_in_now": None if feed_now is None else _r(feed_now, 4)}}
    if od:  # 13-11-2026: only when something was charged outside the plan
        o_months: dict[str, list[float]] = {}
        for x in sorted(od):
            m = o_months.setdefault(x[:7], [0, 0, 0])
            for i in range(3):
                m[i] += od[x][i]
        res.publish["attributes"].update({
            "outside_today": [k] + [_r(v, 3) for v in (od.get(k) or [0, 0, 0])],
            "outside_days": [[x] + [_r(v, 3) for v in od[x]] for x in sorted(od) if x >= since100],
            "outside_months": [[m] + [_r(v, 3) for v in o_months[m]] for m in sorted(o_months)],
            "outside_columns": ["date", "kwh", "grid_cost_raw", "kwh_without_price"]})
    res.status = k + " · sun " + _s(_r(t[0], 1)) + " · grid " + _s(_r(t[1], 1)) + " kWh · " + amt(_r(allin_cost(S, t), 2), 2)
    res.context = ctx
    return res


def export(S: dict[str, Any], costs: dict[str, Any] | None, now: int, folder: str) -> tuple[list[tuple[str, str]], str]:
    """v2 "Export charging costs (CSV)": ([(file name, text)], info text). Files go to `folder`."""
    pa = (S.get("sensor.hesc_prices") or {}).get("attributes") or {}
    tz = pa.get("tz") or "Europe/Amsterdam"
    _sym, cur, dec_mark, _after = _money(pa)

    def num(i: str, d: float) -> float:
        s = S.get(i)
        v = js_parse_float(s.get("state")) if s else None
        return v if v is not None and math.isfinite(v) else d

    stamp = datetime.fromtimestamp(now / 1000, ZoneInfo(tz)).strftime("%d-%m %H:%M")
    if not costs or not costs.get("days"):
        return [], ("Export " + stamp + " · no charging costs counted yet")[:250]
    all_in = (S.get("input_boolean.hesc_costs_all_in") or {}).get("state") == "on"
    markup, vat = num("input_number.hesc_costs_markup", 0), num("input_number.hesc_costs_vat", 0)
    feed_in = cp.feed(num("sensor.hesc_prices", 0), now)  # 25-11-2026: the contract's feed-in price, not a HESC setting

    def dec(v: float, n: int) -> str:
        return js_to_fixed(v, n).replace(".", dec_mark, 1)

    sep = ";" if dec_mark == "," else ","

    def row(label: str, d: list[float], o: list[float] | None = None) -> str:
        grid = d[4] if len(d) > 4 else (d[2] if all_in else (d[2] + markup * d[1]) * (1 + vat / 100))
        sun = sun_value_of(d, feed_in) or 0
        cells = [label, dec(d[0], 2), dec(d[1], 2), dec(d[3], 2), dec(grid, 2), dec(sun, 2), dec(grid + sun, 2)]
        if outside:
            o = o or [0, 0, 0]
            cells += [dec(o[0], 2), dec(o[1] if all_in else (o[1] + markup * o[0]) * (1 + vat / 100), 2)]
        return sep.join(cells)

    head = ["Sun kWh", "Grid kWh", "Grid kWh without price", "Grid cost " + cur, "Sun value " + cur, "Total " + cur]
    days = costs["days"]
    keys = sorted(days)
    outside = costs.get("outside") or {}  # 13-11-2026: charged outside the plan, two extra columns (only when there is any)
    if outside:
        head += ["Outside plan kWh", "Outside plan cost " + cur]
        keys = sorted(set(keys) | set(outside))
    months: dict[str, list[float]] = {}
    tot = [0.0, 0.0, 0.0, 0.0, 0.0]
    o_months: dict[str, list[float]] = {}
    o_tot = [0.0, 0.0, 0.0]

    def nz(v: Any) -> float:
        return v if isinstance(v, (int, float)) and not isinstance(v, bool) and v and not math.isnan(v) else 0

    def day_of(k: str) -> list[float]:
        return days.get(k) or [0, 0, 0, 0]

    for k in keys:
        d, m = day_of(k), k[:7]
        months.setdefault(m, [0, 0, 0, 0, 0])
        for i in range(4):
            x = nz(d[i] if i < len(d) else 0)
            months[m][i] += x
            tot[i] += x
        g = allin_cost(S, d)  # 21-11-2026: as paid
        months[m][4] += g
        tot[4] += g
        om = o_months.setdefault(m, [0, 0, 0])
        for i in range(3):
            x = nz((outside.get(k) or [0, 0, 0])[i])
            om[i] += x
            o_tot[i] += x
    note = "price from the source is all-in" if all_in else "mark-up " + dec(markup, 4) + " " + cur + "/kWh · VAT " + dec(vat, 1) + " %"
    first = min((x for x in costs["days"] if len(costs["days"][x]) > 4), default=None)
    if first:  # 21-11-2026
        note = "grid cost from " + first + ": energy contract (all-in); before: " + note
    foot = ["", "# HESC charging costs · exported " + stamp + " · " + note + " · sun valued at the contract's feed-in price" + ("" if feed_in is None else " (now " + dec(feed_in, 4) + " " + cur + "/kWh)")]
    day_txt = "\r\n".join(["Date" + sep + sep.join(head)] + [row(k, day_of(k), outside.get(k)) for k in keys]
                          + [row("Total", tot, o_tot)] + foot) + "\r\n"
    mk = sorted(months)
    mon_txt = "\r\n".join(["Month" + sep + sep.join(head)] + [row(m, months[m], o_months[m]) for m in mk]
                          + [row("Total", tot, o_tot)] + foot) + "\r\n"
    bom = "﻿"
    info = ("Export " + stamp + " · " + _s(len(keys)) + " days, " + _s(len(mk)) + (" month" if len(mk) == 1 else " months")
            + " · in " + folder + ": charging_costs_days.csv and charging_costs_months.csv")
    return [("charging_costs_days.csv", bom + day_txt), ("charging_costs_months.csv", bom + mon_txt)], info[:250]
