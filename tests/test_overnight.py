"""The overnight query may run before the provider publishes the latest close."""
from datetime import datetime, timezone
import json

import pytest
from resonance import snapshot, stocks
from resonance.income import total_return
from resonance.stocks import BR, US

DAYS = ['2026-12-18', '2026-12-21', '2026-12-22']
OVERNIGHT = datetime(2026, 12, 23, 7, 54, tzinfo=timezone.utc)
AFTERNOON = datetime(2026, 12, 23, 18, 0, tzinfo=timezone.utc)


def chart(symbol, currency, closes):
    times = [datetime.fromisoformat(d+'T14:30:00+00:00').timestamp() for d in DAYS]
    return json.dumps(dict(chart=dict(result=[dict(
        meta=dict(symbol=symbol, currency=currency), timestamp=times,
        indicators=dict(quote=[dict(close=closes)], adjclose=[dict(adjclose=closes)]))])))


def held():
    us = [[d]+[1.]*len(US) for d in DAYS[:2]]
    br = [[d]+[1.]*(len(BR)+1) for d in DAYS[:2]]
    return dict(us=dict(rows=us, ok=True, state='active'),
                br=dict(rows=br, adjusted=br, events=[], verified=True, ok=True, state='active'))


def run(monkeypatch, tmp_path, now, closes, prior, ipca='2026-12-22'):
    class Clock(datetime):
        @classmethod
        def now(cls, tz=None):
            return now.astimezone(tz)
    def symbol(req):
        return req.full_url.split('/')[-1].split('?')[0]
    path = tmp_path/'sources.json'
    path.write_text(json.dumps(prior))
    source = dict(date='2026-12-22', updated='2026-12-22', ok=True)
    raw = {datetime.fromisoformat(d).date(): [10.]*(len(BR)+1) for d in DAYS}
    monkeypatch.setattr('sys.argv', ['snapshot', str(path)])
    monkeypatch.setattr(snapshot, 'datetime', Clock)
    monkeypatch.setattr(snapshot, 'collect', lambda *_: {
        k: dict(source, date=ipca if k == '433' else source['date']) for k in ('11', '1', '433', 'us', 'b3')})
    monkeypatch.setattr(snapshot, 'track', lambda *_: [[d, 1, 1, 1] for d in DAYS])
    monkeypatch.setattr(snapshot, 'refresh', lambda *_: {})
    monkeypatch.setattr(snapshot, 'update', lambda *_: {})
    monkeypatch.setattr(stocks, 'brazil', lambda *_, **__: raw)
    monkeypatch.setattr(stocks, 'fetch', lambda req: chart(symbol(req), 'USD', closes))
    monkeypatch.setattr(snapshot, 'total_return',
                        lambda rows: total_return(rows, lambda req: chart(symbol(req), 'BRL', closes)))
    snapshot.main()
    return json.loads(path.read_text())


def test_missing_close_waits_overnight_and_recovers(monkeypatch, tmp_path):
    prior = held()
    report = run(monkeypatch, tmp_path, OVERNIGHT, [10., 10., None], prior)
    for market in ('us', 'br'):
        assert report[market]['ok'] and report[market]['waiting'] == DAYS[-1]
        assert report[market]['rows'] == prior[market]['rows']
    assert report['br']['verified'] and report['br']['adjusted'] == prior['br']['adjusted']
    report = run(monkeypatch, tmp_path, AFTERNOON, [10.]*3, report)
    for market in ('us', 'br'):
        assert report[market]['ok'] and 'waiting' not in report[market]
        assert report[market]['rows'][-1][0] == DAYS[-1]
    assert report['br']['verified']


def test_missing_close_fails_in_the_afternoon(monkeypatch, tmp_path):
    report = run(monkeypatch, tmp_path, AFTERNOON, [10., 10., None], held())
    assert not report['us']['ok'] and not report['br']['verified']


@pytest.mark.parametrize('closes', [[10., None, 10.], [10., None, None]])
def test_older_gap_fails_overnight(monkeypatch, tmp_path, closes):
    report = run(monkeypatch, tmp_path, OVERNIGHT, closes, held())
    assert not report['us']['ok'] and not report['br']['verified']


def test_outdated_series_fails_overnight(monkeypatch, tmp_path):
    prior = held()
    prior['us']['rows'].pop()
    prior['br']['verified'] = False
    report = run(monkeypatch, tmp_path, OVERNIGHT, [10., 10., None], prior)
    assert not report['us']['ok'] and not report['br']['verified']


@pytest.mark.parametrize('day,fresh', [(12, True), (16, False)])
def test_november_ipca_is_current_until_the_december_release(monkeypatch, tmp_path, day, fresh):
    # The December index is due on 2027-01-12, 72 days after the November reference date.
    now = datetime(2027, 1, day, 11, 17, tzinfo=timezone.utc)
    report = run(monkeypatch, tmp_path, now, [10.]*3, held(), ipca='2026-11-01')
    assert report['sources']['433']['fresh'] is fresh
