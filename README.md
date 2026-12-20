# Project Resonance

**Quando as ações dos bancos americanos despencam, o que acontece com a bolsa brasileira e com o dólar?**

O Resonance investiga essa pergunta com dados reais de 2003 a 2018 e depois usa simulações e redes neurais para testar se dá para estimar o risco antes da perda. Tudo pode ser explorado no site, sem instalar nada: [yucavalcante.com/project-resonance](https://yucavalcante.com/project-resonance/). O site conta a história em cinco capítulos e separa o **Laboratório** (simulador e rede neural, com dados inventados) das **Ferramentas** (mesa de análise, carteiras e fontes).

Este é um projeto de estudo. Nada aqui é previsão de mercado ou recomendação de investimento.

## O que encontramos, em quatro frases

1. **A reação acontece no mesmo dia.** Em 37 dias de queda de 5% ou mais no setor financeiro dos EUA, o Ibovespa caiu em 34 (92%). Em dias comuns, ele cai em 47% das vezes. No pregão seguinte, a proporção volta para perto da média (19 de 37, 51%). Ou seja, a bolsa brasileira absorve a notícia rápido, e saber da queda americana ajuda pouco a prever o dia seguinte.
2. **Uma crise domina a amostra.** 31 dos 37 eventos aconteceram em 2008 e 2009. Os números descrevem esse período e não valem como probabilidade para o futuro.
3. **As redes neurais não justificaram a complexidade.** No teste final, com dados de 2019 a 2025 que os modelos nunca tinham visto, a rede errou o risco simulado quatro vezes mais que um Monte Carlo curto (1,76 contra 0,44 ponto percentual). Na previsão de volatilidade, ficou praticamente empatada com a média exponencial (5,99 contra 6,03), sem diferença estatisticamente confiável, e atrás de dois modelos clássicos, o GARCH e o HAR.
4. **As conexões entre setores quase não mudaram o risco simulado.** Desligar a propagação do choque entre os 12 setores alterou o VaR da carteira sintética em menos de 0,01 ponto percentual. Isso é esperado: numa carteira com pesos iguais, a propagação só redistribui a queda entre os setores, sem aumentá-la.

Os detalhes e as tabelas estão em [VALIDATION.md](VALIDATION.md).

## Mapa do projeto

O projeto tem seis partes. A diferença mais importante entre elas é a coluna **Dados**: o estudo de eventos e os modelos usam dados reais. O simulador usa um mercado **inventado**, criado pelo próprio programa, e serve para entender o mecanismo, não para medir o mundo.

| # | Pergunta | Dados | Método | No site | Código |
|---|---|---|---|---|---|
| 1 | O que aconteceu com o Ibovespa e o dólar nos dias de choque nos EUA? | **Reais**, 2003–2018 (EUA, B3, BCB) | Estudo de eventos: contar quedas e altas e calcular medianas | [O que aconteceu](https://yucavalcante.com/project-resonance/#painel), [Quando e por quê](https://yucavalcante.com/project-resonance/#metodo) | `events.py`, `crisis.py` |
| 2 | Como um choque num setor se espalha pelos outros? | **Sintéticos**, 800 dias e 12 setores | Onda amortecida numa rede de correlações e 4.096 simulações de Monte Carlo | [Simulador de choques](https://yucavalcante.com/project-resonance/#cenarios) | `simulation.py` |
| 3 | Uma rede neural consegue estimar o risco ou a volatilidade futura? | **Reais**, setores dos EUA de 1998 a 2025 | Rede neural em NumPy comparada com métodos simples, com protocolo registrado antes do teste | [Dá para prever?](https://yucavalcante.com/project-resonance/#modelos), [Por dentro da rede neural](https://yucavalcante.com/project-resonance/#rede) | `features.py`, `mlp.py`, `research.py`, `final.py`, `landscape.py`, `trace.py` |
| 4 | Indicadores como dólar, Selic e IPCA ajudam a prever a volatilidade do Ibovespa? | **Reais**, B3, BCB e IBGE | A mesma rede, treinada todo mês e comparada com métodos simples | [Dá para prever? · Brasil](https://yucavalcante.com/project-resonance/#brasil) | `br_train.py`, `brasil.py` |
| 5 | Como carteiras montadas hoje se comportam nos próximos seis meses? | **Reais**, atualizados automaticamente | Acompanhamento prospectivo de 18/12/2026 a 18/06/2027, com regras fixadas antes | [Carteiras em acompanhamento](https://yucavalcante.com/project-resonance/#gestores), [Dados e horários](https://yucavalcante.com/project-resonance/#dados) | `portfolios.py`, `stocks.py`, `income.py`, `forecast.py`, `snapshot.py`, `sessions.py`, `markets.py` |
| 6 | Quanto um choque custaria para a minha carteira ou para o caixa da minha empresa? | Os que você digitar | Calculadora de cenário, sem previsão | [Mesa de análise](https://yucavalcante.com/project-resonance/#mesa) | `docs/desk.js` |

```mermaid
flowchart LR
  R[Dados reais<br>EUA, B3, BCB] --> E[1 · Estudo de eventos]
  R --> M[3 · Redes nos EUA]
  R --> B[4 · Modelo Brasil]
  R --> C[5 · Carteiras]
  S[Mercado sintético<br>800 dias, 12 setores] --> W[2 · Simulador de choques]
  W -->|gera exemplos de treino| M
  E --> P[Site em docs/]
  W --> P
  M --> P
  B --> P
  C --> P
```

A seta do simulador para as redes existe porque o estudo A treina a rede para imitar o resultado do simulador. A [regra do projeto](AGENTS.md) é nunca misturar os cenários inventados com as entradas das previsões históricas.

## Rodar em dois minutos

Só precisa de Python 3.11 ou mais recente. Esta parte não baixa dados de mercado.

```sh
python -m venv .venv && source .venv/bin/activate   # no Windows: .venv\Scripts\activate
python -m pip install -e ".[test]"
python -m pytest -q
python -m http.server 8000 --directory docs
```

Abra http://localhost:8000 e você verá o mesmo site publicado. Para refazer a simulação sintética do zero, rode `python -m resonance demo --seed 42 --output demo.json` e compare com `docs/demo.json`: os arquivos devem ser idênticos.

Os estudos com dados reais pedem arquivos que ficam fora do Git, em `private/`, porque as fontes não permitem redistribuir as séries. Os comandos de cada estudo estão em [REPRODUZIR.md](REPRODUZIR.md).

## O que ler, e em que ordem

| Arquivo | Para quê |
|---|---|
| [GLOSSARIO.md](GLOSSARIO.md) | Comece aqui se algum termo travar a leitura: VaR, volatilidade, EWMA, MAE, pregão, Monte Carlo. Cada um vem com um exemplo em reais. |
| [MODEL_CARD.md](MODEL_CARD.md) | Como o simulador e as redes funcionam, e onde eles deixam de valer. |
| [VALIDATION.md](VALIDATION.md) | Todos os resultados, com as tabelas de erro de cada modelo. |
| [PROTOCOL.md](PROTOCOL.md) | As regras do teste final e das carteiras, escritas **antes** de ver os resultados. |
| [DATA_SOURCES.md](DATA_SOURCES.md) | De onde vem cada série, em que unidade e com quais termos de uso. |
| [REPRODUZIR.md](REPRODUZIR.md) | Os comandos para refazer cada estudo. |
| [RUNBOOK.md](RUNBOOK.md) | Como as atualizações automáticas funcionam e como recuperar uma versão anterior. |
| [UI_UX.md](UI_UX.md) | A auditoria de usabilidade e acessibilidade do site. |
| [CONTRIBUTING.md](CONTRIBUTING.md) e [CHANGELOG.md](CHANGELOG.md) | Como contribuir e o que mudou em cada versão. |

## Estrutura das pastas

```
src/resonance/   código Python, um módulo por estudo (veja a coluna Código no mapa)
tests/           testes automáticos, todos sem acesso à internet
docs/            o site publicado: HTML, CSS, JavaScript e os resultados em JSON
.github/         CI, atualização diária dos indicadores e treino mensal
private/         seus dados locais (não existe no Git e nunca deve ser enviado)
```

## Autoria e licença

Criado por [Yury Cavalcante](https://yucavalcante.com/). Para citar, use [CITATION.cff](CITATION.cff). Consulte os [termos de uso do software e a licença dos textos e ilustrações](LICENSE.md). A venda, a revenda e a distribuição comercial do software ou de adaptações exigem autorização prévia por escrito.
