"""Two-dimensional section of the training objective for the 2018 A fold."""
import argparse
import json
from pathlib import Path

import numpy as np

from .mlp import fit, forward
from .research import split


def project(states):
    # Contain both endpoints. The orthogonal axis maximizes residual variation.
    matrix = np.array([np.concatenate([a.ravel() for a in s]) for s in states])
    delta = matrix-matrix[0]
    first = delta[-1]/np.linalg.norm(delta[-1])
    residual = delta - np.outer(delta @ first, first)
    second = np.linalg.svd(residual, full_matrices=False)[2][0]
    if (delta @ second).sum() < 0:
        second *= -1
    basis = np.stack([first, second])
    return matrix[0], basis, delta @ basis.T


def build(folder, size=81):
    with np.load(folder/"features.npz", allow_pickle=False) as archive:
        train, valid = split(archive["A"], 2018, "A")
        source = str(archive["sha256"])
    states = []
    ids = list(range(45))
    model = fit(train[:, 5:][:, ids], train[:, 2], "A", 11, epochs=100, history=states)
    with np.load(folder/"A-11.npz", allow_pickle=False) as saved:
        for k, a in model.items():
            if a.dtype.kind in "US":
                np.testing.assert_array_equal(a, saved[k])
            else:
                np.testing.assert_allclose(a, saved[k], rtol=1e-8, atol=1e-10)
    origin, basis, points = project(states)
    center, scale = model["target"]
    mu, sd = model["scale"]
    x = (train[:, 5:]-mu)/sd
    z = (valid[:, 5:]-mu)/sd
    target = (train[:, 2]-center)/scale

    def loss(params):
        return np.mean((forward(x, params)[-1].ravel()-target)**2)

    boundaries = np.cumsum([a.size for a in states[0]])[:-1]

    def at(point):
        blocks = np.split(origin + point @ basis, boundaries)
        return loss([b.reshape(a.shape) for b, a in zip(blocks, states[0])])

    path = []
    for xy, params in zip(points, states):
        predictions = forward(z, params)[-1].ravel()*scale+center
        mae = 100*np.abs(predictions-valid[:, 2]).mean()
        path.append([*xy, at(xy), loss(params), mae])
    padding = np.ptp(points, axis=0)*[.18, .55]
    lower, upper = points.min(0)-padding, points.max(0)+padding
    xs, ys = np.linspace(lower, upper, size).T
    grid = [[at(np.array([u,v])) for u in xs] for v in ys]
    return dict(seed=11, year=2018, train=len(train), validation=len(valid),
                source=source, parameters=len(origin), lower=lower.round(8).tolist(),
                upper=upper.round(8).tolist(), path=np.round(path, 8).tolist(),
                grid=np.round(grid, 8).tolist())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--folder", type=Path, default=Path("private/research"))
    parser.add_argument("--output", type=Path, default=Path("docs/landscape.json"))
    args = parser.parse_args()
    args.output.write_text(json.dumps(build(args.folder), separators=(",", ":"), allow_nan=False)+"\n")
