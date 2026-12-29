"""Public source summaries only. Never export raw French observations."""
import argparse
import json
import math
import os
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

import numpy as np

from .french import CATALOG, FACTORS, SECTORS, block, digest, discover, fetch, read_csv
from .brasil import latest
from .portfolios import track
from .stocks import observe
from .markets import update
from .sessions import Unsettled, feed, patient
from .income import total_return
from .forecast import refresh, LOCAL

SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{}/dados/ultimos/{}?formato=json"


def bcb(blob, series):
    rows = json.loads(blob)
    if len(rows) < 3:
        raise ValueError("Janela incompleta")
    dates = [datetime.strptime(r["data"], "%d/%m/%Y").date() for r in rows]
    values = [float(r["valor"].replace(",", ".")) for r in rows]
    if dates != sorted(set(dates)) or not all(map(math.isfinite, values)):
        raise ValueError("Série inválida")
    if series == "1" and min(values) <= 0:
        raise ValueError("Câmbio inválido")
    return {"date": dates[-1].isoformat(), "value": values[-1]}


def us():
    urls = discover(fetch(CATALOG).decode("latin1"))
    tables = [block(read_csv(fetch(urls[0])), SECTORS, "value"),
              block(read_csv(fetch(urls[1])), FACTORS)]
    keys = sorted(tables[0].keys() & tables[1].keys())
    if len(keys) < 7043 or any(not np.isfinite(t[k]).all() for t in tables for k in keys[-126:]):
        raise ValueError("Cobertura insuficiente")
    content = b"".join(k.encode()+tables[0][k].astype("<f8").tobytes()
                       + tables[1][k].astype("<f8").tobytes() for k in keys)
    return {"date": datetime.strptime(keys[-1], "%Y%m%d").date().isoformat(),
            "sha256": digest(content)}


def collect(previous, loaders, now, sleep=time.sleep):
    result = {}
    for key, loader in loaders.items():
        last = previous.get(key, {})
        for attempt in range(3):
            try:
                row = loader(attempt)
                if row["date"] > now[:10] or row["date"] < last.get("date", ""):
                    raise ValueError("Data futura ou regressiva")
                same = all(last.get(k) == v for k, v in row.items())
                result[key] = {**row, "updated": last["updated"] if same else now, "ok": True}
                break
            except Exception as exc:
                print(f"{key}: {type(exc).__name__}")
                if attempt < 2:
                    sleep(2**(attempt+1))
                else:
                    result[key] = {**last, "ok": False}
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    path = args.output
    prior = json.loads(path.read_text()) if path.exists() else {}
    old = prior.get("sources", {})
    loaders = {s: (lambda i, s=s: bcb(fetch(SGS.format(s, (3, 5, 12)[i])), s))
               for s in ("11", "1", "433")}
    loaders["us"] = lambda _: us()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    loaders["b3"] = lambda _: latest(datetime.fromisoformat(now).date())
    data = collect(old, loaders, now)
    if any("date" not in data[k] for k in ("11", "1", "433", "us")):
        raise ValueError("Não há versão anterior válida")
    for key, item in data.items():
        ttl = 75 if key in ('us','433') else 5
        item['max_age_days'] = ttl
        item['fresh'] = 'date' in item and (datetime.fromisoformat(now).astimezone(LOCAL).date() -
                        datetime.fromisoformat(item['date']).date()).days <= ttl
    report = {"checked": now, "run": os.getenv("GITHUB_RUN_ID"), "sources": data}
    stamp = datetime.fromisoformat(now)
    local = stamp.astimezone(LOCAL)
    through = local.date() - timedelta(days=1)
    previous = prior.get('portfolios', {})
    report['portfolios'] = feed('br',through,previous,lambda:track(through,previous.get('rows',[])))
    for market in ('us','br'):
        held = prior.get(market,{})
        raw = {}
        wait = patient(market,local,held)
        def load():
            values = observe(market,through,[] if held.get('verified') is False else held.get('rows',[]),raw=raw,
                             reconcile=local.weekday()==5 or os.getenv('RECONCILE')=='true')
            if market=='br':
                large = any(abs(b/a-1)>=.4 for x,y in zip(values,values[1:]) for a,b in zip(x[1:],y[1:]))
                try:
                    adjusted,ledger = total_return(raw)
                    raw.clear()
                    raw.update(adjusted=adjusted,events=ledger,verified=True)
                except Exception as exc:
                    print('Proventos',type(exc).__name__)
                    raw.clear()
                    if large or (wait and isinstance(exc,Unsettled)):
                        raise
            return values
        item = feed(market,through,held,load,wait)
        if market=='br' and item['ok'] and item['rows']:
            if 'verified' in raw:
                item.update(raw)
            elif not item.get('verified'):
                item.update(verified=False)
                if item['state']=='closed':
                    item['state']='pending'
        report[market] = item
    previous = prior.get('forecasts',{})
    try:
        report['forecasts'] = dict(refresh(previous,stamp),ok=True)
    except Exception as exc:
        print('Previsão',type(exc).__name__)
        report['forecasts'] = dict(previous,ok=False)
    report['common'] = max({r[0] for r in report['us']['rows']} &
                           {r[0] for r in report['br']['rows']},default=None)
    limit = local.date() if local.hour>=21 else through
    report['markets'] = update(prior.get('markets',{}),limit)
    report['code'] = os.getenv('GITHUB_SHA')
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(report, indent=2, allow_nan=False)+"\n", encoding="utf8")
    tmp.replace(path)
    for key, row in data.items():
        print(key, row.get("date", "indisponível"), "ok" if row["ok"] else "retido")


if __name__ == "__main__":
    main()
