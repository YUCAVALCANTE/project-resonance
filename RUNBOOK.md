# Operação

Publicar por PR para main. A CI compara duas execuções e confere a igualdade com docs/demo.json. Em caso de divergência, verificar versões e parâmetros antes de atualizar o arquivo. Pages serve /docs.

Se a publicação falhar, verificar o histórico do Pages e comparar o manifesto público com o commit aprovado. Para reverter, criar branch da main, aplicar git revert ao squash defeituoso e repetir testes e PR. Conferir a tabela e a exportação após o deploy.

## Indicadores e recuperação

O workflow refresh.yml roda na main às 08h17, 19h17 e 22h47 de segunda a sexta e às 09h37 de sábado, em Brasília. São horários previstos, sujeitos à fila do Actions. A execução manual usa a mesma verificação completa. Não são necessárias chaves externas. O token do job precisa de contents: write para atualizar exclusivamente sources.json na branch snapshots. Nenhuma atualização cria PR ou muda main.

O arquivo registra o horário inicial da consulta em UTC e o identificador da execução. Em cada fonte, date é a referência do dado e updated é a primeira coleta da versão atual. Para os EUA a versão considera as datas e os valores comuns normalizados. Para o Brasil considera a observação mais recente por série. Em caso de três falhas, data regressiva ou conteúdo inválido, o indicador anterior fica marcado como retido e o job sinaliza falha. Os outros indicadores podem avançar. Não há armazenamento público das séries dos EUA.

Para conferir manualmente, use `gh workflow run refresh.yml --ref main`. Verifique as linhas por fonte no resumo, o JSON em snapshots e a versão vista em #dados. O navegador confere a publicação ao abrir e a cada 15 minutos com a aba ativa. Há cache do provedor. Se o endereço público não responder, o painel conserva a versão em memória ou a cópia inicial de docs/sources.json.

Se for preciso voltar a uma versão anterior, pause o agendamento, clone snapshots em diretório separado, restaure somente sources.json de um commit conferido com git restore --source, faça um novo commit, envie sem forçar o histórico e valide a leitura. Corrija a origem por PR antes de reativar o fluxo. A coleta não retreina modelos, não altera o teste reservado nem atualiza a carteira sintética.
