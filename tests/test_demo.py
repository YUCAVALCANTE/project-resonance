import numpy as np
from resonance.simulation import network, portfolio, pulse, run


def test_compounding():
    np.testing.assert_allclose(portfolio(np.array([[1.1], [.9]])), [1.1, .99])


def test_graph():
    x = np.random.default_rng(1).normal(size=(800, 12))
    w = network(x)
    np.testing.assert_array_equal(w, w.T)
    assert not w.diagonal().any()
    assert (w >= 0).all()
    assert not pulse(w, 0).any()
    x[:-126] = 0
    np.testing.assert_array_equal(w, network(x))


def test_isolated():
    delta = pulse(np.zeros((12, 12)), -.05)
    np.testing.assert_allclose(np.exp(delta.sum(axis=0)), [1]*10 + [.95, 1])
    np.testing.assert_allclose(delta[1:], 0, atol=1e-14)


def test_paired():
    data = run(42)
    assert data == run(42)
    s = data["scenarios"]
    assert s[0]["var95"] < s[-5]["var95"] <= s[-5]["es95"]
    for scenario in s.values():
        assert np.all(np.diff(scenario["bands"], axis=0) >= 0)


def test_no_overshoot():
    # Com amortecimento crítico, uma queda nunca vira alta em nenhum setor e o
    # setor de origem volta ao equilíbrio sem oscilar.
    for seed in range(50):
        w = network(np.random.default_rng(seed).normal(size=(126, 12)))
        for sector in range(12):
            field = pulse(w, -.05, sector=sector).cumsum(axis=0)
            assert field.max() <= 1e-12
            assert np.all(np.diff(field[:, sector]) >= -1e-12)
