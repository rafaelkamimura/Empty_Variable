# Radar RO LATAM (D65, D66)

O Radar é a base de pesquisa do dono do sistema sobre o RO LATAM: o que já chegou, o que o roadmap prevê e o que só existe em outros servidores. Ele é escrito em outro repositório, privado. Aqui ficam as telas, o contrato dos dados e uma cópia do motor de contas do simulador.

## Caminho dos dados

1. O repositório do Radar é um submodule em `radar/`, preso a um commit.
2. A montagem da imagem da API roda `radar/conteudo-futuro/grafo/exportar.mjs`, confere o resultado e o guarda dentro da imagem (`packages/radar/scripts/preparar-imagem.mjs`).
3. A API lê tudo uma vez ao subir e serve em `/api/radar/…`, só com sessão.
4. As telas de `/radar` leem essas rotas. Nada do Radar fica nos arquivos estáticos do site, que abrem sem login.

Sem o submodule, o sistema compila e funciona igual. Fora de produção, a API serve o exemplo de `packages/radar/exemplo`, com dados inventados. Em produção, as rotas do Radar respondem 503 e o log diz "Sem os dados do Radar".

## Arquivos da exportação

| Arquivo | Conteúdo |
| --- | --- |
| `manifesto.json` | Versão do formato, commit, datas de conferência, contagens, hash do motor e de cada arquivo |
| `indice.json` | Servidores, conteúdos, roadmap, mudanças, divergências e as listas de guias e de sistemas |
| `pesquisas.json` | Cada pergunta pesquisada, com a resposta, a confiança, o que ficou em aberto e as fontes |
| `guias/<id>.json` | Um guia, em blocos (título, parágrafo, lista, tabela, citação), sem HTML pronto |
| `busca-guias.json` | O texto das seções dos guias. Só a API usa |
| `simulador.json` | Sistemas de encantamento, receitas, origens, efeitos, custos de grau e a posição de cada ícone |
| `icones.png` | Folha com os ícones dos itens |

Os tipos estão em `packages/radar/src/tipos.ts`. O validador (`validar.ts`) confere a forma, as referências entre os arquivos e o hash de cada um. Uma exportação que não passa interrompe a montagem da imagem.

## Rotas

Todas exigem sessão (401 sem ela) e respondem com ETag. Os JSON dos arquivos saem em gzip quando o navegador aceita.

| Rota | Resposta |
| --- | --- |
| `GET /api/radar/manifesto` | Commit, datas de conferência e contagens |
| `GET /api/radar/indice` | `indice.json` |
| `GET /api/radar/pesquisas` | `pesquisas.json` |
| `GET /api/radar/guias/:id` | Um guia. 404 se ele não existe |
| `GET /api/radar/busca?q=` | Seções dos guias com todas as palavras de `q` (2 a 100 caracteres), sem diferenciar acento nem maiúscula |
| `GET /api/radar/simulador` | `simulador.json` |
| `GET /api/radar/icones` | `icones.png` |

## Mudar o formato

- **Campo novo:** não muda o número do `formato`. O site ignora o que não conhece até ganhar suporte.
- **Mudança que quebra:** sobe o `formato`. Este repositório precisa aceitar o formato novo antes de o Radar enviá-lo.

## Motor do simulador

As contas de chance e de custo são escritas só no Radar, em `crafts/motor.mjs`, e testadas lá com os exemplos das notas. `packages/radar/vendor/motor.mjs` é uma cópia sem alteração, e a montagem da imagem falha se o hash dela for diferente do motor do submodule. **Não edite a cópia.** Quando o motor mudar no Radar, refaça:

```bash
cd packages/radar
node scripts/sincronizar.mjs <clone do Radar>   # sem a pasta, usa o submodule em radar/
```

## Atualizar os dados

**Automática (US-32).** Um workflow no repositório do Radar leva cada push na `main` de lá até o site: testa, confere a exportação com o contrato daqui, abre um PR pela branch `radar/atualizacao`, espera o CI, faz o merge e dispara o **Deploy na VPS**. Ele nasce desligado, para só ser ligado depois do primeiro deploy com o Radar. Como ligar, pausar e tratar cada falha está no README do Radar.

- A branch `radar/atualizacao` é refeita a cada push de lá. Não faça commits nela.
- O deploy leva tudo o que estiver na `main`, não só o Radar. Se houver algo nela que ainda não pode ir ao ar, peça para pausar o workflow.

**À mão.** Com o workflow desligado, quem tem acesso ao Radar atualiza num PR:

```bash
git submodule update --init radar
git -C radar fetch origin main && git -C radar checkout origin/main
node packages/radar/scripts/sincronizar.mjs     # só muda algo se o motor mudou
git add radar packages/radar
```

Os dados novos entram no ar no deploy seguinte. A preparação da VPS está na seção 8.6 de `docs/implantacao.md`.

- **Voltar atrás:** reverta o commit que mudou `radar`, ou faça o deploy de um commit anterior. O submodule acompanha.
- **Nunca faça force push na `main` do Radar.** O commit apontado aqui deixaria de existir lá, e o deploy não conseguiria baixá-lo.

## Ver os dados reais em desenvolvimento

Não baixe o submodule numa worktree: ela só poderia ser removida com `--force`. Exporte do clone do Radar e aponte a API para a pasta:

```bash
node <clone do Radar>/conteudo-futuro/grafo/exportar.mjs <pasta de saída>
RADAR_DIR=<pasta de saída>                      # antes de subir a API
```

## Telas

Ficam em `web/src/app/features/radar`, com uma aba para cada parte e um endereço para cada conteúdo e cada guia. O que o Radar marca como não confirmado, a confiança de cada resposta e as fontes aparecem sem precisar abrir nada, com ícone e texto. Uma tela nova precisa manter isso.

O que a pessoa preenche em "Encantamentos e crafts" fica só no navegador dela.
