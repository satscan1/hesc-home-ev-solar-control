"""The series of the chart "Zonverwachting en realisatie · auto".

EV-Control Pro keeps the solar power, the forecast and the charging power of each car itself, as the mean of every 5 minutes (time-weighted, a value
counts from its moment until the next one), for the last 12 hours. The chart reads that list from the attribute ``reeks`` of ``sensor.hesc_v4_solar_series``
instead of asking the history of Home Assistant at every opening and every 5 minutes (as Batterijplan Pro does for its own charts: its own series, filled
once from the recorder).

- Own storage like ``contract_store.py`` (a ``Store``, written at most once a minute).
- After a start the gaps are filled once from the recorder (``get_significant_states``), with the rules of Batterijplan Pro's ``geschiedenis.py``
  (``waarde``, ``gemiddeld`` and ``reeks`` below are a copy of those). It waits for the recorder and tries again at once, after 1, 3 and 10 minutes.
- A value outside 0 to 50000 W (or not a number) is no value, as in the chart before.
Nothing here changes charging or settles anything: it only draws a line.
"""
from __future__ import annotations

import asyncio
import logging
import time
from bisect import bisect_right
from datetime import timedelta
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import ids as hesc_ids
from .const import DOMAIN
from .entity import device_info

_LOGGER = logging.getLogger(__name__)

STEP = 300  # seconds per point
SPAN_S = 12 * 3600  # what the chart shows
KEEP_S = SPAN_S + 3 * STEP  # what is kept
SAMPLE = timedelta(seconds=15)
MAX_W = 50000.0
MAX_AGE_S = 6 * 3600  # a held value older than this is no value (the sensor was away)
PAUZES = (0, 60, 180, 600)  # seconds before each try to fill the gaps from the recorder
SENSOR_ID = "sensor.hesc_v4_solar_series"
KEYS = ("zon", "verwachting", "ev1", "ev2")
ZON, FORECAST = "sensor.hesc_v4_pv_power_diagnostic", "sensor.hesc_v4_forecast_power_diagnostic"
EV_POWER = {"ev1": "sensor.hesc_v4_ev1_ev_charging_power", "ev2": "sensor.hesc_v4_ev2_ev_charging_power"}
EV1_OLD = "sensor.hesc_v4_charging_power_diagnostic"  # the old v2 diagnostic, as the chart had it
NAMES = {"nl": "Zongrafiek-reeks (diagnose)", "de": "Solargrafik-Reihe (Diagnose)", "en": "Solar chart series (diagnostic)"}


# ---- copy of Batterijplan Pro's geschiedenis.py (waarde, gemiddeld, reeks): the same rules for a held value
def waarde(serie: list[tuple[float, float]], t: float) -> float | None:
    """The value that holds at moment ``t`` (the last one at or before it), None when there is none or it is too old."""
    if not serie:
        return None
    i = bisect_right([x[0] for x in serie], t) - 1
    if i < 0 or t - serie[i][0] > MAX_AGE_S:
        return None
    return serie[i][1]


def gemiddeld(serie: list[tuple[float, float]], t0: float, t1: float) -> float | None:
    """The mean over ``t0`` to ``t1``, weighted by time (a value counts from its moment until the next one); None when nothing is known in that time."""
    if not serie or t1 <= t0:
        return None
    tijden = [x[0] for x in serie]
    som = secs = 0.0
    t = t0
    i = bisect_right(tijden, t0) - 1
    while t < t1:
        nxt = tijden[i + 1] if i + 1 < len(tijden) else t1
        eind = min(max(nxt, t), t1)
        w = serie[i][1] if i >= 0 and t - serie[i][0] <= MAX_AGE_S else None
        if w is not None and eind > t:
            som += w * (eind - t)
            secs += eind - t
        t = eind if eind > t else t1
        i += 1
    return som / secs if secs > 0 else None


def reeks(states: list[Any]) -> list[tuple[float, float]]:
    """From the states of the recorder (objects with ``state`` and ``last_updated``) to a series in W; what is no number, or outside 0..50000 W, is left out."""
    out: list[tuple[float, float]] = []
    for s in states or []:
        try:
            v = float(s.state)
        except (TypeError, ValueError):
            continue
        if v != v or not 0 <= v <= MAX_W:
            continue
        out.append((float(s.last_updated.timestamp()), v))
    return sorted(out)


def geldig(state: Any) -> float | None:
    """The value of a state of an entity in W, None when it is no number or outside 0..50000 W."""
    try:
        v = float(state)
    except (TypeError, ValueError):
        return None
    return v if v == v and 0 <= v <= MAX_W else None


def vul_gaten(punten: dict[str, dict[int, float | None]], reeksen: dict[str, list[tuple[float, float]]], t0: int, t1: int) -> int:
    """Fill the buckets from ``t0`` up to ``t1`` that a series does not have yet from the series of the recorder; returns how many were filled. A bucket without any known value stays absent."""
    n = 0
    for k, serie in reeksen.items():
        mijn = punten.setdefault(k, {})
        for b in range(t0, t1, STEP):
            if b in mijn:
                continue
            v = gemiddeld(serie, b, b + STEP)
            if v is not None:
                mijn[b] = round(v)
                n += 1
    return n


def als_lijst(punten: dict[str, dict[int, float | None]], t_van: int) -> dict[str, list[list[Any]]]:
    """The attribute: per series a list of ``[bucket start (s), W or None]`` sorted by time, from ``t_van`` on."""
    return {k: [[b, v] for b, v in sorted(p.items()) if b >= t_van] for k, p in punten.items()}


class ZonReeks:
    """Per config entry: the series of the chart, the storage and the sampling every 15 seconds."""

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        self.hass = hass
        self.store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry_id}.zonreeks")
        self.punten: dict[str, dict[int, float | None]] = {k: {} for k in KEYS}
        self.sensor: ZonReeksSensor | None = None
        self._open: int | None = None  # start of the bucket that is filling
        self._last: float | None = None
        self._acc: dict[str, list[float]] = {k: [0.0, 0.0] for k in KEYS}  # sum of value x seconds, seconds
        self._unsubs: list[Any] = []
        self._started = False

    # ---- the entities that are read now
    def ids(self) -> dict[str, str | None]:
        s = self.hass.states
        real = lambda e: hesc_ids.real(self.hass, e)  # noqa: E731
        ev1 = real(EV_POWER["ev1"])
        ev1 = ev1 if s.get(ev1) is not None else real(EV1_OLD)
        ev2 = real(EV_POWER["ev2"])
        return {"zon": real(ZON), "verwachting": real(FORECAST), "ev1": ev1, "ev2": ev2 if s.get(ev2) is not None else None}

    # ---- start, storage
    async def async_start(self) -> None:
        if self._started:
            return
        self._started = True
        try:
            saved = await self.store.async_load()
        except Exception:  # noqa: BLE001 - a broken file is no reason to stop
            _LOGGER.warning("EV-Control Pro: the series of the solar chart could not be read, starting empty", exc_info=True)
            saved = None
        if isinstance(saved, dict):
            for k, lst in (saved.get("reeks") or {}).items():
                if k in self.punten and isinstance(lst, list):
                    for p in lst:
                        try:
                            self.punten[k][int(p[0])] = None if p[1] is None else float(p[1])
                        except (TypeError, ValueError, IndexError):
                            continue
        now = time.time()
        self._open = int(now // STEP) * STEP
        self._last = now
        self._trim(now)
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, SAMPLE))
        self._unsubs.append(async_call_later(self.hass, PAUZES[0], self._vul))
        self._publish()

    @callback
    def stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()
        self._started = False

    def _trim(self, now: float) -> None:
        grens = int(now) - KEEP_S
        for k in self.punten:
            for b in [b for b in self.punten[k] if b < grens]:
                del self.punten[k][b]

    def _data(self) -> dict[str, Any]:
        return {"stap": STEP, "reeks": {k: [[b, v] for b, v in sorted(p.items())] for k, p in self.punten.items()}}

    def _publish(self) -> None:
        self.store.async_delay_save(self._data, 60)
        if self.sensor is not None and self.sensor.hass is not None:
            self.sensor.async_write_ha_state()

    # ---- sampling: a value counts from its moment until the next sample
    @callback
    def _tick(self, _now: Any = None) -> None:
        if self._open is None or self._last is None:
            return
        now = time.time()
        waarden = {k: (geldig(self.hass.states.get(e).state) if e and self.hass.states.get(e) is not None else None) for k, e in self.ids().items()}
        t = self._last
        gesloten = False
        while t < now:
            eind = min(now, self._open + STEP)
            for k, v in waarden.items():
                if v is not None:
                    self._acc[k][0] += v * (eind - t)
                    self._acc[k][1] += eind - t
            t = eind
            if t >= self._open + STEP:  # the bucket is complete
                for k in KEYS:
                    som, secs = self._acc[k]
                    if secs > 0:
                        self.punten[k][self._open] = round(som / secs)
                    elif k in ("zon", "verwachting") or self.punten[k]:
                        self.punten[k][self._open] = None  # the series is there but this bucket has no value
                    self._acc[k] = [0.0, 0.0]
                self._open += STEP
                gesloten = True
        self._last = now
        if gesloten:
            self._trim(now)
            self._publish()

    # ---- once after the start: the gaps from the recorder, as Batterijplan Pro does
    async def _vul(self, _now: Any = None, poging: int = 0) -> None:
        gelukt = False
        try:
            from homeassistant.components import recorder  # noqa: PLC0415
            from homeassistant.components.recorder import history  # noqa: PLC0415
            inst = recorder.get_instance(self.hass)
            try:
                await asyncio.wait_for(asyncio.shield(inst.async_db_connected), 60)
            except asyncio.TimeoutError:
                raise RuntimeError("the recorder is not ready yet") from None
            ids = {k: e for k, e in self.ids().items() if e}
            if not ids:
                raise RuntimeError("the sources are not known yet")
            now = time.time()
            t1 = int(self._open if self._open is not None else now // STEP * STEP)
            t0 = (int(now - SPAN_S) // STEP) * STEP
            van, eind = dt_util.utc_from_timestamp(t0 - 1800), dt_util.utc_from_timestamp(now)
            raw = await inst.async_add_executor_job(
                lambda: history.get_significant_states(self.hass, van, eind, sorted(set(ids.values())), include_start_time_state=True, significant_changes_only=False, minimal_response=False, no_attributes=True))
            reeksen = {k: reeks((raw or {}).get(e, [])) for k, e in ids.items()}
            n = vul_gaten(self.punten, reeksen, t0, t1)
            gelukt = True
            self._trim(time.time())
            self._publish()
            _LOGGER.info("EV-Control Pro: the series of the solar chart: %s points filled from the history (try %s)", n, poging + 1)
        except Exception as err:  # noqa: BLE001 - only a drawing aid
            _LOGGER.warning("EV-Control Pro: the history for the solar chart could not be read yet (try %s): %s", poging + 1, err)
            _LOGGER.debug("EV-Control Pro: the history could not be read", exc_info=True)
        nxt = poging + 1
        if nxt < len(PAUZES) and self._started:
            wacht = PAUZES[nxt] if gelukt else min(PAUZES[nxt], 30)

            async def _opnieuw(_n: Any) -> None:
                await self._vul(None, nxt)

            self._unsubs.append(async_call_later(self.hass, wacht, _opnieuw))


class ZonReeksSensor(SensorEntity):
    """``sensor.hesc_v4_solar_series``: the state is the end of the last complete bucket; the attribute ``reeks`` has the lists (kept out of the recorder)."""

    _attr_should_poll = False
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:chart-areaspline"
    _unrecorded_attributes = frozenset({"reeks"})

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._mgr = get_reeks(hass, entry.entry_id)
        self._attr_unique_id = f"{entry.entry_id}_solar_series"
        self._attr_name = NAMES.get(str(getattr(hass.config, "language", "en") or "en")[:2], NAMES["en"])
        self._attr_device_info = device_info(entry.entry_id)
        self.entity_id = SENSOR_ID

    @property
    def native_value(self):
        o = self._mgr._open
        return dt_util.utc_from_timestamp(o) if o else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        m = self._mgr
        t_van = int(time.time()) - SPAN_S - STEP
        return {"stap": STEP, "reeks": als_lijst(m.punten, t_van), "span_s": SPAN_S}

    async def async_added_to_hass(self) -> None:
        self._mgr.sensor = self
        self.async_on_remove(self._mgr.stop)
        await self._mgr.async_start()

    async def async_will_remove_from_hass(self) -> None:
        if self._mgr.sensor is self:
            self._mgr.sensor = None


def get_reeks(hass: HomeAssistant, entry_id: str) -> ZonReeks:
    store = hass.data.setdefault(f"{DOMAIN}_zonreeks", {})
    if entry_id not in store:
        store[entry_id] = ZonReeks(hass, entry_id)
    return store[entry_id]
