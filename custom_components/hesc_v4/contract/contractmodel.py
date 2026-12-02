"""Which blocks of the contract model are relevant for a country and a contract (klus F, , docs 11). No Home Assistant imports.

The table ``BLOKKEN`` is data: the demo board takes it over as it is and works the conditions out itself, the tests work them out here. A block counts as relevant when
(1) its country, region and contract fit, or (2) the switch "Alles tonen" is on, or (3) the contract fits and one of its settings is already in use (not neutral): an active setting of the contract is never hidden
because of the country. A block of a dynamic contract is hidden for a fixed contract (a fixed contract has one price and no plan with feed-in).
"""
from __future__ import annotations

from typing import Any

try:  # package import (Home Assistant) or flat import (offline tests)
    from . import const as C
except ImportError:  # pragma: no cover
    import const as C  # type: ignore[no-redef]

# id, title (nl), countries ("" = all), contracts ("" = all), regions ("" = all: "vlaanderen" / "wallonie" within Belgium), the settings of the block (entity keys), the keys whose value is neutral at the given value
BLOKKEN: tuple[dict[str, Any], ...] = (
    {"id": "prijsbasis", "naam": "Soort contract", "landen": "", "contracten": "", "regio": "", "sleutels": [C.CONF_CONTRACT, C.CONF_FIXED_KIND, C.CONF_PRICE_BASIS], "neutraal": {}},
    {"id": "afname", "naam": "Wat je betaalt bij afname", "landen": "", "contracten": "dynamisch", "regio": "", "sleutels": [C.CONF_STORAGE_FEE, C.CONF_ENERGY_TAX, C.CONF_VAT], "neutraal": {}},
    {"id": "nettarief", "naam": "Tijdsafhankelijk nettarief", "landen": "be,de", "contracten": "", "regio": "wallonie", "sleutels": [C.CONF_NET_ON, C.CONF_NET_HIGH, C.CONF_NET_LOW, C.CONF_NET_FROM, C.CONF_NET_TO], "neutraal": {C.CONF_NET_ON: False}},
    {"id": "teruglever", "naam": "Teruglevering: waarover je betaald wordt", "landen": "", "contracten": "dynamisch", "regio": "", "sleutels": [C.CONF_FEED_BASIS, C.CONF_FEED_IN_FEE, C.CONF_FEE_TIER_KWH, C.CONF_FEE_ABOVE, C.CONF_FEED_IN_MARKUP, C.CONF_FEED_MONTHLY, C.CONF_FEED_IN_FIXED], "neutraal": {C.CONF_FEED_IN_FEE: 0.0, C.CONF_FEE_TIER_KWH: 0, C.CONF_FEE_ABOVE: 0.0, C.CONF_FEED_IN_MARKUP: 0.0}},
    {"id": "bonus", "naam": "Terugleverbonus in procent", "landen": "nl", "contracten": "dynamisch", "regio": "", "sleutels": [C.CONF_BONUS_ON, C.CONF_FEED_IN_BONUS, C.CONF_BONUS_AUTO, C.CONF_BONUS_FROM, C.CONF_BONUS_TO, C.CONF_BONUS_POSITIVE, C.CONF_BONUS_CAP_KWH, C.CONF_BONUS_YEAR, C.CONF_BONUS_CAP_PRICE, C.CONF_BONUS_BATTERY], "neutraal": {C.CONF_BONUS_ON: False, C.CONF_FEED_IN_BONUS: 0.0}},
    {"id": "bodem", "naam": "Bodem bij negatieve terugleverprijs", "landen": "be,de", "contracten": "dynamisch", "regio": "", "sleutels": [C.CONF_FLOOR_ON, C.CONF_FLOOR], "neutraal": {C.CONF_FLOOR_ON: False}},
    {"id": "eeg", "naam": "Duitsland: vaste vergoeding en invoedgrens", "landen": "de", "contracten": "dynamisch", "regio": "", "sleutels": [C.CONF_FEED_IN_FIXED, C.CONF_EEG_NO_NEGATIVE, C.CONF_FEED_LIMIT_PCT, C.CONF_SOLAR_KWP], "neutraal": {C.CONF_FEED_LIMIT_PCT: 100, C.CONF_SOLAR_KWP: 0.0}},
    {"id": "regio", "naam": "Regio in België", "landen": "be", "contracten": "", "regio": "", "sleutels": [C.CONF_FLANDERS], "neutraal": {}},  # the choice Vlaanderen / Wallonië (the switch of the Flemish capacity tariff)
    {"id": "capaciteit", "naam": "Capaciteitstarief Vlaanderen", "landen": "be", "contracten": "", "regio": "vlaanderen", "sleutels": [C.CONF_FLANDERS, C.CONF_CAP_TARIFF, C.CONF_OWN_LIMIT], "neutraal": {C.CONF_FLANDERS: False}},
    {"id": "vast", "naam": "Vaste vergoeding", "landen": "", "contracten": "", "regio": "", "sleutels": [C.CONF_FIXED_FEE], "neutraal": {}},
)
BY_ID = {b["id"]: b for b in BLOKKEN}
REGIONS = ("vlaanderen", "wallonie")


def region(country: str, flanders: bool) -> str:
    """Belgium: the region the user chose (the switch "Flemish capacity tariff" is the choice: on = Vlaanderen, off = Wallonië); other countries: empty."""
    return ("vlaanderen" if flanders else "wallonie") if country == "be" else ""


def in_use(block: dict[str, Any], settings: dict[str, Any]) -> bool:
    """Is a setting of this block already set to something other than neutral? (Only the keys with a neutral value count: a block without them is never "in use".)"""
    for k, neutral in block.get("neutraal", {}).items():
        v = settings.get(k, C.DEFAULTS.get(k))
        if v is not None and v != neutral:
            return True
    return False


def visible(block_id: str, country: str, contract: str, flanders: bool, settings: dict[str, Any], show_all: bool = False) -> bool:
    """Is the block shown? ``country`` is the effective country (nl, be, de, ...), ``contract`` "dynamisch" or "vast"."""
    b = BY_ID[block_id]
    if show_all:
        return True
    contracten = [x for x in b["contracten"].split(",") if x]
    if contracten and contract not in contracten:
        return False
    if in_use(b, settings):
        return True
    landen = [x for x in b["landen"].split(",") if x]
    if landen and country not in landen:
        return False
    return not b["regio"] or country != "be" or region(country, flanders) == b["regio"]  # the region only splits Belgium


def visible_blocks(country: str, contract: str, flanders: bool, settings: dict[str, Any], show_all: bool = False) -> list[str]:
    return [b["id"] for b in BLOKKEN if visible(b["id"], country, contract, flanders, settings, show_all)]
