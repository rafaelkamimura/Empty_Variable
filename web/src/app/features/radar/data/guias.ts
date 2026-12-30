// Índice, seções e busca dos guias. Funções puras, sem Angular.
import type { Bloco, ResumoDoGuia, Trecho } from "@betel/radar";
import { type ConteudoDoRadar, ordenarPorEstreia, type Radar } from "./conteudos";

/** Os guias dos conteúdos que chegam na mesma época. */
export interface GrupoDeGuias {
  readonly id: string;
  readonly nome: string;
  readonly conteudos: readonly ConteudoDoRadar[];
}

/**
 * Os guias na ordem em que interessam a quem joga no LATAM: o que vem em cada trimestre, na ordem do
 * roadmap; o que está sem previsão; e, no fim, o que já chegou, inteiro ou em parte.
 */
export function agruparGuias(radar: Radar): GrupoDeGuias[] {
  const comGuia = ordenarPorEstreia(radar.conteudos).filter((c) => c.guias.length > 0);
  const noRoadmap = radar.roadmap.trimestres.flatMap((t) => t.itens.flatMap((i) => i.conteudos));
  const posicao = (c: ConteudoDoRadar): number => {
    const i = noRoadmap.findIndex((l) => l.id === c.id);
    return i < 0 ? noRoadmap.length : i;
  };
  const epoca = (c: ConteudoDoRadar): string =>
    c.situacao === "latam" || c.situacao === "parcial" ? "latam" : (c.previsao_latam ?? "sem-previsao");
  const grupo = (id: string, nome: string): GrupoDeGuias => ({
    id,
    nome,
    conteudos: comGuia.filter((c) => epoca(c) === id).sort((a, b) => posicao(a) - posicao(b)),
  });
  return [
    ...radar.roadmap.trimestres.map((t) => grupo(t.id, t.nome)),
    grupo("sem-previsao", "Sem previsão no LATAM"),
    grupo("latam", "Já no LATAM, completo ou em parte"),
  ].filter((g) => g.conteudos.length > 0);
}

/** Id do título na página. O prefixo evita bater com um id que já existe na casca, como "conteudo". */
export function idDaSecao(secao: string): string {
  return `secao-${secao}`;
}

/** A partir de quantas colunas a tabela rola para o lado em vez de virar cartão no celular. */
export const COLUNAS_DE_TABELA_LARGA = 7;

/** O texto puro, quando o trecho não tem formatação nem link. Null quando tem. */
export function textoSimples(trechos: readonly Trecho[]): string | null {
  return trechos.every((t): t is string => typeof t === "string") ? trechos.join("") : null;
}

/** Um bloco com o que a tela precisa saber dele: o título que vem antes dá nome à tabela. */
export type BlocoNaTela = Exclude<Bloco, { tipo: "tabela" }> | TabelaNaTela;
export type TabelaNaTela = Extract<Bloco, { tipo: "tabela" }> & { readonly rotulo: string };

/** Dá a cada tabela o nome da seção em que está, para leitores de tela. */
export function nomearTabelas(blocos: readonly Bloco[], titulo: string): BlocoNaTela[] {
  let secao = titulo;
  return blocos.map((b) => {
    if (b.tipo === "titulo") secao = textoDe(b.filhos);
    return b.tipo === "tabela" ? { ...b, rotulo: secao } : b;
  });
}

function textoDe(trechos: readonly Trecho[]): string {
  return trechos
    .map((t) => (typeof t === "string" ? t : t.tipo === "quebra" ? " " : textoDe(t.filhos)))
    .join("");
}

/** Um pedaço do trecho achado; `marca` diz se é uma palavra da busca. */
export interface PedacoDoTrecho {
  readonly texto: string;
  readonly marca: boolean;
}

/** Cada letra sem acento e em minúscula, na mesma posição do texto original. */
function letrasNormais(texto: string): string[] {
  return Array.from(texto, (l) =>
    l
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC")
      .toLowerCase(),
  );
}

/** Separa do trecho as palavras da busca, sem ligar para acento nem maiúscula. */
export function marcarTermos(texto: string, busca: string): PedacoDoTrecho[] {
  const original = Array.from(texto.normalize("NFC"));
  const normal = letrasNormais(texto.normalize("NFC"));
  const termos = busca
    .split(/\s+/)
    .filter((t) => t !== "")
    .map((t) => letrasNormais(t.normalize("NFC")));
  const marcada = original.map(() => false);
  for (const termo of termos) {
    for (let i = 0; i + termo.length <= normal.length; i++) {
      if (termo.every((l, j) => normal[i + j] === l)) marcada.fill(true, i, i + termo.length);
    }
  }
  const saida: PedacoDoTrecho[] = [];
  original.forEach((letra, i) => {
    const marca = marcada[i] ?? false;
    const ultimo = saida.at(-1);
    if (ultimo && ultimo.marca === marca) saida[saida.length - 1] = { texto: ultimo.texto + letra, marca };
    else saida.push({ texto: letra, marca });
  });
  return saida;
}

/** Título curto de um guia. O id serve de nome quando o índice não o conhece. */
export function nomeDoGuia(guias: readonly ResumoDoGuia[], id: string): string {
  return guias.find((g) => g.id === id)?.curto ?? id;
}
