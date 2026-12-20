# Método e limites

O histórico fictício combina fatores normais de mercado, grupo e setor. A matriz dos últimos 126 retornos diários determina a covariância do movimento browniano geométrico e o grafo. Cada nó seleciona até três correlações positivas, com simetrização pelo máximo. Correlação não demonstra causalidade.

O pulso log(1 + choque) começa em Money com velocidade zero. Após o primeiro passo de Taylor, a onda amortecida usa diferenças centrais. O atrito é o amortecimento crítico do modo mais rápido da rede, γ = 2 √(κ λmáx), com κ = 0,25 e λmáx o maior autovalor do Laplaciano. Assim nenhum modo oscila e uma queda não vira alta. Os estudos A e B usam o valor anterior, γ = 0,08, congelado no protocolo 1. O incremento do campo entra uma vez no log-retorno, com beta 1. O tempo da onda é experimental. O drift anual de 5% é uma hipótese arbitrária, com 252 sessões por ano.

A carteira é rebalanceada diariamente sem custos. O VaR é o quantil linear de 95% da perda terminal em 20 passos. O ES é a média das perdas iguais ou superiores ao quantil. A faixa diária mostra quantis marginais, sem garantir cobertura de uma trajetória inteira. Diferenças são calculadas antes do arredondamento.

A primeira demonstração é sintética. As redes e a validação histórica das fases posteriores são documentadas abaixo e em PROTOCOL.md.

## Redes experimentais · protocolo 1

A MLP em NumPy tem duas camadas ocultas de 32 e 16 unidades ReLU com inicialização He e saída linear. A padronização usa apenas o treino de cada janela. Colunas constantes recebem escala 1. O treino usa MSE e Adam com taxa 0,001, momentos 0,9 e 0,999, correção de viés e lotes de 64. Foram fixadas 100 épocas em A e 12 em B, sem escolher épocas com base no ano avaliado. O estudo B ajusta log(volatilidade + 10⁻⁸) e limita a inversão a valores não negativos.

As 28 colunas comuns incluem retorno composto e volatilidade anualizada de 20 pregões por setor, volatilidade da carteira em 60, drawdown atual em 126, correlação média fora da diagonal e maior autovalor em 126. As taxas entram como frações. A carteira usa pesos iguais entre setores ponderados internamente por valor de mercado.

- **A · 45 entradas**. Adiciona 12 choques simples, κ, γ (0,08, do protocolo 1), β, pico absoluto fora da origem e energia final. O rótulo é o VaR de 4.096 trajetórias em 20 passos. O choque entra na onda em log-retorno. Os parâmetros fixos não sustentam extrapolação para outras dinâmicas.
- **B · 32 entradas em M4**. Adiciona VaR e ES de 1.000 trajetórias sem choque manual e duas médias de onda com pulsos padronizados de −5% nos 12 setores. O alvo é o desvio amostral anualizado dos retornos dos próximos 20 pregões. M1 usa apenas o histórico, M2 acrescenta VaR e ES, M3 acrescenta as ondas e M4 inclui ambos.

As simulações usam covariância dos últimos 126 pregões com 10⁻¹⁰ na diagonal. Cada data tem fluxos aleatórios separados por tarefa. A volatilidade e a perda simulada são alvos distintos. Nenhuma previsão histórica é usada no painel de cenários.

Os arquivos NPZ de 2018 contêm nomes das colunas, pesos, vieses, escalas, semente e datas de corte. Carregue com numpy.load e allow_pickle=False. A função predict exige a ordem de colunas definida em SCHEMAS. Os arquivos servem para inferência e não guardam os momentos do otimizador.

## Brasil · Monitoramento mensal

A BR0 recebe retorno composto em 20 pregões, volatilidade amostral anualizada em 20 e 60 e drawdown atual em relação ao máximo dos 61 níveis. A BR1 inclui variação logarítmica do dólar em 20 observações, produto de 1 + Selic diária em fração por 20 observações menos 1 e a última variação mensal do IPCA em fração. Apenas datas macro anteriores à decisão são aceitas. O limite de defasagem é de sete dias para as diárias e 45 dias para a publicação do IPCA.

A rede usa a mesma arquitetura do estudo B, 12 épocas e a média das previsões de cinco sementes. O alvo é a volatilidade anualizada nos 20 pregões seguintes. A média exponencial usa 60 retornos e decaimento 0,94. A janela simples usa 20 retornos. Os dois blocos de dados são construídos separadamente, de 2016 a 2018 e a partir de 2026. A primeira divulgação disponível do calendário consultado é de janeiro de 2017. Não há retornos ou janelas cruzando o intervalo reservado.

A avaliação usa as últimas 60 decisões elegíveis, com 20 decisões excluídas entre treino e avaliação. Só recomenda revisão se a BR1 superar todos os comparadores em MAE e RMSE. O resultado é exploratório. As janelas se sobrepõem, os dados são revisados e o conjunto de monitoramento muda entre execuções. Nenhum candidato é promovido diretamente.

## Monitor prospectivo br-live-1

O registro em snapshots/sources.json preserva a emissão original e apura em separado o desvio padrão amostral dos próximos 20 retornos simples, anualizado por raiz de 252 em porcentagem. EWMA é a raiz da média ponderada dos quadrados dos 60 retornos anteriores, pesos normalizados com decaimento 0,94. A referência móvel usa o desvio amostral dos últimos 20. Emissão após as 19h de Brasília ou antes da abertura seguinte. Sem reconstituição retroativa de emissões perdidas. As redes experimentais não foram promovidas. O erro mensal agrupa pelo vencimento. As janelas sobrepostas são dependentes.

Os pesos de formação de 16/12/26 continuam baseados nos preços originais em portfolios.json. O ajuste suplementar em income.json e nas consultas futuras usa fechamentos B3 e eventos de Yahoo Finance, caixa por ação antiga reinvestido na data ex, sem tributos. A tolerância por fechamento é R$ 0,015. Eventos simultâneos ambíguos e saltos de 40% ou mais no retorno ajustado bloqueiam a comparação. Ausência de divergência de preços não garante completude de proventos. Revisar autorização dos provedores antes de redistribuir séries ou explorar comercialmente.
