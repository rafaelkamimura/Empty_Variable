// Onde cada conteúdo fica no grafo do Radar e o que se liga a ele. Funções puras, sem Angular.
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import { type ConteudoDoRadar, dataDeEstreia, ordenarPorEstreia, type Radar } from "./conteudos";
import { epocasDoLatam } from "./epocas";
import { formatarData, instanteDe } from "./formato";
import { LINHA, type Ponto, RAIO, separarNomes, tracar } from "./geometria-grafo";

export const MODOS_DO_GRAFO = ["kro", "latam", "rede"] as const;
export type ModoDoGrafo = (typeof MODOS_DO_GRAFO)[number];

export interface NoDoGrafo {
  readonly conteudo: ConteudoDoRadar;
  readonly x: number;
  readonly y: number;
  /** Espaço do nó com o nome ao lado. */
  readonly largura: number;
  /** Quando chegou ou deve chegar ao LATAM; null quando não há o que dizer. */
  readonly quando: string | null;
}
export interface ArestaDoGrafo {
  readonly de: string;
  readonly para: string;
  /** O traço, no atributo `d` do SVG. */
  readonly caminho: string;
}
/** Uma raia (na horizontal) ou uma coluna do fundo. */
export interface FaixaDoGrafo {
  readonly nome: string;
  readonly detalhe: string;
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}
/** Uma linha vertical do tempo: a virada de um ano ou o dia da conferência. */
export interface MarcaDoGrafo {
  readonly x: number;
  readonly texto: string;
  readonly conferencia: boolean;
}
export interface Disposicao {
  readonly largura: number;
  readonly altura: number;
  readonly nos: readonly NoDoGrafo[];
  readonly arestas: readonly ArestaDoGrafo[];
  readonly faixas: readonly FaixaDoGrafo[];
  readonly marcas: readonly MarcaDoGrafo[];
  /** Que lado mostrar primeiro quando o grafo não cabe: no tempo, o mais recente fica à direita. */
  readonly comecar: "esquerda" | "meio" | "direita";
}

const RAIAS = [
  { id: "biosfera", nome: "Biosfera" },
  { id: "episodio", nome: "Episódios" },
  { id: "nivel", nome: "Níveis e skills" },
  { id: "capitulo", nome: "Capítulos" },
  { id: "sistema", nome: "Sistemas, classes e qualidade de vida" },
] as const;
type Raia = (typeof RAIAS)[number]["id"];

const RAIA_DA_CATEGORIA: Readonly<Record<string, Raia>> = {
  biosfera: "biosfera",
  episodio: "episodio",
  nivel: "nivel",
  balanceamento: "nivel",
};
/** Conteúdos que contam a história de outra raia. Os novos seguem a categoria até entrarem aqui. */
const RAIA_DO_CONTEUDO: Readonly<Record<string, Raia>> = {
  "encantos-vil-invernal": "episodio",
  "capitulo-1-cancao-da-arvore-do-mundo": "capitulo",
  "celula-zero": "capitulo",
  "capitulo-2-fragmentos-do-apocalipse": "capitulo",
  "trono-do-dragao-negro": "capitulo",
  "jardim-do-tempo": "capitulo",
  "kro-plano-2027": "capitulo",
};

export function raiaDe(c: ConteudoDoRadar): Raia {
  return RAIA_DO_CONTEUDO[c.id] ?? RAIA_DA_CATEGORIA[c.categoria] ?? "sistema";
}

const MARGEM = 32;
/** Altura do nome da raia ou da coluna, antes do primeiro conteúdo. */
const TOPO_DA_FAIXA = 44;
const MES = 1000 * 60 * 60 * 24 * 30.44;

/** Espaço que o nó ocupa com o nome ao lado, estimado pelo tamanho do texto. */
const larguraDoNo = (c: ConteudoDoRadar): number => 28 + c.titulo_curto.length * 8;
const quandoNoLatam = (c: ConteudoDoRadar): string | null =>
  c.chegadas.find((d) => d.servidor === "LATAM")?.texto ?? null;

type Posicoes = ReadonlyMap<string, Ponto>;

/** Junta as posições com os nós e os traços entre eles. */
function montar(
  conteudos: readonly ConteudoDoRadar[],
  posicoes: Posicoes,
  resto: Omit<Disposicao, "nos" | "arestas">,
): Disposicao {
  const nos = conteudos.flatMap((conteudo) => {
    const p = posicoes.get(conteudo.id);
    return p
      ? [{ conteudo, x: p.x, y: p.y, largura: larguraDoNo(conteudo), quando: quandoNoLatam(conteudo) }]
      : [];
  });
  const larguras = new Map(nos.map((n) => [n.conteudo.id, n.largura]));
  const arestas = nos.flatMap(({ conteudo, x, y }) =>
    conteudo.antes.flatMap(({ id }) => {
      const de = posicoes.get(id);
      if (!de) return [];
      const nome = larguras.get(id) ?? 0;
      return [{ de: id, para: conteudo.id, caminho: tracar(de, nome, { x, y }) }];
    }),
  );
  return { ...resto, nos, arestas };
}

/** Uma raia por assunto, com a posição na horizontal pela estreia no kRO. */
function pelaEstreia(radar: Radar): Disposicao {
  const largura = 1240;
  const conferido = instanteDe(radar.resumo.gerado) ?? 0;
  const quando = (c: ConteudoDoRadar): number | null => instanteDe(dataDeEstreia(c));
  const datas = radar.conteudos.map(quando).filter((d) => d !== null);
  const inicio = Math.min(conferido, ...datas) - 3 * MES;
  const fim = Math.max(conferido, ...datas) + 3 * MES;
  const escala = (t: number): number => MARGEM + ((t - inicio) / (fim - inicio)) * (largura - MARGEM - 200);

  const posicoes = new Map<string, { x: number; y: number }>();
  const faixas: FaixaDoGrafo[] = [];
  let topo = MARGEM;
  for (const raia of RAIAS) {
    const daRaia = ordenarPorEstreia(radar.conteudos).filter((c) => raiaDe(c) === raia.id);
    if (daRaia.length === 0) continue;
    // Até onde cada linha já está ocupada: o próximo entra na primeira em que o nome não encosta.
    const ocupado: number[] = [];
    for (const c of daRaia) {
      const x = escala(quando(c) ?? inicio);
      const livre = ocupado.findIndex((ate) => ate + RAIO <= x);
      const linha = livre < 0 ? ocupado.length : livre;
      ocupado[linha] = x + larguraDoNo(c);
      posicoes.set(c.id, { x, y: topo + TOPO_DA_FAIXA + linha * LINHA });
    }
    const altura = TOPO_DA_FAIXA + ocupado.length * LINHA;
    faixas.push({ nome: raia.nome, detalhe: "", x: 0, y: topo, largura, altura });
    topo += altura;
  }

  const dia = formatarData(radar.resumo.gerado) ?? "";
  const hoje: MarcaDoGrafo = { x: escala(conferido), texto: `Conferido em ${dia}`, conferencia: true };
  const anos: MarcaDoGrafo[] = [];
  for (let ano = new Date(inicio).getUTCFullYear() + 1; Date.UTC(ano, 0, 1) < fim; ano++) {
    const x = escala(Date.UTC(ano, 0, 1));
    // Um ano que cairia em cima do texto da conferência fica de fora.
    if (x < hoje.x - 30 || x > hoje.x + 170) anos.push({ x, texto: String(ano), conferencia: false });
  }
  return montar(radar.conteudos, posicoes, {
    largura,
    altura: topo,
    faixas,
    marcas: [...anos, hoje],
    comecar: "direita",
  });
}

/** Uma coluna para o que já chegou, uma por trimestre do roadmap e uma para o que não tem previsão. */
function pelaChegada(radar: Radar): Disposicao {
  const coluna = 236;
  const topo = 80;
  const epocas = epocasDoLatam(radar, radar.conteudos);
  const maior = Math.max(1, ...epocas.map((e) => e.conteudos.length));
  const altura = topo + maior * LINHA + MARGEM / 2;
  const posicoes = new Map(
    epocas.flatMap((e, i) =>
      e.conteudos.map((c, j) => [c.id, { x: i * coluna + 32, y: topo + j * LINHA }] as const),
    ),
  );
  return montar(radar.conteudos, posicoes, {
    largura: epocas.length * coluna,
    altura,
    faixas: epocas.map((e, i) => ({
      nome: e.nome,
      detalhe: e.detalhe,
      x: i * coluna,
      y: 0,
      largura: coluna,
      altura,
    })),
    marcas: [],
    comecar: "esquerda",
  });
}

interface Corpo extends SimulationNodeDatum {
  readonly id: string;
}

/** Só as ligações: cada conteúdo perto do que vem antes e depois. A conta dá sempre o mesmo desenho. */
function pelasLigacoes(radar: Radar): Disposicao {
  const corpos: Corpo[] = radar.conteudos.map((c) => ({ id: c.id }));
  const ligacoes = radar.conteudos.flatMap((c) => c.antes.map((a) => ({ source: a.id, target: c.id })));
  forceSimulation(corpos)
    .force(
      "ligacoes",
      forceLink<Corpo, (typeof ligacoes)[number]>(ligacoes)
        .id((d) => d.id)
        .distance(120)
        .strength(0.6),
    )
    .force("repulsao", forceManyBody().strength(-520))
    .force("espaco", forceCollide(62))
    .force("x", forceX(0).strength(0.05))
    .force("y", forceY(0).strength(0.12))
    .stop()
    .tick(300);
  const soltos = separarNomes(
    radar.conteudos.map((c, i) => ({
      id: c.id,
      x: corpos[i]?.x ?? 0,
      y: corpos[i]?.y ?? 0,
      largura: larguraDoNo(c),
    })),
  );
  const esquerda = Math.min(...soltos.map((c) => c.x)) - MARGEM;
  const cima = Math.min(...soltos.map((c) => c.y)) - MARGEM;
  return montar(
    radar.conteudos,
    new Map(soltos.map((c) => [c.id, { x: Math.round(c.x - esquerda), y: Math.round(c.y - cima) }])),
    {
      largura: Math.max(...soltos.map((c) => c.x + c.largura)) - esquerda + MARGEM,
      altura: Math.max(...soltos.map((c) => c.y)) - cima + MARGEM * 2,
      faixas: [],
      marcas: [],
      comecar: "meio",
    },
  );
}

export function disporGrafo(radar: Radar, modo: ModoDoGrafo): Disposicao {
  if (modo === "latam") return pelaChegada(radar);
  return modo === "rede" ? pelasLigacoes(radar) : pelaEstreia(radar);
}

/** O conteúdo, tudo o que vem antes dele e tudo o que depende dele, até as pontas. */
export function cadeiaDe(conteudos: readonly ConteudoDoRadar[], id: string): ReadonlySet<string> {
  const porId = new Map(conteudos.map((c) => [c.id, c]));
  const seguir = (lado: "antes" | "depois"): Set<string> => {
    const vistos = new Set<string>();
    const fila = [id];
    for (let atual = fila.pop(); atual !== undefined; atual = fila.pop()) {
      if (vistos.has(atual)) continue;
      vistos.add(atual);
      fila.push(...(porId.get(atual)?.[lado] ?? []).map((l) => l.id));
    }
    return vistos;
  };
  return new Set([...seguir("antes"), ...seguir("depois")]);
}
