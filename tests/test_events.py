import json
from datetime import date, timedelta
from pathlib import Path

import numpy as np

from resonance.events import align, select, summary
from resonance.simulation import SHOCKS


def test_alignment_and_missing_endpoint():
    days = [date(2010,1,1)+timedelta(days=i) for i in range(22)]
    index = dict.fromkeys(days, 100.)
    index[days[1]] = 80.
    fx = dict.fromkeys(days, 5.)
    money = {days[1]: -.05}
    rows = align(money, index, fx)
    np.testing.assert_allclose(rows[0,2:], [-20,0,25,0,25,0,25,0])
    del fx[days[6]]
    assert not len(align(money, index, fx))


def test_selection_is_directional_and_inclusive():
    x = np.array([[2008, bp, -.2, .1] for bp in [-600,-500,-200,0,200,500,600]])
    assert list(select(x,-5)[:,1]) == [-600,-500]
    assert list(select(x,5)[:,1]) == [500,600]
    assert len(select(x,0)) == len(x)
    assert "stats" not in summary(x)
    assert summary(np.vstack([x,x]))["stats"][0][-2:] == [14,0]


def test_published_samples():
    docs = Path(__file__).resolve().parents[1]/"docs"
    panel = json.loads((docs/"events.json").read_text())
    assert set(panel["all"]) == set(map(str, SHOCKS))
    for key, row in panel["all"].items():
        assert panel["outside"][key]["n"] == row["n"]-row["in2008"]
        if row["n"] < panel["minimum"]:
            assert "stats" not in row
        else:
            assert len(row["stats"]) == 8
            for low, med, high, neg, pos in row["stats"]:
                assert low <= med <= high and neg+pos <= row["n"]
