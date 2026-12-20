"""Simulador de choques num mercado sintético de 12 setores.

Roteiro de leitura, na ordem em que ``run`` chama as funções:

1. ``synthetic`` inventa 800 dias de retornos com fatores de mercado, grupo e setor.
2. ``network`` liga cada setor aos três mais correlacionados nos últimos 126 dias.
3. ``pulse`` espalha um choque no setor financeiro (Money) pela rede como uma
   onda amortecida: cada setor é uma massa presa às vizinhas por molas.
4. ``run`` soma esse choque a 4.096 caminhos de Monte Carlo e mede VaR, ES e
   faixas de 5%, 50% e 95% da carteira ao longo de 20 dias.

Os dados são inventados. O resultado ilustra o mecanismo e não descreve o
mercado real. Veja MODEL_CARD.md e GLOSSARIO.md.
"""
import hashlib

import numpy as np

SECTORS = "NoDur Durbl Manuf Enrgy Chems BusEq Telcm Utils Shops Hlth Money Other".split()
# Número de caminhos de Monte Carlo e horizonte em pregões.
PATHS, DAYS = 4096, 20
# 201 choques de −10% a +10% em passos de 0,1 p.p. (inteiros sem casa decimal).
SHOCKS = tuple(i//10 if i % 10 == 0 else i/10 for i in range(-100, 101))
# Parâmetros da onda, escolhidos à mão e sem calibração em dados reais:
# DT é o passo de tempo numérico e KAPPA a rigidez das "molas" entre setores.
# O atrito não é fixo: ``critical_damping`` calcula o menor valor que impede
# qualquer oscilação na rede em uso (veja a explicação lá).
DT, KAPPA = 0.4, 0.25


def network(history):
    """Matriz de ligações entre setores a partir dos últimos 126 dias.

    Cada setor mantém só as três maiores correlações positivas. A matriz é
    simetrizada pelo máximo, então uma ligação vale nos dois sentidos.
    """
    corr = np.corrcoef(history[-126:].T)
    weights = np.maximum(corr, 0)
    np.fill_diagonal(weights, 0)
    weights[np.arange(len(weights))[:, None], weights.argsort()[:, :-3]] = 0
    return np.maximum(weights, weights.T)


def laplacian(weights):
    """Laplaciano do grafo: grau de cada nó na diagonal menos as ligações."""
    return np.diag(weights.sum(axis=1)) - weights


def critical_damping(weights):
    """Atrito mínimo para que nenhum setor oscile depois do choque.

    Cada modo de vibração da rede, com autovalor λ do Laplaciano, segue
    u'' + γ u' + KAPPA λ u = 0. Ele oscila quando γ < 2 √(KAPPA λ). Usar o
    maior λ amortece criticamente o modo mais rápido e deixa os outros
    superamortecidos. Partindo do repouso, cada modo então volta ao equilíbrio
    sem cruzar zero, e uma queda inicial não vira alta.

    Até dezembro de 2026 o simulador usava γ = 0,08, valor em que o setor
    financeiro saía de −10% e chegava a +4% no 14º passo. Esse valor continua
    congelado no protocolo 1 dos estudos A e B (``features.GAMMA``).
    """
    return 2 * np.sqrt(KAPPA * max(np.linalg.eigvalsh(laplacian(weights)).max(), 0))


def pulse(weights, shock, dt=DT, steps=DAYS, sector=SECTORS.index("Money"), gamma=None):
    """Incrementos diários de log-retorno causados por um choque em ``sector``.

    Resolve a equação da onda amortecida u'' + γ u' = −KAPPA L u na rede,
    em que L é o Laplaciano (quanto cada setor difere das vizinhas). O dia 0
    recebe o choque inteiro no setor de origem. O primeiro passo usa expansão
    de Taylor com velocidade zero e os seguintes usam diferenças centrais.
    Devolve a variação de u a cada dia, que ``run`` soma aos retornos.
    Sem ``gamma``, usa o amortecimento crítico da rede.
    """
    lap = laplacian(weights)
    if gamma is None:
        gamma = critical_damping(weights)
    if dt <= 0 or dt * np.sqrt(KAPPA * np.linalg.eigvalsh(lap).max()) >= 2:
        raise ValueError("Passo instável")  # condição de estabilidade do esquema
    u = np.zeros((steps, len(weights)))
    u[0, sector] = np.log1p(shock)
    u[1] = u[0] - 0.5 * dt**2 * KAPPA * lap @ u[0]
    b = gamma * dt / 2
    for i in range(1, steps - 1):
        u[i+1] = (2*u[i] - (1-b)*u[i-1] - dt**2*KAPPA*lap @ u[i]) / (1+b)
    return np.diff(u, axis=0, prepend=np.zeros_like(u[:1]))


def portfolio(gross):
    """Valor de uma carteira com pesos iguais, rebalanceada todo dia, a partir de 1."""
    return gross.mean(axis=-1).cumprod(axis=-1)


def bootstrap(history, seed, paths=PATHS):
    """Amostra quatro blocos de cinco sessões do histórico até o corte."""
    if len(history) < 5 or not np.isfinite(history).all():
        raise ValueError("Histórico insuficiente ou incompleto")
    starts = np.random.default_rng(seed).integers(len(history)-4, size=(paths, 4, 1))
    return history[(starts + np.arange(5)).reshape(paths, DAYS)]


def synthetic(seed):
    """800 dias inventados de retornos diários para 12 setores.

    Soma três fatores normais: um de mercado comum a todos, um de grupo
    compartilhado por blocos de três setores e um próprio de cada setor.
    """
    hist_rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(2)[0])
    return (hist_rng.normal(0.0002, 0.006, (800, 1))
               + hist_rng.normal(0, 0.005, (800, 4)).repeat(3, axis=1)
               + hist_rng.normal(0, 0.009, (800, 12)))


def run(seed, gamma=None):
    """Gera o arquivo docs/demo.json: VaR, ES e faixas para cada um dos 201 choques.

    Os mesmos sorteios aleatórios são reutilizados em todos os choques, então
    a diferença entre dois cenários vem só do tamanho do choque. ``gamma``
    só é passado para reproduzir o protocolo 1; o padrão é o amortecimento
    crítico.
    """
    history = synthetic(seed)
    sim_rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(2)[1])
    w = network(history)
    cov = np.cov(history[-126:].T)
    drift = 0.05 / 252 - np.diag(cov) / 2
    log_returns = sim_rng.normal(size=(PATHS, DAYS, 12)) @ np.linalg.cholesky(cov).T + drift
    scenarios = {}
    for pct in SHOCKS:
        changes = pulse(w, pct / 100, gamma=gamma)
        values = portfolio(np.exp(log_returns + changes))
        loss = 100 * (1 - values[:, -1])
        var = np.quantile(loss, .95, method="linear")
        scenarios[pct] = {
            "var95": round(float(var), 6),
            "es95": round(float(loss[loss >= var].mean()), 6),
            "bands": np.quantile(100*values, [.05, .5, .95], axis=0).round(6).tolist(),
        }
    return {
        "mode": "DEMO", "source": "synthetic", "version": "0.1.0",
        "numpy": np.__version__, "seed": seed, "sessions": [1, 800],
        "sha256": hashlib.sha256(history.astype("<f8").tobytes()).hexdigest(),
        "sectors": SECTORS, "weights": "1/12 daily", "target": "Money",
        "window": 126, "paths": PATHS, "days": DAYS, "annual_drift": .05,
        "dt": DT, "gamma": round(float(critical_damping(w) if gamma is None else gamma), 6), "kappa": KAPPA, "beta": 1,
        "unit": "loss % / bands USD per 100", "scenarios": scenarios,
    }
