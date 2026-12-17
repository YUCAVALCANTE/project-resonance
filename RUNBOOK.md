# Operação

Publicar por PR para main. A CI compara duas execuções e confere a igualdade com docs/demo.json. Em caso de divergência, verificar versões e parâmetros antes de atualizar o arquivo. Pages serve /docs.

Se a publicação falhar, verificar o histórico do Pages e comparar o manifesto público com o commit aprovado. Para reverter, criar branch da main, aplicar git revert ao squash defeituoso e repetir testes e PR. Conferir a tabela e a exportação após o deploy.

## Indicadores e recuperação

O workflow refresh.yml roda na main às 08h17, 19h17 e 22h47 de segunda a sexta e às 09h37 de sábado, em Brasília. São horários previstos, sujeitos à fila do Actions. A execução manual usa a mesma verificação completa. Não são necessárias chaves externas. O token do job precisa de contents: write para atualizar exclusivamente sources.json na branch snapshots. Nenhuma atualização cria PR ou muda main.

O arquivo registra o horário inicial da consulta em UTC e o identificador da execução. Em cada fonte, date é a referência do dado e updated é a primeira coleta da versão atual. Para os EUA a versão considera as datas e os valores comuns normalizados. Para o Brasil considera a observação mais recente por série. Em caso de três falhas, data regressiva ou conteúdo inválido, o indicador anterior fica marcado como retido e o job sinaliza falha. Os outros indicadores podem avançar. Não há armazenamento público das séries dos EUA.

Para conferir manualmente, use `gh workflow run refresh.yml --ref main`. Verifique as linhas por fonte no resumo, o JSON em snapshots e a versão vista em #dados. O navegador confere a publicação ao abrir e a cada 15 minutos com a aba ativa. Há cache do provedor. Se o endereço público não responder, o painel conserva a versão em memória ou a cópia inicial de docs/sources.json.

Se for preciso voltar a uma versão anterior, pause o agendamento, clone snapshots em diretório separado, restaure somente sources.json de um commit conferido com git restore --source, faça um novo commit, envie sem forçar o histórico e valide a leitura. Corrija a origem por PR antes de reativar o fluxo. A coleta não retreina modelos, não altera o teste reservado nem atualiza a carteira sintética.

## Treino mensal Brasil

O workflow train.yml consulta as fontes no dia 1 às 06h47 de Brasília ou por `gh workflow run train.yml --ref main`. O resumo brasil.json fica na branch snapshots. A coleta diária e o treino compartilham o mesmo grupo de concorrência. O treino ignora uma versão já avaliada, bloqueia regressão de datas ou atraso superior a dez dias nos rótulos e registra a diferença de MAE em relação ao relatório anterior quando houver mudança. O histórico do Git permite restaurar brasil.json como descrito acima para sources.json.

A versão identifica o protocolo e as amostras. Na máquina local, guarde private/br/models em armazenamento privado. Execute `python -m resonance.br_train --recover HASH` com a versão do relatório. O comando verifica a integridade das amostras, reconstrói os dez arquivos NPZ em private/br/recovered e confere as métricas. Não altera a versão corrente. Para uma reprodução exata use o mesmo código, NumPy e ambiente. O runner público descarta os dados e pesos ao terminar. Só os relatórios ficam no GitHub. A recuperação dos pesos antigos depende da cópia privada das amostras daquela versão.

Para manter a mesma versão entre sistemas, o treino brasileiro fixa dez casas decimais nas amostras antes de calcular o hash e treinar. O hash dos arquivos de recuperação continua verificando todos os bytes numéricos armazenados.
