"""Fixed selection, independent calendars. Publish relative indices only."""
import json
from datetime import date, datetime, timedelta, timezone
from math import isfinite
from pathlib import Path
from urllib.request import Request

from .brasil import B3, WATCH, cotahist, index_prices, index_url
from .french import fetch
from .portfolios import START, END
from .sessions import Unsettled, calendar, check

BR = dict(WATCH, PRIO3="BRPRIOACNOR1", RDOR3="BRRDORACNOR8",
          EMBJ3="BREMBJACNOR1", SBSP3="BRSBSPACNOR5")
US = "JPM BAC MSFT NVDA WMT KO TKO ORKA SPY GURU GVIP".split()
BASE = date(2026, 12, 16)


def quotes(blob, symbol):
    data = json.loads(blob)["chart"]["result"][0]
    if data["meta"]["symbol"] != symbol or data["meta"]["currency"] != "USD":
        raise ValueError("Ativo inesperado")
    return {datetime.fromtimestamp(t, timezone.utc).date(): v for t, v in
            zip(data["timestamp"], data["indicators"]["adjclose"][0]["adjclose"], strict=True)}


def normalize(rows):
    result = []
    for day, prices in sorted(rows.items()):
        if not all(v and v > 0 and isfinite(v) for v in prices):
            raise ValueError("Preço ausente")
        if not result:
            base = prices
        result.append([day.isoformat(), *[round(v/b, 9) for v, b in zip(prices, base, strict=True)]])
    return result


def america(through, cache=None):
    tables = {}
    for symbol in US:
        if cache:
            blob = (cache/(symbol+".json")).read_bytes()
        else:
            url = "https://query1.finance.yahoo.com/v8/finance/chart/"+symbol+"?range=1y&interval=1d"
            blob = fetch(Request(url, headers={"User-Agent": "Mozilla/5.0"}))
        tables[symbol] = quotes(blob, symbol)
    return {d: [tables[s].get(d) for s in US] for d in sorted(tables["SPY"]) if d <= through and (cache or d>=START)}


def brazil(through, cache=None, previous=None):
    prices = {}
    if cache:
        prices = {date.fromisoformat(d): v for d, v in json.loads((cache/"base-index.json").read_text()).items()}
        november = cotahist((cache/"M112026.zip").read_bytes(), BR)
    else:
        for year in range(START.year, through.year+1):
            prices.update(index_prices(fetch(index_url(year)), year))
    days = sorted(d for d in prices if d <= through)
    known = {date.fromisoformat(r[0]): r[1:] for r in (previous or [])}
    result = {}
    for d in (days[-21:] if cache else [d for d in days if d >= START]):
        if d in known and d != START:
            continue
        code = d.strftime("D%d%m%Y")
        if cache:
            records = november if d.month == 11 else cotahist((cache/(code+".zip")).read_bytes(), BR)
        else:
            records = cotahist(fetch(Request(B3.format(code), headers={
                "User-Agent": "Project-Resonance/1.0 (+https://yucavalcante.com/project-resonance/)"})), BR)
        result[d] = [records[d, s]["close"] for s in BR] + [prices[d]]
    if known:
        if START not in result or not known.keys() <= prices.keys():
            raise ValueError("Calendário incompatível")
        for d, row in known.items():
            result[d] = [v*b for v, b in zip(row, result[START], strict=True)]
    return result


def observe(market, through, previous, *, raw=None, reconcile=False):
    if through < START:
        return []
    if previous and previous[-1][0] == calendar(market, END)[-1]:
        check(market,previous,through)
        return previous
    until = date.fromisoformat(calendar(market,through)[-1])
    data = brazil(until, previous=None if reconcile else previous) if market == "br" else america(until)
    observed = {d:v for d,v in data.items() if START<=d<=until}
    if market == "us" and None in observed.get(until, [None]):
        earlier = normalize({d: v for d, v in observed.items() if d < until})
        check(market, earlier, until-timedelta(days=1))
        raise Unsettled("Último fechamento ausente")
    rows = normalize(observed)
    check(market,rows,through)
    if raw is not None:
        raw.update(observed)
    if not rows or rows[0][0] != START.isoformat() or not {r[0] for r in previous} <= {r[0] for r in rows}:
        raise ValueError("Cobertura insuficiente")
    if market == "br" and raw is None and any(abs(b/a-1) >= .4 for x, y in zip(rows, rows[1:])
                              for a, b in zip(x[1:], y[1:])):
        raise ValueError("Salto exige revisão")
    return rows


if __name__ == "__main__":
    usa = america(BASE, Path("private"))
    br = brazil(BASE, Path("private/br"))
    # The last session of 2022 is the base for three full calendar years.
    etfs = normalize({d: v[8:] for d, v in usa.items() if date(2022, 12, 30) <= d <= date(2025, 12, 31)})
    report = {"us": {"symbols": US, "rows": normalize(dict(list(usa.items())[-21:]))},
              "br": {"symbols": [*BR, "IBOV"], "rows": normalize(br)}, "etfs": etfs}
    Path("docs/portfolios.json").write_text(json.dumps(report, separators=(",", ":"))+"\n")
