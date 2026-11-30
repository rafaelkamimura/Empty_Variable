// Cadastro de receitas da Nebula (gestão, T-42, D32, D35): regras puras do selo, do editor de
// componentes, do preço e do limite, com a pendência no campo (diretrizes §6.4).
import { novaChave } from "../../../shared/utils/chave";
import type { Pendencia } from "../../../shared/utils/pendencias";
import type { Receita } from "./nebula.modelos";

/** Situação para o selo do cartão. */
export function situacaoReceita(r: Receita): { texto: string; tipo: "ativa" | "validar" | "sem-preco" } {
  if (r.ativa) return { texto: "Ativa", tipo: "ativa" };
  if (r.precoVigente === null && r.solicitavel) return { texto: "A validar · sem preço", tipo: "sem-preco" };
  return { texto: "A validar", tipo: "validar" };
}

/** Tom do ui-badge da situação. */
export const tomDaReceita = (r: Receita): "sucesso" | "alerta" => (r.ativa ? "sucesso" : "alerta");

/** Quanto do item o grupo tem no estoque (vem das faltas calculadas pela API). */
export function noEstoque(r: Receita, itemId: string): number {
  const faltas = [...r.disponibilidade.faltasComPeca, ...r.disponibilidade.faltasTrazendo];
  return faltas.find((f) => f.itemId === itemId)?.tenho ?? 0;
}

export function textoLimite(r: Pick<Receita, "limitePorMembro" | "limitePeriodoDias">): string {
  return r.limitePorMembro === null
    ? "sem limite"
    : `${r.limitePorMembro} a cada ${r.limitePeriodoDias} dias`;
}

const inteiroPositivo = (n: number | null): boolean => n !== null && Number.isInteger(n) && n >= 1;

// ---- Componentes ----

export interface ComponenteEditavel {
  readonly chave: string;
  readonly itemId: string;
  readonly quantidade: number | null;
  readonly pecaBase: boolean;
}

export const novoComponente = (): ComponenteEditavel => ({
  chave: novaChave(),
  itemId: "",
  quantidade: 1,
  pecaBase: false,
});

export const componentesDaReceita = (r: Receita): ComponenteEditavel[] =>
  r.componentes.map((c) => ({
    chave: novaChave(),
    itemId: c.item.id,
    quantidade: c.quantidade,
    pecaBase: c.pecaBase,
  }));

export const campoComponente = (chave: string, campo: "item" | "quantidade" | "pecaBase") =>
  `componente.${chave}.${campo}`;
export const CAMPO_COMPONENTES = "receita.componentes";

/** Pendências do editor (a API valida de novo). */
export function pendenciasComponentes(lista: readonly ComponenteEditavel[]): Pendencia[] {
  const p: Pendencia[] = [];
  if (lista.length === 0) p.push({ campo: CAMPO_COMPONENTES, mensagem: "Informe ao menos um componente." });
  const itens = new Set<string>();
  let pecas = 0;
  for (const c of lista) {
    if (c.itemId === "") p.push({ campo: campoComponente(c.chave, "item"), mensagem: "Escolha o item." });
    else if (itens.has(c.itemId))
      p.push({ campo: campoComponente(c.chave, "item"), mensagem: "Este item já está na receita." });
    itens.add(c.itemId);
    if (!inteiroPositivo(c.quantidade))
      p.push({
        campo: campoComponente(c.chave, "quantidade"),
        mensagem: "Informe uma quantidade inteira, a partir de 1.",
      });
    if (c.pecaBase && ++pecas > 1)
      p.push({ campo: campoComponente(c.chave, "pecaBase"), mensagem: "Só uma peça-base por receita." });
  }
  return p;
}

/** Receitas que produzem o item marcado como peça-base (para usar os materiais sem a peça pronta). */
export function receitasDaPeca(
  receitas: readonly Receita[],
  lista: readonly ComponenteEditavel[],
): Receita[] {
  const peca = lista.find((c) => c.pecaBase)?.itemId;
  return peca === undefined ? [] : receitas.filter((r) => r.itemProduzido.id === peca);
}

/** Corpo de PUT /api/receitas/:id/componentes; sem peça-base, sem receita da peça. */
export function corpoComponentes(lista: readonly ComponenteEditavel[], receitaPecaId: string | null) {
  return {
    componentes: lista.map((c) => ({ itemId: c.itemId, quantidade: c.quantidade, pecaBase: c.pecaBase })),
    receitaPecaId: lista.some((c) => c.pecaBase) ? receitaPecaId : null,
  };
}

// ---- Preço (D32: um com a peça Astral do estoque, outro trazendo a própria) ----

export interface RascunhoPreco {
  readonly comPeca: number | null;
  readonly trazendoPeca: number | null;
}

export const precoDaReceita = (r: Receita): RascunhoPreco => ({
  comPeca: r.precoVigente?.precoComPeca ?? null,
  trazendoPeca: r.precoVigente?.precoTrazendoPeca ?? null,
});

export const campoPreco = { comPeca: "preco.comPeca", trazendoPeca: "preco.trazendoPeca" } as const;

export function pendenciasPreco(p: RascunhoPreco): Pendencia[] {
  const lista: Pendencia[] = [];
  if (!inteiroPositivo(p.comPeca))
    lista.push({ campo: campoPreco.comPeca, mensagem: "Informe o preço em pontos inteiros, a partir de 1." });
  if (!inteiroPositivo(p.trazendoPeca))
    lista.push({
      campo: campoPreco.trazendoPeca,
      mensagem: "Informe o preço em pontos inteiros, a partir de 1.",
    });
  return lista;
}

export const corpoPreco = (p: RascunhoPreco) => ({
  precoComPeca: p.comPeca,
  precoTrazendoPeca: p.trazendoPeca,
});

// ---- Limite por membro (D35) ----

export interface RascunhoLimite {
  readonly quantidade: number | null;
  readonly dias: number | null;
}

export const limiteDaReceita = (r: Receita): RascunhoLimite => ({
  quantidade: r.limitePorMembro,
  dias: r.limitePeriodoDias,
});

export const campoLimite = { quantidade: "limite.quantidade", dias: "limite.dias" } as const;

/** Os dois campos ou nenhum (sem limite). */
export function pendenciasLimite(l: RascunhoLimite): Pendencia[] {
  if (l.quantidade === null && l.dias === null) return [];
  const lista: Pendencia[] = [];
  if (!inteiroPositivo(l.quantidade))
    lista.push({
      campo: campoLimite.quantidade,
      mensagem: "Informe quantas por membro, a partir de 1, ou deixe os dois campos vazios.",
    });
  if (!inteiroPositivo(l.dias) || (l.dias ?? 0) > 3650)
    lista.push({
      campo: campoLimite.dias,
      mensagem: "Informe o período, de 1 a 3.650 dias, ou deixe os dois vazios.",
    });
  return lista;
}

export const corpoLimite = (l: RascunhoLimite) => ({
  limitePorMembro: l.quantidade,
  limitePeriodoDias: l.dias,
});
