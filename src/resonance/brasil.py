"""Brazilian sources. The index and individual securities stay separate."""
import argparse
import base64
import csv
import io
import json
import math
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.request import Request
from urllib.parse import parse_qsl, urlencode
from zipfile import ZipFile

from .french import fetch

B3 = "https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_{}.ZIP"
INDEX = "https://sistemaswebb3-listados.b3.com.br/indexStatisticsProxy/IndexCall/GetPortfolioDay/"
IBGE = "https://servicodados.ibge.gov.br/api/v3/calendario/9256"
SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{}/dados?formato=json&dataInicial=01/01/{}&dataFinal=31/12/{}"
WATCH = {"PETR4": "BRPETRACNPR6", "VALE3": "BRVALEACNOR0",
         "ITUB4": "BRITUBACNPR1", "BBDC4": "BRBBDCACNPR8"}


def index_url(year):
    params = dict(index="IBOVESPA", language="pt-br", year=year)
    return INDEX + base64.b64encode(json.dumps(params, separators=(",", ":")).encode()).decode()


def index_prices(blob, year):
    rows = json.loads(blob)["results"]
    if sorted(r["day"] for r in rows) != list(range(1, 32)):
        raise ValueError("Grade diária incompleta")
    prices = {}
    for row in rows:
        for month in range(1, 13):
            raw = row[f"rateValue{month}"]
            if raw:
                value = float(raw.replace(".", "").replace(",", "."))
                if not math.isfinite(value) or value <= 0:
                    raise ValueError("Pontuação inválida")
                prices[date(year, month, row["day"])] = value
    return prices


def fetch_sgs(url, loader):
    # A 304 without a cached body is unusable. Request the same interval
    # using equivalent query encodings and require a complete response.
    base, query = url.split('?', 1)
    params = parse_qsl(query, strict_parsing=True)
    for variant in (query, urlencode(params[::-1]), urlencode(params)):
        try:
            return loader(base+'?'+variant)
        except OSError as exc:
            print('SGS', base.rsplit('/',2)[-2], type(exc).__name__, getattr(exc,'code',None))
            error = exc
    raise error


def sgs(blob):
    series = {}
    for row in json.loads(blob):
        day = datetime.strptime(row["data"], "%d/%m/%Y").date()
        value = float(row["valor"].replace(",", "."))
        if day in series or not math.isfinite(value):
            raise ValueError("Observação inválida")
        series[day] = value
    return series


def released_ipca(series, calendar):
    releases = {}
    for row in json.loads(calendar)["items"]:
        if row["produto_id"] != 9256 or row["tipo_id"] != 1:
            continue
        ref = date(row["ano_referencia_inicio"], row["mes_referencia_inicio"], 1)
        if ref not in series:
            continue
        published = datetime.strptime(row["data_divulgacao"][:10], "%d/%m/%Y").date()
        if published <= ref or published in releases:
            raise ValueError("Calendário ambíguo")
        releases[published] = (ref, series[ref]/100)
    return releases


def cotahist(blob, watch=WATCH):
    records = {}
    with ZipFile(io.BytesIO(blob)) as archive:
        files = archive.infolist()
        if len(files) != 1 or files[0].file_size > 2_000_000_000:
            raise ValueError("ZIP inesperado")
        with archive.open(files[0]) as stream:
            header = stream.readline().rstrip(b"\r\n")
            if len(header) != 245 or not header.startswith(b"00COTAHIST."):
                raise ValueError("Cabeçalho inválido")
            for count, raw in enumerate(stream, 1):
                line = raw.rstrip(b"\r\n")
                if len(line) != 245:
                    raise ValueError("Registro inválido")
                if line.startswith(b"99"):
                    # Annual trailers sometimes include header and trailer.
                    if (line[2:31] != header[2:31] or int(line[31:42]) not in
                            (count-1, count+1) or stream.read(1)):
                        raise ValueError("Totalizador inválido")
                    break
                if not line.startswith(b"01"):
                    raise ValueError("Tipo desconhecido")
                symbol = line[12:24].decode("latin1").strip()
                if symbol not in watch or line[24:27] != b"010" or line[10:12] != b"02":
                    continue
                d = date.fromisoformat(line[2:10].decode())
                isin = line[230:242].decode()
                factor = int(line[210:217])
                if (isin != watch[symbol] or line[52:56].strip() != b"R$" or
                        factor <= 0 or (d, symbol) in records):
                    raise ValueError("Instrumento ou cotação incompatível")
                op, high, low, close = [int(line[k:k+13])/100/factor for k in (56,69,82,108)]
                if not 0 < low <= min(op, close) <= max(op, close) <= high:
                    raise ValueError("Preços inconsistentes")
                records[d, symbol] = dict(isin=isin, close=close, high=high, low=low,
                                          opening=op, factor=factor, volume=int(line[170:188])/100,
                                          quantity=int(line[152:170]))
            else:
                raise ValueError("Trailer ausente")
    return records


def adjusted(records, ledger):
    """One explicitly reviewed row per session and symbol. Cash per old share."""
    result = {}
    previous = {}
    reviewed = {}
    with ledger.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            key = date.fromisoformat(row["date"]), row["symbol"]
            if key in reviewed or not row["source"].strip():
                raise ValueError("Evento sem fonte ou duplicado")
            reviewed[key] = row
    if reviewed.keys() != records.keys():
        raise ValueError("Conciliação incompleta")
    for key, item in sorted(records.items()):
        row = reviewed[key]
        symbol = key[1]
        ratio, cash = float(row["ratio"]), float(row["cash"])
        if (row["isin"] != item["isin"] or not math.isfinite(ratio) or ratio <= 0
                or not math.isfinite(cash) or cash < 0):
            raise ValueError("Evento inválido")
        if symbol in previous:
            change = (ratio*item["close"] + cash)/previous[symbol]-1
            if abs(change) >= .4:
                raise ValueError("Salto exige revisão")
            result[key] = change
        previous[symbol] = item["close"]
    return result


def coverage(day):
    request = Request(B3.format(day.strftime("D%d%m%Y")), headers={
        "User-Agent": "Project-Resonance/1.0 (+https://yucavalcante.com/project-resonance/)"})
    raw = fetch(request)
    records = cotahist(raw)
    if set(records) != {(day, symbol) for symbol in WATCH}:
        raise ValueError("Pregão incompleto")
    return {"date": day.isoformat(), "count": len(records)}


def latest(today):
    from .sessions import sessions
    year = (today-timedelta(days=1)).year
    if year == 2027 and not sessions('br',today-timedelta(days=1),date(year,1,1)):
        year -= 1
    for y in (year, year-1):
        prices = index_prices(fetch(index_url(y)), y)
        eligible = [d for d in prices if d < today]
        if eligible:
            day = max(eligible)
            if (today-day).days > 7:
                raise ValueError("Índice desatualizado")
            return coverage(day)
    raise ValueError("Sem fechamento")


def audit(archives, ledger=None):
    records = {}
    for path in archives:
        for key, item in cotahist(path.read_bytes()).items():
            if key in records and item != records[key]:
                raise ValueError("Revisão entre arquivos sobrepostos")
            records[key] = item
    days = sorted({d for d, _ in records})
    if not days or len(records) != len(days)*len(WATCH):
        raise ValueError("Cobertura incompleta")
    result = dict(first=str(days[0]), last=str(days[-1]), sessions=len(days),
                  quotes=len(records), status="raw")
    if ledger:
        returns = adjusted(records, ledger)
        result.update(status="reviewed", returns=len(returns))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("archives", nargs="+", type=Path)
    parser.add_argument("--ledger", type=Path)
    args = parser.parse_args()
    print(json.dumps(audit(args.archives, args.ledger)))
