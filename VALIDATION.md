# Validação da fase 1

Semente 42, sessões artificiais 1–800, janela 675–800 e 4.096 trajetórias por cenário. Testes locais cobrem composição de retornos, janela do grafo, campo nulo, isolamento, repetibilidade, ordenação de quantis e comparação pareada.

No Chrome, em 375 e 1280 pixels, foram verificados os quatro controles, 21 linhas e download com o choque selecionado. Não houve backtest, teste de recuperação de fonte ou ensaio de reversão em produção.

## Fase 2 · EUA

Em 17/12/2026, os arquivos diários de setores e fatores tinham cobertura até 30/10/2026. O recorte de 02/01/1998 a 31/12/2025 contém 7.043 pregões completos em cada variante, sem diferenças de calendário entre setores e fatores. A segunda coleta retornou unchanged. Esta é uma verificação retrospectiva de cobertura. Nenhum modelo foi selecionado ou avaliado.

SHA-256 dos arquivos da biblioteca de Kenneth French

- Setores `0c26ec29d943a559afe70205947e7053ab5d97687c808dea7da5fb0958c76d08`
- Fatores `22ddbe90cb8a14084074524f6c5c2b7d64f79ae31c7575143cefc0e68e0199fa`

Os testes offline geram ZIPs fictícios para validar unidades, calendário, revisões, corrupção e preservação do último estado válido. O bootstrap amostra blocos conjuntos de cinco observações do histórico fornecido. O chamador deve cortar os dados antes da amostragem. A convergência da onda é verificada com passos 0,4, 0,2 e 0,1 no mesmo horizonte.

## Fase 3 · Validação temporal retrospectiva

A fonte é a série setorial revisada da fase 2. O hash de entrada, as sementes e os erros anuais e agregados estão no [relatório](docs/validation.json). A construção de entradas é limitada a 1998–2018. Os dois primeiros anos fornecem histórico inicial. A cada ano de 2007 a 2018, o treino usa os dados elegíveis a partir de 2000, com rótulos encerrados antes do ano avaliado. No estudo B, também são retiradas as últimas 20 datas de decisão anteriores a cada corte. O ano da decisão determina a janela de avaliação. Não há seleção de parâmetros com 2019–2025.

### A · Emulação do VaR

Amostra de 142 datas mensais, limitada às datas com 20 pregões posteriores ainda em 2018 ou antes e com o mês encerrado. Em cada data são gerados três cenários em setores alternados. Apenas quedas de 2% e 10% entram no treino. A validação mede uma queda de 5% em datas futuras. A rotação de setores e o conjunto pequeno limitam a generalização. O Monte Carlo curto usa sorteios independentes do rótulo. O próprio rótulo contém erro amostral.

| Método | MAE em p.p. | RMSE em p.p. | P95 do erro absoluto em p.p. |
| --- | ---: | ---: | ---: |
| Monte Carlo com 256 trajetórias | 0,44 | 0,66 | 1,20 |
| Regressão linear | 1,45 | 2,10 | 4,70 |
| Rede neural | 1,81 | 2,63 | 5,80 |

### B · Volatilidade futura

Foram avaliadas 3.000 datas. A janela móvel usa 20 retornos. A média exponencial usa a média dos retornos ao quadrado com decaimento 0,94 em 126 pregões, anualizada e convertida em desvio. Menor erro indica melhor ajuste.

| Método | MAE em p.p. | RMSE em p.p. |
| --- | ---: | ---: |
| Média móvel exponencial | 4,87 | 7,47 |
| Janela móvel | 5,20 | 7,86 |
| M1 · Histórico | 5,52 | 9,80 |
| M2 · Histórico e Monte Carlo | 5,68 | 9,39 |
| M3 · Histórico e ondas | 5,86 | 10,69 |
| M4 · Histórico, Monte Carlo e ondas | 5,69 | 10,04 |

O erro absoluto de M4 frente a M1 caiu em 2012 e de 2015 a 2018. Subiu em 2007–2011 e 2013–2014. O aumento agregado foi de 0,17 p.p. Os intervalos de 95% para a diferença foram de −0,064 a 0,431 p.p. com blocos de 20 pregões e de 0,002 a 0,399 p.p. com blocos de 60. A inferência depende do tamanho do bloco. Não houve evidência consistente de ganho ao incluir os sinais simulados.

Os erros das redes agregam todas as previsões de cinco sementes (11, 23, 37, 53, 71), sem combinar previsões antes de calcular os erros. Os intervalos usam 1.000 reamostragens de blocos contíguos da diferença diária média entre sementes, com semente 42. Eles não capturam toda a incerteza de novas inicializações ou revisões de dados. A comparação não comprova desempenho em produção.

### Tempo por consulta em A

Na mesma máquina Windows com NumPy 2.2.0 e uma thread BLAS, foram medidas 50 consultas por método nos dez cenários mensais elegíveis de 2018. Cinco repetições por cenário após aquecimento, incluindo construção das entradas a partir da janela em memória e excluindo leitura de disco. A rede usa a semente 11. São tempos locais, sujeitos à carga do computador.

| Método | Mediana em ms | P95 em ms |
| --- | ---: | ---: |
| Regressão linear | 0,981 | 1,176 |
| Rede neural | 1,243 | 1,539 |
| Monte Carlo com 256 trajetórias | 2,970 | 3,429 |
| Monte Carlo com 4.096 trajetórias | 37,821 | 44,771 |

A rede foi mais rápida que o Monte Carlo, mas perdeu para a regressão em erro e em latência. O simulador público continua usando Monte Carlo. A execução completa produziu o mesmo relatório em duas rodadas locais. Ainda não foram avaliados pré-treino sintético, outras arquiteturas ou estabilidade do rótulo com amostras maiores de Monte Carlo.

## Brasil · Primeira execução de 17/12/2026

Amostra de 542 linhas de treino, com alvos até 20/08/2026. As 60 decisões de 21/08 a 17/11/2026 foram avaliadas com observações até 16/12/2026. O [relatório inicial](docs/brasil.json) registra a identificação da versão e das sementes.

| Método | MAE em p.p. | RMSE em p.p. |
| --- | ---: | ---: |
| BR0 · Histórico | 17,85 | 21,73 |
| BR1 · Histórico e macro | 17,92 | 21,67 |
| Média exponencial | 19,12 | 22,58 |
| Janela móvel | 20,56 | 23,80 |

A pequena redução no RMSE veio com aumento do MAE. A BR1 não passou no critério conjunto. Dois downloads locais reproduziram o mesmo identificador e as métricas. A recuperação local reproduziu os resultados a partir das amostras preservadas.

A auditoria separada do COTAHIST leu 980 cotações em 245 sessões do arquivo anual de 2018, 76 em 19 sessões de novembro de 2026 e quatro em 16/12/2026. Os testes de eventos usam exemplos fictícios. Nenhuma série de retorno total de ação individual foi liberada.

## EUA e Brasil · Estudo de eventos

Usamos os anos completos de 2003 a 2018. A consulta inicial da B3 para 2002 não retornou uma grade diária, por isso adotamos o intervalo contínuo posterior. O teste reservado não entra na análise. A carteira americana Money é ponderada por valor de mercado. A referência é o conjunto das 3.837 datas elegíveis, incluindo os eventos. Uma variação negativa seleciona retornos iguais ou inferiores ao limiar. Uma positiva seleciona retornos iguais ou superiores. Zero remove o filtro.

Consideramos apenas datas com observação americana, fechamento da B3 e câmbio disponível em todos os pontos necessários. Para o mesmo dia, o denominador é o pregão anterior da B3. Para 1, 5 e 20 pregões, o denominador é o próprio dia do evento. Os retornos são variações percentuais simples. A data de apuração do câmbio não assegura simultaneidade com o fechamento de bolsa.

Em 37 datas de queda de pelo menos 5%, o Ibovespa caiu em 34 no mesmo dia e em 19 no pregão seguinte. O dólar subiu em 27 no mesmo dia. Dezesseis eventos ocorreram em 2008. O filtro de sensibilidade exclui datas iniciais daquele ano. Medianas e quartis descrevem a distribuição empírica. As janelas sobrepostas e a concentração em crises impedem interpretar essas frequências como probabilidades independentes ou efeitos causais. Não há controle por fatores globais ou notícias locais. O limite de dez observações para exibir resultados é uma escolha de apresentação.

Em [events.json](docs/events.json), stats contém pares de linhas do Ibovespa e do dólar na ordem dos horizontes. As colunas são P25, P50, P75 em porcentagem, número de quedas e número de altas. Os hashes identificam as fontes locais. Não há linhas individuais da base americana. Os resultados do simulador e da rede usam dados sintéticos independentes deste estudo.

## Encerramento do teste americano em 17/12/2026

[Registro prévio](https://github.com/YUCAVALCANTE/project-resonance/blob/74e2dcc98eded175b08054d5220153d61dc509da/PROTOCOL.md). A amostra de 2019 a 2025 foi usada uma vez sob esse protocolo. Em A (83 datas) o Monte Carlo curto teve MAE de 0,436 p.p. contra 1,759 da rede. Em B (1.740 datas), M4 teve 5,993 p.p., EWMA 6,028 e M1 6,097. Os intervalos pareados incluem zero. Não houve promoção. O menor MAE secundário foi o do GARCH fixo (5,921). A regressão HAR usa médias de quadrados diários como aproximação, sem dados intradiários.

Manifesto e resultados em docs/final.json. Para reproduzir em pasta isolada com o ZIP de hash idêntico, use python -m resonance.final private/us private/reproducao.json com OPENBLAS_NUM_THREADS=1. O destino deve ser novo. As entradas anuais são privadas. A validação original continua independente. Novas hipóteses exigem nova janela prospectiva.

## Anatomia de uma crise

Com os arquivos locais da análise de eventos em private/review_us e private/br, os arquivos de formação e COTAHIST mensais adicionais M062026 a M102026 em private/br, execute python -m resonance.crisis. Somente agregados e o experimento sintético vão ao painel. O teste de estabilidade repete a seleção ao remover um retorno por vez (7 mudanças no Brasil e 0 nos EUA) e com janelas mais longas. O conjunto original continua fixo.

Dos 37 eventos, 16 ocorreram em 2008 e 15 em 2009. Restam 12 ao exigir distância maior que 20 sessões brasileiras. O pareamento com reposição por ano e retorno americano (Mkt-RF + RF) até 0,5 p.p. seleciona 15 pares. Esses filtros são análises exploratórias após observar os dados. Controles podem repetir e horários não coincidem. O dólar segue o SGS 1. A [metodologia do BCB](https://dadosabertos.bcb.gov.br/dataset/taxas-de-cambio-todos-os-boletins-diarios) mudou em julho de 2011.

Semente 42, rede sintética original, desligada ou com permutação conjunta das linhas e colunas por default_rng(42). Mantemos Money como origem. Para cada choque repetimos os mesmos 4.096 sorteios gaussianos ou quatro blocos independentes de cinco sessões do histórico sintético de 800 dias. O efeito de cada setor é 100 vezes a exponencial do campo acumulado menos 100. As carteiras rebalanceiam diariamente. Para o choque de −5%, a diferença média do VaR com e sem conexões foi −0,00046 p.p. nas sementes 42 a 71, de −0,00124 a +0,00083, cruzando zero entre repetições. Esse resultado quase nulo vem em boa parte da construção: a onda conserva a soma dos deslocamentos entre setores, então, numa carteira com pesos iguais, as conexões só redistribuem o choque e mudam o VaR por efeitos de segunda ordem. Com 40% no setor financeiro, as conexões passam a importar. Esse VaR de cenário não tem validação preditiva. A frequência de violações em produção exigiria previsões de VaR emitidas antes dos retornos.

O acompanhamento de volatilidade brasileiro separa grupos pela janela móvel de 20 pregões na emissão com limiar descritivo fixo de 25% a.a., definido antes de qualquer vencimento. Exibir erro por regime com pelo menos dez avaliações.

### Correção do amortecimento · 20/12/2026

Até esta data o simulador público usava atrito γ = 0,08. Com esse valor a onda era pouco amortecida: num choque de −10%, o setor financeiro voltava a zero perto do 9º passo e chegava a +4,4% no 14º, sem justificativa econômica. O simulador passou a usar o amortecimento crítico do modo mais rápido da rede, γ = 2 √(κ λmáx), igual a 1,69 na rede da semente 42. Com ele nenhum setor muda de sinal e a origem volta ao equilíbrio sem oscilar (teste `test_no_overshoot`).

Mudaram docs/demo.json e a parte sintética de docs/crisis.json, com os hashes do manifesto. O VaR da carteira com pesos iguais variou no máximo 0,02 p.p. entre os 201 cenários. A diferença média do VaR com e sem conexões no choque de −5% passou de −0,00348 para −0,00046 p.p.

Os estudos A e B, a validação de 2007–2018 e o teste final de 2019–2025 foram registrados e avaliados com γ = 0,08 e continuam assim (`features.GAMMA`). A página da rede neural compara a rede A com o Monte Carlo desse mesmo protocolo, guardado em docs/trace.json. Avaliar a onda corrigida nos estudos A e B seria uma hipótese nova e exigiria outra janela prospectiva.
