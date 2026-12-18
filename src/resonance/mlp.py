"""Small NumPy regressor. All scales are fitted on training rows only."""
import numpy as np

from .features import SCHEMAS


def forward(x, params):
    a, b, c, d, e, f = params
    h = np.maximum(x@a+b, 0)
    g = np.maximum(h@c+d, 0)
    return h, g, g@e+f


def gradients(x, y, params):
    h, g, pred = forward(x, params)
    dz = 2*(pred-y)/len(x)
    dg = (dz@params[4].T)*(g > 0)
    dh = (dg@params[2].T)*(h > 0)
    return [x.T@dh, dh.sum(0), h.T@dg, dg.sum(0), g.T@dz, dz.sum(0)]


def fit(x, y, key, seed, epochs=12, history=None, pretrain=None):
    if x.shape != (len(y), len(SCHEMAS[key])) or not len(y):
        raise ValueError("Dimensão incompatível")
    rng = np.random.default_rng(seed)
    y = y.reshape(-1, 1) if key == "A" else np.log(y.reshape(-1, 1)+1e-8)
    scale = np.stack([x.mean(0), x.std(0)])
    scale[1, scale[1] < 1e-12] = 1
    target = np.array([y.mean(), max(y.std(), 1e-12)])
    x = (x-scale[0])/scale[1]
    y = (y-target[0])/target[1]
    params = []
    for n, k in [(x.shape[1], 32), (32, 16), (16, 1)]:
        params.extend([rng.normal(0, np.sqrt(2/n), (n, k)), np.zeros(k)])
    m, v = [[np.zeros_like(p) for p in params] for _ in range(2)]
    t = 0
    if history is not None:
        history.append([p.copy() for p in params])
    if pretrain is not None:
        px, py = pretrain
        px = (px-scale[0])/scale[1]
        py = (np.log(py[:, None]+1e-8)-target[0])/target[1]
    warm = 12 if pretrain is not None else 0
    for epoch in range(warm+epochs):
        inputs, labels = (px, py) if epoch < warm else (x, y)
        order = rng.permutation(len(inputs))
        for start in range(0, len(inputs), 64):
            ids = order[start:start+64]
            t += 1
            for i, grad in enumerate(gradients(inputs[ids], labels[ids], params)):
                m[i] = .9*m[i]+.1*grad
                v[i] = .999*v[i]+.001*grad**2
                params[i] -= .001*(m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.999**t))+1e-8)
        if history is not None:
            history.append([p.copy() for p in params])
    return dict(key=np.array(key), columns=np.array(SCHEMAS[key]), scale=scale, target=target,
                **{f"p{i}": p for i, p in enumerate(params)})


def predict(model, x, columns):
    key = str(model["key"])
    if (list(columns) != SCHEMAS[key] or list(model["columns"]) != list(columns)
            or x.ndim != 2 or x.shape[1] != len(columns) or not np.isfinite(x).all()):
        raise ValueError("Contrato de entrada incompatível")
    mu, sd = model["scale"]
    out = forward((x-mu)/sd, [model[f"p{i}"] for i in range(6)])[-1].ravel()
    center, spread = model["target"]
    out = center+spread*out
    return out if key == "A" else np.maximum(0, np.exp(out)-1e-8)
