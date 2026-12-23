"""Reconcile B3 closes with supplementary dividend and split records."""
from datetime import date, datetime, timezone
from urllib.request import Request
import json
from math import isfinite, prod

from .french import fetch
from .sessions import Unsettled
from .stocks import BR, normalize


def read(blob, symbol, dates):
    payload = json.loads(blob)['chart']['result'][0]
    if payload['meta']['symbol'] != symbol+'.SA' or payload['meta']['currency'] != 'BRL':
        raise ValueError('Ativo divergente')
    def day(t):
        return datetime.fromtimestamp(t, timezone.utc).date()
    quotes = dict(zip(map(day,payload['timestamp']),payload['indicators']['quote'][0]['close'],strict=True))
    events = payload.get('events',{})
    if events.keys()-{'splits','dividends'}:
        raise ValueError('Evento complexo')
    ratios, dividends = {}, {}
    for row in events.get('splits',{}).values():
        d = day(row['date'])
        ratio = row['numerator']/row['denominator']
        if not isfinite(ratio) or ratio <= 0 or d in ratios:
            raise ValueError('Fator inválido')
        ratios[d] = ratio
    def future(d):
        return prod(r for t,r in ratios.items() if t>d)
    for row in events.get('dividends',{}).values():
        d = day(row['date'])
        if not dates[0] < d <= dates[-1]:
            continue
        if row['amount'] < 0 or not isfinite(row['amount']) or d in ratios:
            raise ValueError('Caixa ambíguo')
        dividends[d] = dividends.get(d,0)+row['amount']*future(d)
    if any(dates[0]<t<=dates[-1] and t not in dates for t in ratios.keys() | dividends.keys()):
        raise ValueError('Data ex fora do calendário')
    if quotes.get(dates[-1]) is None and all(quotes.get(d) is not None for d in dates[:-1]):
        raise Unsettled('Último fechamento ausente')
    return {d:(quotes[d]*future(d), ratios.get(d,1), dividends.get(d,0)) for d in dates}


def total_return(raw, loader=fetch):
    dates = sorted(raw)
    if not dates:
        return [], []
    adjusted = {d:[1.]*len(BR)+[raw[d][-1]] for d in dates}
    ledger = []
    for i,symbol in enumerate(BR):
        req = Request('https://query1.finance.yahoo.com/v8/finance/chart/'+symbol+
                      '.SA?range=1y&interval=1d&events=div%2Csplits',headers={'User-Agent':'Mozilla/5.0'})
        table = read(loader(req),symbol,dates)
        for j,d in enumerate(dates):
            reference,ratio,cash = table[d]
            if not isfinite(reference) or abs(reference-raw[d][i])>.015:
                raise ValueError('Preço incompatível com a B3')
            if not j:
                continue
            before = dates[j-1]
            factor = (ratio*raw[d][i]+cash)/raw[before][i]
            if abs(factor-1)>=.4:
                raise ValueError('Evento exige conferência')
            adjusted[d][i] = adjusted[before][i]*factor
            if cash or ratio!=1:
                ledger.append(dict(date=d.isoformat(),symbol=symbol,ratio=ratio,cash=cash,
                                   source='Yahoo Finance · '+symbol+'.SA'))
    return normalize(adjusted),ledger
