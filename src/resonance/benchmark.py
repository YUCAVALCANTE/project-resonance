"""Local end-to-end CPU timings for the 2018 A fold, excluding disk I/O."""
import argparse
from pathlib import Path
from time import perf_counter_ns

import numpy as np

from .features import GAMMA, SCHEMAS, scenario, simulate
from .french import FILES, block, read_csv
from .mlp import predict
from .research import split
from .simulation import SECTORS, network, pulse


def measure(folder, directory):
    table = block(read_csv((folder/FILES[0]).read_bytes()), SECTORS, "value")
    with np.load(directory/"features.npz", allow_pickle=False) as cache:
        train, valid = split(cache["A"], 2018, "A")
    with np.load(directory/"A-11.npz", allow_pickle=False) as archive:
        model = dict(archive)
    coef = np.linalg.lstsq(np.c_[np.ones(len(train)), train[:, 5:]], train[:, 2], rcond=None)[0]
    times = {k: [] for k in ("A", "linear", "MC256", "MC4096")}
    for row in valid:
        day = int(row[0])
        x = np.stack([table[k] for k in list(table)[:list(table).index(str(day))+1][-126:]])
        sector = np.argmin(row[33:45])
        for i in range(6):
            for method in times:
                start = perf_counter_ns()
                if method in ("A", "linear"):
                    features, _ = scenario(x, sector, -.05)
                    if method == "A":
                        predict(model, features[None, :], SCHEMAS["A"])
                    else:
                        _ = features@coef[1:] + coef[0]
                else:
                    changes = pulse(network(x), -.05, sector=sector, gamma=GAMMA)
                    simulate(x, [day, i, 4], int(method[2:]), changes)
                elapsed = (perf_counter_ns()-start)/1e6
                if i:
                    times[method].append(elapsed)
    for key, values in times.items():
        print(key, len(values), "median/p95 ms", np.quantile(values, [.5, .95]).round(3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--folder", type=Path, default=Path("private/us"))
    parser.add_argument("--directory", type=Path, default=Path("private/research"))
    args = parser.parse_args()
    measure(args.folder, args.directory)
