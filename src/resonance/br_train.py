"""Retrospective Brazil-only volatility study. No observations from 2019–25."""
import argparse
import json
import os
import time
from bisect import bisect_left
from datetime import date, datetime, timezone, timedelta
from pathlib import Path

import numpy as np

from .brasil import IBGE, SGS, fetch_sgs, index_prices, index_url, released_ipca, sgs
from .features import SCHEMAS
from .french import digest, fetch
from .mlp import fit, predict
from .research import SEEDS


def download(url):
    if url.startswith('https://api.bcb.gov.br/'):
        return fetch_sgs(url, fetch)
    for attempt in range(3):
        try:
            return fetch(url)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def recent_ipca(year, loader, today=None):
    # The current reference year is incomplete until the following January.
    url = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json'
    blob = loader(url)
    points = sgs(blob)
    if len(points)!=12 or not 0 <= ((today or date.today())-max(points)).days <= 60:
        raise ValueError('Janela de IPCA incompleta')
    rows = [r for r in json.loads(blob) if r['data'].endswith('/'+str(year))]
    if sorted(datetime.strptime(r['data'],'%d/%m/%Y').month for r in rows)!=list(range(1,len(rows)+1)):
        raise ValueError('IPCA com lacuna')
    return json.dumps(rows).encode()


def read_sources(folder, years, online):
    def read(name, url):
        path = folder/name
        if online:
            if name == f'433-{date.today().year}.json':
                data = recent_ipca(date.today().year, download)
            else:
                data = download(url)
            json.loads(data)
            path.write_bytes(data)
        return path.read_bytes()

    prices, series = {}, {1: {}, 11: {}, 433: {}}
    for year in years:
        if 2019 <= year <= 2025:
            raise ValueError("Teste reservado")
        p = index_prices(read(f"i{year}.json", index_url(year)), year)
        if year < date.today().year and len(p) < 230:
            raise ValueError("Ano incompleto")
        prices.update(p)
        for code in series:
            data = sgs(read(f"{code}-{year}.json", SGS.format(code, year, year)))
            if not data and code==433 and year==date.today().year and date.today().month<=2:
                continue
            if not data or any(d.year != year for d in data):
                raise ValueError("Janela SGS incompatível")
            series[code].update(data)
    releases = released_ipca(series[433], read("cal.json", IBGE))
    return prices, series[1], series[11], releases


def examples(prices, fx, selic, releases):
    days = sorted(prices)
    fx_days, rate_days, pubs = map(sorted, (fx, selic, releases))
    rows = []
    for i in range(60, len(days)-20):
        d = days[i]
        # Only information published strictly before the decision date.
        j, k, m = (bisect_left(grid, d) for grid in (fx_days, rate_days, pubs))
        if j < 21 or k < 20 or not m:
            continue
        if ((d-fx_days[j-1]).days > 7 or (d-rate_days[k-1]).days > 7 or
                (d-pubs[m-1]).days > 45 or (days[i+20]-days[i-60]).days > 150):
            continue
        levels = np.array([prices[v] for v in days[i-60:i+1]])
        r = levels[1:]/levels[:-1]-1
        future = np.array([prices[v] for v in days[i:i+21]])
        target = (future[1:]/future[:-1]-1).std(ddof=1)*np.sqrt(252)
        ewma = np.sqrt(252*np.average(r*r, weights=.94**np.arange(59, -1, -1)))
        features = [levels[-1]/levels[-21]-1, r[-20:].std(ddof=1)*np.sqrt(252),
                    r.std(ddof=1)*np.sqrt(252), levels[-1]/levels.max()-1,
                    np.log(fx[fx_days[j-1]]/fx[fx_days[j-21]]),
                    np.prod([1+selic[t]/100 for t in rate_days[k-20:k]])-1,
                    releases[pubs[m-1]][1]]
        rows.append([d.toordinal(), days[i+20].toordinal(), target, ewma, *features])
    return rows


def partition(rows):
    if len(rows) < 300 or not np.isfinite(rows).all():
        raise ValueError("Amostra insuficiente")
    if any(2019 <= date.fromordinal(int(t)).year <= 2025 for t in rows[:, :2].flat):
        raise ValueError("Teste reservado")
    valid = rows[-60:]
    if valid[0, 0] < date(2026, 1, 1).toordinal():
        raise ValueError("Monitoramento recente insuficiente")
    train = rows[:-80]
    if train[-1, 1] >= valid[0, 0]:
        raise ValueError("Sobreposição de rótulos")
    return train, valid


def iso(n):
    return date.fromordinal(int(n)).isoformat()


def score(y, pred):
    errors = 100*(pred-y)
    if not np.isfinite(errors).all():
        raise ValueError("Estimativa inválida")
    return {"mae": round(float(abs(errors).mean()), 5),
            "rmse": round(float(np.sqrt((errors**2).mean())), 5)}


def evaluate(rows, directory):
    train, valid = partition(rows)
    target = valid[:, 2]
    metrics = {"EWMA": score(target, valid[:, 3]), "rolling": score(target, valid[:, 5])}
    for key in ["BR0", "BR1"]:
        cols = SCHEMAS[key]
        x = train[:, 4:4+len(cols)]
        z = valid[:, 4:4+len(cols)]
        forecasts = []
        for seed in SEEDS:
            model = fit(x, train[:, 2], key, seed)
            path = directory/f"{key}-{seed}.npz"
            np.savez(path, **model, seed=seed, cutoff=iso(train[-1, 1]))
            with np.load(path, allow_pickle=False) as saved:
                forecasts.append(predict(saved, z, cols))
        metrics[key] = score(target, np.mean(forecasts, axis=0))
    passed = all(metrics["BR1"][m] < min(metrics[k][m] for k in ("EWMA", "rolling", "BR0"))
                 for m in ("mae", "rmse"))
    return {"metrics": metrics, "training_rows": len(train), "validation_rows": len(valid),
            "cutoff": iso(train[-1, 1]), "start": iso(valid[0, 0]), "end": iso(valid[-1, 0]),
            "label_end": iso(valid[-1, 1]), "decision": "review" if passed else "hold"}


def fingerprint(data):
    return digest(b"br-v1"+data.astype("<f8").tobytes())


def canonical(rows):
    # BLAS and libm can differ in the last few bits across operating systems.
    data = np.round(np.asarray(rows, dtype="<f8"), 10)
    data[data == 0] = 0.0
    return data


def recover(folder, version):
    if len(version) != 64 or any(c not in "0123456789abcdef" for c in version):
        raise ValueError("Versão inválida")
    source = folder/"models"/version
    data = np.load(source/"rows.npy", allow_pickle=False)
    if fingerprint(data) != version:
        raise ValueError("Amostras alteradas")
    expected = json.loads((source/"report.json").read_text())
    recovered = folder/"recovered"/version
    recovered.mkdir(parents=True, exist_ok=True)
    report = evaluate(data, recovered)
    if any(expected[k] != v for k, v in report.items()):
        raise ValueError("Métricas não reproduzidas")
    (recovered/"report.json").write_text(json.dumps(expected, indent=2))
    print(recovered)


def run(folder, output, online):
    folder.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone.utc).date()
    rows = []
    recent = (today-timedelta(days=1)).year
    for years in (range(2016, 2019), range(2026, recent+1)):
        prices, fx, rates, releases = read_sources(folder, years, online)
        prices = {k:v for k, v in prices.items() if k < today}
        rows.extend(examples(prices, fx, rates, releases))
    data = canonical(rows)
    partition(data)
    if (today-date.fromordinal(int(data[-1, 1]))).days > 10:
        raise ValueError("Rótulos desatualizados. Conferir calendário e fontes.")
    version = fingerprint(data)
    previous = json.loads(output.read_text()) if output.exists() else {}
    if previous.get("version") == version:
        print("Sem alteração nas amostras elegíveis")
        return
    if previous.get("label_end", "") > iso(data[-1, 1]):
        raise ValueError("Regressão de cobertura")
    directory = folder/"models"/version
    directory.mkdir(parents=True, exist_ok=True)
    np.save(directory/"rows.npy", data, allow_pickle=False)
    report = evaluate(data, directory)
    if previous:
        report["previous"] = previous["version"]
        report["mae_change"] = round(report["metrics"]["BR1"]["mae"] -
                                     previous["metrics"]["BR1"]["mae"], 5)
    report.update(version=version, seeds=SEEDS, numpy=np.__version__,
                  run=os.getenv("GITHUB_RUN_ID"), code=os.getenv("GITHUB_SHA"))
    text = json.dumps(report, indent=2, allow_nan=False)+"\n"
    (directory/"report.json").write_text(text)
    tmp = output.with_suffix(".tmp")
    tmp.write_text(text)
    tmp.replace(output)
    print(text)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--folder", type=Path, default=Path("private/br"))
    parser.add_argument("--output", type=Path, default=Path("private/br/report.json"))
    parser.add_argument("--online", action="store_true")
    parser.add_argument("--recover")
    args = parser.parse_args()
    if args.recover:
        recover(args.folder, args.recover)
    else:
        run(args.folder, args.output, args.online)
