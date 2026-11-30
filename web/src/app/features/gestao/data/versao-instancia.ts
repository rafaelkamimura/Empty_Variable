// Editor de versão da instância (D44 a D46): encontros e funções editáveis, pendências por campo
// (diretrizes §6.4) e o corpo do envio. A versão nova é a tabela inteira, não um diff (D46).
import type { Instancia } from "../../../shared/dominio/instancias";
import { novaChave } from "../../../shared/utils/chave";
import type { Pendencia } from "../../../shared/utils/pendencias";

export interface EncontroEditavel {
  readonly chave: string;
  readonly nome: string;
  /** Multiplicador dos pontos (×), com até 2 casas. */
  readonly multiplicador: number | null;
}

export interface FuncaoEditavel {
  readonly chave: string;
  readonly classeId: string;
  readonly nome: string;
  readonly rank: number | null;
  readonly padrao: boolean;
}

export const novoEncontro = (nome = ""): EncontroEditavel => ({
  chave: novaChave(),
  nome,
  multiplicador: null,
});

export const novaFuncao = (classeId: string): FuncaoEditavel => ({
  chave: novaChave(),
  classeId,
  nome: "",
  rank: null,
  padrao: false,
});

/** Ids dos campos (`data-campo`): as linhas usam a chave, nunca a posição. */
export const campoEncontro = (chave: string, campo: "nome" | "multiplicador") => `encontro.${chave}.${campo}`;
export const campoFuncao = (chave: string, campo: "classe" | "nome" | "rank" | "padrao") =>
  `funcao.${chave}.${campo}`;

/** O editor parte da versão vigente; sem encontros, começa com um "Chefe". */
export function edicaoDaVigente(i: Instancia): { encontros: EncontroEditavel[]; funcoes: FuncaoEditavel[] } {
  const v = i.vigente;
  const encontros = (v?.encontros ?? []).map((e) => ({
    chave: novaChave(),
    nome: e.nome,
    multiplicador: e.multiplicadorCentesimos / 100,
  }));
  return {
    encontros: encontros.length > 0 ? encontros : [novoEncontro("Chefe")],
    funcoes: (v?.funcoes ?? []).map((f) => ({
      chave: novaChave(),
      classeId: f.classe.id,
      nome: f.nome,
      rank: f.rank,
      padrao: f.padrao,
    })),
  };
}

const multiplicadorValido = (m: number | null): boolean =>
  m !== null && m > 0 && Math.round(m * 100) === m * 100;

/** Pendências dos encontros: nome, nome repetido e multiplicador. */
export function pendenciasEncontros(encontros: readonly EncontroEditavel[]): Pendencia[] {
  const lista: Pendencia[] = [];
  const vistos = new Set<string>();
  for (const e of encontros) {
    const nome = e.nome.trim().toLowerCase();
    if (nome === "")
      lista.push({ campo: campoEncontro(e.chave, "nome"), mensagem: "Dê um nome ao encontro." });
    else if (vistos.has(nome))
      lista.push({ campo: campoEncontro(e.chave, "nome"), mensagem: "Já existe um encontro com este nome." });
    vistos.add(nome);
    if (!multiplicadorValido(e.multiplicador))
      lista.push({
        campo: campoEncontro(e.chave, "multiplicador"),
        mensagem: "Informe um multiplicador maior que zero, com até 2 casas.",
      });
  }
  return lista;
}

/** Pendências das funções: classe, nome, rank, nome repetido na classe e mais de uma padrão. */
export function pendenciasFuncoes(funcoes: readonly FuncaoEditavel[]): Pendencia[] {
  const lista: Pendencia[] = [];
  const nomes = new Set<string>();
  const padroes = new Set<string>();
  for (const f of funcoes) {
    if (f.classeId === "")
      lista.push({ campo: campoFuncao(f.chave, "classe"), mensagem: "Escolha a classe." });
    const chave = `${f.classeId}:${f.nome.trim().toLowerCase()}`;
    if (f.nome.trim() === "")
      lista.push({ campo: campoFuncao(f.chave, "nome"), mensagem: "Dê um nome à função." });
    else if (nomes.has(chave))
      lista.push({
        campo: campoFuncao(f.chave, "nome"),
        mensagem: "Esta classe já tem uma função com este nome.",
      });
    nomes.add(chave);
    if (f.rank === null || !Number.isInteger(f.rank) || f.rank < 1 || f.rank > 5)
      lista.push({ campo: campoFuncao(f.chave, "rank"), mensagem: "Informe um rank inteiro de 1 a 5." });
    if (f.padrao && padroes.has(f.classeId))
      lista.push({
        campo: campoFuncao(f.chave, "padrao"),
        mensagem: "Esta classe já tem uma função padrão.",
      });
    if (f.padrao) padroes.add(f.classeId);
  }
  return lista;
}

const centesimos = (m: number | null): number => Math.round((m ?? 0) * 100);

export const corpoEncontros = (encontros: readonly EncontroEditavel[]) =>
  encontros.map((e) => ({ nome: e.nome.trim(), multiplicadorCentesimos: centesimos(e.multiplicador) }));

/** Corpo de POST /api/instancias/:id/versoes. */
export function corpoVersao(encontros: readonly EncontroEditavel[], funcoes: readonly FuncaoEditavel[]) {
  return {
    encontros: corpoEncontros(encontros),
    funcoes: funcoes.map((f) => ({
      classeId: f.classeId,
      nome: f.nome.trim(),
      rank: f.rank,
      padrao: f.padrao,
    })),
  };
}
