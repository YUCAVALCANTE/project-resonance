"""Public source summaries only. Never export raw French observations."""
import argparse
import json
import math
import os
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

from .french import CATALOG, FACTORS, SECTORS, block, digest, discover, fetch, read_csv
from .brasil import latest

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
    old = json.loads(path.read_text())["sources"] if path.exists() else {}
    loaders = {s: (lambda i, s=s: bcb(fetch(SGS.format(s, (3, 5, 12)[i])), s))
               for s in ("11", "1", "433")}
    loaders["us"] = lambda _: us()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    loaders["b3"] = lambda _: latest(datetime.fromisoformat(now).date())
    data = collect(old, loaders, now)
    if any("date" not in data[k] for k in ("11", "1", "433", "us")):
        raise ValueError("Não há versão anterior válida")
    report = {"checked": now, "run": os.getenv("GITHUB_RUN_ID"), "sources": data}
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(report, indent=2, allow_nan=False)+"\n", encoding="utf8")
    tmp.replace(path)
    for key, row in data.items():
        print(key, row.get("date", "indisponível"), "ok" if row["ok"] else "retido")


if __name__ == "__main__":
    main()
