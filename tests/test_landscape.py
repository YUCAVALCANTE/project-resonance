import json
from pathlib import Path

import numpy as np

from resonance.landscape import project
from resonance.mlp import fit


def test_recording_preserves_fit_and_projection_endpoints():
    rng = np.random.default_rng(42)
    x, y = rng.normal(size=(70, 45)), rng.normal(size=70)
    states = []
    reference = fit(x, y, "A", 11)
    recorded = fit(x, y, "A", 11, history=states)
    assert len(states) == 13
    for key in reference:
        np.testing.assert_array_equal(reference[key], recorded[key])
    origin, basis, points = project(states)
    np.testing.assert_allclose(basis @ basis.T, np.eye(2), atol=1e-10)
    for i in [0, -1]:
        actual = np.concatenate([p.ravel() for p in states[i]])
        np.testing.assert_allclose(origin + points[i] @ basis, actual, atol=1e-10)


def test_published_landscape():
    docs = Path(__file__).resolve().parents[1] / "docs"
    data = json.loads((docs / "landscape.json").read_text(encoding="utf8"))
    report = json.loads((docs / "validation.json").read_text(encoding="utf8"))
    assert data["source"] == report["source_sha256"]
    assert (data["seed"], data["year"], data["parameters"]) == (11, 2018, 2017)
    assert (data["train"], data["validation"]) == (432, 10)
    path, grid = np.array(data["path"]), np.array(data["grid"])
    assert path.shape == (101, 5) and grid.shape == (81, 81)
    assert np.isfinite(grid).all() and (grid > 0).all()
    assert np.isfinite(path).all() and (path[:, 2:] >= 0).all()
    assert (path[:, :2] >= data["lower"]).all()
    assert (path[:, :2] <= data["upper"]).all()
    np.testing.assert_allclose(path[[0, -1], 2], path[[0, -1], 3], atol=1e-8)
