// Páginas de evento (CMS simples): o gestor monta a página em blocos e os membros leem o que foi
// publicado. O formato espelha backend/src/eventos/conteudo-evento.ts.
import { novaChave } from "../../../shared/utils/chave";

export type TipoSecao = "passos" | "cartoes" | "placar" | "sequencia" | "lista" | "chave";
export type Tom = "" | "positivo" | "neutro" | "negativo";

export interface ItemSecao {
  readonly titulo: string;
  readonly texto: string;
  readonly lista: readonly string[];
  readonly destaque: string;
  readonly tom: Tom;
}

export interface SecaoEvento {
  readonly tipo: TipoSecao;
  readonly titulo: string;
  readonly atalho: string;
  readonly introducao: string;
  readonly itens: readonly ItemSecao[];
  readonly notas: readonly string[];
}

export interface DestaqueEvento {
  readonly valor: string;
  readonly rotulo: string;
}

export interface ConteudoEvento {
  readonly titulo: string;
  readonly chamada: string;
  readonly resumo: string;
  readonly rodape: string;
  readonly destaques: readonly DestaqueEvento[];
  readonly secoes: readonly SecaoEvento[];
}

export interface Evento extends ConteudoEvento {
  readonly id: string;
  readonly slug: string;
  readonly publicadoEm: string | null;
  readonly atualizadoEm: string;
}

export type ResumoEvento = Pick<
  Evento,
  "id" | "slug" | "titulo" | "chamada" | "resumo" | "destaques" | "publicadoEm" | "atualizadoEm"
>;

/** Corpo do envio: `publicado` muda a visibilidade; `versao` é o `atualizadoEm` carregado. */
export type EnvioEvento = ConteudoEvento & { readonly publicado?: boolean; readonly versao?: string };

// ---- Edição: listas e notas são caixas de texto com um item por linha, e toda linha tem chave ----

export interface ItemEditavel extends Omit<ItemSecao, "lista"> {
  readonly chave: string;
  readonly lista: string;
}
export interface SecaoEditavel extends Omit<SecaoEvento, "itens" | "notas"> {
  readonly chave: string;
  readonly itens: readonly ItemEditavel[];
  readonly notas: string;
}
export interface DestaqueEditavel extends DestaqueEvento {
  readonly chave: string;
}
export interface ConteudoEditavel extends Omit<ConteudoEvento, "destaques" | "secoes"> {
  readonly destaques: readonly DestaqueEditavel[];
  readonly secoes: readonly SecaoEditavel[];
}

export type CampoItem = "destaque" | "titulo" | "texto" | "lista";

export interface Bloco {
  readonly nome: string;
  readonly descricao: string;
  /** Nome de um item deste bloco, para as legendas e os botões do editor. */
  readonly item: string;
  /** Campos do item que o bloco usa, com o rótulo de cada um. */
  readonly campos: Readonly<Partial<Record<CampoItem, string>>>;
  readonly tom: boolean;
  /** Quantidade fixa de itens (a chave é desenhada com quatro times). */
  readonly fixo?: number;
}

export const BLOCOS: Readonly<Record<TipoSecao, Bloco>> = {
  passos: {
    nome: "Passo a passo",
    descricao: "Etapas numeradas, uma embaixo da outra.",
    item: "Passo",
    campos: { titulo: "Título do passo", texto: "Descrição" },
    tom: false,
  },
  cartoes: {
    nome: "Cartões",
    descricao: "Grade de cartões com título, texto e lista opcional.",
    item: "Cartão",
    campos: { titulo: "Título", texto: "Texto", lista: "Lista (um item por linha)" },
    tom: false,
  },
  placar: {
    nome: "Placar",
    descricao: "Resultados em destaque, como vitória, empate e derrota.",
    item: "Resultado",
    campos: {
      destaque: "Placar (ex.: 2 x 0)",
      titulo: "Resultado",
      texto: "Texto",
      lista: "Marcadores (um por linha, ex.: +3)",
    },
    tom: true,
  },
  sequencia: {
    nome: "Sequência",
    descricao: "Etapas curtas em linha, numeradas, como a ordem de pick/ban.",
    item: "Etapa",
    campos: { titulo: "Etapa" },
    tom: true,
  },
  lista: {
    nome: "Lista de regras",
    descricao: "Um cartão com uma regra por linha.",
    item: "Regra",
    campos: { texto: "Regra" },
    tom: false,
  },
  chave: {
    nome: "Chave do mata-mata",
    descricao: "Quatro times, duas semifinais e a final.",
    item: "Time",
    campos: { titulo: "Time", texto: "Composição" },
    tom: false,
    fixo: 4,
  },
};

export const TIPOS_SECAO = Object.keys(BLOCOS) as TipoSecao[];

export const TONS: readonly { readonly valor: Tom; readonly nome: string }[] = [
  { valor: "", nome: "Padrão" },
  { valor: "positivo", nome: "Verde (vitória, pick)" },
  { valor: "neutro", nome: "Âmbar (empate)" },
  { valor: "negativo", nome: "Vermelho (derrota, ban)" },
];

export const MAX_DESTAQUES = 6;
export const MAX_SECOES = 20;
export const MAX_ITENS = 24;

const linhas = (texto: string): string[] =>
  texto
    .split("\n")
    .map((linha) => linha.trim())
    .filter((linha) => linha !== "");

export const itemNovo = (): ItemEditavel => ({
  chave: novaChave(),
  titulo: "",
  texto: "",
  lista: "",
  destaque: "",
  tom: "",
});

export const destaqueNovo = (): DestaqueEditavel => ({ chave: novaChave(), valor: "", rotulo: "" });

export function secaoNova(tipo: TipoSecao): SecaoEditavel {
  return {
    chave: novaChave(),
    tipo,
    titulo: "",
    atalho: "",
    introducao: "",
    itens: Array.from({ length: BLOCOS[tipo].fixo ?? 1 }, itemNovo),
    notas: "",
  };
}

export const conteudoNovo = (): ConteudoEditavel => ({
  titulo: "",
  chamada: "Clã Empty Variable · Ragnarok Online",
  resumo: "",
  rodape: "",
  destaques: [],
  secoes: [],
});

export function paraEdicao(conteudo: ConteudoEvento): ConteudoEditavel {
  return {
    titulo: conteudo.titulo,
    chamada: conteudo.chamada,
    resumo: conteudo.resumo,
    rodape: conteudo.rodape,
    destaques: conteudo.destaques.map((destaque) => ({ ...destaque, chave: novaChave() })),
    secoes: conteudo.secoes.map((secao) => ({
      ...secao,
      chave: novaChave(),
      itens: secao.itens.map((item) => ({ ...item, chave: novaChave(), lista: item.lista.join("\n") })),
      notas: secao.notas.join("\n"),
    })),
  };
}

export function paraConteudo(edicao: ConteudoEditavel): ConteudoEvento {
  return {
    titulo: edicao.titulo.trim(),
    chamada: edicao.chamada.trim(),
    resumo: edicao.resumo.trim(),
    rodape: edicao.rodape.trim(),
    destaques: edicao.destaques.map((d) => ({ valor: d.valor.trim(), rotulo: d.rotulo.trim() })),
    secoes: edicao.secoes.map((secao) => ({
      tipo: secao.tipo,
      titulo: secao.titulo.trim(),
      atalho: secao.atalho.trim(),
      introducao: secao.introducao.trim(),
      itens: secao.itens.map((item) => ({
        titulo: item.titulo.trim(),
        texto: item.texto.trim(),
        lista: linhas(item.lista),
        destaque: item.destaque.trim(),
        tom: item.tom,
      })),
      notas: linhas(secao.notas),
    })),
  };
}

/** Cópia da lista com o item trocado de lugar com o vizinho (-1 sobe, +1 desce). Fora dos limites, a mesma lista. */
export function movido<T>(lista: readonly T[], indice: number, direcao: -1 | 1): readonly T[] {
  const destino = indice + direcao;
  const [a, b] = [lista[indice], lista[destino]];
  if (a === undefined || b === undefined) return lista;
  return lista.map((item, i) => (i === indice ? b : i === destino ? a : item));
}

/** Cópia da lista com `parte` aplicada ao item da posição. */
export function alterado<T>(lista: readonly T[], indice: number, parte: Partial<T>): readonly T[] {
  return lista.map((item, i) => (i === indice ? { ...item, ...parte } : item));
}

/** Seções com atalho preenchido: são as que entram no menu da página. */
export function atalhosDe(conteudo: ConteudoEvento): { indice: number; nome: string }[] {
  return conteudo.secoes.flatMap((secao, indice) => (secao.atalho ? [{ indice, nome: secao.atalho }] : []));
}

/** O que falta para salvar, no formato do `erro` de cada campo. */
export function pendenciasDoCabecalho(edicao: ConteudoEditavel): { titulo?: string } {
  return edicao.titulo.trim().length < 3 ? { titulo: "Dê um título com pelo menos 3 letras." } : {};
}
