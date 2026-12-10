import {
  CONTAGENS_PATCH,
  type ContagemPatch,
  type DadosPatchCliente,
  DESTAQUES_PATCH,
  type DestaquePatch,
} from "../notificacoes/eventos.js";

/** Quantos nomes de cada destaque seguem no aviso (o nag4eyes mostra os primeiros e conta o resto). */
export const LIMITE_DESTAQUES_AVISO = 10;
/** Tamanho máximo de cada nome de destaque. */
export const MAXIMO_NOME_DESTAQUE = 80;

/** Campo de cada destaque que serve de nome, na ordem de preferência (formato do rolatam-dm). */
const CAMPOS_DO_NOME: Record<DestaquePatch, readonly string[]> = {
  itensComEfeito: ["nome"],
  monstros: ["nome", "sprite"],
  mapas: ["nome", "map"],
  caixas: ["nome"],
};

function comoObjeto(valor: unknown): Record<string, unknown> {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}

function contagem(valor: unknown): number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0 ? valor : 0;
}

function nomeDoDestaque(item: unknown, campos: readonly string[]): string | null {
  if (typeof item === "string") return item.trim().slice(0, MAXIMO_NOME_DESTAQUE) || null;
  const objeto = comoObjeto(item);
  for (const campo of campos) {
    const valor = objeto[campo];
    if (typeof valor === "string" && valor.trim() !== "") return valor.trim().slice(0, MAXIMO_NOME_DESTAQUE);
  }
  return null;
}

/**
 * Monta os dados do aviso PATCH_CLIENTE a partir do resumo publicado pelo rolatam-dm. O resumo é
 * livre (o banco guarda o que vier), então aqui tudo o que faltar ou vier em outro formato vira zero,
 * lista vazia ou false: o aviso sai mesmo com um resumo antigo.
 */
export function dadosDoAvisoDePatch(patch: {
  id: string;
  titulo: string;
  dataPatch: string;
  patches: readonly string[];
  resumo: Record<string, unknown>;
  url: string;
}): DadosPatchCliente {
  const contagensBrutas = comoObjeto(patch.resumo["contagens"]);
  const destaquesBrutos = comoObjeto(patch.resumo["destaques"]);
  const contagens = Object.fromEntries(
    CONTAGENS_PATCH.map((chave) => [chave, contagem(contagensBrutas[chave])]),
  ) as Record<ContagemPatch, number>;
  const destaques = Object.fromEntries(
    DESTAQUES_PATCH.map((chave) => {
      const lista = Array.isArray(destaquesBrutos[chave]) ? (destaquesBrutos[chave] as unknown[]) : [];
      const nomes = lista.flatMap((item) => nomeDoDestaque(item, CAMPOS_DO_NOME[chave]) ?? []);
      return [chave, nomes.slice(0, LIMITE_DESTAQUES_AVISO)];
    }),
  ) as Record<DestaquePatch, string[]>;
  return {
    patchId: patch.id,
    titulo: patch.titulo,
    dataPatch: patch.dataPatch,
    url: patch.url,
    arquivos: patch.patches.length,
    contagens,
    destaques,
    ragexe: patch.resumo["ragexe"] === true,
    grfReempacotado: patch.resumo["grfReempacotado"] === true,
  };
}
