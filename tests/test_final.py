import json
from pathlib import Path

import numpy as np
import pytest

from resonance.final import econometric, synthetic_training, SOURCE
from resonance.research import split
from resonance.mlp import fit, predict
from resonance.features import SCHEMAS


def test_warm_start_and_separation():
    warm = synthetic_training()
    x, y = warm
    assert x.shape == (512, 28) and np.isfinite(x).all()
    model = fit(x[:80], y[:80], 'M1', 11, pretrain=warm)
    assert np.isfinite(predict(model, x, SCHEMAS['M1'])).all()
    rows = np.array([[20181001+i, 20181231] for i in range(30)]+[[20190102,20190130]])
    with pytest.raises(ValueError):
        split(rows, 2019, 'B')
    train, test = split(rows, 2019, 'B', final=True)
    assert len(train) == 10 and max(train[:, 1]) < min(test[:, 0])


def test_no_future_returns():
    r = np.linspace(-.01,.03,120)
    d = np.arange(120)
    train = np.stack([d[20:70],d[40:90],abs(r[20:70])],axis=1)
    test = np.array([[90],[95]])
    before = econometric(d,r,train,test)
    r[96:] = 1
    after = econometric(d,r,train,test)
    for key in before:
        np.testing.assert_array_equal(before[key],after[key])


def test_published_test():
    report = json.loads((Path('docs')/'final.json').read_text())
    assert report['source'] == SOURCE
    for task in ('A','B'):
        rows = report[task]['annual']
        assert list(map(int,rows)) == list(range(2019,2026))
        assert all(v['last_label'] < v['first'] for v in rows.values())
        assert sum(v['n'] for v in rows.values()) == report[task]['n']
    assert report['B']['passed'] == all(v[c][1]<0 for v in report['B']['paired'].values()
                                        for c in ('ci20','ci60'))
