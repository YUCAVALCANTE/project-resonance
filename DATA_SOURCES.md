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
