# Project Resonance

[Simular uma queda no setor financeiro](https://yucavalcante.com/project-resonance/)

Quanto muda a perda de uma carteira de 12 setores quando o setor financeiro cai? A fase 1 compara quatro cenários sintéticos com os mesmos sorteios. A demonstração não constitui previsão nem recomendação financeira.

## Reproduzir

Use Python 3.11 em ambiente virtual. A instalação baixa dependências. A simulação e os testes são locais.

```sh
python -m pip install -e ".[test]"
python -m pytest -q
python -m resonance demo --seed 42 --output docs/demo.json
python -m http.server 8000 --directory docs
```

Abra http://localhost:8000. Para experimentar outras sementes, use outro arquivo de saída. A página publicada e a CI usam 42.

## Pesquisa histórica dos EUA

Confira os [termos e os formatos](DATA_SOURCES.md). A primeira chamada consulta o catálogo oficial e grava os dois arquivos em private/us. A segunda usa as cópias locais. Use --folder para outro diretório privado.

```sh
python -m resonance refresh --profile research_us --online
python -m resonance refresh --profile research_us
```

O estado compara impressões digitais por data. Os eventos são initial (primeira coleta), unchanged (mesmas observações), append (novas datas) e revision (alteração, remoção ou inclusão histórica). Execute uma coleta por vez. O comando não treina modelos nem altera a demonstração.

## Plano por fases

Estimativa inicial de oito semanas, condicionada à validação de cada entrega.

1. **Semanas 1–2 · Simulador offline.** Carteira, propagação no grafo, Monte Carlo, painel estático e reprodução em CI.
2. **Semanas 3–4 · Dados dos EUA.** Validar arquivos locais de French e fatores, unidades, calendários, revisões e permissões. Adicionar bootstrap e testes de convergência.
3. **Semanas 5–6 · Modelos.** Separar emulação de cenários (45 entradas) e previsão de volatilidade (32 entradas). Comparar MLP em NumPy com referências em janelas temporais, mantendo o teste final reservado.
4. **Semanas 7–8 · Operação.** Validar fontes brasileiras separadamente, implementar atualização e recuperação de snapshots, testar reversão e documentar lacunas antes da publicação de resultados.

Consulte [método](MODEL_CARD.md), [fontes](DATA_SOURCES.md), [operação](RUNBOOK.md) e [validação](VALIDATION.md).
