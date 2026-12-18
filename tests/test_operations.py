from datetime import date, datetime, timedelta
import json

import pytest
from resonance.sessions import calendar, feed, sessions
from resonance.portfolios import START, END
from resonance.forecast import issue, LOCAL
from resonance.income import total_return
from resonance.stocks import BR


def test_calendar_and_delayed():
    assert calendar('us', END)[-1]=='2027-06-17'
    assert calendar('br', END)[-1]=='2027-06-18'
    assert calendar('br',date(2027,1,1))[-1]=='2026-12-30'
    held=feed('us', START, {}, lambda:[[START.isoformat(),1]])
    assert held['state']=='active'
    delayed=feed('us',date(2026,12,21),held,lambda:held['rows'])
    assert not delayed['ok'] and delayed['rows']==held['rows']
    rows=[[k,1] for k in calendar('us',END)]
    assert feed('us', END, delayed, lambda: rows)['state']=='closed'
    assert not feed('br', END, {}, lambda:rows)['ok']


def test_future():
    first=date(2026,12,17)
    days=list(map(date.fromisoformat,sessions('br',date(2027,2,1),first)))
    prices={first-timedelta(days=i):100+i for i in range(61)}
    prices.update({d:100+i for i,d in enumerate(days)})
    def at(i):
        return datetime.combine(days[i],datetime.min.time(),tzinfo=LOCAL).replace(hour=20)
    old=issue({},prices,at(0))
    assert not issue(old,prices,at(19))['outcomes']
    new=issue(old,prices,at(20))
    assert new['issues'][first.isoformat()]==old['issues'][first.isoformat()]
    assert new['months']['2027-01']['n']==1 and len(new['missed'])==19
    assert new['regimes']['lower']==new['months']
    del prices[days[1]]
    with pytest.raises(ValueError):
        issue(new,prices,at(21))


def test_split_and_dividend():
    days=[date(2026,12,i) for i in (21,22,23)]
    times=[datetime.combine(d,datetime.min.time(),tzinfo=LOCAL).timestamp() for d in days]
    def loader(req):
        symbol=req.full_url.split('/')[-1].split('?')[0]
        row=dict(meta=dict(symbol=symbol,currency='BRL'),timestamp=times,
                 indicators=dict(quote=[dict(close=[50,49,49])]),
                 events=dict(dividends={'a':dict(date=times[1],amount=1)},
                             splits={'b':dict(date=times[2],numerator=2,denominator=1)}))
        return json.dumps(dict(chart=dict(result=[row])))
    raw={d:[p]*len(BR)+[200] for d,p in zip(days,[100,98,49])}
    rows,events=total_return(raw,loader)
    assert rows[-1][1:]==[1]*(1+len(BR)) and len(events)==2*len(BR)
    raw[days[0]][0]=103
    with pytest.raises(ValueError):
        total_return(raw,loader)


def test_empty_cache_response():
    from urllib.error import HTTPError
    from urllib.parse import parse_qs
    from resonance.brasil import SGS, fetch_sgs
    calls = []
    def server(url):
        calls.append(url)
        if len(calls)<3:
            raise HTTPError(url,304,'Not Modified',{},None)
        return b'complete'
    assert fetch_sgs(SGS.format(1,2026,2026),server)==b'complete'
    assert len(set(calls))==3
    assert all(parse_qs(u.split('?')[1])==parse_qs(calls[0].split('?')[1]) for u in calls)


def test_current_ipca():
    from resonance.br_train import recent_ipca
    from resonance.brasil import sgs
    y = 2026
    rows = [dict(data=f'01/{m:02d}/{y}',valor='0.10') for m in range(1,12)]
    rows.append(dict(data=f'01/12/{y-1}',valor='0.25'))
    assert len(sgs(recent_ipca(y,lambda _:json.dumps(rows),date(y,12,17))))==11
    with pytest.raises(ValueError):
        recent_ipca(y,lambda _:json.dumps(rows[1:]),date(y,12,17))
