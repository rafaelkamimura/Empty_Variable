// Liberação incremental das telas: só estas rotas existem nesta etapa; as demais voltam ao início.

/**
 * Caminhos de rota (como em app.routes.ts) das telas liberadas. As de runs atendem a revisão dos
 * rascunhos do nag4eyes: lista (com os rascunhos pendentes), assistente (pré-preenchido pelo
 * rascunho) e detalhe (para onde o assistente leva depois do registro). A correção de run fica
 * de fora. O Diário de farm (D48) é a tela pessoal de check-in das instâncias. O simulador de dano
 * (D61) abre a build de um personagem no simulador completo, e a estimativa à mão (D57) continua
 * em "simulador/estimativa". As instâncias (lista e detalhe) servem ao gestor e ao admin para criar
 * e versionar instâncias, e "admin/usuarios" é onde o admin define o papel de cada um (D38). Em
 * "admin/anuncios" o admin escreve um anúncio para o canal do Discord.
 * "gestao/grupos/repetir" cria um grupo a partir de um grupo ou de uma run que já aconteceu.
 * Os eventos são as páginas que a gestão monta (campeonatos e afins): a lista e a página são de todos
 * os membros, e o editor, do gestor. "lootfilter" tem o download e o tutorial do filtro de loot.
 * As de "radar" são o Radar RO LATAM (D65), aberto a todos os membros.
 */
export const TELAS_LIBERADAS: ReadonlySet<string> = new Set([
  "",
  "login",
  "loja",
  "carteira",
  "vinculo",
  "vinculo/aprovacoes",
  "gestao/grupos",
  "gestao/grupos/repetir",
  "gestao/instancias",
  "gestao/instancias/:id",
  "gestao/runs",
  "gestao/runs/nova",
  "gestao/runs/:id",
  "instancias-programadas",
  "farm",
  "datamine",
  "datamine/:id",
  "replays",
  "replays/:replayId",
  "lootfilter",
  "simulador",
  "simulador/estimativa",
  "eventos",
  "eventos/:slug",
  "gestao/eventos/novo",
  "gestao/eventos/:id",
  "radar",
  "radar/roadmap",
  "radar/encantamentos",
  "radar/encantamentos/crafts",
  "radar/encantamentos/grau",
  "radar/guias",
  "radar/guias/:id",
  "radar/mudancas",
  "radar/pesquisas",
  "radar/servidores",
  "radar/divergencias",
  "radar/conteudos/:id",
  "admin/estoque",
  "admin/usuarios",
  "admin/anuncios",
  "**",
]);

/**
 * true se o endereço (ex.: "/gestao/runs/abc/corrigir") cai numa tela liberada. Serve para não
 * mostrar links que levariam ao início. Segmentos ":param" valem qualquer valor; "**" não conta.
 */
export function telaLiberada(endereco: string): boolean {
  const segmentos = (endereco.split(/[?#]/)[0] ?? "").split("/").filter((s) => s !== "");
  for (const rota of TELAS_LIBERADAS) {
    if (rota === "**") continue;
    const partes = rota.split("/").filter((s) => s !== "");
    if (
      partes.length === segmentos.length &&
      partes.every((p, i) => p.startsWith(":") || p === segmentos[i])
    ) {
      return true;
    }
  }
  return false;
}
