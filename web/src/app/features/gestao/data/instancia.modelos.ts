// Gestão → Instâncias (D43 a D46): cadastro da instância, referência da browiki e o que o detalhe mostra.
import { CONFIG_V1, pesoDoRank } from "@betel/scoring";
import type {
  DificuldadeInstancia,
  Instancia,
  ModoInstancia,
  ReferenciaInstancia,
  RetornoInstancia,
} from "../../../shared/dominio/instancias";
import { situacaoInstancia } from "../../../shared/dominio/instancias";
import type { Pendencia } from "../../../shared/utils/pendencias";
import { corpoEncontros, type EncontroEditavel, pendenciasEncontros } from "./versao-instancia";

export interface NovaInstancia {
  readonly nome: string;
  readonly nivelMinimo: number | null;
  readonly retorno: RetornoInstancia | null;
  readonly modo: ModoInstancia | null;
  readonly dificuldade: DificuldadeInstancia | null;
  readonly requisito: string;
  readonly premiacao: string;
}

export const instanciaVazia = (): NovaInstancia => ({
  nome: "",
  nivelMinimo: null,
  retorno: null,
  modo: null,
  dificuldade: null,
  requisito: "",
  premiacao: "",
});

/** Pré-preenche o cadastro com a linha da browiki (D43). O multiplicador nunca vem dela (D44). */
export function deReferencia(r: ReferenciaInstancia): NovaInstancia {
  return {
    nome: r.nome,
    nivelMinimo: r.nivelMinimo,
    retorno: r.retorno,
    modo: r.modo,
    dificuldade: r.dificuldade,
    requisito: r.requisito ?? "",
    premiacao: r.premiacao ?? "",
  };
}

/** A lista da browiki sem as que já foram configuradas (as do catálogo, ainda sem versão, seguem: D56). */
export function referenciasLivres(
  instancias: readonly Instancia[],
  referencia: readonly ReferenciaInstancia[],
): ReferenciaInstancia[] {
  const ja = new Set(instancias.filter((i) => i.vigente !== null).map((i) => i.nome.toLowerCase()));
  return referencia.filter((r) => !ja.has(r.nome.toLowerCase()));
}

export const campoInstancia = { nome: "instancia.nome", nivel: "instancia.nivelMinimo" } as const;

export function pendenciasNovaInstancia(
  n: NovaInstancia,
  encontros: readonly EncontroEditavel[],
): Pendencia[] {
  const lista: Pendencia[] = [];
  if (n.nome.trim().length < 2)
    lista.push({
      campo: campoInstancia.nome,
      mensagem: "Informe o nome da instância, com ao menos 2 letras.",
    });
  if (
    n.nivelMinimo !== null &&
    (!Number.isInteger(n.nivelMinimo) || n.nivelMinimo < 1 || n.nivelMinimo > 300)
  )
    lista.push({ campo: campoInstancia.nivel, mensagem: "O nível mínimo é um número inteiro de 1 a 300." });
  return [...lista, ...pendenciasEncontros(encontros)];
}

const textoOuNulo = (t: string): string | null => (t.trim() === "" ? null : t.trim());

/** Corpo de POST /api/instancias. A instância nasce inativa e sem funções. */
export function corpoNovaInstancia(n: NovaInstancia, encontros: readonly EncontroEditavel[]) {
  return {
    nome: n.nome.trim(),
    nivelMinimo: n.nivelMinimo,
    retorno: n.retorno,
    modo: n.modo,
    dificuldade: n.dificuldade,
    requisito: textoOuNulo(n.requisito),
    premiacao: textoOuNulo(n.premiacao),
    encontros: corpoEncontros(encontros),
  };
}

/** Pontos de uma participação completa e concluída com B e α da v1 (para a prévia do editor). */
export function pontosPrevia(rank: number | null, multiplicador: number | null): number | null {
  if (rank === null || multiplicador === null || !(multiplicador > 0) || rank < 1 || rank > 5) return null;
  return Math.round((CONFIG_V1.base * pesoDoRank(rank, CONFIG_V1.alphaCentesimos) * multiplicador) / 100);
}

/** Classes que não têm função padrão nesta instância (a função é escolhida na run, D16). */
export function classesSemPadrao(i: Instancia): string[] {
  const porClasse = new Map<string, { nome: string; padrao: boolean }>();
  for (const f of i.vigente?.funcoes ?? []) {
    const atual = porClasse.get(f.classe.id);
    porClasse.set(f.classe.id, {
      nome: f.classe.apelidoGrupo ?? f.classe.nomeOficial,
      padrao: (atual?.padrao ?? false) || f.padrao,
    });
  }
  return [...porClasse.values()].filter((c) => !c.padrao).map((c) => c.nome);
}

/** Tom do selo da situação (ui-badge). */
export function tomDaSituacao(i: Instancia): "sucesso" | "alerta" | "neutro" {
  const tipo = situacaoInstancia(i).tipo;
  return tipo === "ativa" ? "sucesso" : tipo === "sem-funcoes" ? "alerta" : "neutro";
}
