"""HESC's own entities under another id than the default one.

HESC is written with the ids a fresh install gets (``sensor.hesc_v4_setup``). Home Assistant can give an entity
another id: it puts the area of the device in front of it (``sensor.washok_hesc_v4_setup``), or the user renames it.
The entity registry knows every entity by its unique id, so the real id is always looked up there, never by cutting a
text off an id. One table serves everything: the Python code (``real``), the dashboard HESC serves (panel.py) and the
cards in the browser (websocket ``hesc_v4/ids``, frontend/hesc-ids.js). An install with the default ids has an empty
table, so nothing changes there. HESC never renames an entity.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify

from . import model
from .const import DOMAIN, NAME

TRANSLATIONS_FILE = Path(__file__).parent / "translations" / "en.json"
_NAMES: dict[str, str] = {}  # "<platform>:<translation key>" -> English entity name
# An id HESC's own files name for an entity whose English name changed later: a fresh install gives it the id on the left.
NAMED_AS = {
    "number.hesc_v4_charge_plan_opportunity_price_all_in": "number.hesc_v4_charge_plan_opportunity_price",
    # 1.0.2 (15-12-2026): 1.0.1 renamed these English names (HESC -> EV-Control Pro) but the dashboard still names the old ids; a fresh
    # install gets the new ids, so the table maps the old ids onto them. An install that has the old ids is skipped (see id_map).
    "switch.hesc_v4_ev_control_pro_enabled": "switch.hesc_v4_hesc_enabled",
    "switch.hesc_v4_ev1_ev_control_pro_controls_this_car": "switch.hesc_v4_ev1_hesc_controls_this_car",
    "switch.hesc_v4_ev2_ev_control_pro_controls_this_car": "switch.hesc_v4_ev2_hesc_controls_this_car",
}


def load_names() -> None:
    """Read the English entity names (blocking: run it in the executor)."""
    data = json.loads(TRANSLATIONS_FILE.read_text(encoding="utf-8"))
    _NAMES.update({
        f"{platform}:{key}": item["name"]
        for platform, items in data.get("entity", {}).items()
        for key, item in items.items()
        if (item or {}).get("name")
    })
    default_id.cache_clear()


@lru_cache(maxsize=2048)  # the same few hundred ids every time; asked often (ems.py reads through the table every round)
def default_id(entry_id: str, domain: str, unique_id: str) -> str | None:
    """The id a fresh install gives the entity with this unique id; None when it is not one of HESC's patterns."""
    head = f"{entry_id}_"
    if not unique_id.startswith(head):
        return None
    key = unique_id[len(head):]
    # these set their id themselves (ems.py, contract_entities.py)
    if key == "ems_connect":
        return "switch.hesc_v4_connect_to_ems"
    if key == "solar_series":  # zonreeks.py sets its id itself
        return "sensor.hesc_v4_solar_series"
    if key == "experiment_auto_thuisbatterij":  # ems.py ExperimentAutoSwitch sets its id itself
        return "switch.hesc_v4_experiment_auto_thuisbatterij"
    if key.startswith("ems_"):
        return f"{domain}.hesc_{key}"
    if key.startswith("contract_"):
        return f"{domain}.hesc_{key}"
    # model.unique_id: <entry>_<key> when shared, <entry>_ev1_<key> for a car, <entry>_charger1_<key> for a charger
    part = next((p for p in model.OWNER_LABEL if key.startswith(f"{p}_")), None)
    if part:
        key = key[len(part) + 1:]
    name = _NAMES.get(f"{domain}:{key}")
    if not name:
        return None
    device = f"{NAME} {model.OWNER_LABEL[part]}" if part else NAME
    return f"{domain}.{slugify(f'{device} {name}')}"


def _own(hass: HomeAssistant):
    """(entry, registry entry) of every entity of HESC."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        return
    reg = er.async_get(hass)
    for entry in entries:
        for ent in er.async_entries_for_config_entry(reg, entry.entry_id):
            if ent.platform == DOMAIN:
                yield entry, ent


def id_map(hass: HomeAssistant) -> dict[str, str]:
    """{default id: real id}, only for the entities whose id differs."""
    if not _NAMES:
        load_names()
    out: dict[str, str] = {}
    for entry, ent in _own(hass):
        default = default_id(entry.entry_id, ent.domain, str(ent.unique_id))
        if not default:
            continue
        named = NAMED_AS.get(default)
        if named == ent.entity_id:
            continue  # an install from before the name changed: it has the id HESC's files name
        if default != ent.entity_id:
            out[default] = ent.entity_id
        if named:
            out[named] = ent.entity_id
    return out


def real(hass: HomeAssistant, default: str) -> str:
    """The id of HESC's entity that has ``default`` on a fresh install (``default`` itself when it has that id)."""
    return id_map(hass).get(default, default)


def own_ids(hass: HomeAssistant) -> set[str]:
    """The real ids of all of HESC's entities."""
    return {ent.entity_id for _entry, ent in _own(hass)}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/ids"})
@callback
def ws_ids(hass: HomeAssistant, connection: Any, msg: dict[str, Any]) -> None:
    """For the cards: which of HESC's ids differ from the default ones. For every user: it holds ids only."""
    connection.send_result(msg["id"], {"ids": id_map(hass)})
