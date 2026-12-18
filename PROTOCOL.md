# Registro prospectivo e avaliação final · 17/12/2026

## Capital virtual

As oito primeiras colunas de cada mercado em docs/portfolios.json fixam os ativos. Usar 10.000 unidades em moeda local, frações teóricas, sem rebalanceamento, aportes, custos ou impostos. Pesos de 20% em cada um de KO, WMT, BAC e JPM ou RDOR3, SBSP3, PETR4 e ITUB4 e 5% nos outros quatro. Comparar com pesos iguais (12,5%) e pesos invertidos. Os grupos refletem volatilidade individual de 20 retornos até 16/12. Publicar também a volatilidade conjunta e a contribuição à variância. Sem escolha posterior dos papéis.

Base no fechamento de 18/12/2026, corte civil em 18/06/2027. Usar o último pregão oficial de cada mercado até o corte, 17/06 nos EUA e 18/06 no Brasil. Para comparar países usar também a última data comum. Sem interpolação de feriados ou substituição de ativos. Suspensões, incorporações e saídas sem documentação congelam o último valor confirmado. Mudanças de calendário e correções exigem registro versionado. EUA usam fechamentos ajustados e SPY. B3 usa preços brutos separados do retorno total com reinvestimento de caixa na data ex e fatores por ação antiga. Comparação com o Ibovespa somente com eventos conciliados. Controle local mantém pesos iniciais de 10%, 45% ou 80% no índice, 10% em dólar e saldo na Selic diária.

## Teste único dos EUA

Fonte setorial francesa ponderada por valor, SHA-256 0c26ec29d943a559afe70205947e7053ab5d97687c808dea7da5fb0958c76d08. Protocolo de features, simulações, arquitetura e inicialização do commit 77313a7. Estender a série até 31/12/2025. Manter apenas alvos completos. Para cada ano de decisão de 2019 a 2025, treinar desde 2000, sem rótulo que alcance janeiro do ano avaliado. Em B retirar ainda 20 decisões anteriores. Os anos concluídos podem alimentar o treino seguinte por regra automática. A usa os mesmos setores rotativos, choque de validação de −5%, treino em −2 e −10%, 100 épocas. B usa 12 épocas. Sementes 11, 23, 37, 53, 71.

Hipótese primária de B. A rede M4 deve reduzir o erro absoluto médio em pontos percentuais de volatilidade anualizada de 20 pregões contra M1 e EWMA (0,94, 126 dias). Calcular erro por semente antes da média, como na validação. Exigir os limites superiores dos dois intervalos pareados de 95% abaixo de zero para cada referência, blocos de 20 e 60 dias, 1.000 sorteios, semente 42. Sem promoção automática. Em A comparar MAE com regressão e Monte Carlo curto. Publicar por ano e no agregado MAE, RMSE, P95 e sensibilidade à média de previsões.

Análises secundárias pré-definidas em B. M5 usa a arquitetura e entradas de M1 com pré-treino em 512 janelas sintéticas de 146 dias geradas por fator de mercado, quatro grupos e ruído individual como no simulador, escalados por volatilidade aleatória uniforme de 0,5 a 2. Alvo de volatilidade realizada dos últimos 20 dias sintéticos, 12 épocas de pré-treino e 12 de ajuste real com transformações do treino real. Incluir regressão de variância com médias de quadrados de 1, 5 e 20 dias e GARCH(1,1) de parâmetros fixos 0,06 e 0,92, intercepto de 2% da variância diária histórica de treino. Não escolher parâmetros pela saída do teste. Regimes definidos pela mediana da volatilidade passada de 20 dias no treino. Qualquer nova hipótese exige outra amostra.

## Emissões

No fechamento brasileiro, registrar previsão de volatilidade de 20 sessões por média exponencial e janela simples com informação disponível antes do próximo pregão. Congelar a emissão, avaliar depois do vencimento e separar de qualquer simulação ou reconstrução. A BR1 segue experimental e sem promoção. Publicar a leitura mensal com resultados disponíveis. O histórico descritivo de choques permanece em 2003–2018.
