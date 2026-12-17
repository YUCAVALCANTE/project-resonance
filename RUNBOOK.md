# Operação

Publicar por PR para main. A CI compara duas execuções e confere a igualdade com docs/demo.json. Em caso de divergência, verificar versões e parâmetros antes de atualizar o arquivo. Pages serve /docs.

Se a publicação falhar, verificar o histórico do Pages e comparar o manifesto público com o commit aprovado. Para reverter, criar branch da main, aplicar git revert ao squash defeituoso e repetir testes e PR. Conferir a tabela e a exportação após o deploy.
