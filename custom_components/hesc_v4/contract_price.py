"""The price HESC plans and counts with: what the user really pays (choice B).

The contract store (contract_store.py) puts the current price model here as soon as it is loaded and
after every change; the planner (plan.py, fleet.py, charge_plan.py) and the charging costs (costs.py)
ask it for the all-in price of a quarter. Until the model is there they keep the raw price, exactly as
before. The rules are Batterijplan Pro's (contract package, shared codebase).
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

_model: Any = None


def set_model(model: Any) -> None:
    global _model
    _model = model


def ready() -> bool:
    return _model is not None


def _seconds(start: Any) -> float | None:
    if isinstance(start, (int, float)):
        return float(start) / 1000 if start > 1e11 else float(start)  # ms or s
    if isinstance(start, datetime):
        return start.timestamp()
    try:
        return datetime.fromisoformat(str(start)).timestamp()
    except (TypeError, ValueError):
        return None


def allin(raw_eur: Any, start: Any) -> float | None:
    """All-in price in EUR/kWh (or the currency of the source) of `raw_eur` in the quarter that starts at
    `start` (datetime, ISO text, or seconds/milliseconds). None when there is no model (yet) or no price."""
    if _model is None or raw_eur is None:
        return None
    t = _seconds(start)
    if t is None:
        return None
    try:
        from . import contract_config as cc
        return cc.buy_ct(_model, int(t), float(raw_eur)) / 100.0
    except (TypeError, ValueError, ArithmeticError):
        return None


def feed(raw_eur: Any, start: Any) -> float | None:
    """the contract's feed-in price in EUR/kWh in the quarter that starts at `start` (what a kWh of
    sun is worth: it could have been fed in). None when there is no model (yet) or no price."""
    if _model is None or raw_eur is None:
        return None
    t = _seconds(start)
    if t is None:
        return None
    try:
        from . import contract_config as cc
        return float(cc.sell_eur(_model, int(t), float(raw_eur)))
    except (TypeError, ValueError, ArithmeticError):
        return None


def allin_or_raw(raw_eur: Any, start: Any) -> Any:
    v = allin(raw_eur, start)
    return raw_eur if v is None else v
