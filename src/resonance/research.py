"""Expanding validation. Report aggregate errors only, in percentage points."""
import json
from pathlib import Path

import numpy as np

from .features import SCHEMAS, build
from .mlp import fit, predict

SEEDS = (11, 23, 37, 53, 71)


def split(rows, year, study, *, final=False):
    years_allowed = range(2019, 2026) if final else range(2007, 2019)
    if year not in years_allowed or np.max(rows[:, :2]) >= years_allowed.stop*10000:
        raise ValueError("Período fora da validação")
    years = rows[:, 0]//10000
    valid = years == year
    # At least 20 intervening decisions, even when the label is instantaneous.
    cutoff = np.unique(rows[years < year, 0])[-20] if study == "B" else year*10000
    train = (rows[:, 0] < cutoff) & (rows[:, 1] < year*10000)
    if study == "A":
        train &= rows[:, 3] != 2
        valid &= rows[:, 3] == 2
    if not train.any() or not valid.any():
        raise ValueError("Janela vazia")
    return rows[train], rows[valid]


def errors(rows, study, year, directory, *, final=False):
    train, valid = split(rows, year, study, final=final)
    x, z = train[:, 5:], valid[:, 5:]
    y = train[:, 2]
    if study == "A":
        coef = np.linalg.lstsq(np.c_[np.ones(len(x)), x], y, rcond=None)[0]
        estimates = {"linear": np.c_[np.ones(len(z)), z]@coef, "MC256": valid[:, 4]}
        keys = ["A"]
    else:
        estimates = {"rolling": valid[:, 3], "EWMA": valid[:, 4]}
        keys = ["M1", "M2", "M3", "M4"]
    for key in keys:
        cols = SCHEMAS[key]
        ids = [SCHEMAS[key if study == "A" else "M4"].index(c) for c in cols]
        guesses = []
        for seed in SEEDS:
            model = fit(x[:, ids], y, key, seed, epochs=100 if study == "A" else 12)
            guesses.append(predict(model, z[:, ids], cols))
            if year == 2018:
                np.savez(directory/f"{key}-{seed}.npz", **model, seed=seed,
                         training_cutoff=int(train[-1, 0]), label_end=int(train[-1, 1]))
        estimates[key] = np.array(guesses).T
    return {k: 100*(np.asarray(v).reshape(len(valid), -1)-valid[:, 2:3])
            for k, v in estimates.items()}


def interval(delta, size):
    rng = np.random.default_rng(42)
    n = len(delta)
    starts = rng.integers(n-size+1, size=(1000, (n+size-1)//size))
    indices = (starts[:, :, None]+np.arange(size)).reshape(1000, -1)[:, :n]
    return np.quantile(delta[indices].mean(axis=1), [.025, .975]).round(5).tolist()


def metrics(errors, paired=False):
    result = {}
    for key, e in errors.items():
        absolute = np.abs(e)
        item = dict(mae=float(absolute.mean()), rmse=float(np.sqrt((e**2).mean())),
                    p95=float(np.quantile(absolute, .95)))
        if paired and key != "M1":
            delta = absolute.mean(axis=1)-np.abs(errors["M1"]).mean(axis=1)
            item.update(delta=float(delta.mean()), ci20=interval(delta, 20), ci60=interval(delta, 60))
        result[key] = item
    return result


def validate(folder, directory):
    directory.mkdir(parents=True, exist_ok=True)
    cache = directory/"features.npz"
    build(folder, cache)
    return evaluate(cache, directory)


def evaluate(cache: Path, directory: Path):
    report = dict(seeds=SEEDS, version=1, numpy=np.__version__)
    with np.load(cache, allow_pickle=False) as data:
        report["source_sha256"] = str(data["sha256"])
        for study in ["A", "B"]:
            rows = data[study]
            years = {}
            for year in range(2007, 2019):
                years[year] = errors(rows, study, year, directory)
            pooled = {k: np.concatenate([v[k] for v in years.values()]) for k in years[2007]}
            report[study] = {"n": len(next(iter(pooled.values()))),
                             "annual": {yr: metrics(e) for yr, e in years.items()},
                             "aggregate": metrics(pooled, study == "B")}
    (directory/"report.json").write_text(json.dumps(report, indent=2, allow_nan=False))
    return report
