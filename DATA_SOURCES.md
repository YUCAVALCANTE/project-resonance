# Dados

A versão 0.1.0 gera internamente 800 observações por setor, sem calendário real. Não redistribui cotações. O JSON contém identificadores, parâmetros, hash SHA-256 dos retornos em float64 little-endian e cenários por choque percentual. As três séries são P5, P50 e P95 em USD por 100 iniciais, do dia 1 ao 20.

## Pesquisa dos EUA

A [biblioteca de Kenneth French](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html) permite estatísticas resumidas, gráficos e figuras para uso acadêmico e proíbe redistribuir os dados. Mantenha os ZIPs, séries e estado de coleta locais. B3 e séries macroeconômicas aguardam revisão.

O importador exige 12_Industry_Portfolios_daily_CSV.zip e F-F_Research_Data_Factors_daily_CSV.zip. Separa os blocos por valor de mercado e por pesos iguais dentro de cada setor. Converte percentuais em frações e exclui linhas incompletas após tratar -99,99 e -999 como ausentes. Não preenche lacunas. O mercado é Mkt-RF + RF.

O resumo usa pesos iguais entre setores, rebalanceamento diário sem custos, volatilidade amostral anualizada por √252 e retornos acumulados em fração. As séries revisadas não comprovam disponibilidade em tempo real. A conciliação entre fontes não detecta uma data ausente em ambas.

## Monitoramento de fontes

A consulta dos EUA calcula a última data comum das carteiras por valor de mercado e dos fatores diários da biblioteca de Kenneth French. Acompanhar a disponibilidade não estende o período usado na validação.

As consultas do [Banco Central do Brasil](https://api.bcb.gov.br/) usam SGS 11 (Selic efetiva em % ao dia), SGS 1 (venda do dólar em reais) e SGS 433 (variação mensal do IPCA em %). A data do IPCA representa o mês de referência. A data de divulgação não é inferida. Esses valores não são entradas das redes. Não há cotações da B3 nesta integração.
