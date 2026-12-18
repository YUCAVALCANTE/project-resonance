# Dados

A versão 0.1.0 gera internamente 800 observações por setor, sem calendário real. Não redistribui cotações. O JSON contém identificadores, parâmetros, hash SHA-256 dos retornos em float64 little-endian e cenários por choque percentual. As três séries são P5, P50 e P95 em USD por 100 iniciais, do dia 1 ao 20.

## Pesquisa dos EUA

A [biblioteca de Kenneth French](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html) permite estatísticas resumidas, gráficos e figuras para uso acadêmico e proíbe redistribuir os dados. Mantenha os ZIPs, séries e estado de coleta locais. B3 e séries macroeconômicas aguardam revisão.

O importador exige 12_Industry_Portfolios_daily_CSV.zip e F-F_Research_Data_Factors_daily_CSV.zip. Separa os blocos por valor de mercado e por pesos iguais dentro de cada setor. Converte percentuais em frações e exclui linhas incompletas após tratar -99,99 e -999 como ausentes. Não preenche lacunas. O mercado é Mkt-RF + RF.

O resumo usa pesos iguais entre setores, rebalanceamento diário sem custos, volatilidade amostral anualizada por √252 e retornos acumulados em fração. As séries revisadas não comprovam disponibilidade em tempo real. A conciliação entre fontes não detecta uma data ausente em ambas.

## Monitoramento de fontes

A consulta dos EUA calcula a última data comum das carteiras por valor de mercado e dos fatores diários da biblioteca de Kenneth French. Acompanhar a disponibilidade não estende o período usado na validação.

As consultas do [Banco Central do Brasil](https://api.bcb.gov.br/) usam SGS 11 (Selic efetiva em % ao dia), SGS 1 (venda do dólar em reais) e SGS 433 (variação mensal do IPCA em %). A BR1 usa os históricos anuais e cruza a competência do IPCA com o [calendário do IBGE](https://servicodados.ibge.gov.br/api/v3/calendario/9256). A primeira decisão elegível é posterior à divulgação. Dados revisados não garantem reconstrução em tempo real.

## B3

O estudo brasileiro usa a [evolução diária do Ibovespa](https://sistemaswebb3-listados.b3.com.br/indexStatisticsPage/daily-evolution/IBOVESPA?language=pt-br). Não acrescenta proventos ao índice. As [cotações históricas](https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/cotacoes-historicas/) dos papéis individuais são brutas. O monitor exige que o último fechamento do índice anterior ao dia UTC também tenha registros COTAHIST válidos de PETR4, VALE3, ITUB4 e BBDC4. Essa amostra fixa não representa a composição histórica do índice.

Para conferir ZIPs locais execute `python -m resonance.brasil private/br/A2018.zip`. Aceita vários arquivos e rejeita sobreposições divergentes. Valida mercado 010, BDI 02, ISIN, moeda, fator, limites de preços e totalizador. Arquivos ficam privados. Somente cobertura e métricas agregadas são publicadas.

O argumento opcional `--ledger private/br/events.csv` exige o cabeçalho `date,symbol,isin,ratio,cash,source` e uma linha por papel e sessão. Use data ISO, referência verificável, quantidade de ações novas por antiga e caixa em reais por ação antiga na data ex. Sem evento confirmado, registre 1 e 0 apenas depois de conferir a fonte. O retorno é (fechamento × razão + caixa) / fechamento anterior − 1. Direitos, trocas de código e operações complexas exigem revisão. O sistema bloqueia alterações absolutas de 40% ou mais para investigação. Não há base completa de eventos corporativos homologada. As ações individuais não alimentam a rede.

## Carteiras prospectivas

O manifesto `docs/portfolios.json` fixa os códigos e as trajetórias normalizadas com base 1. As oito primeiras colunas após a data são ações. A seguir vêm SPY, GURU e GVIP nos EUA ou IBOV na B3. A série etfs registra essas três referências americanas na mesma ordem. A comparação entre ETFs usa fechamentos ajustados de 30/12/2022 a 31/12/2025. Consulte [GURU](https://www.globalxetfs.com/funds/guru), [GVIP](https://am.gs.com/public-assets/documents/57a9788f-24d6-11ef-870d-d1bb0549b63d) e [Grana Capital](https://blog.grana.capital/notas-de-mercado/ranking-de-carteiras-recomendadas-2025/). Os números brasileiros de 2025 são do levantamento, sem reconstruir a carteira a partir dos papéis atuais.

A seleção americana inclui seis grandes empresas e duas posições observadas em GURU em 11/12/2026. Escolhemos ORKA e TKO para acrescentar biotecnologia e entretenimento. Excluímos MOD antes da formação devido à [oferta de aquisição](https://finance.yahoo.com/markets/stocks/articles/modexus-just-gained-139-month-183003760.html). A amostra brasileira inclui os quatro ativos monitorados e as ações locais do [Itaú Top 5 de dezembro](https://www.itau.com.br/investimentos/carteiras-recomendadas/carteira-top-5-dezembro-2026/). A escolha é intencional e tem viés de seleção.

Em cada país ordenamos as ações pelo desvio padrão amostral de 20 retornos simples diários até 16/12/2026. Alocamos 20% por papel no grupo de quatro de menor volatilidade e 5% nos demais, 12,5% em cada ação ou a distribuição inversa. A classificação é relativa. Não há otimização, aleatoriedade, custos, impostos ou rebalanceamento. O saldo é 10 mil unidades de moeda local vezes a soma dos fatores relativos ponderados pelos pesos iniciais. A contribuição de cada papel em pontos percentuais é 100 × peso × retorno decimal. A maior queda é o mínimo do saldo dividido pelo máximo anterior ou corrente menos um. A reconstituição da formação usa informação do próprio período e só ilustra os pesos.

O teste começa no fechamento de 18/12/2026 e termina em 18/06/2027. A rotina de indicadores confere dias anteriores à data de Brasília e preserva a última série válida por mercado em caso de erro. Os [preços ajustados do Yahoo Finance](https://finance.yahoo.com/quote/SPY/history/) podem sofrer revisões. O último pregão esperado nos EUA é 17/06/2027. Para o Brasil, preservamos a série bruta do COTAHIST e estimamos em separado o retorno total com proventos e fatores do Yahoo Finance (.SA). A comparação com o Ibovespa só aparece na série conciliada. Ver MODEL_CARD.md. No controle brasileiro, os fatores são Ibovespa, dólar de venda e produto das taxas Selic diárias desde a base até a véspera da observação.

Para reproduzir a formação, salve as respostas históricas do endpoint chart do Yahoo (range=5y, interval=1d, com cobertura da janela original) em private/SÍMBOLO.json. Em private/br salve o índice como base-index.json (objeto data ISO → pontos), M112026.zip e os arquivos DDDMMAAAA.zip do COTAHIST de dezembro até a data de corte. Execute `python -m resonance.stocks`. O painel de choque usa variação instantânea idêntica em JPM e BAC e mantém os demais ativos constantes. A rede A e sua projeção 3D continuam referentes ao experimento setorial, sem previsão de retornos das novas carteiras.

## Calendário do semestre

Consultar [NYSE](https://www.nyse.com/trade/hours-calendars), [B3 em dezembro](https://www.b3.com.br/pt_br/noticias/confira-o-funcionamento-da-b3-nos-feriados-de-natal-e-ano-novo.htm) e [B3 em 2027](https://www.b3.com.br/data/files/30/44/54/98/ECAE1A108E6A2C1AAC094EA8/OC%20057-2026-VNC%20CALENDARIO%20DE%20FERIADOS%20EM%202027%20E%20FUNCIONAMENTO%20DA%20B3%20EM%2010022027%20QUARTAFEIRA%20DE%20CINZAS_PT.pdf#page=3). Considerar pregões parciais como sessões. As datas aplicam-se ao mercado à vista. O registro de proventos é suplementar, sujeito a revisão do fornecedor. Acesso público não implica licença comercial.

## Comparativos móveis e mesa de análise

Atualização pelo fluxo de indicadores. Gerar a cópia datada com python -m resonance.markets. O manifesto cobre essa cópia. Os dados automáticos ficam no histórico de snapshots/sources.json. Até as 21h de Brasília usar no máximo a véspera. Após as 21h admitir o dia corrente. Usar o último fechamento ajustado disponível para os três ETFs no Yahoo Finance. Ibovespa em pontos pela B3, câmbio de venda e Selic diária em percentual pelas séries 1 e 11 do SGS. O período começa no último fechamento do ano anterior ou 21, 63 ou 252 pregões antes da data final. O retorno é final dividido pela base menos um. A queda máxima é o menor retorno desde um pico anterior. A Selic bruta acumula fatores diários desde a base até a véspera do último fechamento. Comparar retornos na mesma moeda, com distribuições e sem atribuir aportes a ganhos. Taxa de câmbio sem carregamento. A falta de cobertura mantém a última leitura por país. O [SPIVA Latin America de junho de 2026](https://www.spglobal.com/spdji/en/spiva/article/spiva-latin-america/) contextualiza fundos ativos separadamente.

A mesa aplica um choque linear à posição no índice e ao saldo líquido em dólar sem proteção. Com posição P, variação b, saldo U, cotação S, fração protegida h e variação cambial c, o resultado é P b + U S (1 − h) c. A fronteira de perda L é c = (−L − P b) / (U S (1 − h)) se o denominador for diferente de zero e a cotação resultante não for negativa. Não há custo de proteção ou rebalanceamento. Reproduções usam os pares da pior queda do Ibovespa e dos dois extremos do dólar nos últimos 252 pregões brasileiros. O cenário mantém a cotação base escolhida. A observação do BCB e o fechamento da B3 não são simultâneos. Os extremos são descritivos, sem previsão de frequência. Valores digitados permanecem no navegador e a nota é gerada localmente.
