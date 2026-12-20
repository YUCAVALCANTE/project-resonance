import json
from pathlib import Path

import pytest

from resonance.snapshot import bcb, collect


def test_sgs():
    rows = [{"data": f"0{i}/11/2026", "valor": "5,01"} for i in range(1, 4)]
    assert bcb(json.dumps(rows), "1") == {"date": "2026-11-03", "value": 5.01}
    with pytest.raises(ValueError):
        bcb(json.dumps(rows[::-1]), "1")
    rows[-1]["valor"] = "NaN"
    with pytest.raises(ValueError):
        bcb(json.dumps(rows), "1")


def test_partial_failure_and_recovery():
    now = "2026-11-04T10:00:00+00:00"
    old = {"date": "2026-11-01", "value": 5.1, "ok": True, "updated": "2026-11-01"}
    def broken(_):
        raise TimeoutError()
    def same(_):
        return {"date": old["date"], "value": old["value"]}
    loaders = {"bad": broken, "ok": same, "stale": lambda _: {"date": "2026-10-01"}}
    prev = {k: old for k in loaders}
    data = collect(prev, loaders, now, lambda _: None)
    assert data["ok"] == old
    assert data["stale"] == data["bad"] == {**old, "ok": False}
    fixed = collect(data, {"bad": lambda _: {"date": "2026-11-03", "value": 5}}, now)
    assert fixed["bad"]["updated"] == now and fixed["bad"]["ok"]


def test_published_trace():
    root = Path(__file__).resolve().parents[1]/"docs"
    demo = json.loads((root/"demo.json").read_text())
    trace = json.loads((root/"trace.json").read_text())
    assert trace["synthetic_seed"] == demo["seed"]
    assert trace["cases"].keys() == demo["scenarios"].keys()
    for sample in trace["cases"].values():
        assert list(map(len, sample["layers"])) == [32, 16]
        for edges, m, n in zip(sample["links"], [6, 32, 16], [32, 16, 1]):
            assert all(0 <= i < m and 0 <= j < n for i, j, _ in edges)
            assert len(edges) <= 3*n
    from resonance.features import GAMMA
    from resonance.simulation import run
    assert trace["gamma"] == GAMMA
    reference = run(demo["seed"], gamma=GAMMA)["scenarios"]
    assert trace["reference"] == {str(k): v["var95"] for k, v in reference.items()}
