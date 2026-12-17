import hashlib

import numpy as np

SECTORS = "NoDur Durbl Manuf Enrgy Chems BusEq Telcm Utils Shops Hlth Money Other".split()
PATHS, DAYS = 4096, 20
SHOCKS = tuple(i//10 if i % 10 == 0 else i/10 for i in range(-100, 101))
DT, KAPPA, GAMMA = 0.4, 0.25, 0.08


def network(history):
    corr = np.corrcoef(history[-126:].T)
    weights = np.maximum(corr, 0)
    np.fill_diagonal(weights, 0)
    weights[np.arange(len(weights))[:, None], weights.argsort()[:, :-3]] = 0
    return np.maximum(weights, weights.T)


def pulse(weights, shock, dt=DT, steps=DAYS, sector=SECTORS.index("Money")):
    lap = np.diag(weights.sum(axis=1)) - weights
    if dt <= 0 or dt * np.sqrt(KAPPA * np.linalg.eigvalsh(lap).max()) >= 2:
        raise ValueError("Passo instável")
    u = np.zeros((steps, len(weights)))
    u[0, sector] = np.log1p(shock)
    u[1] = u[0] - 0.5 * dt**2 * KAPPA * lap @ u[0]
    b = GAMMA * dt / 2
    for i in range(1, steps - 1):
        u[i+1] = (2*u[i] - (1-b)*u[i-1] - dt**2*KAPPA*lap @ u[i]) / (1+b)
    return np.diff(u, axis=0, prepend=np.zeros_like(u[:1]))


def portfolio(gross):
    return gross.mean(axis=-1).cumprod(axis=-1)


def bootstrap(history, seed, paths=PATHS):
    """Amostra quatro blocos de cinco sessões do histórico até o corte."""
    if len(history) < 5 or not np.isfinite(history).all():
        raise ValueError("Histórico insuficiente ou incompleto")
    starts = np.random.default_rng(seed).integers(len(history)-4, size=(paths, 4, 1))
    return history[(starts + np.arange(5)).reshape(paths, DAYS)]


def synthetic(seed):
    hist_rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(2)[0])
    return (hist_rng.normal(0.0002, 0.006, (800, 1))
               + hist_rng.normal(0, 0.005, (800, 4)).repeat(3, axis=1)
               + hist_rng.normal(0, 0.009, (800, 12)))


def run(seed):
    history = synthetic(seed)
    sim_rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(2)[1])
    w = network(history)
    cov = np.cov(history[-126:].T)
    drift = 0.05 / 252 - np.diag(cov) / 2
    log_returns = sim_rng.normal(size=(PATHS, DAYS, 12)) @ np.linalg.cholesky(cov).T + drift
    scenarios = {}
    for pct in SHOCKS:
        changes = pulse(w, pct / 100)
        values = portfolio(np.exp(log_returns + changes))
        loss = 100 * (1 - values[:, -1])
        var = np.quantile(loss, .95, method="linear")
        scenarios[pct] = {
            "var95": round(float(var), 6),
            "es95": round(float(loss[loss >= var].mean()), 6),
            "bands": np.quantile(100*values, [.05, .5, .95], axis=0).round(6).tolist(),
        }
    return {
        "mode": "DEMO", "source": "synthetic", "version": "0.1.0",
        "numpy": np.__version__, "seed": seed, "sessions": [1, 800],
        "sha256": hashlib.sha256(history.astype("<f8").tobytes()).hexdigest(),
        "sectors": SECTORS, "weights": "1/12 daily", "target": "Money",
        "window": 126, "paths": PATHS, "days": DAYS, "annual_drift": .05,
        "dt": DT, "gamma": GAMMA, "kappa": KAPPA, "beta": 1,
        "unit": "loss % / bands USD per 100", "scenarios": scenarios,
    }
