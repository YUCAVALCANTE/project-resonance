"""Exploratory controls, separate from the reserved protocol."""
from datetime import date
from pathlib import Path
import json
import numpy as np
from . import events as e
from .french import FACTORS, FILES, block, read_csv
from .stocks import BASE, BR, america, brazil, cotahist
from .simulation import synthetic, network, pulse, bootstrap, PATHS, DAYS, SECTORS


def historical(us, br):
    s = block(read_csv((us/FILES[0]).read_bytes()), SECTORS, 'value')
    f = block(read_csv((us/FILES[1]).read_bytes()), FACTORS)
    m = {date.fromisoformat(k): v[SECTORS.index('Money')] for k,v in s.items()
         if '20030101' <= k < '20190101'}
    ix, fx = {}, {}
    for year in range(2003,2019):
        ix.update(e.index_prices((br/f'i{year}.json').read_bytes(),year))
        fx.update(e.sgs((br/f'1-{year}.json').read_bytes()))
    days = sorted(ix)
    eligible = [i for i in range(1,len(days)-20) if days[i] in m and np.isfinite(m[days[i]])
                and all(days[i+h] in fx for h in [-1,0,1,5,20])]
    rows = e.align(m,ix,fx)
    assert np.array_equal(rows[:,1],[round(m[days[i]]*10000) for i in eligible])
    market = np.array([sum(f[days[i].strftime('%Y%m%d')][[0,3]]) for i in eligible])
    event = np.flatnonzero(rows[:,1]<=-500)
    control = np.flatnonzero(rows[:,1]>-500)
    kept, pairs = [], []
    for j in event:
        if not kept or eligible[j]-eligible[kept[-1]]>20:
            kept.append(j)
        peers = control[rows[control,0]==rows[j,0]]
        k = peers[np.argmin(abs(market[peers]-market[j]))]
        if abs(market[k]-market[j])<=.005:
            pairs.append((j,k))
    a,b = np.array(pairs).T
    years = rows[event,0]
    groups = [event,event[years!=2008],event[~np.isin(years,[2008,2009])],kept,a,b,control]
    return dict(years={str(int(y)):int((years==y).sum()) for y in np.unique(years)},
                unique=len(set(b)),groups=[e.summary(rows[g]) for g in groups])


def sensitivity(br):
    source = json.loads(Path('docs/portfolios.json').read_text())
    data = brazil(BASE,br)
    for month in range(6,12):
        prices = cotahist((br/f'M{month:02d}2026.zip').read_bytes(),BR)
        for d in {k[0] for k in prices}:
            data[d] = [prices[d,k]['close'] for k in BR]
    result = {}
    for key,table in [('br',data),('us',america(BASE,Path('private')))]:
        frame = source[key]
        x = np.array([table[d][:8] for d in sorted(table)[-127:]])
        assert len(x)==127 and np.allclose(x[-21:]/x[-21], [r[1:9] for r in frame['rows']])
        r = x[1:]/x[:-1]-1
        def low(y):
            return sorted(np.argsort(y.std(axis=0,ddof=1))[:4].tolist())
        base = low(r[-20:])
        result[key] = dict(symbols=frame['symbols'][:8], currency='BRL' if key=='br' else 'USD',
                           weights=[[.2 if i in base else .05 for i in range(8)],[.125]*8,
                                    [.05 if i in base else .2 for i in range(8)]],
                           changed=sum(low(np.delete(r[-20:],j,0))!=base for j in range(20)),
                           windows={str(n):low(r[-n:]) for n in (20,60,126)})
    return result


def losses(logs, change, weights):
    return 100*(1-(np.exp(logs+change)@weights).prod(axis=1))


def lab():
    h = synthetic(42)
    w = network(h)
    order = np.random.default_rng(42).permutation(12)
    graphs = [w,0*w,w[np.ix_(order,order)]]
    cov = np.cov(h[-126:].T)
    def draws(seed):
        rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(2)[1])
        return rng.normal(size=(PATHS,DAYS,12))@np.linalg.cholesky(cov).T+(.05/252-np.diag(cov)/2)
    weights = np.full((12,3),[1/12,1/11,.6/11])
    weights[SECTORS.index('Money')] = [1/12,0,.4]
    cases = {}
    samples = [draws(42),bootstrap(h,42)]
    for pct in (-10,-5,-2,0,5,10):
        case = []
        for graph in graphs:
            delta = pulse(graph,pct/100)
            risk = []
            for sample in samples:
                loss = losses(sample,delta,weights)
                var = np.quantile(loss,.95,axis=0)
                es = [x[x>=q].mean() for x,q in zip(loss.T,var)]
                risk.append(np.array([var,es]).T.round(6).tolist())
            case.append(dict(effect=(100*np.expm1(delta.cumsum(0))).round(6).tolist(),risk=risk))
        cases[str(pct)] = case
    paired = {}
    for pct in (-5,-10):
        changes = [pulse(g,pct/100) for g in graphs[:2]]
        diffs = []
        for seed in range(42,72):
            sample = draws(seed)
            a,b = [np.quantile(losses(sample,d,weights[:,0]),.95) for d in changes]
            diffs.append(a-b)
        paired[str(pct)] = np.round([np.mean(diffs),min(diffs),max(diffs)],7).tolist()
    return dict(names=SECTORS,graphs=np.round(graphs,5).tolist(),cases=cases,paired=paired,
                corr=np.corrcoef(h[-126:].T).round(5).tolist(),seed=42,paths=PATHS)


if __name__=='__main__':
    br = Path('private/br')
    out = dict(history=historical(Path('private/review_us'),br),selection=sensitivity(br),**lab())
    Path('docs/crisis.json').write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')
