// Os sistemas de encantamento, as receitas e o que se sabe de cada item, prontos para consulta.
// Funções puras, sem Angular. As contas ficam no motor de `@betel/radar`.
import type {
  EfeitoDaPeca,
  Fabricacao,
  Icones,
  Linha,
  Nivel,
  Origem,
  Receita,
  SecaoDeGuia,
  Simulador,
  Sistema,
  TabelaDeGrau,
  Variante,
} from "@betel/radar";

export interface ReceitaDaOficina extends Receita {
  readonly grupo: string;
  readonly onde: string;
  readonly guia: SecaoDeGuia;
}
export interface GrupoDaOficina {
  readonly grupo: string;
  readonly onde: string;
  readonly guia: SecaoDeGuia;
  readonly itens: readonly ReceitaDaOficina[];
}
export interface PecaDaOficina {
  readonly item: number;
  readonly nome: string;
  /** O que diferencia a peça de outra com o mesmo nome (ex.: "corpo a corpo"). */
  readonly detalhe: string;
}
export interface EncantoDaOficina {
  readonly linha: Linha;
  readonly slot: number;
  /** Sistemas em que o encanto aparece. */
  readonly em: readonly string[];
}
export interface UsoDoItem {
  /** Itens fabricados com ele. */
  readonly fabricar: readonly number[];
  readonly sistemas: readonly Sistema[];
}
/** Os sistemas que chegam ao LATAM na mesma época. */
export interface GrupoDeSistemas {
  readonly id: string;
  readonly nome: string;
  readonly sistemas: readonly Sistema[];
}

export interface Oficina {
  readonly grupos: readonly GrupoDeSistemas[];
  readonly sistemas: readonly Sistema[];
  readonly receitas: readonly GrupoDaOficina[];
  /** Receita por id do item que ela faz. */
  readonly receitaDe: Readonly<Record<string, ReceitaDaOficina>>;
  readonly materiais: Readonly<Record<string, string>>;
  readonly origens: Readonly<Record<string, readonly Origem[]>>;
  readonly semOrigem: Readonly<Record<string, string>>;
  readonly efeitos: Readonly<Record<string, EfeitoDaPeca>>;
  readonly grau: TabelaDeGrau;
  readonly icones: Icones;
  readonly pecas: ReadonlyMap<number, PecaDaOficina>;
  readonly encantos: ReadonlyMap<number, EncantoDaOficina>;
  readonly usos: ReadonlyMap<number, UsoDoItem>;
}

/** Os trimestres do roadmap, que dão nome às épocas. */
export interface Epocas {
  readonly trimestres: readonly { readonly id: string; readonly nome: string }[];
}

/** Nome da época de um sistema: "Já no LATAM", o trimestre do roadmap ou "Fora do roadmap". */
export function nomeDaEpoca(quando: string, roadmap: Epocas): string {
  if (quando === "hoje") return "Já no LATAM";
  return roadmap.trimestres.find((t) => t.id === quando)?.nome ?? "Fora do roadmap do LATAM";
}

export function pecasDe(variante: Variante): PecaDaOficina[] {
  return variante.pecas.map(([item, nome, detalhe]) => ({ item, nome, detalhe }));
}

export function montarOficina(dados: Simulador, roadmap: Epocas): Oficina {
  const receitas = dados.receitas.map((g) => ({
    ...g,
    itens: g.itens.map((r) => ({ ...r, grupo: g.grupo, onde: g.onde, guia: g.guia })),
  }));
  const conhecidas = new Set(["hoje", ...roadmap.trimestres.map((t) => t.id)]);
  const epocas = [...conhecidas, "fora"];
  return {
    grupos: epocas
      .map((id) => ({
        id,
        nome: nomeDaEpoca(id, roadmap),
        sistemas: dados.sistemas.filter((s) => (conhecidas.has(s.quando) ? s.quando : "fora") === id),
      }))
      .filter((g) => g.sistemas.length > 0),
    sistemas: dados.sistemas,
    receitas,
    receitaDe: Object.fromEntries(receitas.flatMap((g) => g.itens.map((r) => [String(r.p), r]))),
    materiais: dados.materiais,
    origens: dados.origens,
    semOrigem: dados.semOrigem,
    efeitos: dados.efeitos,
    grau: dados.grau,
    icones: dados.icones,
    pecas: new Map(
      dados.sistemas.flatMap((s) => s.variantes.flatMap((v) => pecasDe(v).map((p) => [p.item, p] as const))),
    ),
    encantos: juntarEncantos(dados.sistemas),
    usos: juntarUsos(dados),
  };
}

function juntarEncantos(sistemas: readonly Sistema[]): Map<number, EncantoDaOficina> {
  const encantos = new Map<number, { linha: Linha; slot: number; em: string[] }>();
  for (const s of sistemas) {
    for (const slot of s.variantes.flatMap((v) => v.slots)) {
      for (const linha of slot.linhas) {
        for (const [item] of linha.niveis) {
          const atual = encantos.get(item) ?? { linha, slot: slot.n, em: [] };
          if (!atual.em.includes(s.curto)) atual.em.push(s.curto);
          encantos.set(item, atual);
        }
      }
    }
  }
  return encantos;
}

function juntarUsos(dados: Simulador): Map<number, UsoDoItem> {
  const usos = new Map<number, { fabricar: number[]; sistemas: Sistema[] }>();
  const uso = (item: string) => {
    const atual = usos.get(Number(item)) ?? { fabricar: [], sistemas: [] };
    usos.set(Number(item), atual);
    return atual;
  };
  for (const s of dados.sistemas) {
    for (const v of s.variantes) {
      const custos = [
        ...v.fabricar,
        ...(v.reset ? [v.reset] : []),
        ...(v.refino ? [v.refino] : []),
        ...v.slots.flatMap((t) => [...t.entrar, ...t.subir]),
      ];
      for (const item of custos.flatMap((c) => Object.keys(c.c))) {
        const u = uso(item);
        if (!u.sistemas.includes(s)) u.sistemas.push(s);
      }
    }
  }
  for (const r of dados.receitas.flatMap((g) => g.itens)) {
    for (const item of Object.keys(r.m)) {
      const u = uso(item);
      if (!u.fabricar.includes(r.p)) u.fabricar.push(r.p);
    }
  }
  return usos;
}

/** Nome de um material, uma peça ou um encanto. */
export function nomeDoItem(oficina: Oficina, item: number): string {
  return (
    oficina.materiais[item] ??
    oficina.pecas.get(item)?.nome ??
    oficina.encantos.get(item)?.linha.nome ??
    `Item ${item}`
  );
}

export function sistemaDe(oficina: Oficina, id: string | null | undefined): Sistema | null {
  return oficina.sistemas.find((s) => s.id === id) ?? null;
}

/** A variante que tem a peça e a peça. Sem a peça pedida, a primeira do sistema. */
export function pecaDe(sistema: Sistema, item: number | null): { variante: Variante; peca: PecaDaOficina } {
  const opcoes = sistema.variantes.flatMap((variante) =>
    pecasDe(variante).map((peca) => ({ variante, peca })),
  );
  const achada = opcoes.find((o) => o.peca.item === item) ?? opcoes[0];
  if (!achada) throw new Error(`Sistema ${sistema.id} sem peças`);
  return achada;
}

/** Como conseguir a peça: as fabricações dela, ou a única que o sistema tem. */
export function fabricacoesDe(variante: Variante, item: number): Fabricacao[] {
  return variante.fabricar.filter(
    (f) => f.peca === undefined || f.peca === item || variante.fabricar.length === 1,
  );
}

/** Observação da receita e de que servidor veio o dado, quando não é oficial. */
export function notasDaReceita(receita: ReceitaDaOficina): string[] {
  return [
    ...(receita.servidor ? [`Fonte: ${receita.servidor}.`] : []),
    ...[receita.nota, receita.manual].filter((n) => n !== undefined),
  ];
}

/** Se o item entra no aumento de grau (gemas e bênção). */
export function usadoNoGrau(oficina: Oficina, item: number): boolean {
  return oficina.grau.gema.includes(item) || oficina.grau.bencao.id === item;
}

const ATRIBUTOS = new Set(["FOR", "AGI", "VIT", "INT", "DES", "SOR"]);

export function nivelDe(linha: Linha, n: number): Nivel {
  const nivel = linha.niveis[n - 1];
  if (!nivel) throw new Error(`${linha.nome} não tem o nível ${n}`);
  return nivel;
}

/** "Nv 3" ou o nome próprio do nível. Vazio quando a linha só tem um. */
export function rotuloDoNivel(linha: Linha, n: number): string {
  return nivelDe(linha, n)[2] ?? (linha.niveis.length > 1 ? `Nv ${n}` : "");
}

/** O nível num seletor: "Nv 3" ou, nos atributos, só o bônus ("+3"). */
export function nivelNoSeletor(linha: Linha, n: number): string {
  if (ATRIBUTOS.has(linha.id)) return nivelDe(linha, n)[1].replace(/^[A-Z]+ /, "");
  return rotuloDoNivel(linha, n) || `Nv ${n}`;
}

/** "Fogo Nv 3". Nos atributos, o próprio bônus: "FOR +3". */
export function nomeNoNivel(linha: Linha, n: number): string {
  if (ATRIBUTOS.has(linha.id)) return nivelDe(linha, n)[1];
  return [linha.nome, rotuloDoNivel(linha, n)].filter((t) => t !== "").join(" ");
}

/** Os efeitos de cada nível, para a lista "condição e efeito". */
export function efeitosDaLinha(linha: Linha): [string, string][] {
  return linha.niveis.map((nivel, i) => [rotuloDoNivel(linha, i + 1) || "Efeito", nivel[1]]);
}
