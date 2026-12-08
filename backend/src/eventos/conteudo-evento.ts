import { BadRequestException } from "@nestjs/common";
import { objeto } from "../comum/validacao.js";

/**
 * Formato do conteúdo de uma página de evento. A página é montada com blocos fixos (os mesmos da
 * landing do campeonato de PvP), e todo item usa os mesmos campos: cada bloco lê só os que precisa.
 */
export const TIPOS_SECAO = ["passos", "cartoes", "placar", "sequencia", "lista", "chave"] as const;
export type TipoSecao = (typeof TIPOS_SECAO)[number];

export const TONS = ["", "positivo", "neutro", "negativo"] as const;
export type Tom = (typeof TONS)[number];

export interface ItemSecao {
  titulo: string;
  texto: string;
  lista: string[];
  destaque: string;
  tom: Tom;
}

export interface SecaoEvento {
  tipo: TipoSecao;
  titulo: string;
  atalho: string;
  introducao: string;
  itens: ItemSecao[];
  notas: string[];
}

export interface DestaqueEvento {
  valor: string;
  rotulo: string;
}

export interface ConteudoEvento {
  titulo: string;
  chamada: string;
  resumo: string;
  rodape: string;
  destaques: DestaqueEvento[];
  secoes: SecaoEvento[];
}

/** Campos que cada tipo de bloco exige em todo item. */
const OBRIGATORIOS: Record<TipoSecao, (keyof Pick<ItemSecao, "titulo" | "texto" | "destaque">)[]> = {
  passos: ["titulo"],
  cartoes: ["titulo"],
  placar: ["destaque", "titulo"],
  sequencia: ["titulo"],
  lista: ["texto"],
  chave: ["titulo"],
};

const ROTULOS = { titulo: "título", texto: "texto", destaque: "destaque" } as const;

/** A chave do mata-mata é desenhada com quatro times e duas semifinais. */
export const TIMES_DA_CHAVE = 4;

function campo(valor: unknown, nome: string, max: number, obrigatorio = false): string {
  if (valor === undefined || valor === null) valor = "";
  if (typeof valor !== "string") throw new BadRequestException(`${nome} deve ser um texto.`);
  const limpo = valor.normalize("NFC").trim().replace(/\s+/g, " ");
  if (obrigatorio && limpo === "") throw new BadRequestException(`${nome} é obrigatório.`);
  if (limpo.length > max) throw new BadRequestException(`${nome} deve ter no máximo ${max} caracteres.`);
  return limpo;
}

function lista(valor: unknown, nome: string, maxItens: number): unknown[] {
  if (valor === undefined || valor === null) return [];
  if (!Array.isArray(valor)) throw new BadRequestException(`${nome} deve ser uma lista.`);
  if (valor.length > maxItens) throw new BadRequestException(`${nome}: no máximo ${maxItens} itens.`);
  return valor;
}

function linhas(valor: unknown, nome: string, maxItens: number, maxTexto: number): string[] {
  return lista(valor, nome, maxItens)
    .map((linha) => campo(linha, nome, maxTexto))
    .filter((linha) => linha !== "");
}

function lerItem(valor: unknown, tipo: TipoSecao, onde: string): ItemSecao {
  const b = objeto(valor);
  const tom = b["tom"] ?? "";
  if (!TONS.includes(tom as Tom)) throw new BadRequestException(`${onde}: tom inválido.`);
  const item: ItemSecao = {
    titulo: campo(b["titulo"], `${onde}: título`, 80),
    texto: campo(b["texto"], `${onde}: texto`, 600),
    lista: linhas(b["lista"], `${onde}: lista`, 12, 120),
    destaque: campo(b["destaque"], `${onde}: destaque`, 16),
    tom: tom as Tom,
  };
  for (const chave of OBRIGATORIOS[tipo]) {
    if (item[chave] === "") throw new BadRequestException(`${onde}: ${ROTULOS[chave]} é obrigatório.`);
  }
  return item;
}

function lerSecao(valor: unknown, posicao: number): SecaoEvento {
  const b = objeto(valor);
  const onde = `Seção ${posicao}`;
  const tipo = b["tipo"];
  if (!TIPOS_SECAO.includes(tipo as TipoSecao)) throw new BadRequestException(`${onde}: tipo inválido.`);
  const itens = lista(b["itens"], `${onde}: itens`, 24).map((item, i) =>
    lerItem(item, tipo as TipoSecao, `${onde}, item ${i + 1}`),
  );
  if (itens.length === 0) throw new BadRequestException(`${onde}: adicione pelo menos um item.`);
  if (tipo === "chave" && itens.length !== TIMES_DA_CHAVE) {
    throw new BadRequestException(`${onde}: a chave precisa de exatamente ${TIMES_DA_CHAVE} times.`);
  }
  return {
    tipo: tipo as TipoSecao,
    titulo: campo(b["titulo"], `${onde}: título`, 80, true),
    atalho: campo(b["atalho"], `${onde}: atalho`, 24),
    introducao: campo(b["introducao"], `${onde}: introdução`, 400),
    itens,
    notas: linhas(b["notas"], `${onde}: notas`, 6, 400),
  };
}

/** Valida e normaliza o conteúdo enviado pelo editor. Erros viram 400 com a posição do problema. */
export function lerConteudo(corpo: unknown): ConteudoEvento {
  const b = objeto(corpo);
  const titulo = campo(b["titulo"], "Título", 80, true);
  if (titulo.length < 3) throw new BadRequestException("Título deve ter pelo menos 3 caracteres.");
  return {
    titulo,
    chamada: campo(b["chamada"], "Chamada", 80),
    resumo: campo(b["resumo"], "Resumo", 300),
    rodape: campo(b["rodape"], "Rodapé", 160),
    destaques: lista(b["destaques"], "Destaques", 6).map((valor, i) => {
      const d = objeto(valor);
      return {
        valor: campo(d["valor"], `Destaque ${i + 1}: valor`, 12, true),
        rotulo: campo(d["rotulo"], `Destaque ${i + 1}: rótulo`, 40, true),
      };
    }),
    secoes: lista(b["secoes"], "Seções", 20).map((secao, i) => lerSecao(secao, i + 1)),
  };
}

/** Endereço da página a partir do título: minúsculas, sem acentos, separado por hífen. */
export function slugDoTitulo(titulo: string): string {
  const slug = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "evento";
}
