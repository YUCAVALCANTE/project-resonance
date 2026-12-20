import numpy as np
import pytest

from resonance.features import GAMMA, SCHEMAS, forecast, scenario
from resonance.mlp import fit, forward, gradients, predict
from resonance.research import interval, split
from resonance.simulation import network, pulse


def test_contracts():
    x = np.random.default_rng(5).normal(0, .01, (126, 12))
    a, change = scenario(x, 10, -.05)
    b = forecast(x, 5)
    assert len(a) == len(SCHEMAS["A"]) == 45
    assert len(b) == len(SCHEMAS["M4"]) == 32
    np.testing.assert_array_equal(a[:28], b[:28])
    np.testing.assert_allclose(change, pulse(network(x), -.05, gamma=GAMMA), atol=1e-15)
    assert b[29] >= b[28]
    with pytest.raises(ValueError):
        forecast(x[:-1], 5)


def test_gradient():
    rng = np.random.default_rng(9)
    params = [rng.uniform(.1, 1, shape) for shape in [(3, 4), 4, (4, 2), 2, (2, 1), 1]]
    x = rng.uniform(.1, 1, (7, 3))
    y = rng.normal(size=(7, 1))
    def loss():
        return np.mean((forward(x, params)[-1]-y)**2)
    for param, grad in zip(params, gradients(x, y, params)):
        for i in np.ndindex(param.shape):
            orig = param[i]
            param[i] = orig+1e-6
            plus = loss()
            param[i] = orig-1e-6
            minus = loss()
            param[i] = orig
            np.testing.assert_allclose(grad[i], (plus-minus)/2e-6, rtol=1e-5)


@pytest.mark.parametrize("key", ["A", "M4"])
def test_fit_and_reload(key, tmp_path):
    cols = SCHEMAS[key]
    x = np.random.default_rng(3).normal(size=(128, len(cols)))
    x[:, -1] = 1
    y = .2 + .01*x[:, 0]
    model = fit(x, y, key, 11, epochs=100)
    pred = predict(model, x, cols)
    assert np.mean((pred-y)**2) < y.var()
    path = tmp_path/"model.npz"
    np.savez(path, **model)
    with np.load(path, allow_pickle=False) as saved:
        np.testing.assert_array_equal(predict(saved, x, cols), pred)
    with pytest.raises(ValueError):
        predict(model, x, cols[::-1])


def test_temporal_gap():
    rows = np.zeros((41, 5))
    rows[:, 0] = np.r_[20061101+np.arange(20), 20061201+np.arange(20), 20070103]
    rows[:, 1] = rows[:, 0]
    rows[18, 1] = 20070103
    train, valid = split(rows, 2007, "B")
    assert len(train) == 19 and train[:, 1].max() < valid[0, 0]
    rows[0, 3] = rows[-1, 3] = 2
    train, valid = split(rows, 2007, "A")
    assert not (train[:, 3] == 2).any() and valid[0, 3] == 2
    with pytest.raises(ValueError):
        split(rows, 2019, "B")
    assert interval(np.ones(100), 20) == [1, 1]
