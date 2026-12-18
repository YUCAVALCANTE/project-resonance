"""Prospective study. Public factors relative to the first close, no raw quotes."""
from datetime import date
from math import prod

from .brasil import SGS, fetch_sgs, index_prices, index_url, sgs
from .french import fetch

START = date(2026, 12, 18)
END = date(2027, 6, 18)


def factors(index, dollar, rates, through):
    cutoff = min(END, through)
    days = sorted(d for d in index if START <= d <= cutoff)
    if cutoff < START:
        return []
    if not days or days[0] != START:
        raise ValueError("Fechamento inicial ausente")
    if any(d not in rates or d not in dollar for d in days):
        raise ValueError("Série incompleta")
    if min(dollar.values()) <= 0 or any(abs(r) >= 10 for r in rates.values()):
        raise ValueError("Câmbio ou taxa incompatível")
    rows = []
    for day in days:
        carry = prod(1 + r/100 for d, r in rates.items() if START <= d < day)
        rows.append([day.isoformat(), round(index[day]/index[START], 10),
                     round(dollar[day]/dollar[START], 10), round(carry, 10)])
    return rows


def track(through, previous):
    if through < START:
        return []
    if previous and previous[-1][0] == END.isoformat():
        return previous
    index, dollar, rates = {}, {}, {}
    from .sessions import calendar
    through = date.fromisoformat(calendar("br",through)[-1])
    for year in range(START.year, min(END, through).year+1):
        index.update(index_prices(fetch(index_url(year)), year))
        dollar.update(sgs(fetch_sgs(SGS.format(1, year, year), fetch)))
        rates.update(sgs(fetch_sgs(SGS.format(11, year, year), fetch)))
    rows = factors(index, dollar, rates, through)
    if not {r[0] for r in previous}.issubset(r[0] for r in rows):
        raise ValueError("Perda de cobertura")
    return rows
