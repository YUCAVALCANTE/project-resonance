from datetime import date, timedelta
import json
from pathlib import Path

import pytest

from resonance import markets


def test_windows():
    days = [date(2025, 12, 1)+timedelta(days=i) for i in range(300)]
    levels = {d:100+i for i,d in enumerate(days)}
    rates = dict.fromkeys(days,1)
    row = markets.summarize([levels,levels],days[-1],rates)
    assert row['periods']['YTD']['start']=='2025-12-31'
    for n in [21,63,252]:
        period = row['periods'][str(n)]
        assert period['n']==n
        assert period['values'][0][0]==pytest.approx(399/(399-n)-1,abs=1e-7)
        assert period['values'][1][0]==pytest.approx(1.01**n-1)
    assert markets.metrics([100,125,100,120])==[.2,-.2]
    del rates[days[-2]]
    with pytest.raises(ValueError):
        markets.summarize([levels],days[-1],rates)
    with pytest.raises(ValueError):
        markets.summarize([levels],days[-1]+timedelta(days=7))


def test_snapshot(monkeypatch):
    old = json.loads(Path('docs/markets.json').read_text())
    def missing(limit):
        raise OSError()
    monkeypatch.setattr(markets,'usa',missing)
    monkeypatch.setattr(markets,'brazil',lambda limit:dict(end='2020-01-01'))
    data=markets.update(old,date(2026,12,18))
    assert len(old['br']['stress'])==3
    assert all(row['day']<=old['br']['end'] for row in old['br']['stress'])
    for k in ('us','br'):
        assert not data[k]['ok']
        assert data[k]['periods']==old[k]['periods']
        assert len(data[k]['periods']['YTD']['values'])==3
