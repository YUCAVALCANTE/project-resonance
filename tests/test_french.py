from datetime import date, timedelta
from zipfile import BadZipFile, ZipFile

import numpy as np
import pytest

from resonance.french import FACTORS, FILES, SECTORS, block, discover, refresh
from resonance.simulation import bootstrap, network, pulse


def make_files(folder, count=126, revision=0):
    def table(columns, shift=0):
        rows = ["," + ",".join(columns)]
        for i in range(count):
            day = date(2001, 1, 1) + timedelta(days=i)
            row = np.sin(np.arange(len(columns)) + i) + shift
            if i == 0:
                row[0] += revision
            rows.append(f"{day:%Y%m%d}," + ",".join(map(str, row)))
        return "\n".join(rows) + "\n\n"

    sectors = ("Average Value Weighted Returns -- Daily\n" + table(SECTORS)
               + "Average Equal Weighted Returns -- Daily\n" + table(SECTORS, .1))
    for name, text in zip(FILES, [sectors, table(FACTORS)]):
        with ZipFile(folder/name, "w") as archive:
            archive.writestr(name[:-4]+".csv", text)


def test_catalog():
    html = "".join(f'<a href="ftp/{name}">CSV</a>' for name in FILES)
    assert discover(html)[0].endswith(FILES[0])
    with pytest.raises(ValueError):
        discover(html.replace("_daily", ""))


def test_units():
    text = ",Mkt-RF, SMB,HML, RF\n20200102,1.25,-99.99,-999,0.01\n"
    x = block(text, FACTORS)["20200102"]
    np.testing.assert_allclose(x, [.0125, np.nan, np.nan, .0001])
    for invalid in [text.replace("1.25", "-101"), text.replace("20200102", "202001"),
                    text.replace("SMB", "RF"), text + text.splitlines()[1]]:
        with pytest.raises(ValueError):
            block(invalid, FACTORS)


def test_refresh(tmp_path):
    make_files(tmp_path)
    first = refresh(tmp_path)
    assert first["event"] == "initial"
    assert first["equal"]["portfolio_return"] > first["value"]["portfolio_return"]
    assert refresh(tmp_path)["event"] == "unchanged"
    make_files(tmp_path, 127)
    assert refresh(tmp_path)["event"] == "append"
    make_files(tmp_path, 127, .01)
    assert refresh(tmp_path)["event"] == "revision"
    previous = (tmp_path/"state.json").read_bytes()
    (tmp_path/FILES[0]).write_bytes(b"broken")
    with pytest.raises(BadZipFile):
        refresh(tmp_path)
    assert (tmp_path/"state.json").read_bytes() == previous


def test_blocks():
    x = np.arange(360).reshape(30, 12)
    sample = bootstrap(x, 42, 10)
    np.testing.assert_array_equal(sample, bootstrap(x, 42, 10))
    assert (np.diff(sample.reshape(-1, 5, 12), axis=1) == 12).all()
    assert (np.diff(sample, axis=2) == 1).all()
    assert sample.max() <= x.max()


def test_convergence():
    w = network(np.random.default_rng(42).normal(size=(126, 12)))
    fields = [pulse(w, -.05, .4/n, 19*n+1).cumsum(axis=0)[::n] for n in (1, 2, 4)]
    assert np.linalg.norm(fields[1]-fields[2]) < .3*np.linalg.norm(fields[0]-fields[1])
    with pytest.raises(ValueError):
        pulse(w, -.05, 100)
