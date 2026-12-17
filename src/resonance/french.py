"""Importação local das séries diárias dos EUA, sem redistribuir linhas."""
import csv
import hashlib
import io
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np

from .simulation import SECTORS, network, portfolio

CATALOG = "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html"
FILES = ("12_Industry_Portfolios_daily_CSV.zip", "F-F_Research_Data_Factors_daily_CSV.zip")
FACTORS = ["Mkt-RF", "SMB", "HML", "RF"]
LIMIT = 32_000_000


def discover(html):
    links = re.findall(r"""href\s*=\s*["']([^"']+)["']""", html, re.I)
    result = []
    for filename in FILES:
        options = {urljoin(CATALOG, link) for link in links
                   if link.split("/")[-1].lower() == filename.lower()}
        if len(options) != 1:
            raise ValueError(f"Link diário ausente ou ambíguo: {filename}")
        url = options.pop()
        if urlsplit(url).netloc != urlsplit(CATALOG).netloc or not url.startswith("https://"):
            raise ValueError("Origem inesperada")
        result.append(url)
    return result


def fetch(url):
    with urlopen(url, timeout=45) as response:
        data = response.read(LIMIT+1)
    if len(data) > LIMIT:
        raise ValueError("Download excedeu limite")
    return data


def read_csv(blob):
    with ZipFile(io.BytesIO(blob)) as archive:
        entries = archive.infolist()
        if len(entries) != 1 or entries[0].file_size > LIMIT:
            raise ValueError("Estrutura inesperada no ZIP")
        name = entries[0].filename.lower()
        if not name.endswith(".csv") or "daily" not in name or "ex_div" in name:
            raise ValueError("Esperado CSV diário com dividendos")
        return archive.read(entries[0]).decode("utf-8-sig", errors="replace")


def block(text, columns, weighting=None):
    lines = text.splitlines()
    if weighting:
        pattern = rf"\b{weighting}\s+weighted\s+returns?\b"
        start = next((i for i, line in enumerate(lines) if re.search(pattern, line, re.I)), None)
        if start is None:
            raise ValueError(f"Bloco ausente: {weighting}")
        lines = lines[start+1:]
    reader = csv.reader(lines)
    header = next((row for row in reader if row and not row[0].strip() and len(row)>1), [])
    if [s.strip() for s in header[1:]] != columns:
        raise ValueError("Esquema inesperado")
    records = {}
    last = ""
    for row in reader:
        key = row[0].strip() if row else ""
        if not key:
            if records:
                break
            continue
        if not re.fullmatch(r"[0-9]{8}", key) or len(row) != len(columns)+1:
            raise ValueError("Data ou largura inválida")
        date.fromisoformat(key)
        if key <= last:
            raise ValueError("Datas duplicadas ou fora de ordem")
        last = key
        values = np.array(row[1:], dtype=float)
        if not np.isfinite(values).all():
            raise ValueError("Valor não finito")
        values[np.isin(values, [-99.99, -999])] = np.nan
        if (values < -100).any():
            raise ValueError("Retorno inferior a -100%")
        records[key] = values / 100
    if not records:
        raise ValueError("Sem registros diários")
    return records


def summarize(sectors, factors):
    keys = sorted(k for k in sectors.keys() & factors.keys() if "19980101" <= k <= "20251231")
    valid = [k for k in keys if np.isfinite(sectors[k]).all() and np.isfinite(factors[k]).all()]
    if len(valid) < 126:
        raise ValueError("Menos de 126 pregões completos")
    x = np.stack([sectors[k] for k in valid])
    f = np.stack([factors[k] for k in valid])
    market = f[:, 0] + f[:, 3]
    w = network(x)
    if not np.isfinite(w).all():
        raise ValueError("Correlação indefinida")
    return {
        "first": valid[0], "last": valid[-1], "sessions": len(valid),
        "missing_rows": len(keys)-len(valid),
        "calendar_mismatches": sum("19980101" <= k <= "20251231"
                                   for k in sectors.keys() ^ factors.keys()),
        "portfolio_return": float(portfolio(1+x)[-1]-1),
        "market_return": float(np.prod(1+market)-1),
        "annual_volatility": float(x.mean(axis=1).std(ddof=1)*np.sqrt(252)),
        "edges_126": int(np.count_nonzero(np.triu(w, 1))),
    }


def digest(data):
    return hashlib.sha256(data).hexdigest()


def refresh(folder: Path, online=False):
    sources = discover(fetch(CATALOG).decode("latin1")) if online else list(FILES)
    blobs = [fetch(s) if online else (folder/s).read_bytes() for s in sources]
    industry, factors = map(read_csv, blobs)
    tables = [block(industry, SECTORS, variant) for variant in ("value", "equal")]
    tables.append(block(factors, FACTORS))
    report = {"mode": "retrospective_revised", "sources": sources,
              "sha256": list(map(digest, blobs)), "last_available": [max(t) for t in tables],
              "value": summarize(tables[0], tables[2]), "equal": summarize(tables[1], tables[2])}
    folder.mkdir(parents=True, exist_ok=True)
    target = folder/"state.json"
    previous = json.loads(target.read_text()) if target.exists() else {}
    fingerprints = [{k: digest(v.astype("<f8").tobytes()) for k, v in t.items()} for t in tables]
    if not previous:
        event = "initial"
    elif previous["rows"] == fingerprints:
        event = "unchanged"
    elif any(any(new.get(k) != v for k, v in old.items())
             or any(k <= max(old) for k in new.keys()-old.keys())
             for old, new in zip(previous["rows"], fingerprints)):
        event = "revision"
    else:
        event = "append"
    for filename, blob in zip(FILES, blobs):
        (folder/(digest(blob)+".zip")).write_bytes(blob)
        if online:
            (folder/filename).write_bytes(blob)
    tmp = folder/"state.tmp"
    tmp.write_text(json.dumps({"rows": fingerprints, "report": report}, allow_nan=False))
    tmp.replace(target)
    return {**report, "event": event}
