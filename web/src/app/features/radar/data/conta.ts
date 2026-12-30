// Quanto custa uma meta, em média e com sorte ou azar. Funções puras, sem Angular; a conta em si é
// do motor de `@betel/radar`.
import {
  type CustoBase,
  type CustoDaMeta,
  custoMeta,
  type CustoTotal,
  type MetaDoSlot,
  percentil,
  rodadas,
  type Variante,
} from "@betel/radar";
import { itensDoCusto } from "./fabricacao";
import {
  aceitaQualquer,
  exigirEntrada,
  exigirLinha,
  exigirSlot,
  linhasDaEntrada,
  type MetaDoRadar,
} from "./meta";
import { nivelFinal } from "./meta-edicao";
import { numero, porcentagem } from "./numeros";
import { fabricacoesDe, nomeNoNivel, rotuloDoNivel } from "./oficina";

/** O que entra na conta além dos encantos. */
export interface Extras {
  /** Fabricar ou reformar a peça. */
  readonly peca: boolean;
  /** O refino garantido, quando o sistema tem. */
  readonly refino: boolean;
}
export const SEM_EXTRAS: Extras = { peca: false, refino: false };

/** Uma conta pronta para fazer: serve para a média e para a simulação. */
export interface PedidoDaConta {
  readonly variante: Variante;
  readonly metas: MetaDoSlot[];
  readonly base: CustoBase[];
}

export type Conta =
  | { readonly tipo: "vazia" }
  | { readonly tipo: "impossivel"; readonly motivo: string }
  | { readonly tipo: "pronta"; readonly custo: CustoDaMeta };

/** A meta na forma que o motor entende: as linhas por extenso e o nível final. */
function metasDoMotor(variante: Variante, metas: readonly MetaDoRadar[]): MetaDoSlot[] {
  return metas
    .filter((m) => m.fora !== true)
    .map((m) => {
      const slot = exigirSlot(variante, m.n);
      const linhas = aceitaQualquer(m)
        ? linhasDaEntrada(slot, exigirEntrada(slot, m.via)).map((l) => l.id)
        : [...m.linhas];
      return { n: m.n, linhas, min: m.min, via: m.via, rota: { ...m.rota }, alvo: nivelFinal(slot, m) };
    });
}

export function montarPedido(
  variante: Variante,
  peca: number,
  metas: readonly MetaDoRadar[],
  extras: Extras,
): PedidoDaConta {
  const base: CustoBase[] = extras.peca
    ? fabricacoesDe(variante, peca).filter((f) => f.alternativa !== true)
    : [];
  const { refino } = variante;
  if (extras.refino && refino) base.push({ ...refino, vezes: refino.ate - refino.de });
  return { variante, metas: metasDoMotor(variante, metas), base };
}

export function fazerConta({ variante, metas, base }: PedidoDaConta): Conta {
  if (metas.length === 0 && base.length === 0) return { tipo: "vazia" };
  const custo = custoMeta(variante, metas, { base });
  return custo.erro === undefined ? { tipo: "pronta", custo } : { tipo: "impossivel", motivo: custo.erro };
}

/** Um nível em que há mais de uma forma de subir, com a que está na conta. */
export interface Encruzilhada {
  readonly de: number;
  readonly rotulo: string;
  readonly opcoes: readonly string[];
  readonly escolhida: number;
}

/** Os níveis de um slot em que a pessoa pode escolher o caminho. */
export function encruzilhadasDe(variante: Variante, custo: CustoDaMeta, n: number): Encruzilhada[] {
  const slot = exigirSlot(variante, n);
  const passos = custo.etapas.flatMap((e) => (e.tipo === "subir" && e.n === n ? e.passos : []));
  // Só dá para fixar o caminho do encanto em que a subida começa.
  return passos
    .filter((p) => p.linha === passos[0]?.linha && p.opcoes.length > 1)
    .map((p) => {
      const nomes = p.opcoes.map((a) => a.r ?? "Subir");
      return {
        de: p.de,
        rotulo: rotuloDoNivel(exigirLinha(slot, p.linha), p.de),
        opcoes: p.opcoes.map((a, i) => {
          const nome = nomes[i] ?? "";
          const destino = a.res.find(([, , l]) => l !== undefined && l !== p.linha)?.[2];
          const repetido = nomes.filter((x) => x === nome).length > 1;
          return repetido && destino ? `${nome}: ${exigirLinha(slot, destino).nome}` : nome;
        }),
        escolhida: p.i,
      };
    });
}

export interface EtapaDaConta {
  readonly nome: string;
  readonly vezes: number;
  readonly z: number;
}

export function etapasDa(custo: CustoDaMeta): EtapaDaConta[] {
  return custo.etapas.map((e) => ({ nome: nomeDaEtapa(e), vezes: e.vezes, z: e.custo.z }));
}

function nomeDaEtapa(e: CustoDaMeta["etapas"][number]): string {
  switch (e.tipo) {
    case "base":
      return e.r + (e.vezes > 1 ? `, ${numero(e.vezes)} vezes` : "");
    case "entrar":
      return `Slot ${e.n}: ${e.sorteio ? `sorteio, ${porcentagem(e.q)} de sair o que serve` : "colocar"}`;
    case "reset":
      return "Reset";
    case "subir":
      return `Slot ${e.n}: subidas`;
  }
}

/** Uma linha da tabela do resultado. Os dois últimos só existem depois da simulação. */
export interface LinhaDoResultado {
  /** Null no zeny. */
  readonly item: number | null;
  readonly media: number;
  /** Metade das rodadas gasta até aqui. */
  readonly metade: number | null;
  /** 9 em cada 10 rodadas gastam até aqui. */
  readonly quase: number | null;
}

export function linhasDoResultado(
  total: CustoTotal,
  simuladas: readonly CustoTotal[] | null,
): LinhaDoResultado[] {
  const linha = (chave: string, item: number | null, media: number): LinhaDoResultado => ({
    item,
    media,
    metade: simuladas && percentil([...simuladas], chave, 0.5),
    quase: simuladas && percentil([...simuladas], chave, 0.9),
  });
  const itens = itensDoCusto(total)
    .filter((i) => i.quantidade > 1e-9)
    .map((i) => linha(String(i.item), i.item, i.quantidade));
  return total.z > 0 ? [linha("z", null, total.z), ...itens] : itens;
}

/** A simulação vai em lotes, com uma pausa entre eles: a tela continua respondendo. */
const RODADAS_POR_LOTE = 250;
const LOTES = 10;
const PASSOS_POR_LOTE = 1e6;
const TEMPO_MAXIMO_MS = 2_000;

/**
 * Repete a meta muitas vezes e entrega o custo de cada rodada, ou null quando ela pede tentativas
 * demais para simular aqui. Devolve a função que cancela.
 */
export function simular(
  { variante, metas, base }: PedidoDaConta,
  aoTerminar: (rodadas: CustoTotal[] | null) => void,
): () => void {
  const prontas: CustoTotal[] = [];
  let gasto = 0;
  let espera = setTimeout(lote, 30);
  function lote(): void {
    const inicio = performance.now();
    const novas = rodadas(variante, metas, { base, n: RODADAS_POR_LOTE, passos: PASSOS_POR_LOTE });
    gasto += performance.now() - inicio;
    if (!novas) return aoTerminar(null);
    prontas.push(...novas);
    if (prontas.length >= RODADAS_POR_LOTE * LOTES || gasto > TEMPO_MAXIMO_MS) return aoTerminar(prontas);
    espera = setTimeout(lote);
  }
  return () => clearTimeout(espera);
}

/** "slot 4: qualquer um; slot 2: Fogo Nv 3 ou Gelo Nv 3", para identificar a conta numa lista. */
export function resumoDaMeta(variante: Variante, metas: readonly MetaDoRadar[]): string {
  return metas
    .filter((m) => m.fora !== true)
    .map((m) => {
      if (aceitaQualquer(m)) return `slot ${m.n}: qualquer um`;
      const slot = exigirSlot(variante, m.n);
      const nivel = nivelFinal(slot, m);
      const nomes = m.linhas.map((l) => {
        const linha = exigirLinha(slot, l);
        return nomeNoNivel(linha, Math.min(nivel, linha.niveis.length));
      });
      return `slot ${m.n}: ${nomes.join(" ou ")}`;
    })
    .join("; ");
}

/** Se a conta teve de escolher entre dois caminhos de subida. */
export function temDoisCaminhos(custo: CustoDaMeta): boolean {
  return custo.etapas.some((e) => e.tipo === "subir" && e.passos.some((p) => p.opcoes.length > 1));
}
