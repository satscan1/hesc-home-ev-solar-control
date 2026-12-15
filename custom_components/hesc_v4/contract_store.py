"""HESC's own contract settings: storage and the two websocket commands the contract screen uses.

Koppelstandaard 4a: HESC has the contract logic itself and works on its own. The values
live in .storage/hesc_v4.<entry_id>.contract. The first time they are made from HESC's old cost settings
(mark-up and VAT), so the price stays exactly what HESC used before.

Batterijplan Pro as the source (one place for the contract): Pro leads when Pro runs and both apps are connected
to the EMS (HESC "Connect to EMS" and Pro "EMS aansluiten" both on). Then HESC copies Pro's contract settings every
time one changes, and a change made in HESC goes to Pro. With a switch off, or without Pro, HESC takes nothing over
from Pro and works on its own with the last copied values. No other app is needed for this (decision 1-12-2026).
The sensor "Contractbron" shows who leads.
"""

from __future__ import annotations

from collections.abc import Callable
import time
from datetime import timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import contract_config as cc
from . import contract_price as cp
from . import ids as hesc_ids
from .const import DOMAIN
from .contract import const as PC
from .contract import settings as PS

DATA = f"{DOMAIN}_contract"
# On Pro's contract screen but not used for the price (shared codebase)
EXTRA = {"vaste_kosten_maand": float, "invoedgrens_pct": float, "zon_kwp": float, "alles_tonen": bool}
EXTRA_DEFAULTS = {k: PC.DEFAULTS.get(k, False if t is bool else 0.0) for k, t in EXTRA.items()}
KEYS = set(cc.DEFAULTS) | set(EXTRA)
OLD_ALL_IN = "input_boolean.hesc_costs_all_in"
OLD_MARKUP = "input_number.hesc_costs_markup"
OLD_VAT = "input_number.hesc_costs_vat"
BAD = ("unknown", "unavailable", "none", "")
OPP = "input_number.hesc_plan_opportunity_price"  # v3 helper: never touched again (fix 23-11-2026)
OPP_KEY = "plan_opportunity_price"  # HESC v4's own setting (number.hesc_v4_charge_plan_opportunity_price)
FALLBACK_AFTER_S = 60.0  # 1.0.2 (15-12-2026): no old v2 helpers after this long = a clean install: start with neutral values
PRO_DOMAIN = "batterijplan_pro"
PRO_SOURCE = "Batterijplan Pro"
HESC_EMS_SWITCH = "switch.hesc_v4_connect_to_ems"  # ems.py EmsSwitch (its id on a fresh install; ids.py finds the real one)
PRO_EMS_SWITCH = f"switch.{PRO_DOMAIN}_ems_aansluiten"  # Pro's "EMS aansluiten" (its id on a fresh install; _pro_id finds the real one)


def _pro_id(hass: HomeAssistant, platform: str, key: str) -> str:
    """The id of Pro's entity with this key. Home Assistant can put the area of Pro's device in front of an id, or the user
    renamed it, so it is looked up in the entity registry by Pro's unique id (<entry>_<key>). Without Pro, or without that
    entity: the id of a fresh install (and without Pro nothing is looked up at all)."""
    default = f"{platform}.{PRO_DOMAIN}_{key}"
    entries = hass.config_entries.async_entries(PRO_DOMAIN)
    if not entries:
        return default
    reg = er.async_get(hass)
    for entry in entries:
        found = reg.async_get_entity_id(platform, PRO_DOMAIN, f"{entry.entry_id}_{key}")
        if found:
            return found
    return default


def _pro_switch(hass: HomeAssistant) -> str:
    """The real id of Pro's switch "EMS aansluiten"."""
    return _pro_id(hass, "switch", PRO_EMS_SWITCH.split(f"{PRO_DOMAIN}_", 1)[1])


def _pro_ids(hass: HomeAssistant) -> dict[str, tuple[str, str]]:
    """HESC key -> (Pro entity id, platform), from Pro's own setting definitions."""
    return {d.opt: (_pro_id(hass, d.platform, d.key), d.platform)
            for d in PS.SETTING_DEFS if d.opt in KEYS and not d.runtime}


def leads(pro: bool, hesc_ems: bool, pro_ems: bool) -> bool:
    """Does Pro lead the contract? Pro must run and both apps must be connected to the EMS."""
    return pro and hesc_ems and pro_ems


def pro_source_present(hass: HomeAssistant, hesc_on: bool | None = None) -> bool:
    """True when Batterijplan Pro runs and HESC and Pro are both connected to the EMS. ``hesc_on``: HESC's own setting
    when the caller already knows it (its switch is being written at that moment); else the switch is read."""
    def loaded(domain: str) -> bool:
        return any(e.state is ConfigEntryState.LOADED for e in hass.config_entries.async_entries(domain))

    def on(eid: str) -> bool:
        st = hass.states.get(eid)
        return st is not None and st.state == "on"
    return leads(loaded(PRO_DOMAIN), on(hesc_ids.real(hass, HESC_EMS_SWITCH)) if hesc_on is None else hesc_on, on(_pro_switch(hass)))


class ContractStore:
    _unsub_reg: Callable[[], None] | None = None  # listens for changed entity ids
    _watched: tuple[tuple[str, ...], tuple[str, ...]] = ((), ())

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        self.hass = hass
        self.store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry_id}.contract")
        self.values: dict[str, Any] = {}
        self.loaded = False
        self.source = ""
        self._listeners: list[Callable[[], None]] = []
        self._retry: Callable[[], None] | None = None
        self._unsub_pro: Callable[[], None] | None = None
        self._unsub_check: Callable[[], None] | None = None
        self._was_following = False
        self.opp_allin = False  # 21-11-2026 flag; that run changed the v3 helper by mistake (kept for history)
        self.opp_allin_v4 = False  # 23-11-2026: the v4 setting converted once
        self._opp_entities: list[Any] = []
        self._opp_busy = False
        self._t0 = time.monotonic()  # when this store was made: the wait for late old helpers is counted from here

    def add_listener(self, fn: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(fn)
        return lambda: self._listeners.remove(fn) if fn in self._listeners else None

    @callback
    def _notify(self) -> None:
        if self.loaded:
            try:
                cp.set_model(self.model())  # the planner and the costs use it (contract_price.py)
            except Exception:  # noqa: BLE001 - a bad value must never stop HESC; it keeps the raw price
                cp.set_model(None)
        for fn in list(self._listeners):
            fn()
        if self.loaded and not self.opp_allin_v4 and self._opp_entities:  # 23-11-2026: once the model works
            self.hass.async_create_task(self._opportunity_to_allin())

    @callback
    def start(self) -> None:
        """Load as soon as HESC's old cost settings exist; try again every 30 s until it works."""
        async def _try(_now=None) -> None:
            self._retry = None
            if await self.async_load():
                return
            self._retry = async_call_later(self.hass, 30, _try)
        self.hass.async_create_task(_try())

    async def async_load(self) -> bool:
        """Load; on the very first start make the values from the old settings. False = not ready yet."""
        if self.loaded:
            return True
        data = await self.store.async_load()
        if isinstance(data, dict) and data.get("values"):
            self.values = {k: v for k, v in data["values"].items() if k in KEYS}
            self.source = str(data.get("source") or "")
            self.opp_allin = bool(data.get("opp_allin"))
            self.opp_allin_v4 = bool(data.get("opp_allin_v4"))
            self.loaded = True
            self._watch_pro()
            self._notify()
            await self._opportunity_to_allin()
            return True
        st = self.hass.states
        mk, vat, flag = st.get(OLD_MARKUP), st.get(OLD_VAT), st.get(OLD_ALL_IN)
        if mk is None or vat is None:
            # 1.0.2 (15-12-2026): a clean install never has the old v2 helpers, so it waited for ever and every contract entity stayed
            # unavailable. After a short wait (late loading helpers still go first) start with HESC's old defaults: all-in off,
            # mark-up 0, VAT 0 = the raw price, exactly what the old helpers gave. An old helper that exists but is unavailable
            # (below) still waits as before.
            if time.monotonic() - self._t0 < FALLBACK_AFTER_S:
                return False
            self.values = cc.first_values(False, 0.0, 0.0)
            self.source = "eerste start: standaardwaarden (geen oude instellingen gevonden)"
        elif mk.state in BAD or vat.state in BAD:
            return False  # old settings not there yet (start-up); try again on the next round
        else:
            self.values = cc.first_values(bool(flag and flag.state == "on"), float(mk.state), float(vat.state))
            self.source = "eerste start: uit opslag en btw van EV-Control Pro"
        await self._save()
        self.loaded = True
        self._watch_pro()
        self._notify()
        await self._opportunity_to_allin()
        return True

    async def _save(self) -> None:
        await self.store.async_save({"values": self.values, "source": self.source, "opp_allin": self.opp_allin,
                                     "opp_allin_v4": self.opp_allin_v4})

    @callback
    def add_opportunity_entity(self, ent: Any) -> None:
        """The v4 cheap-chance price entity (number.py) is there: convert it once when the contract is loaded."""
        if ent not in self._opp_entities:
            self._opp_entities.append(ent)
        self.hass.async_create_task(self._opportunity_to_allin())

    async def _opportunity_to_allin(self) -> None:
        """Once (fixed 23-11-2026): the cheap-chance price was a raw price; from now on it is
        all-in, the same as the prices the planner compares it with (charge_plan.py). The v4 setting is
        converted with the contract of now (contract_price.allin), so the plan does not change. The 21-11 run
        changed the v3 helper input_number.hesc_plan_opportunity_price instead; that helper is not touched.
        Runs when both the contract and the entity are there, whichever comes last; the flag is saved before
        the value is set, so it can never be converted twice."""
        if self.opp_allin_v4 or self._opp_busy or not self.loaded or not cp.ready():
            return
        ents = [e for e in self._opp_entities if getattr(e, "hass", None) is not None]
        if not ents:
            return  # the entity is not there yet; add_opportunity_entity calls again
        self._opp_busy = True
        try:
            now = dt_util.utcnow()
            todo = []
            for e in ents:
                old = getattr(e, "native_value", None)
                new = cp.allin(old, now) if isinstance(old, (int, float)) else None
                if new is None:
                    return  # no usable value or contract yet: try again later
                todo.append((e, old, new))
            self.opp_allin_v4 = True
            await self._save()
            for e, old, new in todo:
                if abs(new - old) > 1e-6:
                    e.set_from_logic(round(new, 4))
        finally:
            self._opp_busy = False

    def following(self) -> bool:
        """Pro leads right now (pro_source_present)."""
        return pro_source_present(self.hass)

    def leader(self) -> str:
        return PRO_SOURCE if self.following() else "EV-Control Pro"

    def _tracked(self) -> tuple[tuple[str, ...], tuple[str, ...]]:
        """The ids to follow: Pro's contract fields, and the two switches "connect to EMS"."""
        return (tuple(eid for eid, _ in _pro_ids(self.hass).values()),
                (hesc_ids.real(self.hass, HESC_EMS_SWITCH), _pro_switch(self.hass)))

    @callback
    def _subscribe(self) -> None:
        self._watched = fields, switches = self._tracked()

        @callback
        def _changed(_event: Event) -> None:
            if self.following():
                self.hass.async_create_task(self.async_copy_from_pro())

        @callback
        def _ems(_event: Event) -> None:  # an EMS switch changed: who leads may have changed
            self._check()
        unsubs = [async_track_state_change_event(self.hass, list(fields), _changed),
                  async_track_state_change_event(self.hass, list(switches), _ems)]
        self._unsub_pro = lambda: [u() for u in unsubs] and None

    @callback
    def _registry_changed(self, _event: Event) -> None:
        """An entity id changed, or Pro's entities were added: follow the new ids."""
        if self._unsub_pro is None or self._tracked() == self._watched:
            return
        self._unsub_pro()
        self._subscribe()
        self._check()

    @callback
    def _watch_pro(self) -> None:
        """Follow Pro's contract fields, and check every minute whether Pro (still) leads (EMS connection)."""
        if self._unsub_pro is None:
            self._subscribe()
        if self._unsub_reg is None:
            self._unsub_reg = self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self._registry_changed)
        if self._unsub_check is None:
            self._unsub_check = async_track_time_interval(self.hass, self._check, timedelta(minutes=1))
        self._check()

    @callback
    def _check(self, _now=None) -> None:
        now = self.following()
        if now:
            self.hass.async_create_task(self.async_copy_from_pro())
        if now != self._was_following:
            self._was_following = now
            self._notify()

    @callback
    def stop(self) -> None:
        for name in ("_unsub_pro", "_unsub_reg", "_unsub_check", "_retry"):
            fn = getattr(self, name)
            if fn:
                fn()
            setattr(self, name, None)

    async def async_copy_from_pro(self) -> None:
        """Copy Pro's contract settings (only what Pro shows; an unavailable field keeps HESC's value)."""
        changes: dict[str, Any] = {}
        for key, (eid, platform) in _pro_ids(self.hass).items():
            st = self.hass.states.get(eid)
            if st is None or st.state in ("unknown", "unavailable"):
                continue
            if platform == "switch":
                changes[key] = st.state == "on"
            elif platform == "number":
                try:
                    changes[key] = float(st.state)
                except ValueError:
                    continue
            else:
                changes[key] = st.state
        ok: dict[str, Any] = {}
        for k, v in changes.items():  # a value HESC cannot use is skipped, the rest is still copied
            try:
                ok.update({k: EXTRA[k](v)} if k in EXTRA else cc.clean({k: v}))
            except (ValueError, TypeError):
                continue
        new = {k: v for k, v in ok.items() if self.all_values().get(k) != v}
        if new or self.source != PRO_SOURCE:
            await self.async_set(new, source=PRO_SOURCE, from_pro=True)

    def all_values(self) -> dict[str, Any]:
        return {**cc.DEFAULTS, **EXTRA_DEFAULTS, **self.values}

    def model(self):
        c = self.hass.config
        loc = (c.latitude, c.longitude) if c.latitude is not None and c.longitude is not None else None
        return cc.price_model(self.values, str(c.time_zone), c.country, loc)

    async def async_set(self, changes: dict[str, Any], source: str = "aangepast", from_pro: bool = False) -> None:
        if self.following() and not from_pro:
            # Huisstijl: the contract stays in ONE place. While HESC follows Pro, a change made in
            # HESC goes to Pro's own setting (same key, _pro_ids); HESC then takes it over from Pro as always.
            ids = _pro_ids(self.hass)
            ctx = Context()  # (Pro besluit G) HESC puts its name on the call, so Pro's action log says "andere app: HESC"
            self.hass.data.setdefault(f"{PRO_DOMAIN}_door", {}).setdefault("apps", {})[ctx.id] = "EV-Control Pro"
            for key, value in changes.items():
                if key not in ids:
                    raise ValueError("EV-Control Pro volgt nu Batterijplan Pro; wijzig dit in Batterijplan Pro")
                eid, platform = ids[key]
                if platform == "switch":
                    await self.hass.services.async_call("switch", "turn_on" if value else "turn_off", {"entity_id": eid}, blocking=True, context=ctx)
                elif platform == "select":
                    await self.hass.services.async_call("select", "select_option", {"entity_id": eid, "option": value}, blocking=True, context=ctx)
                else:  # number, text
                    await self.hass.services.async_call(platform, "set_value", {"entity_id": eid, "value": value}, blocking=True, context=ctx)
            return
        extra = {k: EXTRA[k](v) for k, v in changes.items() if k in EXTRA}
        clean = cc.clean({k: v for k, v in changes.items() if k not in EXTRA})
        clean.update(extra)
        self.values.update(clean)
        self.source = source
        await self._save()
        self._notify()


def get_store(hass: HomeAssistant, entry_id: str) -> ContractStore:
    stores = hass.data.setdefault(DATA, {})
    if entry_id not in stores:
        stores[entry_id] = ContractStore(hass, entry_id)
        stores[entry_id].start()
    return stores[entry_id]


def _first(hass: HomeAssistant) -> ContractStore | None:
    stores = hass.data.get(DATA) or {}
    return next(iter(stores.values()), None)


@callback
def register(hass: HomeAssistant, entry_id: str) -> None:
    """Make the store for this entry and register the websocket commands once."""
    get_store(hass, entry_id)
    if hass.data.get(f"{DATA}_ws"):
        return
    hass.data[f"{DATA}_ws"] = True
    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_set)


def _payload(s: ContractStore) -> dict[str, Any]:
    from .contract import CONTRACT_RULES_HASH, SOURCE
    return {"values": s.all_values(), "defaults": cc.DEFAULTS, "options": cc.OPTIONS,
            "source": s.source, "rules": SOURCE, "rules_hash": CONTRACT_RULES_HASH,
            "leader": s.leader(),
            "country": cc.country(s.all_values(), s.hass.config.country),
            "contract": cc.contract(s.all_values())}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/contract/get"})
@websocket_api.async_response
async def ws_get(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    s = _first(hass)
    if s is None or not await s.async_load():
        connection.send_error(msg["id"], "not_ready", "EV-Control Pro contract settings are not loaded yet")
        return
    connection.send_result(msg["id"], _payload(s))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/contract/set",
                                  vol.Required("changes"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    s = _first(hass)
    if s is None or not await s.async_load():
        connection.send_error(msg["id"], "not_ready", "EV-Control Pro contract settings are not loaded yet")
        return
    try:
        await s.async_set(msg["changes"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], _payload(s))
