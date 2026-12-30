// A bancada do modo Encantar: o que está em cada slot e quanto já foi gasto. Funções puras, sem
// Angular; o sorteio entra por parâmetro.
import {
  type Custo,
  type CustoTotal,
  custoDe,
  repeteAte,
  type Slot,
  type Sorteador,
  soma,
  sorteia,
  type Subida,
  subida,
  tenta,
  type Variante,
} from "@betel/radar";
import { type EncantoColocado, voltaAte } from "./chances";
import { exigirEntrada, exigirLinha, exigirSlot, type MetaDoRadar } from "./meta";
import { contar } from "./numeros";
import { nivelDe, nomeNoNivel } from "./oficina";

export interface RegistroDaMesa {
  readonly id: number;
  readonly texto: string;
  readonly tom: "neutro" | "bom" | "ruim";
  /** Item do encanto, para o ícone. */
  readonly item?: number;
}
export interface Mesa {
  /** Encanto por número de slot. */
  readonly encantos: Readonly<Record<number, EncantoColocado>>;
  readonly gasto: CustoTotal;
  readonly tentativas: number;
  readonly resets: number;
  /** Do mais novo para o mais antigo. */
  readonly registros: readonly RegistroDaMesa[];
  /** Slot da última tentativa e se ela deu certo. */
  readonly ultimo: { readonly slot: number; readonly bom: boolean } | null;
}

export type AcaoDaMesa =
  | { tipo: "colocar"; slot: number; via: number; linha: string }
  | { tipo: "sortear"; slot: number; via: number }
  /** Repete sorteio e reset até sair o que a pessoa quer. */
  | { tipo: "repetir"; slot: number; via: number }
  /** `subida` é a posição em `slot.subir`. */
  | { tipo: "subir"; slot: number; subida: number }
  | { tipo: "subir-ate"; slot: number; nivel: number }
  | { tipo: "resetar" }
  | { tipo: "outra-peca" }
  | { tipo: "zerar" };

export const MESA_VAZIA: Mesa = {
  encantos: {},
  gasto: { z: 0 },
  tentativas: 0,
  resets: 0,
  registros: [],
  ultimo: null,
};

const MAXIMO_DE_REGISTROS = 25;
/** Freios das repetições: com os dados de hoje, nenhuma conta chega perto. */
const MAXIMO_DE_SUBIDAS = 200_000;
const MAXIMO_DE_RESETS = 1_000;

/** Cópia que as contas de uma ação podem mudar à vontade. */
interface Rascunho {
  encantos: Record<number, EncantoColocado>;
  gasto: CustoTotal;
  tentativas: number;
  resets: number;
  registros: RegistroDaMesa[];
  ultimo: Mesa["ultimo"];
}

function pagar(r: Rascunho, custo: Custo): void {
  soma(r.gasto, custoDe(custo));
  r.tentativas++;
}

function anotar(r: Rascunho, texto: string, tom: RegistroDaMesa["tom"] = "neutro", item?: number): void {
  const id = (r.registros[0]?.id ?? 0) + 1;
  r.registros = [{ id, texto, tom, ...(item === undefined ? {} : { item }) }, ...r.registros].slice(
    0,
    MAXIMO_DE_REGISTROS,
  );
}

/** Nome do encanto no nível em que está e o item dele. */
function descrever(slot: Slot, e: EncantoColocado): { nome: string; item: number } {
  const linha = exigirLinha(slot, e.linha);
  return { nome: nomeNoNivel(linha, e.nivel), item: nivelDe(linha, e.nivel)[0] };
}

/** O que a pessoa quer e quanto paga: decidem quando parar e por qual caminho subir. */
export interface Preferencias {
  readonly meta: readonly MetaDoRadar[];
  readonly precos: Readonly<Record<string, number>>;
}

export function agir(
  mesa: Mesa,
  variante: Variante,
  acao: AcaoDaMesa,
  preferencias: Preferencias,
  rnd: Sorteador = Math.random,
): Mesa {
  if (acao.tipo === "zerar") return MESA_VAZIA;
  const r: Rascunho = {
    ...mesa,
    encantos: { ...mesa.encantos },
    gasto: { ...mesa.gasto },
    registros: [...mesa.registros],
    ultimo: null,
  };
  switch (acao.tipo) {
    case "colocar":
      colocar(r, exigirSlot(variante, acao.slot), acao.via, acao.linha);
      break;
    case "sortear":
      sortear(r, exigirSlot(variante, acao.slot), acao.via, rnd);
      break;
    case "repetir":
      repetirAteSair(r, variante, preferencias.meta, acao.slot, acao.via, rnd);
      break;
    case "subir":
      subirUmaVez(r, exigirSlot(variante, acao.slot), acao.subida, rnd);
      break;
    case "subir-ate":
      subirAte(r, exigirSlot(variante, acao.slot), acao.nivel, preferencias, rnd);
      break;
    case "resetar":
      resetar(r, variante, rnd);
      break;
    case "outra-peca":
      r.encantos = {};
      anotar(r, "Outra peça, com os slots vazios");
      break;
  }
  return r;
}

function colocar(r: Rascunho, slot: Slot, via: number, linha: string): void {
  pagar(r, exigirEntrada(slot, via));
  const encanto = { linha, nivel: 1 };
  r.encantos[slot.n] = encanto;
  const { nome, item } = descrever(slot, encanto);
  anotar(r, `Slot ${slot.n}: ${nome}`, "neutro", item);
  r.ultimo = { slot: slot.n, bom: true };
}

function sortear(r: Rascunho, slot: Slot, via: number, rnd: Sorteador): void {
  const entrada = exigirEntrada(slot, via);
  pagar(r, entrada);
  const [linha, nivel] = sorteia(entrada.tab ?? [], rnd);
  const encanto = { linha, nivel };
  r.encantos[slot.n] = encanto;
  const { nome, item } = descrever(slot, encanto);
  anotar(r, `Slot ${slot.n}: saiu ${nome}`, "neutro", item);
  r.ultimo = { slot: slot.n, bom: true };
}

/** Paga e aplica uma tentativa de subir. */
function tentarSubir(r: Rascunho, slot: Slot, acao: Subida, rnd: Sorteador): EncantoColocado {
  const antes = r.encantos[slot.n];
  if (!antes) throw new Error(`Slot ${slot.n} vazio`);
  pagar(r, acao);
  const [, nivel, linha] = tenta(acao, rnd);
  const depois = { linha: linha ?? antes.linha, nivel };
  r.encantos[slot.n] = depois;
  return depois;
}

function subirUmaVez(r: Rascunho, slot: Slot, indice: number, rnd: Sorteador): void {
  const acao = slot.subir[indice];
  const antes = r.encantos[slot.n];
  if (!acao || !antes) return;
  const depois = tentarSubir(r, slot, acao, rnd);
  const bom = depois.linha !== antes.linha || depois.nivel > antes.nivel;
  const { nome, item } = descrever(slot, depois);
  const verbo = bom ? "subiu para" : depois.nivel < antes.nivel ? "falhou e caiu para" : "falhou e ficou em";
  anotar(r, `Slot ${slot.n}: ${verbo} ${nome}`, bom ? "bom" : "ruim", item);
  r.ultimo = { slot: slot.n, bom };
}

function subirAte(
  r: Rascunho,
  slot: Slot,
  alvo: number,
  { meta, precos }: Preferencias,
  rnd: Sorteador,
): void {
  const inicio = r.encantos[slot.n];
  if (!inicio) return;
  const escolhas = { ...meta.find((m) => m.n === slot.n)?.rota };
  const plano = subida(slot, inicio.linha, inicio.nivel, alvo, { escolhas, precos: { ...precos } });
  if (!plano) return;
  const passos = new Map(plano.passos.map((p) => [`${p.linha}@${p.de}`, p.acao]));
  const antes = r.tentativas;
  let atual = inicio;
  for (let i = 0; i < MAXIMO_DE_SUBIDAS; i++) {
    const acao = passos.get(`${atual.linha}@${atual.nivel}`);
    if (!acao) break;
    atual = tentarSubir(r, slot, acao, rnd);
  }
  const chegou = atual.linha === inicio.linha && atual.nivel >= alvo;
  const vezes = contar(r.tentativas - antes, "tentativa", "tentativas");
  const { nome, item } = descrever(slot, atual);
  anotar(
    r,
    chegou ? `Slot ${slot.n}: chegou a ${nome} em ${vezes}` : `Slot ${slot.n}: parou em ${nome}, em ${vezes}`,
    chegou ? "bom" : "ruim",
    item,
  );
  r.ultimo = { slot: slot.n, bom: chegou };
}

function resetar(r: Rascunho, variante: Variante, rnd: Sorteador): void {
  const { reset } = variante;
  if (!reset) return;
  let vezes = 0;
  do {
    soma(r.gasto, custoDe(reset));
    vezes++;
  } while (rnd() >= reset.p && vezes < MAXIMO_DE_RESETS);
  r.resets += vezes;
  r.encantos = {};
  anotar(r, vezes > 1 ? `Encantos limpos na ${vezes}ª tentativa de reset` : "Encantos limpos");
}

function repetirAteSair(
  r: Rascunho,
  variante: Variante,
  meta: readonly MetaDoRadar[],
  numero: number,
  via: number,
  rnd: Sorteador,
): void {
  const { reset } = variante;
  const volta = voltaAte(r.encantos, variante, meta, numero, via);
  const ultimo = volta.at(-1);
  if (!reset || !ultimo || volta.some((v) => v.serve.length === 0)) return;
  const { tent, resets } = repeteAte(
    volta.map((v) => v.chance),
    reset.p,
    rnd,
  );
  const refez = (tent.at(-1) ?? 1) > 1;
  volta.forEach((v, i) => {
    soma(r.gasto, custoDe(v.entrada), tent[i] ?? 0);
    if (v !== ultimo && !refez) return;
    const [linha, nivel] = sorteia([...v.serve], rnd);
    r.encantos[v.slot.n] = { linha, nivel };
  });
  soma(r.gasto, custoDe(reset), resets);
  const tentativas = tent.reduce((a, b) => a + b, 0);
  r.tentativas += tentativas;
  r.resets += resets;
  const saiu = r.encantos[numero];
  if (!saiu) return;
  const { nome, item } = descrever(ultimo.slot, saiu);
  const custou = `${contar(tentativas, "tentativa", "tentativas")} e ${contar(resets, "reset", "resets")}`;
  const refazendo = volta.length > 1 && refez ? ", refazendo os slots anteriores" : "";
  anotar(r, `Slot ${numero}: saiu ${nome} depois de ${custou}${refazendo}`, "bom", item);
  r.ultimo = { slot: numero, bom: true };
}
