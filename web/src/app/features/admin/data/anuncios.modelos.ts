// Anúncios no Discord (admin): o que a API devolve, o rascunho do formulário e as regras dele.
// Puro, sem Angular (diretrizes §4.5): a página e o formulário só exibem.
import type { TomBadge } from "../../../shared/ui/badge/badge.component";
import type { Pendencia } from "../../../shared/utils/pendencias";

export type StatusAnuncio = "PENDENTE" | "ENTREGUE" | "FALHOU";

/** Um anúncio na fila do bot, com o desfecho que ele confirmou. */
export interface Anuncio {
  readonly id: string;
  readonly titulo: string;
  readonly mensagem: string;
  readonly mencionarTodos: boolean;
  /** Nome no Discord de quem publicou. */
  readonly autor: string;
  readonly status: StatusAnuncio;
  readonly motivoFalha: string | null;
  readonly criadaEm: string;
  readonly confirmadaEm: string | null;
}

export const ROTULO_STATUS_ANUNCIO: Readonly<Record<StatusAnuncio, string>> = {
  PENDENTE: "Na fila",
  ENTREGUE: "Publicado",
  FALHOU: "Não publicado",
};

export const TOM_STATUS_ANUNCIO: Readonly<Record<StatusAnuncio, TomBadge>> = {
  PENDENTE: "info",
  ENTREGUE: "sucesso",
  FALHOU: "erro",
};

/** Limites da API (`backend/src/notificacoes/anuncios.controller.ts`). */
export const MINIMO_TITULO_ANUNCIO = 3;
export const MAXIMO_TITULO_ANUNCIO = 100;
export const MAXIMO_MENSAGEM_ANUNCIO = 2000;

export interface RascunhoAnuncio {
  readonly titulo: string;
  readonly mensagem: string;
  readonly mencionarTodos: boolean;
}

export const anuncioVazio = (): RascunhoAnuncio => ({ titulo: "", mensagem: "", mencionarTodos: false });

export const campoAnuncio = { titulo: "anuncio.titulo", mensagem: "anuncio.mensagem" } as const;

export function pendenciasAnuncio(r: RascunhoAnuncio): Pendencia[] {
  const pendencias: Pendencia[] = [];
  const titulo = r.titulo.trim().length;
  if (titulo < MINIMO_TITULO_ANUNCIO || titulo > MAXIMO_TITULO_ANUNCIO) {
    pendencias.push({
      campo: campoAnuncio.titulo,
      mensagem: `Escreva o título, de ${MINIMO_TITULO_ANUNCIO} a ${MAXIMO_TITULO_ANUNCIO} caracteres.`,
    });
  }
  const mensagem = r.mensagem.trim().length;
  if (mensagem === 0) {
    pendencias.push({ campo: campoAnuncio.mensagem, mensagem: "Escreva a mensagem do anúncio." });
  } else if (mensagem > MAXIMO_MENSAGEM_ANUNCIO) {
    pendencias.push({
      campo: campoAnuncio.mensagem,
      mensagem: `Encurte a mensagem: o limite é de ${MAXIMO_MENSAGEM_ANUNCIO} caracteres e ela tem ${mensagem}.`,
    });
  }
  return pendencias;
}

/** Corpo de POST /api/admin/anuncios. */
export function corpoAnuncio(r: RascunhoAnuncio): RascunhoAnuncio {
  return { titulo: r.titulo.trim(), mensagem: r.mensagem.trim(), mencionarTodos: r.mencionarTodos };
}

/** O que a confirmação diz antes de publicar: quem é avisado e que não dá para desfazer. */
export function efeitoDoAnuncio(r: RascunhoAnuncio): string {
  const aviso = r.mencionarTodos
    ? "Todos os membros do servidor serão notificados com @everyone."
    : "Ninguém será notificado: o anúncio só aparece no canal.";
  return `${aviso} Depois de publicado, o anúncio não pode ser editado nem apagado por aqui.`;
}
