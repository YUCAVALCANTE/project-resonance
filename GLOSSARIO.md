# Glossário

Os termos que aparecem no site e nos documentos, explicados com exemplos. Quando o projeto usa uma convenção própria (número de dias, semente, unidade), ela vem no fim de cada item.

## Mercado

**Pregão.** Um dia em que a bolsa abre para negociação. Fins de semana e feriados não contam. "20 pregões" equivalem a cerca de um mês, e 252 pregões a cerca de um ano.

**Setor financeiro dos EUA (Money).** A carteira de bancos, seguradoras e outras empresas financeiras americanas, um dos 12 setores da [biblioteca de Kenneth French](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html). É o ponto de partida de todos os choques do projeto.

**Choque.** Uma variação grande num único dia. No estudo principal, um choque é um dia em que o setor financeiro americano caiu 5% ou mais.

**Retorno.** Quanto um preço mudou, em porcentagem. Se uma ação vai de R$ 20,00 para R$ 21,00, o retorno é 100 × (21 / 20 − 1) = +5%.

**Ponto percentual (p.p.).** A diferença entre duas porcentagens. Se a volatilidade passa de 20% para 25%, ela subiu 5 p.p. (e 25% em termos relativos). Os erros dos modelos são medidos em p.p.

**Fuso e horário de negociação.** A B3 e a bolsa de Nova York ficam abertas em boa parte das mesmas horas. Por isso, uma queda nos EUA costuma chegar ao Ibovespa no **mesmo dia**, e não no dia seguinte. Em parte do ano, a B3 fecha antes de Nova York, e então o restante do movimento americano só aparece no pregão seguinte.

## Estatística descritiva

**Mediana.** O valor do meio quando se ordenam os resultados. Em 37 eventos, é o 19º. Ela é menos sensível a um dia extremo do que a média.

**Percentis 25 e 75 (P25 e P75).** Os valores abaixo dos quais ficam 25% e 75% dos casos. A faixa entre eles mostra onde está a metade central dos resultados.

**Taxa de base.** Com que frequência algo acontece em dias comuns. Entre 2003 e 2018, o Ibovespa caiu em 47% dos pregões. Dizer que ele caiu em 92% dos dias de choque só tem significado quando se compara com esses 47%.

**Correlação.** Mede, de −1 a +1, o quanto dois preços se movem juntos. Correlação 0,8 entre dois setores quer dizer que eles costumam subir e cair juntos. Não quer dizer que um causa o movimento do outro.

**Causalidade.** Quando um evento provoca o outro. O estudo de eventos mostra que as quedas acontecem juntas, mas não prova que a americana causou a brasileira: as duas podem ter reagido à mesma notícia global.

## Risco

**Volatilidade.** O tamanho típico das oscilações diárias, expresso por ano. Uma volatilidade de 20% ao ano corresponde a oscilações diárias típicas de cerca de 1,26% (20% ÷ √252). No projeto, é o desvio padrão de 20 retornos diários vezes √252.

**VaR (valor em risco).** A perda que só é superada em 5% dos cenários. Um VaR de 95% igual a 6% numa carteira de R$ 100 mil significa que, em 95 de cada 100 cenários, a perda fica abaixo de R$ 6 mil. No projeto, o VaR é sempre calculado ao fim de 20 pregões.

**ES (perda esperada além do VaR, ou expected shortfall).** A perda média nos 5% piores cenários. Se o VaR é R$ 6 mil, o ES responde: "quando passa de R$ 6 mil, quanto se perde em média?". É sempre maior ou igual ao VaR.

**Drawdown (queda máxima).** A maior queda a partir de um pico anterior. Se a carteira chegou a R$ 120 mil e depois caiu para R$ 90 mil, o drawdown é de −25%.

## Métodos

**Estudo de eventos.** Separar os dias em que algo aconteceu (os choques) e comparar o que veio em seguida com o que acontece nos dias comuns.

**Monte Carlo.** Sortear milhares de caminhos possíveis para o mercado e olhar a distribuição dos resultados. O simulador usa 4.096 caminhos de 20 pregões. Um "Monte Carlo curto" usa só 256 e é bem mais rápido.

**Semente.** O número que inicia o gerador de números aleatórios. Com a mesma semente, o sorteio se repete exatamente, e é isso que permite reproduzir os resultados. O site usa a semente 42.

**Dados sintéticos.** Dados inventados pelo programa, com regras conhecidas. O simulador usa 800 dias sintéticos de 12 setores. Eles servem para estudar o mecanismo do choque, não para descrever o mercado real.

**Rede de correlações (grafo).** Cada setor é um ponto. Ele se liga aos três setores com que tem a maior correlação positiva nos últimos 126 dias. O choque se espalha por essas ligações.

**Onda amortecida.** A regra que espalha o choque pela rede. Imagine cada setor como uma bola presa às vizinhas por molas, com rigidez proporcional à correlação. Puxar a bola "financeiro" para baixo arrasta as outras, e o atrito (o amortecimento) faz o movimento perder força com o tempo. O simulador usa o menor atrito que impede as bolas de passar do ponto de equilíbrio e voltar (amortecimento crítico), para que uma queda nunca vire alta. Os parâmetros κ (rigidez) e γ (atrito) estão em `src/resonance/simulation.py`.

**Rede neural (MLP).** Uma função com muitos parâmetros ajustáveis que aprende, a partir de exemplos, a transformar entradas em uma estimativa. A do projeto tem duas camadas, de 32 e 16 unidades, e foi escrita só com NumPy.

**Época.** Uma passada completa da rede por todos os exemplos de treino. O estudo A usa 100 épocas.

**Estudos A e B.** Os dois testes de redes neurais nos EUA. O **A** treina a rede para imitar o VaR do simulador (45 entradas), e o **B** para prever a volatilidade real dos 20 pregões seguintes (32 entradas).

**M1 a M4.** As variantes do estudo B. M1 usa só o histórico de preços. M2 acrescenta VaR e ES simulados, M3 acrescenta os sinais da onda, e M4 usa tudo.

**BR0 e BR1.** As variantes do modelo brasileiro. BR0 usa só o histórico do Ibovespa. BR1 acrescenta dólar, Selic e IPCA.

## Previsão de volatilidade

**Janela móvel.** Prever a volatilidade dos próximos 20 pregões repetindo a dos últimos 20. É a referência mais simples.

**EWMA (média móvel exponencial).** Como a janela móvel, mas dando mais peso aos dias recentes. Cada dia vale 94% do dia seguinte (decaimento 0,94), a convenção do RiskMetrics.

**GARCH.** Modelo clássico em que a volatilidade de amanhã depende da de hoje e do tamanho do último retorno. Captura o fato de que dias agitados costumam vir em sequência.

**HAR.** Modelo que combina a volatilidade do último dia, da última semana e do último mês. É uma das referências mais difíceis de bater na literatura ([Corsi, 2009](https://doi.org/10.1093/jjfinec/nbp001)).

## Avaliação

**MAE (erro absoluto médio).** A média do tamanho dos erros, sem sinal. Se um modelo errou por +2 p.p. e −4 p.p., o MAE é 3 p.p.

**RMSE (raiz do erro quadrático médio).** Parecido com o MAE, mas pune mais os erros grandes. Um único erro de 10 p.p. pesa muito mais no RMSE do que no MAE.

**P95 do erro.** O tamanho de erro que só é ultrapassado em 5% das previsões.

**Validação temporal.** Treinar o modelo só com o passado e testar no período seguinte, avançando ano a ano. Impede que o modelo "veja o futuro" durante o treino.

**Teste reservado.** Um período de dados (aqui, 2019 a 2025) guardado sem uso até o fim e usado uma única vez para a avaliação final. Se fosse consultado várias vezes, os ajustes acabariam se moldando a ele.

**Protocolo registrado.** As regras do teste escritas e versionadas **antes** de ver o resultado, em [PROTOCOL.md](PROTOCOL.md). Evita escolher, depois, a métrica ou o período que favorece o modelo.

**Intervalo de confiança por bootstrap em blocos.** Uma faixa de incerteza obtida reamostrando trechos contíguos (de 20 ou 60 dias) dos erros, para respeitar a dependência entre dias próximos. Se o intervalo da diferença entre dois modelos inclui zero, não há evidência de que um seja melhor que o outro.

**Prospectivo.** Registrado agora e avaliado depois, quando o resultado ainda não existe. As carteiras de 18/12/2026 a 18/06/2027 são um teste prospectivo.
