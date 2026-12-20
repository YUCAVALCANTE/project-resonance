# Histórico de mudanças

As versões seguem a data de publicação. A lista completa de mudanças está nos [pull requests](https://github.com/YUCAVALCANTE/project-resonance/pulls?q=is%3Apr+is%3Amerged).

## Não publicado

- **Site reorganizado.** O menu passa a ter três áreas: A história (cinco capítulos em sequência, incluindo o novo "O que aprendemos"), Laboratório e Ferramentas. Telas da mesma área viram abas, e os endereços antigos continuam funcionando.
- **Correção do simulador.** A onda passou a usar amortecimento crítico. Antes, com atrito 0,08, uma queda de −10% no setor financeiro virava alta de +4,4% depois de 14 passos. Mudaram `docs/demo.json` e a parte sintética de `docs/crisis.json`. Os estudos A e B continuam com o valor congelado do protocolo 1. Detalhes em [VALIDATION.md](VALIDATION.md).
- README reescrito para quem chega pela primeira vez, com mapa das seis partes do projeto e ordem de leitura.
- Novo [glossário](GLOSSARIO.md) com exemplos numéricos.
- Comandos de reprodução movidos para [REPRODUZIR.md](REPRODUZIR.md).
- O cartão da página inicial mostra também a frequência de quedas do Ibovespa em dias comuns.
- Comentários explicativos no simulador (`simulation.py`), sem mudança de resultado.
- CONTRIBUTING.md, CITATION.cff e CI em Python 3.11, 3.12 e 3.13.

## 0.1.0 · 17 a 19/12/2026

Primeira versão pública, construída em quatro fases.

O plano original previa oito semanas, em quatro fases, cada uma condicionada à validação da anterior.

1. **Semanas 1–2 · Simulador offline.** Carteira, propagação no grafo, Monte Carlo, painel estático e reprodução em CI.
2. **Semanas 3–4 · Dados dos EUA.** Validar arquivos locais de French e fatores, unidades, calendários, revisões e permissões. Adicionar bootstrap e testes de convergência.
3. **Semanas 5–6 · Modelos.** Separar emulação de cenários (45 entradas) e previsão de volatilidade (32 entradas). Comparar MLP em NumPy com referências em janelas temporais, com avaliação final registrada em PROTOCOL.md.
4. **Semanas 7–8 · Operação.** Validar fontes brasileiras separadamente, implementar atualização e recuperação de snapshots, testar reversão e documentar lacunas antes da publicação de resultados.

Principais entregas, em ordem: simulador de choques e painel de cenários (#1), séries diárias dos EUA (#2), redes neurais e validação temporal (#4), Ibovespa e treino mensal brasileiro (#6), carteiras e referências públicas (#10), avaliação final dos estudos A e B (#13), anatomia de uma crise (#15), mesa de análise e versão em inglês (#18), laboratório interativo (#20) e melhorias de acessibilidade (#21).
