"""Protocol v1. The registered final evaluation requires explicit opt-in."""
import numpy as np

from .french import FILES, block, digest, read_csv
from .simulation import DAYS, DT, KAPPA, SECTORS, network

# Atrito da onda congelado no protocolo 1. O simulador público passou a usar o
# amortecimento crítico (simulation.critical_damping), mas os estudos A e B
# foram registrados e avaliados com este valor e não podem mudar.
GAMMA = 0.08

HISTORY = ([f"return20_{s}" for s in SECTORS] + [f"vol20_{s}" for s in SECTORS]
           + ["vol60", "drawdown126", "mean_corr", "max_eigen"])
WAVES = ["peak", "energy"]
BR = ["return20", "vol20", "vol60", "drawdown60"]
SCHEMAS = {
    "BR0": BR, "BR1": BR + ["fx_log20", "selic20", "ipca"],
    "A": HISTORY + ["shock_"+s for s in SECTORS] + ["kappa", "gamma", "beta"] + WAVES,
    "M1": HISTORY, "M2": HISTORY + ["var", "es"], "M3": HISTORY + WAVES,
    "M4": HISTORY + ["var", "es"] + WAVES,
}


def past(x):
    if x.shape != (126, 12) or not np.isfinite(x).all():
        raise ValueError("Esperados 126 pregões completos de 12 setores")
    p = x.mean(axis=1)
    wealth = np.r_[1, (1+p).cumprod()]
    corr = np.corrcoef(x.T)
    return np.r_[(1+x[-20:]).prod(axis=0)-1, x[-20:].std(axis=0, ddof=1)*np.sqrt(252),
                 p[-60:].std(ddof=1)*np.sqrt(252), wealth[-1]/wealth.max()-1,
                 corr[np.triu_indices(12, 1)].mean(), np.linalg.eigvalsh(corr)[-1]]


def waves(x):
    # One column per independent unit impulse.
    w = network(x)
    lap = np.diag(w.sum(axis=1)) - w
    field = np.empty((DAYS, 12, 12))
    field[0] = np.eye(12)
    field[1] = field[0] - .5 * DT**2 * KAPPA * lap
    b = GAMMA * DT / 2
    for i in range(1, DAYS-1):
        field[i+1] = (2*field[i] - (1-b)*field[i-1] - DT**2*KAPPA*lap@field[i])/(1+b)
    velocity = (field[-1]-field[-2])/DT
    energy = .5*(velocity**2 + KAPPA*field[-1]*(lap@field[-1])).sum(axis=0)
    peak = np.abs(field*(1-np.eye(12))).max(axis=(0, 1))
    return np.diff(field, axis=0, prepend=np.zeros_like(field[:1])), peak, energy


def simulate(x, seed, count, changes=0):
    cov = np.cov(x.T) + 1e-10*np.eye(12)
    rng = np.random.default_rng(seed)
    noise = rng.standard_normal((count, DAYS, 12)) @ np.linalg.cholesky(cov).T
    gross = np.exp(noise + .05/252 - np.diag(cov)/2 + changes)
    loss = 1 - gross.mean(axis=2).prod(axis=1)
    q = np.quantile(loss, .95)
    return q, loss[loss >= q].mean()


def scenario(x, sector, shock):
    delta, peak, energy = waves(x)
    amp = np.log1p(shock)
    impulses = np.eye(12)[sector]*shock
    features = np.r_[past(x), impulses, KAPPA, GAMMA, 1, peak[sector]*abs(amp),
                     energy[sector]*amp**2]
    return features, delta[:, :, sector]*amp


def forecast(x, seed):
    _, peak, energy = waves(x)
    amp = np.log(.95)
    return np.r_[past(x), simulate(x, seed, 1000), peak.mean()*abs(amp), energy.mean()*amp**2]


def build(folder, output, *, final=False):
    blob = (folder/FILES[0]).read_bytes()
    table = block(read_csv(blob), SECTORS, "value")
    end = "20251231" if final else "20181231"
    dates = np.array([int(k) for k in table if "19980101" <= k <= end])
    returns = np.stack([table[str(k)] for k in dates])
    if not np.isfinite(returns).all() or dates[0]//10000 != 1998 or dates[-1] != int(end):
        raise ValueError("Cobertura histórica incompleta")
    p = returns.mean(axis=1)
    a, b = [], []
    for i in range(125, len(dates)-DAYS):
        day = int(dates[i])
        if day < 20000101:
            continue
        x = returns[i-125:i+1]
        future = p[i+1:i+1+DAYS].std(ddof=1)*np.sqrt(252)
        ewma = np.average(p[i-125:i+1]**2, weights=.94**np.arange(125, -1, -1))
        b.append(np.r_[day, dates[i+DAYS], future, p[i-19:i+1].std(ddof=1)*np.sqrt(252),
                       np.sqrt(252*ewma), forecast(x, [day, 1])])
        if day//100 != dates[i+1]//100:
            for j, shock in enumerate((-.02, -.10, -.05)):
                sector = (len(a)//3 + j*4) % 12
                features, delta = scenario(x, sector, shock)
                label = simulate(x, [day, j, 2], 4096, delta)[0]
                short = simulate(x, [day, j, 3], 256, delta)[0]
                a.append(np.r_[day, day, label, j, short, features])
    np.savez(output, A=a, B=b, sha256=digest(blob), dates=dates, portfolio=p)
