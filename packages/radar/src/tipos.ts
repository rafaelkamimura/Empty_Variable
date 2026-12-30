// Formato dos arquivos que `grafo/exportar.mjs` grava no repositório do Radar.
// Campo novo lá não quebra nada aqui. Campo que some, muda de nome ou de tipo sobe `FORMATO`, e este
// pacote precisa aceitar o formato novo antes de o Radar enviá-lo.

/** Versão do formato que este site sabe ler. */
export const FORMATO = 1;

export interface Fonte {
  /** Texto do link. */
  t: string;
  u: string;
}
/** Guia e id da seção dentro dele. */
export type SecaoDeGuia = [guia: string, secao: string];

// ---------- manifesto.json ----------

export interface Contagens {
  conteudos: number;
  guias: number;
  mudancas: number;
  pesquisas: number;
  divergencias: number;
  sistemas: number;
}
export interface ArquivoDoManifesto {
  bytes: number;
  sha256: string;
}
export interface Manifesto {
  formato: number;
  /** Commit do Radar de onde saíram os dados; null numa exportação feita à mão. */
  commit: string | null;
  /** Dia em que o LATAM foi conferido, AAAA-MM-DD. */
  gerado: string;
  /** Dia em que os outros servidores foram conferidos, AAAA-MM-DD. */
  pesquisa_outros: string;
  contagens: Contagens;
  /** SHA-256 de `crafts/motor.mjs`, com quebras de linha LF. */
  motor: string;
  arquivos: Record<string, ArquivoDoManifesto>;
}

// ---------- indice.json ----------

export const SERVIDORES = ["kRO", "jRO", "twRO", "iRO", "thRO", "LATAM"] as const;
export type ServidorId = (typeof SERVIDORES)[number];
export const SITUACOES_LATAM = ["lancado", "parcial", "nao-lancado"] as const;
export type SituacaoLatam = (typeof SITUACOES_LATAM)[number];
export const TIPOS_DE_MUDANCA = [
  "lancamento",
  "roadmap",
  "sistema",
  "cliente",
  "correcao",
  "pagina",
] as const;
export type TipoDeMudanca = (typeof TIPOS_DE_MUDANCA)[number];

export interface Servidor {
  id: ServidorId;
  /** Nível máximo, "base/classe". */
  nivel: string;
  episodio: string;
}
export interface TabelaDoConteudo {
  titulo: string;
  colunas: string[];
  linhas: string[][];
  nota?: string;
}
export interface Conteudo {
  id: string;
  titulo: string;
  titulo_curto: string;
  /** Texto livre: a tela trata categoria que não conhece como "sistema". */
  categoria: string;
  status_latam: SituacaoLatam;
  /** Situação no LATAM por extenso. */
  situacao_latam: string;
  /** Trimestre do roadmap, como "2027-T1". */
  previsao_latam?: string;
  /** Anunciado sem trimestre definido. */
  anunciado?: string;
  /** Data que posiciona o conteúdo quando o kRO não tem uma só. */
  data_ref?: string;
  /** AAAA-MM-DD, AAAA-MM ou null quando não há data. */
  datas: Record<ServidorId, string | null>;
  resumo: string;
  requisitos: string;
  destaques: string[];
  divergencias: string[];
  /** "Falta confirmar". */
  pendencias: string[];
  nomes_latam?: string[];
  tabelas?: TabelaDoConteudo[];
  depende_de: string[];
  fontes: Fonte[];
}
export interface ItemDoRoadmap {
  texto: string;
  nos: string[];
  nota?: string;
}
export interface Trimestre {
  id: string;
  nome: string;
  periodo: string;
  itens: ItemDoRoadmap[];
}
export interface Roadmap {
  anunciado: string;
  fonte: Fonte;
  aviso: string;
  trimestres: Trimestre[];
  /** Conteúdos que o roadmap não cita. */
  fora: { id: string; nota: string }[];
}
export interface Mudanca {
  data: string;
  tipo: TipoDeMudanca;
  titulo: string;
  texto: string;
  nos: string[];
  fontes: Fonte[];
}
export interface Divergencia {
  grupo: string;
  texto: string;
  nos: string[];
}
export interface ResumoDoGuia {
  id: string;
  /** Conteúdo a que o guia pertence. */
  no: string;
  titulo: string;
  curto: string;
}
export interface ResumoDoSistema {
  id: string;
  nome: string;
  curto: string;
  /** "hoje", "fora" ou um trimestre do roadmap. */
  quando: string;
  no: string;
  guia: SecaoDeGuia;
  /** Preenchido quando a chegada não está confirmada; diz a condição. */
  talvez?: string;
}
export interface Indice {
  servidores: Servidor[];
  conteudos: Conteudo[];
  roadmap: Roadmap;
  mudancas: Mudanca[];
  divergencias: Divergencia[];
  guias: ResumoDoGuia[];
  sistemas: ResumoDoSistema[];
}

// ---------- pesquisas.json ----------

export const CONFIANCAS = ["oficial", "cruzada", "estimativa", "aberta"] as const;
export type Confianca = (typeof CONFIANCAS)[number];
export interface Pesquisa {
  id: string;
  data: string;
  pergunta: string;
  resposta: string;
  confianca: Confianca;
  /** Como foi verificado. */
  como: string;
  /** O que continua em aberto. */
  aberto: string[];
  nos: string[];
  fontes: Fonte[];
}

// ---------- guias/<id>.json ----------

export type Trecho =
  | string
  | { tipo: "negrito" | "italico" | "riscado" | "codigo"; filhos: Trecho[] }
  | { tipo: "quebra" }
  | { tipo: "link"; url: string; filhos: Trecho[] }
  | { tipo: "guia"; guia: string; filhos: Trecho[] };

export interface ListaDoGuia {
  tipo: "lista";
  ordenada: boolean;
  itens: { filhos: Trecho[]; lista?: ListaDoGuia }[];
}
export interface CelulaDoGuia {
  filhos: Trecho[];
  /** Só número: alinha à direita. */
  num?: boolean;
}
export type Bloco =
  | { tipo: "titulo"; nivel: number; id: string; filhos: Trecho[] }
  | { tipo: "paragrafo"; filhos: Trecho[]; fonte?: boolean }
  | { tipo: "pre"; texto: string }
  | { tipo: "citacao"; paragrafos: Trecho[][] }
  | { tipo: "tabela"; cabecalho: Trecho[][]; linhas: CelulaDoGuia[][] }
  | ListaDoGuia;

export interface Guia extends ResumoDoGuia {
  indice: { nivel: number; id: string; titulo: string }[];
  blocos: Bloco[];
}

// ---------- busca-guias.json ----------

export interface TrechoDeBusca {
  guia: string;
  /** Id da seção; vazio no que vem antes do primeiro título. */
  secao: string;
  titulo: string;
  texto: string;
}

// ---------- simulador.json ----------

/** Quantidade por id de item. */
export type Quantidades = Record<string, number>;
export interface Custo {
  c: Quantidades;
  z: number;
}
/** Id do item, o efeito dele e o nome do nível, quando não é "Nv N" (ex.: "Broken", "Seed 1"). */
export type Nivel = [item: number, efeito: string, rotulo?: string];
export interface Linha {
  id: string;
  nome: string;
  niveis: Nivel[];
  /** Grupo em que a linha aparece na lista, como a classe. */
  g?: string;
  /** Nome em inglês. */
  en?: string;
  /** Só se chega nela subindo a partir de outra linha. */
  soSubindo?: boolean;
}
/** Linha, nível e chance em %. */
export type ChanceDoSorteio = [linha: string, nivel: number, chance: number];
export interface Entrada extends Custo {
  r: string;
  tipo: "sorteio" | "escolha";
  tab?: ChanceDoSorteio[];
  /** Linhas que esta entrada aceita; sem o campo, todas. */
  so?: string[];
}
/** Chance de 0 a 1, nível de chegada e a linha, quando muda. */
export type ResultadoDaSubida = [chance: number, nivel: number, linha?: string];
export interface Subida extends Custo {
  de: number;
  r?: string;
  so?: string[];
  res: ResultadoDaSubida[];
}
export interface Slot {
  n: number;
  linhas: Linha[];
  entrar: Entrada[];
  subir: Subida[];
}
export interface Reset extends Custo {
  /** Chance de o reset funcionar, de 0 a 1. */
  p: number;
}
export interface Fabricacao extends Custo {
  r: string;
  peca?: number;
  onde?: string;
  /** Peça de origem. */
  de?: number;
  alternativa?: boolean;
  /** Sistema e peça em que esta se transforma, com o rótulo do botão. */
  vira?: [sistema: string, peca: number, rotulo: string];
}
export interface Refino extends Custo {
  r: string;
  de: number;
  ate: number;
}
export interface Variante {
  id: string;
  nome: string;
  pecas: [item: number, nome: string, detalhe: string][];
  fabricar: Fabricacao[];
  slots: Slot[];
  reset: Reset | null;
  refino?: Refino;
}
export interface Sistema extends ResumoDoSistema {
  resumo: string;
  avisos: string[];
  variantes: Variante[];
}
export interface Receita {
  /** Item produzido. */
  p: number;
  m: Quantidades;
  z: number;
  nota?: string;
  /** Receita que a conta só usa quando a pessoa pede; diz por quê. */
  manual?: string;
  /** De onde veio o dado, quando não é de servidor oficial. */
  servidor?: string;
}
export interface GrupoDeReceitas {
  grupo: string;
  onde: string;
  guia: SecaoDeGuia;
  itens: Receita[];
}
export interface Origem {
  /** Drop, Instância, Missão, Troca, Caixa ou Loja. */
  k: string;
  t: string;
  /** Chance por extenso. */
  p?: string;
  u?: string;
  m?: [id: number, nome: string, chance: string][];
  g?: SecaoDeGuia;
}
export interface EfeitoDaPeca {
  /** Descrição curta: nível, posição, defesa. */
  d: string;
  /** Condição e efeito. */
  l: [condicao: string, efeito: string][];
  g: SecaoDeGuia;
  n?: string;
}
export interface TabelaDeGrau {
  guia: SecaoDeGuia;
  /** Do sem grau ao A. */
  nomes: string[];
  /** Chave da chance e o rótulo do refino. */
  refinos: [chave: string, rotulo: string][];
  /** Por grau de partida: chance em % para cada chave de refino. */
  chance: Record<string, number>[];
  /** Por grau de partida: item da gema. */
  gema: number[];
  comum: { q: number; z: number }[];
  segura: { q: number; z: number }[];
  bencao: { id: number; por: number[]; max: number };
}
export interface Icones {
  colunas: number;
  /** Lado de cada ícone na folha, em px. */
  lado: number;
  /** Posição na folha por id de item. */
  ids: Record<string, number>;
}
export interface Simulador {
  sistemas: Sistema[];
  receitas: GrupoDeReceitas[];
  /** Nome por id de item. */
  materiais: Record<string, string>;
  origens: Record<string, Origem[]>;
  /** Aviso por id de item, quando ninguém achou a origem. */
  semOrigem: Record<string, string>;
  efeitos: Record<string, EfeitoDaPeca>;
  grau: TabelaDeGrau;
  icones: Icones;
}

/** Tudo o que a exportação tem, menos a folha de ícones. */
export interface Exportacao {
  manifesto: Manifesto;
  indice: Indice;
  pesquisas: Pesquisa[];
  guias: Record<string, Guia>;
  busca: TrechoDeBusca[];
  simulador: Simulador;
}

// ---------- respostas da API ----------

/** `GET /api/radar/manifesto`: de quando são os dados e quantos são. */
export type ResumoDoRadar = Pick<Manifesto, "commit" | "gerado" | "pesquisa_outros" | "contagens">;

export interface TrechoAchado extends Pick<TrechoDeBusca, "guia" | "secao" | "titulo"> {
  /** Pedaço do texto da seção em volta do primeiro termo achado. */
  trecho: string;
}
/** `GET /api/radar/busca?q=`. */
export interface ResultadoDaBusca {
  /** Quantas seções batem; `itens` traz só as primeiras. */
  total: number;
  itens: TrechoAchado[];
}
