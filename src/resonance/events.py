"""Descriptive event study. No forecasting or causal interpretation."""
import argparse
import json
from datetime import date
from pathlib import Path

import numpy as np

from .brasil import SGS, index_prices, index_url, sgs
from .french import FILES, SECTORS, block, digest, fetch, read_csv
from .simulation import SHOCKS

HORIZONS = (0, 1, 5, 20)
MIN_CASES = 10


def align(money, index, fx):
    # Count horizons in B3 sessions even when exchange-rate observations are missing.
    dates = sorted(index)
    rows = []
    for i in range(1, len(dates)-max(HORIZONS)):
        day = dates[i]
        if day not in money or not np.isfinite(money[day]):
            continue
        values = []
        for h in HORIZONS:
            start = day if h else dates[i-1]
            end = dates[i+h]
            if start not in fx or end not in fx:
                break
            values.extend(100*(series[end]/series[start]-1) for series in (index, fx))
        else:
            rows.append([day.year, round(money[day]*10000), *values])
    return np.array(rows, dtype=float)


def summary(rows):
    result = {"n": len(rows), "in2008": int((rows[:, 0] == 2008).sum()),
              "years": len(np.unique(rows[:, 0]))}
    if len(rows) >= MIN_CASES:
        # Columns are Ibovespa, USD/BRL for each horizon.
        x = rows[:, 2:]
        q = np.quantile(x, [.25, .5, .75], axis=0).T
        result["stats"] = np.c_[q, (x < 0).sum(axis=0), (x > 0).sum(axis=0)].round(4).tolist()
    return result


def select(rows, shock):
    if not shock:
        return rows
    bp = round(shock*100)
    return rows[rows[:, 1] <= bp] if shock < 0 else rows[rows[:, 1] >= bp]


def build(us, br, online):
    blob = (us/FILES[0]).read_bytes()
    sectors = block(read_csv(blob), SECTORS, "value")
    money = {date.fromisoformat(k): v[SECTORS.index("Money")] for k, v in sectors.items()
             if "20030101" <= k < "20190101"}
    index, fx = {}, {}
    hashes = {"us": digest(blob)}
    br.mkdir(parents=True, exist_ok=True)
    for year in range(2003, 2019):
        for name, url, series in [(f"i{year}.json", index_url(year), index),
                                  (f"1-{year}.json", SGS.format(1, year, year), fx)]:
            path = br/name
            data = fetch(url) if online else path.read_bytes()
            values = index_prices(data, year) if series is index else sgs(data)
            if len(values) < 230 or any(d.year != year or v <= 0 for d,v in values.items()):
                raise ValueError(name)
            if online:
                path.write_bytes(data)
            series.update(values)
            hashes[name] = digest(data)
    rows = align(money, index, fx)
    panel = {"horizons": HORIZONS, "minimum": MIN_CASES, "hashes": hashes}
    for key, sample in (("all", rows), ("outside", rows[rows[:, 0] != 2008])):
        panel[key] = {str(n): summary(select(sample, n)) for n in SHOCKS}
    return panel


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--us", type=Path, default=Path("private/us"))
    parser.add_argument("--br", type=Path, default=Path("private/br"))
    parser.add_argument("--online", action="store_true")
    parser.add_argument("--output", type=Path, default=Path("private/events.json"))
    args = parser.parse_args()
    args.output.write_text(json.dumps(build(args.us, args.br, args.online), allow_nan=False,
                                      separators=(",", ":"))+"\n", encoding="utf8")
