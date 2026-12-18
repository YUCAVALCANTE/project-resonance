"""Cash equity calendars for the registered study. Dates in exchange local time."""
from datetime import date, timedelta
from .portfolios import START, END

CLOSED = {
    'us': set('2026-12-25 2027-01-01 2027-01-18 2027-02-15 2027-03-26 2027-05-31 2027-06-18'.split()),
    'br': set('2026-12-24 2026-12-25 2026-12-31 2027-01-01 2027-02-08 2027-02-09 2027-03-26 2027-04-21 2027-05-27 2027-09-07 2027-10-12 2027-11-02 2027-11-15 2027-12-24 2027-12-31'.split())
}


def sessions(market, through, start=START):
    result = []
    while start <= through:
        if start.weekday() < 5 and start.isoformat() not in CLOSED[market]:
            result.append(start.isoformat())
        start += timedelta(days=1)
    return result


def calendar(market, through):
    return sessions(market, min(through, END))


def check(market, rows, through):
    expected = calendar(market, through)
    if [r[0] for r in rows] != expected:
        raise ValueError('Pregões incompletos ou calendário divergente')


def feed(market, through, held, loader):
    dates = calendar(market, through)
    last = calendar(market, END)[-1]
    old = held.get('rows', [])
    result = {'expected': dates[-1] if dates else None, 'closing': last}
    try:
        if not dates:
            if old:
                raise ValueError('Relógio regressivo')
            return dict(result, ok=True, rows=[], state='waiting')
        if old and old[-1][0] == last and held.get('state')=='closed':
            check(market, old, through)
            return dict(held, **result, state='closed', ok=True)
        rows = loader()
        check(market, rows, through)
        if rows[:len(old)] != old:
            result['revision'] = True
        return dict(result, rows=rows, ok=True, state='closed' if dates[-1]==last else 'active')
    except Exception as exc:
        print(market, type(exc).__name__)
        return dict(held, **result, rows=old, ok=False, state='delayed')
