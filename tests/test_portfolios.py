import json
from datetime import timedelta
from pathlib import Path

import numpy as np
import pytest

from resonance.portfolios import factors, START, END
from resonance.stocks import normalize, observe, US, BR, BASE


def test_mixed_carry_stops_before_close():
    next_day = START + timedelta(days=3)
    index = {START: 100, next_day: 110}
    fx = {START: 5, next_day: 4}
    rates = {START: .05, next_day: .1}
    assert factors(index, fx, rates, next_day) == [
        [START.isoformat(), 1, 1, 1], [next_day.isoformat(), 1.1, .8, 1.0005]]
    with pytest.raises(ValueError):
        factors(index, {}, rates, next_day)


def test_public_manifest():
    docs = Path(__file__).resolve().parents[1]/"docs"
    report = json.loads((docs/"portfolios.json").read_text())
    for region, names in [("us", US), ("br", [*BR, "IBOV"])]:
        assert report[region]["symbols"] == names
        rows = report[region]["rows"]
        assert len(rows) == 21 and rows[-1][0] == BASE.isoformat() < START.isoformat()
        assert [r[0] for r in rows] == sorted(set(r[0] for r in rows))
        assert rows[0][1:] == [1]*len(names)
        assert all(len(r) == len(names)+1 and min(r[1:]) > 0 for r in rows)
    etfs = report["etfs"]
    assert (etfs[0][0], etfs[-1][0]) == ("2022-12-30", "2025-12-31")
    np.testing.assert_allclose(etfs[-1][1:], [1.854976, 1.851834, 2.262874], atol=1e-6)


def test_coverage_and_freeze(monkeypatch):
    assert observe("us", BASE, []) == []
    with pytest.raises(ValueError):
        normalize({START: [0]})
    data = {BASE: [2], START: [4], START+timedelta(days=3): [5]}
    monkeypatch.setattr("resonance.stocks.america", lambda d: {k:v for k,v in data.items() if k<=d})
    rows = observe("us", START+timedelta(days=3), [])
    with pytest.raises(ValueError):
        observe("us", END, [])
    assert rows == [[START.isoformat(), 1], [(START+timedelta(days=3)).isoformat(), 1.25]]
    with pytest.raises(ValueError):
        observe("us", START, rows)
    from resonance.sessions import calendar
    final = [[d, 2] for d in calendar("br", END)]
    assert observe("br", END+timedelta(days=1), final) == final
