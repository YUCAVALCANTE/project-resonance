"""Trace the trained A network on the synthetic scenario grid."""
import argparse
import json
from pathlib import Path

import numpy as np

from .features import GAMMA, SCHEMAS, scenario
from .mlp import forward, predict
from .simulation import SECTORS, SHOCKS, run, synthetic


def links(signal, weight, groups=None):
    contributions = signal[:, None]*weight
    if groups:
        contributions = np.add.reduceat(contributions, groups, axis=0)
    result = []
    for col, values in enumerate(contributions.T):
        for row in np.argsort(-np.abs(values))[:3]:
            if values[row]:
                result.append([int(row), col, round(float(values[row]), 6)])
    return result


def trace(model, seed=42):
    x = synthetic(seed)[-126:]
    params = [model[f"p{i}"] for i in range(6)]
    mu, sd = model["scale"]
    cases = {}
    for n in SHOCKS:
        features, _ = scenario(x, SECTORS.index("Money"), n/100)
        pred = predict(model, features[None, :], SCHEMAS["A"])[0]
        z = (features-mu)/sd
        h, g, _ = forward(z, params)
        cases[str(n)] = {
            "layers": [h.round(6).tolist(), g.round(6).tolist()],
            "links": [links(z, params[0], [0, 12, 24, 28, 40, 43]),
                      links(h, params[2]), links(g, params[4])],
            "var95": round(100*float(pred), 6)
        }
    # A rede A aprendeu com a onda do protocolo 1. A comparação no site usa o
    # Monte Carlo com o mesmo atrito, e não o simulador público atual.
    reference = run(seed, gamma=GAMMA)["scenarios"]
    return {"model": "A", "seed": int(model["seed"]), "cutoff": int(model["training_cutoff"]),
            "synthetic_seed": seed, "gamma": GAMMA, "cases": cases,
            "reference": {str(n): reference[n]["var95"] for n in SHOCKS}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("weights", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with np.load(args.weights, allow_pickle=False) as archive:
        output = trace(archive)
    args.output.write_text(json.dumps(output, separators=(",", ":"), allow_nan=False)+"\n")
