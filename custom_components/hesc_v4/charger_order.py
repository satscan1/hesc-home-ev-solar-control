"""Charger order: HESC alone switches the charger, always in the same order (BUG-2026-11-24).

("zonneladen gebeurt ALLEEN via HESC"):

* The charger's own solar mode (Wallbox `select.…_solar_charging`) is off by default. The Wallbox never decides by
  itself to charge, not on sun either.
* Every start of charging by HESC (grid charging of the plan, or a solar release): first the solar mode ON, read it
  back, only then resume the charger.
* Every stop by HESC: first the solar mode OFF, read it back, only then pause the charger.
* Outside charging by HESC the solar mode is off and the charger paused - also when there is no plan.
* The Wallbox cloud often answers with an error while the command did work: after every step HESC reads the state
  back and tries again when it did not work. Never a silent give-up: one push notification when a step does not
  take within MODE_WARN_S, and it keeps trying.

This module is pure (no Home Assistant). The coordinator keeps one state per car in its plan flow
(`flow["hescOrder"]`), asks `step()` every round and sends what it says; pausing and resuming the start/stop switch
go through the charger guard (charger_guard.py), which already reads back, retries and tells.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Final

RUN: Final = "run"  # HESC charges: solar mode on, charger running
REST: Final = "rest"  # HESC does not charge: solar mode off, charger paused
MODE_RETRY_S: Final = 60  # the Wallbox cloud shows a new mode after ~30-90 s: ask again after this long
MODE_WARN_S: Final = 300  # the mode still not there after this long: one push notification (keeps trying)
SWITCH_ASK_S: Final = 120  # ask the guard again for the switch after this long (it dedups an open wish)
REST_ASK_S: Final = 120  # HESC does not charge but the charger does (e.g. a late command): pause again
# The start/stop switch works at once, but a cloud charger shows the new status only about 90 s later. So after ANY
# switch command (on or off, by the order or the guard) no new switch command for SETTLE_S: not the same one (that
# would be judged on an old status) and never the opposite one. After that the status is fresh: judge it, and try again
# when it did not work.
SETTLE_S: Final = 120
PLUG_PAUSE_S: Final = 300  # 17-12-2026: pause once at plug-in when HESC does not charge, within this long after plugging in
SLACK_S: Final = 2  # a round is ~30 s and can come a few ms early
# (replaces 12:20): SOLAR charging (HESC releases solar charging): solar mode on, then
# resume. GRID charging (plan, "charge now"), day and night: solar mode OFF, then resume (in its eco mode a
# charger can take full power from the grid by day, or stay at its minimum current at night). Decided once when HESC
# starts charging and kept for that charge. Stopping is always: mode off, then pause. The charging current is
# current.py's, unchanged (follows the sun only while the sun is up, choice B 13:17).


@dataclass
class Step:
    commands: list[tuple[str, str]] = field(default_factory=list)  # ("mode", value) / ("switch", "on"|"off")
    notify: bool = False
    event: str | None = None
    detail: dict[str, Any] = field(default_factory=dict)


def norm(v: Any) -> str:
    return str(v or "").strip().lower()


def pick_values(options: Any, eco_values: list[str]) -> tuple[str | None, str | None]:
    """(solar value, off value) of the mode entity: the first option that is an eco value, and "off" (or else the
    first option that is not an eco value). None when the mode entity has no such option."""
    opts = [str(o) for o in options] if isinstance(options, list) else []
    eco = [norm(v) for v in eco_values if norm(v)]
    on_val = next((o for e in eco for o in opts if norm(o) == e), None)
    off_val = next((o for o in opts if norm(o) == "off"), None) or next((o for o in opts if norm(o) not in eco), None)
    return on_val, off_val


def step(st: dict[str, Any], *, want: str, now: float, mode: Any, on_val: str, off_val: str,
         plugged: bool, at_rest: bool, running: bool, sw_cmd_at: float | None = None, day: bool = True, plug_at: float | None = None) -> Step:
    """One round. `st` is changed in place. `mode` is the mode entity's state now; `at_rest` / `running` come from
    charger_guard (status and real power). `sw_cmd_at`: when HESC last sent a command to the start/stop switch
    (seconds, None = not known): within SETTLE_S of it no switch command at all. `day`: a RUN that starts now is
    solar charging (HESC's solar release) and uses the solar mode; False: grid charging, the mode stays off
    (decision 25-11-2026 13:10). `plug_at`: when the car was plugged in (seconds, None = not known): a REST order
    pauses the charger once at once, within PLUG_PAUSE_S of it, also when it does not draw power yet (17-12-2026:
    the Wallbox sometimes starts by itself at 8-11 kW when plugged in; waiting for that power is too late)."""
    out = Step()
    settled = sw_cmd_at is None or now - float(sw_cmd_at) >= SETTLE_S - SLACK_S
    if st.get("want") != want:
        st.clear()
        st.update({"want": want, "since": now, "modeAt": None, "modeTries": 0, "told": False, "swAt": None})
        out.event = "order_" + want
    st.setdefault("day", bool(day))  # also for a state kept from before this rule
    target = target_mode(st, on_val, off_val)
    m = norm(mode)
    if m in ("", "unknown", "unavailable", "none"):
        return out  # nothing to read back: wait (the guard still pauses a charger that charges)
    if m != norm(target):
        if st.get("modeAt") is None or now - st["modeAt"] >= MODE_RETRY_S - SLACK_S:
            out.commands.append(("mode", target))
            st["modeAt"], st["modeTries"] = now, (st.get("modeTries") or 0) + 1
            if st["modeTries"] > 1:
                out.event = out.event or "mode_retry"
                out.detail = {"attempt": st["modeTries"], "want": target, "mode": mode}
        if now - st["since"] >= MODE_WARN_S and not st.get("told"):
            st["told"] = True
            out.notify = True
        if want == REST and not at_rest and plugged and st["modeTries"] >= 2 and st.get("swAt") is None and settled:
            # the car charges and the mode did not switch off on the first try: pause it anyway (safety first)
            out.commands.append(("switch", "off"))
            st["swAt"] = now
        return out
    if st.get("modeTries"):
        out.event = out.event or "mode_confirmed"
        out.detail = {"tries": st["modeTries"], "seconds": round(now - st["since"]), "mode": mode}
        st["modeTries"] = 0
    if not plugged or not settled:
        return out  # not plugged, or a switch command was sent < SETTLE_S ago: the status is not fresh yet, wait
    if want == RUN and not running:
        if st.get("swAt") is None or now - st["swAt"] >= SWITCH_ASK_S - SLACK_S:
            out.commands.append(("switch", "on"))
            st["swAt"] = now
            out.event = out.event or "order_switch_on"
    elif want == REST and plug_at is not None and 0 <= now - float(plug_at) < PLUG_PAUSE_S and st.get("plugAt") != plug_at:
        # 17-12-2026: plugged in and HESC does not charge (no plan quarter, no solar release, no "charge now"): pause at once,
        # once per plug-in, before the Wallbox starts by itself; after this the rule below keeps it paused
        out.commands.append(("switch", "off"))
        st["swAt"], st["plugAt"] = now, plug_at
        out.event = out.event or "order_plug_pause"
    elif want == REST and not at_rest:
        # also when the charger starts later by itself (a resume the cloud carried out late): pause again, every round
        if st.get("swAt") is None or now - st["swAt"] >= REST_ASK_S - SLACK_S:
            out.commands.append(("switch", "off"))
            st["swAt"] = now
            out.event = out.event or "order_switch_off"
    return out


def target_mode(st: dict[str, Any], on_val: str, off_val: str) -> str:
    """The mode the order wants now: the solar value only for a RUN that started by day."""
    return on_val if st.get("want") == RUN and st.get("day", True) else off_val


def notice(want: str, mode: Any, target: str) -> tuple[str, str]:
    title = "Charger solar mode does not switch"
    msg = ("EV-Control Pro asked the charger to set its solar mode to " + str(target) + " but it still shows " + str(mode)
           + ". EV-Control Pro keeps trying. " + ("The charger stays paused meanwhile." if want == RUN
                                         else "The charger may charge from the grid meanwhile.")
           + " Please check the charger.")
    return title, msg
