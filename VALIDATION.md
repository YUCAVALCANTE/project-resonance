# Validação da fase 1

Semente 42, sessões artificiais 1–800, janela 675–800 e 4.096 trajetórias por cenário. Testes locais cobrem composição de retornos, janela do grafo, campo nulo, isolamento, repetibilidade, ordenação de quantis e comparação pareada.

No Chrome, em 375 e 1280 pixels, foram verificados os quatro controles, 21 linhas e download com o choque selecionado. Não houve backtest, teste de recuperação de fonte ou ensaio de reversão em produção.

## Fase 2 · EUA

Em 17/12/2026, os arquivos diários de setores e fatores tinham cobertura até 30/10/2026. O recorte de 02/01/1998 a 31/12/2025 contém 7.043 pregões completos em cada variante, sem diferenças de calendário entre setores e fatores. A segunda coleta retornou unchanged. Esta é uma verificação retrospectiva de cobertura. Nenhum modelo foi selecionado ou avaliado.

SHA-256 dos arquivos da biblioteca de Kenneth French

- Setores `0c26ec29d943a559afe70205947e7053ab5d97687c808dea7da5fb0958c76d08`
- Fatores `22ddbe90cb8a14084074524f6c5c2b7d64f79ae31c7575143cefc0e68e0199fa`

Os testes offline geram ZIPs fictícios para validar unidades, calendário, revisões, corrupção e preservação do último estado válido. O bootstrap amostra blocos conjuntos de cinco observações do histórico fornecido. O chamador deve cortar os dados antes da amostragem. A convergência da onda é verificada com passos 0,4, 0,2 e 0,1 no mesmo horizonte.
