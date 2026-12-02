"""Supplier profiles of the contract model (klus F): start values of the blocks per supplier. Data only, no Home Assistant imports.

A profile sets every block of the contract model in one go: what a profile does not name goes back to neutral (``NEUTRAL``). The values are start values of ``STAND``
(a supplier changes them often): the screen calls them "automatisch" as long as the user does not change them, and "eigen waarde" after that. Amounts per kWh (EUR),
percentages in %, limits in kWh per year. Prices of suppliers are as they publish them; Pro adds or removes no VAT on the feed-in side (docs 11).
"""
from __future__ import annotations

from typing import Any

STAND = "20-11-2026"

# the blocks of the contract model at neutral: no bonus, one add-on, the basis market price plus add-on (what Pro did before the contract model)
NEUTRAL: dict[str, Any] = {
    "teruglever_basis": "markt_opslag", "teruglever_toeslag": 0.0, "toeslag_trap_kwh": 0, "toeslag_boven": 0.0, "teruglever_opslag_pct": 0.0,
    "bonus_aan": False, "teruglever_bonus": 0.0, "bonus_auto": False, "bonus_van": 8, "bonus_tot": 17, "bonus_alleen_positief": True, "bonus_max_kwh": 0, "bonus_jaar": "kalender", "bonus_max_basis": 0.0,
    "bonus_ook_batterij": True, "teruglever_bodem_aan": False, "teruglever_bodem": 0.0, "teruglever_maandindex": 0.0,
}


def _p(land: str, **kv: Any) -> dict[str, Any]:
    return {"land": land, **kv}


PROFIELEN: dict[str, dict[str, Any]] = {
    # ---- Nederland
    # Zonneplan Dynamisch (published supplier tariff): afname = EPEX x 1,21 + inkoopvergoeding 0,02 incl. btw + energiebelasting 0,11085 incl. btw (2026); Pro telt btw op opslag en
    # energiebelasting, dus hier zonder btw (0,02 / 1,21 en 0,11085 / 1,21, op 5 decimalen). Teruglevering = afnameprijs zonder energiebelasting (EPEX x 1,21 + 0,02), t/m 31-12-2026 plus de
    # energiebelasting tot het eigen verbruik (saldering). Zonnebonus 10 % van (EPEX + 0,02), zonsopkomst tot zonsondergang, alleen bij een positieve basis, tot 7500 kWh per kalenderjaar.
    "Zonneplan": _p("nl", opslag=0.01653, energiebelasting=0.09161, teruglever_basis="afname_zonder_eb", teruglever_toeslag=0.02, bonus_aan=True, teruglever_bonus=10.0, bonus_auto=True,
                    bonus_alleen_positief=True, bonus_max_kwh=7500, bonus_jaar="kalender"),
    "Frank Energie (met Slim Terugleveren)": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=0.0182, bonus_aan=True, teruglever_bonus=15.0, bonus_auto=True),
    "Frank Energie (zonder Slim Terugleveren)": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0127),
    "NextEnergy": _p("nl", teruglever_basis="markt", bonus_aan=True, teruglever_bonus=50.0, bonus_auto=False, bonus_van=6, bonus_tot=22, bonus_alleen_positief=True, bonus_max_kwh=6000, bonus_jaar="contract"),
    "Budget Thuis (vanaf 2027)": _p("nl", teruglever_basis="markt", bonus_aan=True, teruglever_bonus=30.0, bonus_auto=True, bonus_max_kwh=5000, bonus_jaar="kalender", bonus_max_basis=0.20),
    "Innova": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=0.00605, toeslag_trap_kwh=5000, toeslag_boven=-0.02178),
    "ANWB": _p("nl", teruglever_basis="markt"),
    "Coolblue": _p("nl", teruglever_basis="markt"),
    "Budget Energie": _p("nl", teruglever_basis="markt"),
    "Tibber": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0248),
    "Vandebron": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0136),
    "Eneco": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0292),
    "Essent": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0253),
    "Pure Energie": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0307),
    "Greenchoice": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0224),
    "Energiek": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0180),
    "Mega": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0250),
    "Powerpeers": _p("nl", teruglever_basis="markt_opslag", teruglever_toeslag=-0.0248),
    # ---- België: injectie op de maandindex van de beurs; Pro heeft geen bron voor die index, je vult hem zelf in (docs 11)
    "België: maandindex": _p("be", teruglever_basis="maandindex"),
    "Engie (België)": _p("be", teruglever_basis="maandindex", teruglever_bodem_aan=True, teruglever_bodem=0.0),
    "Luminus (België)": _p("be", teruglever_basis="maandindex", teruglever_bodem_aan=True, teruglever_bodem=0.0),
    "EnergyVision (België)": _p("be", teruglever_basis="maandindex", teruglever_bodem_aan=True, teruglever_bodem=0.01),
    # ---- Duitsland: dynamisch met opslag; teruglevering tegen de vaste EEG-vergoeding (het bedrag staat in de instelling Vast terugleveringstarief)
    "Duitsland: dynamisch met EEG-vergoeding": _p("de", teruglever_basis="vast"),
}
NOTES: dict[str, str] = {
    "Frank Energie (met Slim Terugleveren)": "Het percentage is ongeveer 15 procent en geldt alleen als Slim Terugleveren aanstaat.",
    "Budget Thuis (vanaf 2027)": "Het contract begint in 2027; de bonus is over de basis tot hoogstens 0,20 per kWh.",
    "Zonneplan": "Teruglevering is de afnameprijs zonder energiebelasting. Tot en met 31-12-2026 komt de energiebelasting erbij, tot je eigen verbruik (saldering).",
    "Innova": "De toeslag geldt tot 5000 kWh teruglevering per jaar, daarboven de lagere waarde.",
    "Duitsland: dynamisch met EEG-vergoeding": "Geen vergoeding bij een negatieve marktprijs (nieuwe installaties).",
}


def apply(name: str) -> dict[str, Any]:
    """Every setting of the contract model for the supplier ``name`` (neutral where the profile says nothing). Unknown name: empty."""
    p = PROFIELEN.get(name)
    if p is None:
        return {}
    return {**NEUTRAL, **{k: v for k, v in p.items() if k != "land"}}


def names(country: str | None = None) -> list[str]:
    """The supplier names for a country (all when None)."""
    c = (country or "").lower()
    return [n for n, p in PROFIELEN.items() if not c or p["land"] == c]
