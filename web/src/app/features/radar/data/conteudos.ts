// O índice do Radar pronto para as telas: situação, datas por extenso e os vínculos entre conteúdos.
// Funções puras, sem Angular. O que o Radar afirma (textos, datas, fontes) passa como veio.
import {
  type Confianca,
  type Conteudo,
  type Fonte,
  type Indice,
  type Mudanca,
  type Pesquisa,
  type ResumoDoGuia,
  type ResumoDoSistema,
  type ResumoDoRadar,
  type Servidor,
  type ServidorId,
  type TipoDeMudanca,
  SERVIDORES,
} from "@betel/radar";
import { normalizarBusca } from "../../../shared/utils/filtro-lista";
import { formatarData, instanteDe, mesesEntre } from "./formato";

/** Onde o conteúdo está, do ponto de vista de quem joga no LATAM. */
export const SITUACOES = ["latam", "parcial", "roadmap", "varios", "poucos", "kro", "anunciado"] as const;
export type Situacao = (typeof SITUACOES)[number];

export const ROTULO_SITUACAO: Readonly<Record<Situacao, string>> = {
  latam: "Já no LATAM",
  parcial: "Parcial no LATAM",
  roadmap: "No roadmap do LATAM",
  varios: "Em 3 ou mais além do kRO",
  poucos: "Em 1 ou 2 além do kRO",
  kro: "Só no kRO",
  anunciado: "Anunciado no kRO",
};

/** O mínimo para citar um conteúdo e levar até a ficha dele. */
export interface LinkDeConteudo {
  readonly id: string;
  readonly titulo: string;
  readonly curto: string;
}

/** A chegada de um conteúdo a um servidor. */
export interface Chegada {
  readonly servidor: ServidorId;
  /** Data por extenso, trimestre do roadmap ou "em parte". Null quando não há nada. */
  readonly texto: string | null;
  /** O LATAM recebeu só uma parte nessa data. */
  readonly parte: boolean;
  /** Ainda não chegou: o texto é uma previsão. */
  readonly prevista: boolean;
  /** Meses depois da estreia no kRO; negativo quando chegou antes da data de referência. */
  readonly meses: number | null;
  /** Tamanho da barra, de 0 a 100: a espera desde a estreia no kRO até a data da conferência. */
  readonly espera: number;
}

export interface ConteudoDoRadar extends Conteudo {
  readonly situacao: Situacao;
  /** "Desde 29/10/2026", "Previsto para o 1º tri/2027", "Sem previsão". */
  readonly fraseLatam: string;
  readonly chegadas: readonly Chegada[];
  /** Conteúdos que vêm antes deste. */
  readonly antes: readonly LinkDeConteudo[];
  /** Conteúdos que dependem deste. */
  readonly depois: readonly LinkDeConteudo[];
  readonly mudancas: readonly MudancaDoRadar[];
  /** O guia principal, quando existe, vem primeiro. */
  readonly guias: readonly ResumoDoGuia[];
  /** Sistemas de encantamento deste conteúdo, que dá para simular. */
  readonly sistemas: readonly ResumoDoSistema[];
  /** Todo o texto da ficha, já normalizado, para a busca. */
  readonly busca: string;
}

export interface MudancaDoRadar extends Mudanca {
  /** Data por extenso. */
  readonly quando: string;
  readonly conteudos: readonly LinkDeConteudo[];
  /** Todo o texto, já normalizado, para a busca. */
  readonly busca: string;
}

export interface PesquisaDoRadar extends Pesquisa {
  /** Data por extenso. */
  readonly quando: string;
  readonly conteudos: readonly LinkDeConteudo[];
  /** Todo o texto, já normalizado, para a busca. */
  readonly busca: string;
}

export const ROTULO_MUDANCA: Readonly<Record<TipoDeMudanca, string>> = {
  lancamento: "Lançamento",
  roadmap: "Roadmap",
  sistema: "Sistema",
  cliente: "Cliente",
  correcao: "Correção",
  pagina: "Radar",
};

export const ROTULO_CONFIANCA: Readonly<Record<Confianca, string>> = {
  oficial: "Fonte oficial",
  cruzada: "Fontes cruzadas",
  estimativa: "Estimativa",
  aberta: "Em aberto",
};

export interface ItemDoTrimestre {
  readonly texto: string;
  readonly nota?: string;
  readonly conteudos: readonly LinkDeConteudo[];
}
export interface TrimestreDoRadar {
  readonly id: string;
  readonly nome: string;
  readonly periodo: string;
  readonly itens: readonly ItemDoTrimestre[];
}
export interface RoadmapDoRadar {
  readonly anunciado: string;
  readonly fonte: Fonte;
  readonly aviso: string;
  readonly trimestres: readonly TrimestreDoRadar[];
  /** Conteúdos que o roadmap não cita, com o motivo ou a leitura do Radar. */
  readonly fora: readonly { readonly conteudo: ConteudoDoRadar; readonly nota: string }[];
}
export interface DivergenciaDoRadar {
  readonly grupo: string;
  readonly texto: string;
  readonly conteudos: readonly LinkDeConteudo[];
}

/** Tudo o que as telas do Radar leem do índice. */
export interface Radar {
  readonly resumo: ResumoDoRadar;
  readonly servidores: readonly Servidor[];
  readonly conteudos: readonly ConteudoDoRadar[];
  readonly roadmap: RoadmapDoRadar;
  /** Da mais nova para a mais antiga. */
  readonly mudancas: readonly MudancaDoRadar[];
  readonly guias: readonly ResumoDoGuia[];
  readonly divergencias: readonly DivergenciaDoRadar[];
}

/** Servidores que recebem o conteúdo depois do kRO, fora o LATAM. */
const OUTROS = SERVIDORES.filter((s) => s !== "kRO" && s !== "LATAM");

export function situacaoDe(c: Conteudo): Situacao {
  if (c.status_latam === "lancado") return "latam";
  if (c.status_latam === "parcial") return "parcial";
  if (c.previsao_latam) return "roadmap";
  if (c.anunciado) return "anunciado";
  const outros = OUTROS.filter((s) => formatarData(c.datas[s]) !== null).length;
  if (outros >= 3) return "varios";
  return outros >= 1 ? "poucos" : "kro";
}

/** Data que posiciona o conteúdo no tempo: a estreia no kRO ou, sem ela, a data de referência. */
export function dataDeEstreia(c: Conteudo): string | null {
  return formatarData(c.datas.kRO) !== null ? c.datas.kRO : (c.data_ref ?? null);
}

function fraseLatam(c: Conteudo, trimestre: string | undefined): string {
  if (trimestre) return `Previsto para o ${trimestre}`;
  const data = formatarData(c.datas.LATAM);
  if (c.status_latam === "parcial") return data ? `Em parte, desde ${data}` : "Em parte";
  if (c.status_latam === "lancado") return data ? `Desde ${data}` : "Já chegou";
  return "Sem previsão";
}

function chegadasDe(c: Conteudo, trimestre: string | undefined, conferido: string): Chegada[] {
  const total = mesesEntre(c.datas.kRO, conferido) ?? 0;
  return SERVIDORES.map((servidor) => {
    const data = formatarData(c.datas[servidor]);
    const meses = servidor === "kRO" ? null : mesesEntre(c.datas.kRO, c.datas[servidor]);
    const espera = meses === null || total <= 0 ? 0 : Math.min(100, Math.max(4, (meses / total) * 100));
    const base = { servidor, meses, espera, parte: false, prevista: false };
    if (servidor === "kRO") return { ...base, texto: data ?? c.anunciado ?? null };
    if (servidor !== "LATAM") return { ...base, texto: data };
    const parcial = c.status_latam === "parcial";
    if (data !== null) return { ...base, texto: data, parte: parcial };
    if (trimestre) return { ...base, texto: trimestre, prevista: true };
    return { ...base, texto: parcial ? "em parte" : null };
  });
}

/** "29 meses depois do kRO". Vazio quando não há com o que comparar. */
export function textoDaEspera(meses: number | null): string {
  if (meses === null) return "";
  if (meses < 0) return "antes da data de referência do kRO";
  if (meses === 0) return "no mesmo mês do kRO";
  return meses === 1 ? "1 mês depois do kRO" : `${meses} meses depois do kRO`;
}

/** Junta o índice e o resumo no formato das telas. Vínculo com um conteúdo que não existe fica de fora. */
export function montarRadar(indice: Indice, resumo: ResumoDoRadar): Radar {
  const trimestres = new Map(indice.roadmap.trimestres.map((t) => [t.id, t.nome]));
  const links = new Map<string, LinkDeConteudo>(
    indice.conteudos.map((c) => [c.id, { id: c.id, titulo: c.titulo, curto: c.titulo_curto }]),
  );
  const linksDe = (ids: readonly string[]): LinkDeConteudo[] =>
    ids.map((id) => links.get(id)).filter((l) => l !== undefined);

  const mudancas = indice.mudancas.map((m): MudancaDoRadar => {
    const citados = linksDe(m.nos);
    return {
      ...m,
      quando: formatarData(m.data) ?? m.data,
      conteudos: citados,
      busca: textoDeBusca([m.titulo, m.texto, ROTULO_MUDANCA[m.tipo]], citados, m.fontes),
    };
  });

  const conteudos = indice.conteudos.map((c): ConteudoDoRadar => {
    const trimestre = c.previsao_latam ? (trimestres.get(c.previsao_latam) ?? c.previsao_latam) : undefined;
    return {
      ...c,
      situacao: situacaoDe(c),
      fraseLatam: fraseLatam(c, trimestre),
      chegadas: chegadasDe(c, trimestre, resumo.gerado),
      antes: linksDe(c.depende_de),
      depois: linksDe(indice.conteudos.filter((o) => o.depende_de.includes(c.id)).map((o) => o.id)),
      mudancas: mudancas.filter((m) => m.nos.includes(c.id)),
      busca: textoDoConteudo(c),
      sistemas: indice.sistemas.filter((s) => s.no === c.id),
      guias: indice.guias
        .filter((g) => g.no === c.id)
        .sort((a, b) => Number(b.id === c.id) - Number(a.id === c.id)),
    };
  });
  const porId = new Map(conteudos.map((c) => [c.id, c]));

  return {
    resumo,
    servidores: indice.servidores,
    conteudos,
    roadmap: {
      anunciado: indice.roadmap.anunciado,
      fonte: indice.roadmap.fonte,
      aviso: indice.roadmap.aviso,
      trimestres: indice.roadmap.trimestres.map((t) => ({
        id: t.id,
        nome: t.nome,
        periodo: t.periodo,
        itens: t.itens.map((i) => ({ texto: i.texto, nota: i.nota, conteudos: linksDe(i.nos) })),
      })),
      fora: indice.roadmap.fora.flatMap(({ id, nota }) => {
        const conteudo = porId.get(id);
        return conteudo ? [{ conteudo, nota }] : [];
      }),
    },
    mudancas,
    guias: indice.guias,
    divergencias: indice.divergencias.map((d) => ({
      grupo: d.grupo,
      texto: d.texto,
      conteudos: linksDe(d.nos),
    })),
  };
}

function textoDoConteudo(c: Conteudo): string {
  const tabelas = (c.tabelas ?? []).flatMap((t) => [
    t.titulo,
    ...t.colunas,
    ...t.linhas.flat(),
    t.nota ?? "",
  ]);
  return textoDeBusca(
    [
      ...[c.titulo, c.titulo_curto, c.resumo, c.requisitos, c.situacao_latam],
      ...[...c.destaques, ...c.divergencias, ...c.pendencias, ...(c.nomes_latam ?? []), ...tabelas],
    ],
    [],
    c.fontes,
  );
}

function textoDeBusca(
  textos: readonly string[],
  conteudos: readonly LinkDeConteudo[],
  fontes: readonly Fonte[],
): string {
  return normalizarBusca([...textos, ...conteudos.map((c) => c.titulo), ...fontes.map((f) => f.t)].join(" "));
}

/** As pesquisas com a data por extenso, os conteúdos citados e o texto da busca. */
export function montarPesquisas(pesquisas: readonly Pesquisa[], radar: Radar): PesquisaDoRadar[] {
  const porId = new Map(radar.conteudos.map((c) => [c.id, c]));
  return pesquisas.map((p) => {
    const conteudos = p.nos.flatMap((id) => {
      const c = porId.get(id);
      return c ? [{ id, titulo: c.titulo, curto: c.titulo_curto }] : [];
    });
    return {
      ...p,
      quando: formatarData(p.data) ?? p.data,
      conteudos,
      busca: textoDeBusca(
        [p.id, p.pergunta, p.resposta, p.como, ...p.aberto, ROTULO_CONFIANCA[p.confianca]],
        conteudos,
        p.fontes,
      ),
    };
  });
}

/** Os conteúdos pela estreia no kRO, da mais antiga para a mais nova; sem data, primeiro. */
export function ordenarPorEstreia(conteudos: readonly ConteudoDoRadar[]): ConteudoDoRadar[] {
  const quando = (c: ConteudoDoRadar): number => instanteDe(dataDeEstreia(c)) ?? 0;
  return [...conteudos].sort((a, b) => quando(a) - quando(b));
}

/** "Conferido em 23/12/2026." ou, com datas diferentes, uma para o LATAM e outra para os demais. */
export function fraseDaConferencia(r: ResumoDoRadar): string {
  const latam = formatarData(r.gerado) ?? r.gerado;
  if (r.gerado === r.pesquisa_outros) return `Conferido em ${latam}.`;
  return `LATAM conferido em ${latam}; os outros servidores, em ${formatarData(r.pesquisa_outros) ?? r.pesquisa_outros}.`;
}

/** Colunas em que toda célula é número (ou travessão), para alinhar à direita. */
export function colunasNumericas(linhas: readonly (readonly string[])[], total: number): boolean[] {
  const numero = (t: string): boolean => /^[\d—+−-]/.test(t) && t.length < 12;
  return Array.from(
    { length: total },
    (_, i) =>
      linhas.length > 0 && linhas.every((l) => numero(l[i] ?? "")) && linhas.some((l) => l[i] !== "—"),
  );
}

const CATEGORIAS: Readonly<Record<string, string>> = {
  sistema: "Sistema",
  biosfera: "Biosfera",
  episodio: "Episódio",
  dungeon: "Calabouço",
  classe: "Classe",
  equipamento: "Equipamento",
  qol: "Qualidade de vida",
  pvp: "PvP",
  instancia: "Instância",
  nivel: "Nível",
  balanceamento: "Balanceamento",
};

/** Categoria por extenso. A que o site não conhece vale como "Sistema" (contrato do Radar). */
export function rotuloDaCategoria(categoria: string): string {
  return CATEGORIAS[categoria] ?? "Sistema";
}

/** Junta as divergências do mesmo assunto, na ordem em que o assunto aparece pela primeira vez. */
export function porGrupo(
  divergencias: readonly DivergenciaDoRadar[],
): { grupo: string; itens: DivergenciaDoRadar[] }[] {
  const grupos = new Map<string, DivergenciaDoRadar[]>();
  for (const d of divergencias) grupos.set(d.grupo, [...(grupos.get(d.grupo) ?? []), d]);
  return [...grupos].map(([grupo, itens]) => ({ grupo, itens }));
}
