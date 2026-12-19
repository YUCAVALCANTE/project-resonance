# Project Resonance

[Investigar como o Ibovespa e o dólar se moveram em dias de choque nos EUA](https://yucavalcante.com/project-resonance/)

O estudo de eventos compara bolsa e câmbio em 3.837 datas elegíveis de 2003 a 2018. O simulador usa uma carteira fictícia de 12 setores, com 201 variações de −10% a +10% e os mesmos sorteios. A demonstração não constitui previsão nem recomendação financeira.

Para reproduzir o estudo após obter os arquivos locais dos EUA, rode `python -m resonance.events --online --output private/events.json`. O comando baixa os fechamentos da B3 e as cotações do BCB para private/br. Omita --online para usar os arquivos já salvos. Confira os agregados e os hashes antes de atualizar docs/events.json. A consulta de indicadores atuais é automática. O estudo histórico permanece congelado.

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
3. **Semanas 5–6 · Modelos.** Separar emulação de cenários (45 entradas) e previsão de volatilidade (32 entradas). Comparar MLP em NumPy com referências em janelas temporais, com avaliação final registrada em PROTOCOL.md.
4. **Semanas 7–8 · Operação.** Validar fontes brasileiras separadamente, implementar atualização e recuperação de snapshots, testar reversão e documentar lacunas antes da publicação de resultados.

Consulte [método](MODEL_CARD.md), [fontes](DATA_SOURCES.md), [operação](RUNBOOK.md) e [validação](VALIDATION.md).

## Validação de modelos

Após obter os arquivos locais de pesquisa, execute em Python 3.11 ou superior, com NumPy 2.2.0. Uma única thread de BLAS reduz a variação de tempo. Em PowerShell, use `$env:OPENBLAS_NUM_THREADS="1"`.

```sh
python -m resonance validate
python -m resonance.benchmark
```

Use --folder para localizar o ZIP setorial e --directory para escolher uma pasta privada de trabalho. O primeiro comando calcula as entradas, treina e avalia os modelos, gravando features.npz, report.json e os pesos da última janela em private/research. O segundo mede o tempo de consulta do estudo A. A execução completa pode levar alguns minutos. Somente o relatório agregado, revisado e copiado para docs/validation.json, alimenta a [comparação pública](https://yucavalcante.com/project-resonance/#modelos).

O [protocolo](VALIDATION.md) descreve os cortes temporais. Os pesos e as observações individuais devem ficar fora do repositório.

## Rede neural interativa

[Explore o estudo A](https://yucavalcante.com/project-resonance/#rede). A demonstração usa o modelo da janela de 2018, semente de treino 11, em 201 cenários da carteira sintética de semente 42. Os números são pré-calculados. Não há treinamento no navegador. Para reproduzir após validate, execute `python -m resonance.trace private/research/A-11.npz docs/trace.json` e confira os testes antes de publicar.

## Atualizações

A [Action de indicadores](https://github.com/YUCAVALCANTE/project-resonance/actions/workflows/refresh.yml) consulta os EUA e o BCB. O [painel de dados](https://yucavalcante.com/project-resonance/#dados) mostra a última referência de cada fonte. Veja o [procedimento de recuperação](RUNBOOK.md).

## Brasil

[Comparar modelos do Ibovespa](https://yucavalcante.com/project-resonance/#brasil) · [Treino mensal](https://github.com/YUCAVALCANTE/project-resonance/actions/workflows/train.yml)

Execute `python -m resonance.br_train --online` para baixar os insumos e treinar. Sem --online, o módulo usa os arquivos locais. O modelo brasileiro é independente dos estudos A e B dos EUA. Consulte [fontes](DATA_SOURCES.md), [validação](VALIDATION.md) e [recuperação](RUNBOOK.md).

### [Treinamento em 3D](https://yucavalcante.com/project-resonance/#treino)

A [apresentação do projeto](https://yucavalcante.com/project-resonance/#projeto) e a [metodologia](https://yucavalcante.com/project-resonance/#metodo) situam este recorte no estudo A. Após validar, execute `python -m resonance.landscape`. Use `--folder` se os arquivos privados estiverem em outra pasta. O programa repete o treino da janela de 2018 com semente 11, confere os pesos finais com A-11.npz e grava docs/landscape.json. O gráfico reproduz um experimento fixo, independente da atualização automática das cotações.

O plano contém os pesos inicial e final e a direção de maior variação ortogonal restante. A grade de 81 × 81 pontos mede o erro quadrático médio do alvo padronizado nos 432 exemplos de treino. A altura usa escala logarítmica. Cada linha de `path` contém as duas coordenadas, o erro no plano, o erro nos pesos reais e o erro absoluto médio do VaR em pontos percentuais nos dez cenários de validação. As 101 linhas incluem a inicialização. Os pontos intermediários podem perder informação na projeção. Para avaliar generalização, consulte todas as janelas e sementes em Modelos.

## Resultados e acompanhamento

[Anatomia de uma crise](https://yucavalcante.com/project-resonance/#crise) separa o estudo de eventos da simulação por setor. A [avaliação temporal](https://yucavalcante.com/project-resonance/#modelos) segue o protocolo registrado. Acompanhe as [emissões prospectivas](https://yucavalcante.com/project-resonance/#dados) e consulte [os resumos versionados](https://github.com/YUCAVALCANTE/project-resonance/tree/snapshots). As amostras estáticas têm hashes em docs/manifest.json.

## Uso profissional

- [Mesa de análise](https://yucavalcante.com/project-resonance/#mesa) para medir impacto diário, testar proteção cambial e exportar premissas em texto.
- [Comparativos](https://yucavalcante.com/project-resonance/#gestores) para medir a diferença entre o retorno informado e uma referência na mesma janela e moeda.
- [English risk desk](https://yucavalcante.com/project-resonance/?lang=en#mesa). The header switches between English and Portuguese. Only the language preference persists. A reload resets the example positions.

## Autoria e licença

Criado por [Yury Cavalcante](https://yucavalcante.com/). Consulte os [termos de uso do software e a licença dos textos e ilustrações](LICENSE.md). A venda, a revenda e a distribuição comercial do software ou de adaptações exigem autorização prévia por escrito.
