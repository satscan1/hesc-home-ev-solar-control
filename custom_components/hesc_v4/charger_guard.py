"""Charger guard: a pause (or resume) of the charger is only done when the charger really stands still (or runs).

13-11-2026, Wallbox Pulsar Plus: the charger charged 11 kW from the grid for 48 minutes although the goal was
reached. HESC's pause (switch.turn_off) raised "Error communicating with Wallbox API" 8 times and the plan control
gave up after three tries (90 seconds); a real pause takes 1-2 minutes, and the Wallbox API gives the same error
when the charger is already in the asked state. Nothing told anyone that the car kept charging.

This module is pure (no Home Assistant): the coordinator keeps one "wish" per car in its plan flow
(`flow["hescGuard"]`) and asks `step()` every round what to do.

* Before a pause or resume command: `at_rest()` / `running()`. Already there: no command, nothing counted.
* After the command: wait `RETRY_S` (2 minutes: the status shows a command only after ~90 s), check, retry, for
  `WINDOW_S` (5 minutes, see there); the real charging power counts.
* Not there after the window: one push notification at once (`notice()`), then keep trying every `SLOW_RETRY_S`
  and tell again every `RENOTIFY_S` as long as the car still charges. Never a silent give up.

What counts as "the charger stands still": the charging power is below the "EV active" threshold, or the status
description says paused. A paused status with a power that is still high is only believed when the house does
not use that power (grid import + solar < 80 % of it): a charger that keeps reporting its old power for minutes
after a pause (practice test 19-10-2026) is not a charger that still charges.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Final

PAUSED_WORDS: Final = ("paused", "pause", "gepauzeerd", "pausiert", "suspended")
# A real pause takes 1-2 minutes, and HA only sees it when a cloud charger is polled; the status often needs about 90 s.
# So after a command HESC first waits RETRY_S before it judges or tries again, and never sends the opposite within that
# time (charger_order.SETTLE_S).
WINDOW_S: Final = 300  # two checks after a command (at 120 s and 240 s), then one push notification
RETRY_S: Final = 120  # was 30 (one try per round); the status needs ~90 s to show the result of a command
SLOW_RETRY_S: Final = 300  # after the window, while the car still charges
SLACK_S: Final = 2  # a HESC round is ~30 s but can come a few ms early: without this a 30 s retry waited 60 s
RENOTIFY_S: Final = 1800  # tell again after this long while the car still charges
STALE_FACTOR: Final = 0.8  # house use (grid + solar) needed to believe a power that the status calls paused
PAUSE: Final = "pause"
RESUME: Final = "resume"


def is_paused_text(status: Any) -> bool:
    text = str(status or "").strip().lower()
    return any(w in text for w in PAUSED_WORDS)


def at_rest(status: Any, power_w: float | None, active_w: float, house_w: float | None = None) -> bool:
    """True when the charger does not charge: power below the threshold, or the status says paused (and the house
    does not use that power, see the module text)."""
    if power_w is not None and power_w < active_w:
        return True
    if is_paused_text(status):
        if power_w is not None and house_w is not None and house_w >= STALE_FACTOR * power_w:
            return False  # the house really uses it: it charges, whatever the status says
        return True
    return False


def running(status: Any, power_w: float | None, active_w: float, switch_state: Any) -> bool:
    """True when the charger is (or is allowed to be) running: it draws power, or it is not paused and its
    start/stop switch is not off."""
    if power_w is not None and power_w >= active_w:
        return True
    if is_paused_text(status):
        return False
    return str(switch_state or "").lower() != "off"


def new_wish(kind: str, now: float) -> dict[str, Any]:
    return {"kind": kind, "since": now, "last": now, "tries": 1, "told": None, "told_n": 0}


@dataclass
class Step:
    action: str = "none"  # none | done | retry | notify
    event: str | None = None  # history event
    detail: dict[str, Any] | None = None


def step(wish: dict[str, Any], now: float, *, status: Any, power_w: float | None, active_w: float,
         switch_state: Any, house_w: float | None, keep_fast: bool = False) -> Step:
    """What to do this round for an open wish. `now` in seconds. Mutates the wish (tries, told).

    keep_fast (BUG-2026-11-24, live test 21:00): the fixed charger order wants this too (pause while HESC does
    not charge, resume while it does): keep trying every RETRY_S after the window instead of every SLOW_RETRY_S.
    The Wallbox cloud often carries out a command 1-2 minutes late, and then answers with an error."""
    kind = wish["kind"]
    if kind == PAUSE:
        ok = at_rest(status, power_w, active_w, house_w)
    else:
        ok = running(status, power_w, active_w, switch_state)
    if ok:
        return Step("done", "pause_confirmed" if kind == PAUSE else "resume_confirmed",
                    {"attempts": wish["tries"], "seconds": round(now - wish["since"])})
    waited = now - wish["since"]
    if waited < WINDOW_S:
        if now - wish["last"] >= RETRY_S - SLACK_S:
            wish["last"] = now
            wish["tries"] += 1
            return Step("retry", "pause_retry" if kind == PAUSE else "resume_retry", {"attempt": wish["tries"]})
        return Step()
    # after the window: the charger is not where HESC asked it to be
    if wish["told"] is None or now - wish["told"] >= RENOTIFY_S:
        wish["told"] = now
        wish["told_n"] += 1
        wish["last"] = now
        wish["tries"] += 1
        return Step("notify", "pause_failed" if kind == PAUSE else "resume_failed",
                    {"attempts": wish["tries"], "seconds": round(waited)})
    if now - wish["last"] >= (RETRY_S if keep_fast else SLOW_RETRY_S) - SLACK_S:
        wish["last"] = now
        wish["tries"] += 1
        return Step("retry", "pause_retry" if kind == PAUSE else "resume_retry", {"attempt": wish["tries"], "slow": not keep_fast})
    return Step()


def notice(kind: str, *, tries: int, power_w: float | None, status: Any, error: str | None) -> tuple[str, str]:
    """(title, message) in English; texts.py translates them (nl, de). No " · " in them (texts.py cuts there)."""
    err = (error or "none").replace(" · ", " - ").strip().rstrip(".") or "none"
    st = str(status or "unknown").replace(" · ", " - ").strip() or "unknown"
    if kind == PAUSE:
        pw = "unknown" if power_w is None else str(int(round(power_w)))
        return ("Charger does not pause",
                f"EV-Control Pro asked the charger to pause {tries} times but it still charges {pw} W (status: {st}). "
                f"Last error: {err}. Charging may continue outside the plan. Please check the charger.")
    return ("Charger does not resume",
            f"EV-Control Pro asked the charger to resume {tries} times but it is still paused (status: {st}). "
            f"Last error: {err}. The car may not charge as planned. Please check the charger.")
