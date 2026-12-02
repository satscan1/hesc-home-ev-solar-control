"""HESC contract settings: the same names, defaults and rules as Batterijplan Pro (Koppelstandaard 4a).

HESC works on its own, so it has the full contract logic itself; the rules
are an unchanged copy of Pro's modules (package ``contract``). This module only holds what Pro keeps in
its engine/const: the setting keys with their defaults and the way the price model is built from them
(Pro ``engine.price_model``). No Home Assistant imports, so it can be tested on its own.

HESC never reads Pro's settings. The values live in HESC's own storage; the first time they are filled
from HESC's existing cost settings (mark-up and VAT), so the price stays exactly what HESC used before.
"""

from __future__ import annotations

from typing import Any

try:  # package import (Home Assistant) or flat import (offline tests)
    from .contract import daluren, prices
except ImportError:  # pragma: no cover
    import daluren  # type: ignore[no-redef]
    import prices  # type: ignore[no-redef]

# Pro const.py (1.0.0, commit 9cfd006b; checked again against b1628a28 on 24-11-2026): key -> default. Same names as Pro, on purpose.
DEFAULTS: dict[str, Any] = {
    "contract_soort": "dynamisch",
    "tarief": "enkel",
    "prijs_vast": 0.3,
    "prijs_dag": 0.35,
    "prijs_nacht": 0.25,
    "terugleverprijs_vast": 0.0,
    "prijs_basis": "incl",
    "btw": 21.0,
    "opslag": 0.0,
    "energiebelasting": 0.0,
    "teruglever_opslag_pct": 0.0,
    "teruglever_toeslag": 0.02,
    "teruglever_bonus": 10.0,
    "bonus_van": 8,
    "bonus_tot": 17,
    "bonus_auto": False,
    "teruglever_vast": 0.077,
    "teruglever_basis": "automatisch",
    "teruglever_maandindex": 0.0,
    "toeslag_trap_kwh": 0,
    "toeslag_boven": 0.0,
    "bonus_aan": True,
    "bonus_alleen_positief": True,
    "bonus_max_kwh": 0,
    "bonus_max_basis": 0.0,
    "bonus_ook_batterij": True,
    "teruglever_bodem_aan": False,
    "teruglever_bodem": 0.0,
    "eeg_geen_bij_negatief": True,
    "nettarief_aan": False,
    "nettarief_hoog": 0.0,
    "nettarief_laag": 0.0,
    "nettarief_van": 7,
    "nettarief_tot": 23,
    "prijs_land": "auto",
    "vlaanderen": False,
    "leverancier": "",
    "contract_start": "",
    "vast_soort": "vast",
    "bonus_jaar": "kalender",
    "teruglever_beginstand_kwh": 0,
    "capaciteitstarief": 55,
}

OPTIONS: dict[str, list[str]] = {
    "contract_soort": ["vast", "dynamisch"],
    "tarief": ["enkel", "dubbel"],
    "prijs_basis": ["excl", "incl", "all-in"],
    "teruglever_basis": ["automatisch", "markt", "markt_opslag", "vast", "maandindex", "afname_zonder_eb"],  # afname_zonder_eb: Pro 24-11-2026 (Zonneplan)
    "vast_soort": ["vast", "variabel"],
    "bonus_jaar": ["kalender", "contract"],
    "prijs_land": ["auto", "nl", "be", "de", "at", "fr", "es", "fi"],
}


def _f(value: Any, default: float) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def first_values(all_in: bool, markup_eur: float, vat_pct: float) -> dict[str, Any]:
    """Start values from HESC's old cost settings, so the price stays the same as before.

    Old HESC rule: price = raw if all-in, else (raw + mark-up) x (1 + VAT %). VAT 0 meant: the price
    source already holds VAT and the mark-up was typed incl. VAT.
    """
    if all_in:
        return {"contract_soort": "dynamisch", "prijs_basis": "all-in", "opslag": 0.0}
    if vat_pct and vat_pct > 0:
        return {"contract_soort": "dynamisch", "prijs_basis": "excl", "btw": float(vat_pct),
                "opslag": round(float(markup_eur), 5)}
    btw = DEFAULTS["btw"]
    return {"contract_soort": "dynamisch", "prijs_basis": "incl", "btw": btw,
            "opslag": round(float(markup_eur) / (1 + btw / 100.0), 5)}


def clean(changes: dict[str, Any]) -> dict[str, Any]:
    """Only known keys, with the type of their default; options checked. Raises ValueError."""
    out: dict[str, Any] = {}
    for key, value in changes.items():
        if key not in DEFAULTS:
            raise ValueError(f"unknown contract setting: {key}")
        d = DEFAULTS[key]
        if key in OPTIONS:
            if str(value) not in OPTIONS[key]:
                raise ValueError(f"{key}: {value} is not one of {OPTIONS[key]}")
            out[key] = str(value)
        elif isinstance(d, bool):
            out[key] = bool(value)
        elif isinstance(d, int):
            out[key] = int(float(value))
        elif isinstance(d, float):
            out[key] = float(value)
        else:
            out[key] = str(value)
    return out


def country(values: dict[str, Any], ha_country: str | None) -> str:
    c = str(values.get("prijs_land") or "auto").lower()
    return str(ha_country or "nl").lower() if c == "auto" else c


def contract(values: dict[str, Any]) -> str:
    """Pro engine.contract()."""
    if str(values.get("contract_soort") or "").lower() == "vast":
        dual = str(values.get("tarief") or "").lower() == "dubbel"
        return prices.CONTRACT_DAYNIGHT if dual else prices.CONTRACT_FIXED
    return prices.CONTRACT_DYNAMIC


def feed_basis(values: dict[str, Any], land: str) -> str:
    """Pro engine.feed_basis()."""
    b = str(values.get("teruglever_basis") or "automatisch")
    return ("vast" if land == "de" else "markt_opslag") if b == "automatisch" else b


def price_model(values: dict[str, Any], tz: str, ha_country: str | None,
                location: tuple[float, float] | None = None) -> prices.PriceModel:
    """Pro engine.price_model(), key for key. HESC does not count feed-in, so ytd_kwh = 0 (only the
    feed-in side uses it; the purchase price HESC plans with does not). The same holds for saldering
    (Pro 24-11-2026: salder_tot / salder_ruimte_kwh): it only changes the feed-in price, so HESC leaves
    them at their defaults and its purchase price stays exactly Pro's."""
    x = {**DEFAULTS, **values}
    land = country(x, ha_country)
    nf, nt = (int(v) for v in daluren.default_night(land))
    weekend = bool(daluren.default_weekend(land))
    basis = feed_basis(x, land)
    return prices.PriceModel(
        contract=contract(x), time_zone=tz, price_fixed=_f(x["prijs_vast"], 0.30),
        price_day=_f(x["prijs_dag"], 0.35), price_night=_f(x["prijs_nacht"], 0.25),
        feed_in_price=_f(x["terugleverprijs_vast"], 0.0),
        is_dal=lambda dt: daluren.is_dal(dt, land, nf, nt, weekend),
        basis=str(x["prijs_basis"] or "incl"),
        vat=_f(x["btw"], 21.0) / 100, storage_fee=_f(x["opslag"], 0.0),
        energy_tax=_f(x["energiebelasting"], 0.0), feed_in_markup=_f(x["teruglever_opslag_pct"], 0.0),
        feed_in_fee=_f(x["teruglever_toeslag"], 0.02), feed_in_bonus=_f(x["teruglever_bonus"], 10.0),
        bonus_from=int(_f(x["bonus_van"], 8)), bonus_to=int(_f(x["bonus_tot"], 17)),
        bonus_auto=bool(x["bonus_auto"]), location=location,
        fixed_feed_in=_f(x["teruglever_vast"], 0.077) if basis == "vast" else None,
        feed_basis=basis, feed_monthly=_f(x["teruglever_maandindex"], 0.0),
        fee_tier_kwh=_f(x["toeslag_trap_kwh"], 0.0), fee_above=_f(x["toeslag_boven"], 0.0),
        bonus_on=bool(x["bonus_aan"]), bonus_positive_only=bool(x["bonus_alleen_positief"]),
        bonus_cap_kwh=_f(x["bonus_max_kwh"], 0.0), bonus_cap_price=_f(x["bonus_max_basis"], 0.0),
        bonus_battery=bool(x["bonus_ook_batterij"]), floor_on=bool(x["teruglever_bodem_aan"]),
        floor=_f(x["teruglever_bodem"], 0.0), eeg_no_negative=bool(x["eeg_geen_bij_negatief"]),
        ytd_kwh=0.0,
        net_on=bool(x["nettarief_aan"]), net_hi=_f(x["nettarief_hoog"], 0.0),
        net_lo=_f(x["nettarief_laag"], 0.0), net_from=int(_f(x["nettarief_van"], 7)),
        net_to=int(_f(x["nettarief_tot"], 23)),
    )


def sell_eur(model: prices.PriceModel, t: int, raw_eur: float | None) -> float:
    """What the user gets for a kWh fed in, in the quarter starting at ``t``, EUR/kWh (the value of a
    kWh of sun in the car is the contract's feed-in price; no separate HESC setting any more)."""
    return prices.prices_at(model, t, raw_eur)[1]


def buy_ct(model: prices.PriceModel, t: int, raw_eur: float | None) -> float:
    """What the user really pays for a kWh from the grid in the quarter starting at ``t``, ct/kWh."""
    return prices.prices_at(model, t, raw_eur)[0] * 100.0
