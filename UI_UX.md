# Auditoria de interface e experiência de uso

Revisão de 17/12/2026 · [Abrir o projeto](https://yucavalcante.com/project-resonance/)

## Tarefa principal

Uma pessoa que chega pela primeira vez deve conseguir explicar o que o estudo investiga, reproduzir um resultado e reconhecer seus limites antes de abrir uma ferramenta técnica. O percurso sugerido passa por O projeto, O que analisamos e Como analisamos. Cada tela também pode ser aberta diretamente.

## Achados e correções

| Prioridade | Problema observado | Critério utilizado | Alteração e verificação |
|---|---|---|---|
| Alta | A abertura saltava da pergunta econômica para o treinamento da rede. | [Lei de Hick](https://lawsofux.com/hicks-law/) e apresentação gradual | Uma ação principal e um exemplo com dois períodos. Os números vêm do mesmo arquivo do painel. O 3D continua acessível pelo laboratório e pelas carteiras americanas. |
| Alta | A metodologia misturava definições, cálculos e conclusões e deixava de fora a formação das carteiras. | Reconhecimento e proximidade | Exemplos em reais antecedem as fórmulas. O procedimento detalhado fica separado por cinco temas. Verificamos cada seletor e o link antigo para o histórico. |
| Alta | O primeiro botão de voltar apontava para a última seção e a troca de página não levava o foco ao título. | Controle pelo usuário e ordem de foco | A navegação segue a ordem do menu. A primeira tela não oferece retorno circular. Testamos avançar, voltar no navegador e recuperar o foco. |
| Alta | O menu compacto deixava controles atrás dele acessíveis ao teclado. | Navegação por teclado | Ao abrir, o foco vai para a seção atual. O conteúdo ao fundo fica inativo. Escape fecha e devolve o foco. Adicionamos o atalho para pular a navegação. |
| Alta | Duas legendas de referência tinham contraste de 3,88 para 1. Quatro links de texto dependiam da cor. | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · 1.4.1 e 1.4.3 | Escurecemos as legendas, sublinhamos links e diferenciamos os traçados nas curvas das carteiras. Repetimos a varredura dos estados iniciais e da metodologia aberta. |
| Média | Alguns comandos pequenos dificultavam o toque. | [Lei de Fitts](https://lawsofux.com/fittss-law/) | Aumentamos as áreas acionáveis no menu, no simulador e nos controles de gráficos. Testamos a rotação, a reprodução, a seleção de ativos e as abas em tela estreita. |
| Média | O campo de choque podia transformar uma entrada inválida em um novo cenário sem explicar o motivo. | Prevenção e recuperação de erros | Ao digitar 25 no campo de variação, o valor anterior é mantido e o intervalo permitido é informado. O controle deslizante continua disponível. |

## Cobertura

Chrome com Playwright. Percorremos as 14 rotas com larguras de 320, 375, 1.024, 1.200 e 1.440 pixels. Verificamos a largura da página, do cabeçalho, das seções e do menu, além de erros de execução. As tabelas extensas têm rolagem interna.

| Área | Telas e tarefas |
|---|---|
| Introdução | O projeto, O que analisamos, Como analisamos. Alternar os períodos, conferir 34 e 19 marcas preenchidas, seguir os links, abrir detalhes e reproduzir o filtro de −5%. |
| Mercados | EUA e Brasil e Impacto no caixa. Verificar controles, apresentação dos prazos, limites da entrada e legibilidade do resultado. |
| Carteiras | Carteiras públicas, EUA e B3. Alternar as três distribuições, escolher um papel e conferir o título e a referência do gráfico individual. |
| Laboratório | Simulação, rede neural e treino em 3D. Verificar o choque compartilhado e percorrer as épocas até o erro exibido de 0,057. |
| Resultados | Validação nos EUA, modelo brasileiro e dados e horários. Conferir a apresentação das métricas, fontes e referência temporal em telas largas e estreitas. |

Executamos o axe-core 4.14.1 com as regras WCAG A e AA disponíveis até 2.2. Na primeira passagem em 1.366 pixels, houve seis ocorrências em três das 13 rotas originais. Na nova passagem em 1.366 e 375 pixels, não houve violações detectadas nas 14 rotas verificadas.

O resultado automatizado cobre apenas as regras e os estados testados. A avaliação heurística seguiu também os [princípios de usabilidade de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/). Não houve teste com leitores de tela, aparelhos físicos ou participantes iniciantes. Ainda é preciso observar se uma pessoa consegue explicar com suas palavras por que 34 de 37 no mesmo dia não permite prever a queda no dia seguinte.
