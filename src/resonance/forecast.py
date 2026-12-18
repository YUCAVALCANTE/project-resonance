"""Immutable forecast issues, followed by separate maturity records."""
from collections import defaultdict
from datetime import date, timedelta, timezone, datetime
import json
import os
import numpy as np

from .brasil import index_prices,index_url
from .french import digest,fetch
from .sessions import sessions

LOCAL = timezone(timedelta(hours=-3))
FIRST = date(2026,12,17)


def forecast(levels):
    x = np.asarray(levels[-61:],float)
    if len(x)!=61 or not np.isfinite(x).all() or x.min()<=0:
        raise ValueError('Histórico insuficiente')
    r = x[1:]/x[:-1]-1
    return {'EWMA':round(float(100*np.sqrt(252*np.average(r*r,weights=.94**np.arange(59,-1,-1)))),6),
            'rolling':round(float(100*np.sqrt(252)*r[-20:].std(ddof=1)),6)}


def monthly(issues, outcomes):
    groups = defaultdict(list)
    for key, row in outcomes.items():
        groups[row['end'][:7]].append({m:abs(v-row['actual']) for m,v in issues[key]['predictions'].items()})
    return {month:{'n':len(rows),'mae':{m:round(float(np.mean([r[m] for r in rows])),6)
            for m in rows[0]}} for month,rows in sorted(groups.items())}


def issue(old, prices, now):
    local = now.astimezone(LOCAL)
    limit = local.date() if local.hour>=19 else local.date()-timedelta(days=1)
    if limit.year>2027:
        raise ValueError('Atualizar calendário')
    expected = sessions('br',limit,FIRST)
    days = sorted(d for d in prices if d<=limit)
    if not expected or not days or days[-1].isoformat()!=expected[-1]:
        raise ValueError('Fechamento ainda indisponível')
    if [d.isoformat() for d in days if d>=FIRST] != expected:
        raise ValueError('Lacuna no índice')
    issues = dict(old.get('issues',{}))
    outcomes = dict(old.get('outcomes',{}))
    key = expected[-1]
    next_days = sessions('br',local.date(),days[-1]+timedelta(days=1))
    if key not in issues and (not next_days or (len(next_days)==1 and local.hour<10)):
        levels = [prices[d] for d in days[-61:]]
        issues[key] = dict(issued=now.isoformat(timespec='seconds'), cutoff=key,
            hash=digest(json.dumps(list(zip([d.isoformat() for d in days[-61:]],levels))).encode()),
            predictions=forecast(levels),code=os.getenv('GITHUB_SHA','local'),run=os.getenv('GITHUB_RUN_ID'),
            version='br-live-1',unit='% a.a.', horizon=20)
    for i,k in enumerate(expected[:-20]):
        if k not in issues or k in outcomes:
            continue
        window = expected[i:i+21]
        x = np.array([prices[date.fromisoformat(t)] for t in window])
        outcomes[k] = dict(end=window[-1],actual=round(float((x[1:]/x[:-1]-1).std(ddof=1)*np.sqrt(252)*100),6),
                           hash=digest(x.astype('<f8').tobytes()), scored=now.isoformat(timespec='seconds'))
    regimes = {}
    for key, row in outcomes.items():
        label = 'higher' if issues[key]['predictions']['rolling'] >= 25 else 'lower'
        regimes.setdefault(label, {})[key] = row
    return dict(issues=issues,outcomes=outcomes,months=monthly(issues,outcomes),
                regimes={k:monthly(issues,group) for k,group in regimes.items()},
                missed=[k for k in expected if k not in issues])


def refresh(old,now):
    today = now.astimezone(LOCAL).date()
    prices = {}
    for year in range(FIRST.year,today.year+1):
        if year>FIRST.year and not sessions('br',today,date(year,1,1)):
            continue
        prices.update(index_prices(fetch(index_url(year)),year))
    return issue(old,prices,now)
