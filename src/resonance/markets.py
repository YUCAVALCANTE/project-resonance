"""Rolling context only. Separate from prospective portfolios and model training."""
from datetime import date, timedelta
from math import isfinite, prod
from urllib.request import Request
from .brasil import SGS, fetch_sgs, index_prices, index_url, sgs
from .french import fetch
from .stocks import quotes


def metrics(values):
    if any(x is None or not isfinite(x) or x <= 0 for x in values):
        raise ValueError("Invalid series")
    peak = values[0]
    worst = 0
    for v in values:
        peak = max(peak,v)
        worst = min(worst,v/peak-1)
    return [round(values[-1]/values[0]-1,7),round(worst,7)]


def summarize(series, limit, carry=None):
    days = sorted(d for d in series[0] if d <= limit)
    if len(days)<253 or (limit-days[-1]).days>5:
        raise ValueError("Incomplete coverage")
    end = days[-1]
    ytd = max(d for d in days if d.year<end.year)
    periods = {}
    for key in ['21','63','252','YTD']:
        window = days[days.index(ytd):] if key=='YTD' else days[-int(key)-1:]
        results = [metrics([s[d] for d in window]) for s in series]
        if carry is not None:
            levels = [1.]
            for a,b in zip(window,window[1:]):
                if a not in carry:
                    raise ValueError("Missing daily rate")
                levels.append(levels[-1]*prod(1+v/100 for d,v in carry.items() if a<=d<b))
            results.insert(1,metrics(levels))
        periods[key] = dict(start=window[0].isoformat(), n=len(window)-1, values=results)
    return dict(end=end.isoformat(),periods=periods)


def usa(limit):
    series = []
    for symbol in ['SPY','GVIP','GURU']:
        req = Request('https://query1.finance.yahoo.com/v8/finance/chart/'+symbol+
                      '?range=2y&interval=1d',headers={'User-Agent':'Mozilla/5.0'})
        series.append(quotes(fetch(req),symbol))
    common = min(max(d for d,v in s.items() if d<=limit and v) for s in series)
    if (limit-common).days>5:
        raise ValueError('Stale adjusted prices')
    return summarize(series,common)


def brazil(limit):
    ix,fx,rates = {},{},{}
    for year in range(limit.year-(2 if limit.month<=2 else 1),limit.year+1):
        if year==limit.year and limit.month==1 and limit.day<2:
            continue
        ix.update(index_prices(fetch(index_url(year)),year))
        for code,table in [(1,fx),(11,rates)]:
            table.update(sgs(fetch_sgs(SGS.format(code,year,year),fetch)))
    result = summarize([ix,fx],limit,rates)
    days = sorted(d for d in ix if d <= limit)[-253:]
    # Pair both movements on the very same B3 dates, with no forward filling.
    moves = [dict(day=b.isoformat(), equity=round(100*(ix[b]/ix[a]-1),4),
                  dollar=round(100*(fx[b]/fx[a]-1),4)) for a,b in zip(days,days[1:])]
    result['stress'] = [min(moves,key=lambda r:r['equity']),
                        max(moves,key=lambda r:r['dollar']),
                        min(moves,key=lambda r:r['dollar'])]
    return result


def update(old,limit):
    result = {}
    for key,loader in [('us',usa),('br',brazil)]:
        last = old.get(key,{})
        try:
            row = loader(limit)
            if row['end']<last.get('end',''):
                raise ValueError("Regressive endpoint")
            result[key] = dict(row,ok=True)
        except Exception as exc:
            print(key,'benchmarks',type(exc).__name__,str(exc)[:75])
            result[key] = dict(last,ok=False)
    return result


if __name__=='__main__':
    import json
    from datetime import datetime
    from .forecast import LOCAL
    from pathlib import Path
    now = datetime.now(LOCAL)
    result = update({},now.date() if now.hour>=21 else now.date()-timedelta(days=1))
    print([(k,x.get('end'),x.get('ok')) for k,x in result.items()])
    if all(r['ok'] for r in result.values()):
        Path('docs/markets.json').write_text(json.dumps(result,indent=2)+'\n')
