import json
import hashlib
from pathlib import Path
import numpy as np
from resonance.simulation import pulse


def read(name):
    return json.loads(Path('docs',name+'.json').read_text())


def test_controls_reproduce_original_without_graph_leakage():
    study, demo = read('crisis'), read('demo')
    for pct, cases in study['cases'].items():
        var, es = cases[0]['risk'][0][0]
        ref = demo['scenarios'][pct]
        np.testing.assert_allclose([var,es],[ref['var95'],ref['es95']],atol=1e-6)
        for w,case in zip(study['graphs'],cases):
            field = pulse(np.array(w),int(pct)/100).cumsum(0)
            np.testing.assert_allclose(100*np.expm1(field),case['effect'],atol=.0002)
        assert cases[1]['risk'][0][1]==study['cases']['0'][1]['risk'][0][1]
    assert [g['n'] for g in study['history']['groups']]==[37,21,6,12,15,15,3800]
    assert 'stats' not in study['history']['groups'][2]


def test_freeze():
    d = read('crisis')
    for k, frame in d['selection'].items():
        assert frame['symbols']==read('portfolios')[k]['symbols'][:8]
        for w in frame['weights']:
            assert np.isclose(sum(w),1)
    assert len(read('income')['rows'])==21
    assert {e['symbol'] for e in read('income')['events']}=={'PETR4','ITUB4','BBDC4'}

def test_manifest():
    for name, expected in read('manifest')['files'].items():
        data = Path('docs',name+'.json').read_bytes().replace(b'\r\n',b'\n')
        assert hashlib.sha256(data).hexdigest()==expected
