# Método e limites

O histórico fictício combina fatores normais de mercado, grupo e setor. A matriz dos últimos 126 retornos diários determina a covariância do movimento browniano geométrico e o grafo. Cada nó seleciona até três correlações positivas, com simetrização pelo máximo. Correlação não demonstra causalidade.

O pulso log(1 + choque) começa em Money com velocidade zero. Após o primeiro passo de Taylor, a onda amortecida usa diferenças centrais. O incremento do campo entra uma vez no log-retorno, com beta 1. O tempo da onda é experimental. O drift anual de 5% é uma hipótese arbitrária, com 252 sessões por ano.

A carteira é rebalanceada diariamente sem custos. O VaR é o quantil linear de 95% da perda terminal em 20 passos. O ES é a média das perdas iguais ou superiores ao quantil. A faixa diária mostra quantis marginais, sem garantir cobertura de uma trajetória inteira. Diferenças são calculadas antes do arredondamento.

Não há rede neural treinada, validação histórica nem evidência de desempenho real.
