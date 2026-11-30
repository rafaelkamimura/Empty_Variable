// Cadastros da gestão (US-01, D12, D14): classes, jogadores e personagens, saldos. Regras puras dos
// formulários, com a pendência no campo (diretrizes §6.4).
import type { Pendencia } from "../../../shared/utils/pendencias";

/** Jogador, personagem e solicitação de vínculo como a API devolve (definidos em shared/dominio/vinculo). */
export type { Jogador, PersonagemResumo, Solicitacao } from "../../../shared/dominio/vinculo";

/** Resposta de GET /api/saldos: do maior para o menor. */
export interface SaldoJogador {
  readonly jogadorId: string;
  readonly apelido: string;
  readonly saldo: number;
}

const textoOuNulo = (t: string): string | null => (t.trim() === "" ? null : t.trim());

// ---- Classes ----

export interface RascunhoClasse {
  readonly nomeOficial: string;
  readonly apelidoGrupo: string;
}

export const classeVazia = (): RascunhoClasse => ({ nomeOficial: "", apelidoGrupo: "" });

export const campoClasse = { nome: "classe.nomeOficial", apelido: "classe.apelidoGrupo" } as const;

export function pendenciasClasse(r: RascunhoClasse): Pendencia[] {
  const nome = r.nomeOficial.trim().length;
  return nome < 2 || nome > 60
    ? [{ campo: campoClasse.nome, mensagem: "Informe o nome oficial, de 2 a 60 caracteres." }]
    : [];
}

/** Corpo de POST /api/classes (sem apelido, o campo não vai). */
export function corpoNovaClasse(r: RascunhoClasse): { nomeOficial: string; apelidoGrupo?: string } {
  const apelido = textoOuNulo(r.apelidoGrupo);
  return { nomeOficial: r.nomeOficial.trim(), ...(apelido === null ? {} : { apelidoGrupo: apelido }) };
}

/** Corpo de PATCH /api/classes/:id para o apelido: vazio remove. */
export const corpoApelido = (apelido: string) => ({ apelidoGrupo: textoOuNulo(apelido) });

// ---- Jogadores e personagens ----

export interface RascunhoJogador {
  readonly apelido: string;
  /** Nomes separados por vírgula. */
  readonly personagens: string;
}

export const jogadorVazio = (): RascunhoJogador => ({ apelido: "", personagens: "" });

export const campoJogador = {
  apelido: "jogador.apelido",
  personagens: "jogador.personagens",
  personagem: "personagem.nome",
  motivo: "rejeicao.motivo",
} as const;

/** Nomes dos personagens digitados, sem vazios. */
export const nomesDosPersonagens = (texto: string): string[] =>
  texto
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p !== "");

export function pendenciasJogador(r: RascunhoJogador): Pendencia[] {
  const lista: Pendencia[] = [];
  const apelido = r.apelido.trim().length;
  if (apelido < 2 || apelido > 32)
    lista.push({ campo: campoJogador.apelido, mensagem: "Informe o apelido, de 2 a 32 caracteres." });
  const nomes = nomesDosPersonagens(r.personagens).map((n) => n.toLowerCase());
  if (new Set(nomes).size !== nomes.length)
    lista.push({ campo: campoJogador.personagens, mensagem: "Há personagens repetidos." });
  return lista;
}

export const corpoNovoJogador = (r: RascunhoJogador) => ({
  apelido: r.apelido.trim(),
  personagens: nomesDosPersonagens(r.personagens),
});

export const pendenciasPersonagem = (nome: string): Pendencia[] =>
  nome.trim().length < 2 || nome.trim().length > 32
    ? [{ campo: campoJogador.personagem, mensagem: "Informe o nome do personagem, de 2 a 32 caracteres." }]
    : [];

export const pendenciasRejeicao = (motivo: string): Pendencia[] =>
  motivo.trim().length < 3
    ? [{ campo: campoJogador.motivo, mensagem: "Explique o motivo, com ao menos 3 caracteres." }]
    : [];

/** Nome do usuário do Discord: o de exibição, se houver. */
export const nomeDiscord = (u: { discordUsername: string; globalName: string | null }): string =>
  u.globalName ?? u.discordUsername;
