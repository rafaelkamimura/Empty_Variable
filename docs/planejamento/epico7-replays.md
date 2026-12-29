# Análise de replays do RO LATAM

Proposta de Épico VII • Base analisada `360d7d9` • Branch `feat/replay-system`

## Primeira entrega

O grupo quer rever um combate em conjunto. Quem gravou importa o .rrf, confere a prévia e salva uma análise pública por padrão para usuários autenticados de Replays. O dono pode restringir o acesso antes ou depois de salvar. Só ele pode alterar a visibilidade ou excluir. O histórico anterior e reimportações de análises privadas permanecem privados. A pergunta principal é “o que aconteceu antes e depois deste momento?”. O foco são as instâncias com amigos. Não haverá nota, ranking nem percentual de contribuição por jogador. DPS fica como medida de dano filtrada por alvo e intervalo. A função vem da participação confirmada na run, nunca da classe ou do dano.

## Primeira prova local • 29/12/2026

Amostra privada de grupo, formato 0.05, 1.114.814 bytes, 220.797 ms. Leitura local em Node com rrfparser 1.5.0, dependência do ragreplaystats na revisão 73890b2. Nomes de monstros e habilidades pelo catálogo dessa revisão. Dados observados pelo leitor, ainda sem conferência visual no jogo. Nenhum arquivo bruto, nome de jogador ou ID de conta entra no repositório.

| Evidência | Consequência para a interface e os testes |
|---|---|
| 10 entidades de personagem, 598 eventos no fluxo de dano, 710 registros de conjuração, 1.358 de uso e 2.306 de estado | Separar personagem, jogador, invocação e entidade desconhecida. Preservar milissegundos na linha do tempo. |
| 409 eventos dirigidos a três entidades com ID de espécie 20994 (Betelgeuse), 281 com valor positivo | Separar instâncias da entidade e espécie. Não inferir três fases, três chefes mortos ou 409 acertos. |
| 132 eventos de Betelgeuse contra nove personagens, 71 positivos | Mostrar alvo e valor observado. Não inferir tempo de aggro, mitigação ou qualidade do tank. |
| Magnificat tem 5 conjurações e 50 registros de uso, todos com origem igual ao alvo. Praefatio tem 2 e 20. Curar tem 387 registros com origem zero | Separar conjurações de efeitos. Não atribuir cura a uma pessoa nem contar cada efeito como um uso independente. |
| 81 registros de Lex Aeterna contra Betelgeuse | Permitir examinar os ataques seguintes sem atribuir ganho de dano ao suporte. |
| Dois eventos de morte de personagens em 02:09,202 e 02:09,207. Morte de entidade Betelgeuse em 03:36,784 | Abrir janela de dez segundos antes e depois de cada marco, limitada à gravação. Exibir os eventos próximos sem presumir causa. |

### Visões da mesma linha do tempo

- Linha do tempo • alternar entre replay completo e recorte de combate ajustável. Sugerir os limites pelos eventos hostis do chefe, preservando a preparação. Mostrar o intervalo usado nas contagens. Nunca usar o primeiro buff como início de combate.
- Grupo • composição declarada, alvos, mortes e ações próximas ao instante selecionado. Oferecer filtros combináveis para funções híbridas.
- Defesa • ataques recebidos, origem e sequência de alvos observados.
- Suporte • apenas contagens por habilidade no intervalo selecionado, quando identificáveis. Distinguir conjurações de efeitos em múltiplos alvos. Sem avaliação de suporte, duração de buffs, atribuição de dano a debuffs ou ajuste do dano observado.
- Dano • dano por alvo, habilidade e intervalo. Sem peso na distribuição de pontos.
- Consumíveis • investigar apenas se o uso puder ser distinguido de outras saídas do inventário. Sem identificação de drops, cálculo de lucro, Diário de Farm ou Datamine.

O leitor foi testado fora do aplicativo com uma gravação. A validação de outras versões continua aberta. Os itens abaixo são propostas para discussão, sem alterar as regras aprovadas em [DECISOES](../DECISOES.md) nem o [backlog](../BACKLOG.md).

## Integrações por ordem de entrega

| Quando | Recurso existente | Uso e limite |
|---|---|---|
| MVP | Sessão Discord, Usuario e Personagem | Derivar o proprietário da sessão. Sugerir o personagem entre os do próprio jogador e pedir confirmação. Nomes iguais nunca comprovam identidade. |
| MVP | Monstro.idJogo, ChefeInstancia.idMonstro, Instancia, backend/src/simulador | Resolver alvos pelo ID da espécie quando disponível. Separar o ID temporário da entidade em combate. Se houver vários encontros possíveis, oferecer seleção. Manter desconhecidos visíveis. |
| MVP | Run, Participacao, Encontro e GrupoInstancia.vagas | Sugerir vínculo por instância, data e personagens. Exigir escolha e autorização na API. Aceitar várias perspectivas da mesma run sem somar os danos entre arquivos. A escala prevista não comprova presença. Sinalizar runs estornadas. |
| MVP | Run → DropRun → MovimentoEstoque.dropRunId | Mostrar em consulta os itens informados manualmente na run e as entradas existentes para quem tem permissão. Sem entrada registrada não significa pendência. Preservar o fluxo administrativo e suas validações em backend/src/estoque/estoque.service.ts. Não lançar itens pelo replay. |
| Após MVP | Personagem.build, equipamentos e POST /api/simulador/simular-build | Comparar dano observado por uso com estimativa para a mesma habilidade, nível e alvo. Indicar quando a ficha é atual e a build usada na gravação é desconhecida. |
| Futuro | Notificacao e nag4eyes | Compartilhamento voluntário com controle de acesso e revogação antes de enviar avisos. Nenhuma publicação automática. |

Em todas as fases, o replay é evidência auxiliar. Importar, vincular ou excluir não altera pontuação, créditos de pós, estoque, participação nem carteira.

## Decisão técnica proposta

A leitura ocorre no navegador, em um Web Worker com `rrfparser` em `web/src/app/features/replays/data/leitor.worker.ts`. Salvar transmite a análise normalizada e anexa automaticamente o .rrf de até 32 MB, validado pela assinatura e pelo SHA-256, em tabela separada. Reimportações preservam o anexo existente. Se o envio falhar, a análise permanece salva e o dono pode tentar novamente. Gravações antigas sem original permitem anexá-lo manualmente. Novos replays públicos permitem download por padrão aos usuários autenticados de Replays. O dono pode bloquear o download antes ou depois de salvar. Reimportar preserva bloqueios anteriores. Tornar a análise privada revoga a liberação. Remover o anexo mantém a análise. Excluir a análise remove o anexo. Para recalcular após uma mudança do leitor, será preciso selecionar o original novamente. Dados enviados pelo navegador podem ser alterados e não servem para rankings oficiais.

Avaliar o [ragreplaystats](https://github.com/adsonpleal/ragreplaystats) como candidato para a prova de conceito. O projeto documenta leitura local, estatísticas e referências LATAM. Fixar revisão, conferir dependências, licença e avisos de cada parte utilizada. O diretório de mapas tem licença separada GPL-3.0 e fica fora do escopo. Não incorporar a aplicação inteira nem enviar gravações a serviços externos. [RagnaRecap](https://recap.latam-tools.com.br/) e [ROLA Tools](https://rolatools.com/pt/replays) servem como referências de produto.

### Contrato mínimo

- Replay com proprietário, impressão SHA-256 local do arquivo, versões do leitor e do contrato, data de importação, duração em ms, data da gravação e mapa opcionais, avisos de cobertura e personagem confirmado opcional. Unicidade por proprietário e impressão, inclusive em envios simultâneos. Reimportar abre a análise existente. Reprocessamento explícito substitui o resultado em transação após confirmação.
- Ator por replay com chave local, tipo, apelido e ID de espécie opcional. A análise pública inclui os nomes dos personagens. Só o proprietário recebe o nome do arquivo. A análise não extrai chat, identificadores de conta do jogo ou inventário bruto. O arquivo original pode conter esses dados e faz parte do backup do banco.
- Evento com tempo em ms, tipo, origem e alvo opcionais, habilidade, estado e indicação de atribuição incerta. Conservar os eventos necessários para a revisão do combate além da série agregada. Vínculo opcional com run autorizada. Consultar estoque em tempo real sem copiar itens para o replay.
- Dano agregado por segundo, origem, alvo e habilidade, com soma inteira e contagem de eventos. Incluir ataque básico e categoria desconhecida. Usar inteiros de 64 bits para totais e serializar como texto decimal quando necessário. Habilitar contagem de usos apenas se identificável. Uma habilidade de múltiplos golpes pode gerar vários eventos.
- Calcular totais na API a partir dos agregados validados. Para intervalo [início, fim), DPS observado = dano filtrado dividido pelos segundos do intervalo, inclusive pausas. A seleção inicial cobre a gravação inteira. Mostrar denominador e filtros. Duração ausente ou zero produz “indisponível”. Campos ausentes não viram zero. Distinguir cobertura parcial de ausência de dano.
- Proposta de API NestJS em `backend/src/replays` com POST /api/replays, GET /api/replays paginado, GET /api/replays/:id, PATCH /api/replays/:id e DELETE /api/replays/:id. Validar sessão e limitar a leitura às análises públicas ou do próprio usuário. Restringir alteração de visibilidade e exclusão ao proprietário. O filtro meus=true lista apenas as análises do proprietário. Limitar bytes, duração, atores e agregados conforme medições. Conferir limites do Nest e nginx antes de escolher envio único ou em lotes.
- Prisma em `database/prisma/schema.prisma` com índice para histórico por usuário e data e índice da série por replay e tempo. O backup PostgreSQL inclui os agregados. Testar restauração e medir o crescimento antes da liberação.

## Plano de execução e aceite

| Etapa | Trabalho | Critério para avançar |
|---|---|---|
| R0 • Viabilidade | Leitura inicial concluída. Conferir os marcos da amostra em grupo, testar gravação parcial e arquivo truncado. | Documentar por amostra versão, tamanho, tempo, memória, campos confiáveis e divergências. Conferir manualmente um trecho com golpes básicos e habilidade multigolpe. Se não houver atribuição confiável, reduzir métricas e registrar a limitação. |
| R1 • Leitura | Adaptador, contrato tipado, agregação, cancelamento e prévia local. | Arquivo incompatível ou malformado gera erro útil sem travar a tela ou salvar dados. Testes sintéticos conferem totais e intervalos. Não versionar gravações privadas. |
| R2 • Persistência | Migração, autorização, validação, limites, histórico e exclusão. | Testes com duas contas, duplicidade concorrente, referências inválidas, falha parcial e exclusão. A soma da série bate com o resumo. |
| R3 • Interface | Criar `web/src/app/features/replays` seguindo [diretrizes](../frontend/diretrizes.md) e web/AGENTS.md. | Playwright cobre escolher, analisar, salvar, recarregar, filtrar, vincular run, consultar estoque autorizado e excluir. Garantir que o vínculo não amplie permissões. Validar teclado, celular, ambos os temas e tabela equivalente ao gráfico. |
| R4 • Integração | Comparação com simulador e compartilhamento autorizado. | Testar permissões, duas perspectivas, run corrigida e revogação de acesso. Nenhum lançamento econômico. |

### Telas do MVP

1. **Meus replays** em /replays com ação de importar, busca por personagem ou mapa, data, duração e indicador de cobertura.
2. **Prévia local** com progresso, cancelamento, campos reconhecidos, dados a guardar e ações de salvar ou descartar.
3. **Análise** em /replays/:id com linha do tempo, filtros de defesa, suporte e dano, vínculo com run e consulta de estoque autorizada. Filtrar o chefe atualiza todos os totais. Um aviso explica que a gravação reflete a perspectiva do cliente.

O MVP termina em R3. Antes de publicar, executar build, lint, testes e E2E, verificar restauração e confirmar que nenhuma gravação bruta saiu do navegador. Se o grupo quiser guardar os originais, decidir antes sobre consentimento, retenção, cotas, exclusão e backup separado.
