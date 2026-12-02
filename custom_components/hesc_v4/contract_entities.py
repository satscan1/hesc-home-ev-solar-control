"""HESC's contract settings as entities, exactly like Batterijplan Pro shows them.

House style: energy contracts in our apps share one codebase. The definitions of the
settings (name, icon, unit, range, step) come unchanged from Pro's settings.py in the contract package;
HESC only keeps the contract keys (contract_config.DEFAULTS). The values live in HESC's own contract
store (contract_store), never in another app. The contract screen is a copy of Pro's input-fields card.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.components.select import SelectEntity
from homeassistant.components.sensor import SensorEntity
from homeassistant.components.switch import SwitchEntity
from homeassistant.components.text import TextEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity import Entity

from . import contract_store as cs
from .contract import const as PC
from .contract import settings as PS
from .entity import device_info

PREFIX = "contract_"  # translation key and object id: hesc_contract_<key>


def defs(platform: str) -> list[Any]:
    """Pro's setting definitions for the contract keys of one platform (number, select, switch, text)."""
    return [d for d in PS.SETTING_DEFS if d.platform == platform and d.opt in cs.KEYS and not d.runtime]


class HescContractEntity(Entity):
    """One contract setting of HESC; the value is in HESC's contract store."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, hass: HomeAssistant, entry_id: str, definition: Any) -> None:
        self._def = definition
        self._store = cs.get_store(hass, entry_id)
        self._attr_unique_id = f"{entry_id}_{PREFIX}{definition.opt}"
        self._attr_translation_key = f"{PREFIX}{definition.opt}"
        self._attr_icon = definition.icon
        self._attr_device_info = device_info(entry_id)
        # fixed id, also on a new install (else HA puts the device name in front: hesc_v4_hesc_contract_...)
        self.entity_id = f"{definition.platform}.hesc_{PREFIX}{definition.opt}"

    @property
    def suggested_object_id(self) -> str | None:
        return f"hesc_{PREFIX}{self._def.opt}"

    @property
    def available(self) -> bool:
        return self._store.loaded

    @property
    def _value(self) -> Any:
        return self._store.all_values().get(self._def.opt)

    async def _set(self, value: Any) -> None:
        try:
            await self._store.async_set({self._def.opt: value})
        except ValueError as err:
            raise HomeAssistantError(str(err)) from err

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._store.add_listener(self._changed))

    @callback
    def _changed(self) -> None:
        self.async_write_ha_state()


class HescContractNumber(HescContractEntity, NumberEntity):
    _attr_mode = NumberMode.BOX

    def __init__(self, hass, entry_id, definition) -> None:
        super().__init__(hass, entry_id, definition)
        self._attr_native_min_value = definition.lo
        self._attr_native_max_value = definition.hi
        self._attr_native_step = definition.step
        self._attr_native_unit_of_measurement = definition.unit

    @property
    def native_value(self) -> float | None:
        v = self._value
        return None if v is None else float(v)

    async def async_set_native_value(self, value: float) -> None:
        await self._set(value)


class HescContractSelect(HescContractEntity, SelectEntity):
    def __init__(self, hass, entry_id, definition) -> None:
        super().__init__(hass, entry_id, definition)
        self._attr_options = list(PC.SELECT_OPTIONS[definition.key])

    @property
    def current_option(self) -> str | None:
        v = self._value
        return None if v is None else str(v)

    async def async_select_option(self, option: str) -> None:
        await self._set(option)


class HescContractSwitch(HescContractEntity, SwitchEntity):
    @property
    def is_on(self) -> bool:
        return bool(self._value)

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class HescContractText(HescContractEntity, TextEntity):
    _attr_native_max = 60

    def __init__(self, hass, entry_id, definition) -> None:
        super().__init__(hass, entry_id, definition)
        if definition.text_kind == "datum":
            self._attr_pattern = r"^(\d{4}-\d{2}-\d{2})?$"

    @property
    def native_value(self) -> str | None:
        v = self._value
        return "" if v is None else str(v)

    async def async_set_value(self, value: str) -> None:
        await self._set(value.strip())


class HescContractSource(SensorEntity):
    """"Contractbron": who leads the energy contract now, Batterijplan Pro (both connected to the EMS) or HESC itself."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_icon = "mdi:link-variant"
    _attr_translation_key = f"{PREFIX}bron"

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        self._store = cs.get_store(hass, entry_id)
        self._attr_unique_id = f"{entry_id}_{PREFIX}bron"
        self._attr_device_info = device_info(entry_id)
        self.entity_id = f"sensor.hesc_{PREFIX}bron"

    @property
    def suggested_object_id(self) -> str | None:
        return f"hesc_{PREFIX}bron"

    @property
    def native_value(self) -> str:
        return self._store.leader()

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"laatst_gewijzigd_door": self._store.source}

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._store.add_listener(self.async_write_ha_state))


CLASSES = {"number": HescContractNumber, "select": HescContractSelect,
           "switch": HescContractSwitch, "text": HescContractText}


def add_platform(hass: HomeAssistant, entry, async_add_entities, platform: str) -> None:
    """Add HESC's contract settings of this platform (called from number/select/switch/text/sensor.py)."""
    cs.register(hass, entry.entry_id)
    if platform == "sensor":
        async_add_entities([HescContractSource(hass, entry.entry_id)])
        return
    cls = CLASSES[platform]
    async_add_entities([cls(hass, entry.entry_id, d) for d in defs(platform)])
