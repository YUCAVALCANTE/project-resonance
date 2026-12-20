# Como contribuir

Obrigado pelo interesse. Este guia resume as regras do projeto. A versão curta está em [AGENTS.md](AGENTS.md).

## Antes de começar

1. Leia o [README](README.md) para entender as seis partes do projeto e o [glossário](GLOSSARIO.md) se algum termo for novo.
2. Instale e rode os testes:

   ```sh
   python -m pip install -e ".[test]"
   python -m pytest -q
   ```

3. Crie uma branch a partir da `main` e abra um pull request. Nada vai direto para a `main`.

## Regras que protegem os resultados

- **Testes e demonstração não acessam a internet.** Qualquer leitura de dados reais fica atrás da opção `--online` e de arquivos em `private/`.
- **Dados de terceiros não entram no Git.** As séries de Kenneth French, da B3 e do Yahoo Finance têm termos que proíbem a redistribuição. Publique só agregados e hashes.
- **Cenários sintéticos e previsões históricas não se misturam.** Um modelo avaliado em dados reais não pode receber, como entrada, números gerados a partir do próprio período avaliado.
- **O teste reservado de 2019 a 2025 já foi usado.** Uma hipótese nova exige uma janela prospectiva nova, registrada em [PROTOCOL.md](PROTOCOL.md) antes de olhar os resultados.
- **Mudou um número publicado, atualize o manifesto.** Os arquivos em `docs/*.json` têm hashes em `docs/manifest.json`, e a CI compara `docs/demo.json` com uma execução nova.
- **Documente hipóteses, unidades e sementes.** Toda taxa diz se está em fração ou em porcentagem, e todo sorteio tem semente fixa.

## O que a CI confere

- `pytest` em Python 3.11, 3.12 e 3.13.
- Duas execuções de `python -m resonance demo --seed 42` idênticas entre si e iguais a `docs/demo.json`.
- Sintaxe de todos os arquivos JavaScript do site e o teste da mesa de análise em `tests/desk.cjs`.

## Textos

O site e os documentos são escritos em português, com tradução para o inglês em `docs/english.js`. Prefira frases completas e defina um termo técnico na primeira vez em que ele aparece, ou aponte para o glossário.
