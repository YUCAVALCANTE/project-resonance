import io
import json
from datetime import date, timedelta
from zipfile import ZipFile

import numpy as np
import pytest

from resonance.brasil import adjusted, cotahist, index_prices, released_ipca
from resonance.br_train import examples, partition, recover, fingerprint, evaluate, canonical


def test_canonical():
    assert fingerprint(canonical([.1+.2, -0.0])) == fingerprint(canonical([.3, 0.0]))
    assert fingerprint(canonical([.31])) != fingerprint(canonical([.3]))


def archive(count=1):
    header = b"00COTAHIST.2026BOVESPA 20261216"
    line = bytearray(b" "*245)
    line[:27] = b"012026121602PETR4       010"
    line[52:56] = b"R$  "
    for i, p in zip((56,69,82,108), (1000, 1100, 900, 1020)):
        line[i:i+13] = f"{p:013}".encode()
    line[152:188] = b"0"*36
    line[210:217] = b"0000002"
    line[230:242] = b"BRPETRACNPR6"
    trailer = b"99"+header[2:]+f"{count:011}".encode()
    buf = io.BytesIO()
    with ZipFile(buf, "w") as z:
        z.writestr("quotes.txt", b"\n".join([header.ljust(245), line, trailer.ljust(245)]))
    return buf.getvalue()


def test_layout():
    item = next(iter(cotahist(archive()).values()))
    assert item["close"] == 5.10 and item["high"] == 5.5
    with pytest.raises(ValueError):
        cotahist(archive(4))
    grid = [dict(day=i, **{f"rateValue{m}": None for m in range(1,13)}) for i in range(1,32)]
    grid[1]["rateValue1"] = "123.456,78"
    assert index_prices(json.dumps({"results": grid}), 2026) == {date(2026,1,2): 123456.78}


def test_events(tmp_path):
    records = {(date(2018,1,i), "X"): {"isin":"id", "close":p}
               for i,p in enumerate((100,50,49,98),1)}
    path = tmp_path/"events.csv"
    text = "date,symbol,isin,ratio,cash,source\n"
    for i,(ratio,cash) in enumerate([(1,0),(2,0),(1,1),(.5,0)],1):
        text += f"2018-01-0{i},X,id,{ratio},{cash},fixture\n"
    path.write_text(text)
    assert list(adjusted(records,path).values()) == [0,0,0]
    for invalid in [text.replace(",2,0,",",1,0,"),text.rsplit("\n",2)[0]]:
        path.write_text(invalid)
        with pytest.raises(ValueError):
            adjusted(records,path)


def test_release_and_target():
    first = date(2017,1,1)
    days = [first+timedelta(days=i) for i in range(100)]
    values = dict.fromkeys(days, 100.)
    calendar = json.dumps({"items":[dict(produto_id=9256,tipo_id=1,ano_referencia_inicio=2017,
                                        mes_referencia_inicio=2,data_divulgacao="02/03/2017 12:00:00")]})
    ipca = released_ipca({date(2017,2,1):.6},calendar)
    rows = examples(values,values,dict.fromkeys(days,.01),ipca)
    assert rows[0][0] == date(2017,3,3).toordinal()
    assert rows[0][-1] == .006
    assert rows[0][-2] == pytest.approx(1.0001**20-1)
    values[days[70]] = 120
    new = examples(values,values,dict.fromkeys(days,.01),ipca)
    assert new[0][2] > 0 and new[0][4:] == rows[0][4:]


def test_recovery(tmp_path):
    rows = np.random.default_rng(5).uniform(.1,.2,(310,11))
    rows[:,0] = np.arange(310)+date(2026,1,1).toordinal()
    rows[:,1] = rows[:,0]+20
    version = fingerprint(rows)
    folder = tmp_path/"models"/version
    folder.mkdir(parents=True)
    np.save(folder/"rows.npy",rows)
    report = evaluate(rows, folder)
    (folder/"report.json").write_text(json.dumps(report))
    recover(tmp_path,version)
    assert (tmp_path/"recovered"/version/"BR1-11.npz").exists()
    rows[0,0] = date(2021,1,1).toordinal()
    with pytest.raises(ValueError):
        partition(rows)
    np.save(folder/"rows.npy",rows)
    with pytest.raises(ValueError):
        recover(tmp_path,version)
