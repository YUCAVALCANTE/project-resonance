"""Frozen US evaluation. Never used by the regular validation workflow."""
import argparse
import json
from pathlib import Path
import numpy as np

from .features import SCHEMAS, build, past
from .french import FILES, digest
from .research import SEEDS, errors, split, metrics, interval

SOURCE = '0c26ec29d943a559afe70205947e7053ab5d97687c808dea7da5fb0958c76d08'
REGISTER = '74e2dcc98eded175b08054d5220153d61dc509da'


def synthetic_training():
    rng = np.random.default_rng(42)
    x = (rng.normal(.0002, .006, (512, 146, 1))
         + rng.normal(0, .005, (512, 146, 4)).repeat(3, axis=2)
         + rng.normal(0, .009, (512, 146, 12)))
    x *= rng.uniform(.5, 2, (512, 1, 1))
    return np.array([past(a[:126]) for a in x]), x[:, 126:].mean(2).std(1, ddof=1)*np.sqrt(252)


def econometric(dates, returns, train, test):
    pos = np.searchsorted(dates, train[:, 0])
    cut = np.searchsorted(dates, test[:, 0])
    history = returns[pos[0]:pos[-1]+1]
    level = history.var(ddof=1)
    r2 = returns**2
    def regressors(indices):
        return np.array([[1, *[r2[i+1-h:i+1].mean() for h in (1, 5, 20)]] for i in indices])
    coef = np.linalg.lstsq(regressors(pos), train[:, 2]**2, rcond=None)[0]
    har = np.sqrt(np.maximum(regressors(cut)@coef, 0))
    var = level
    daily = []
    for r in r2[:cut[-1]+1]:
        var = .02*level+.06*r+.92*var
        daily.append(var)
    ahead = level+(np.array(daily)[cut]-level)*np.mean(.98**np.arange(20))
    return {'HAR': har, 'GARCH': np.sqrt(252*ahead)}


def supplement(cache, train, test, synthetic):
    from .mlp import fit, predict
    cols = SCHEMAS['M1']
    guesses = []
    for seed in SEEDS:
        model = fit(train[:, 5:33], train[:, 2], 'M1', seed, pretrain=synthetic)
        guesses.append(predict(model, test[:, 5:33], cols))
    est = econometric(cache['dates'], cache['portfolio'], train, test)
    est['M5'] = np.array(guesses).T
    return {k: 100*(v.reshape(len(test), -1)-test[:, 2:3]) for k, v in est.items()}


def run(cache):
    if str(cache['sha256']) != SOURCE:
        raise ValueError("A fonte diverge do registro")
    result = dict(source=SOURCE, seeds=SEEDS, protocol=REGISTER, numpy=np.__version__)
    warm = synthetic_training()
    for task in ('A', 'B'):
        pool, years, regimes = [], {}, []
        for year in range(2019, 2026):
            train, test = split(cache[task], year, task, final=True)
            if train[:, 1].max() >= test[0, 0]:
                raise ValueError('Sobreposição temporal')
            err = errors(cache[task], task, year, None, final=True)
            if task == 'B':
                err.update(supplement(cache, train, test, warm))
                regimes.extend(test[:, 3] > np.median(train[:, 3]))
            pool.append(err)
            years[year] = dict(n=len(test), last_label=int(train[:, 1].max()),
                               first=int(test[0, 0]), last=int(test[-1, 0]), metrics=metrics(err))
        joined = {k: np.concatenate([e[k] for e in pool]) for k in pool[0]}
        out = dict(annual=years, aggregate=metrics(joined), n=sum(y['n'] for y in years.values()),
                   ensemble=metrics({k:v.mean(1, keepdims=True) for k,v in joined.items()}))
        if task == 'B':
            out['regimes'] = {key:metrics({k:v[np.array(regimes)==flag] for k,v in joined.items()})
                              for key,flag in [('high',True),('low',False)]}
            out['paired'] = {}
            for key in ('M1','EWMA'):
                diff = abs(joined['M4']).mean(1)-abs(joined[key]).mean(1)
                out['paired'][key] = dict(delta=diff.mean(), ci20=interval(diff,20), ci60=interval(diff,60))
            out['passed'] = all(row[c][1] < 0 for row in out['paired'].values() for c in ('ci20','ci60'))
        result[task] = out
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if digest((args.folder/FILES[0]).read_bytes()) != SOURCE or args.output.exists():
        raise ValueError('Fonte alterada ou resultado já existente')
    path = args.folder/'final.npz'
    if not path.exists():
        build(args.folder,path,final=True)
    with np.load(path,allow_pickle=False) as cache:
        report = run(cache)
    with args.output.open('x',encoding='utf8') as f:
        json.dump(report,f,allow_nan=False,indent=2)
        f.write('\n')
