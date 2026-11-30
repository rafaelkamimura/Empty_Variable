// Receita de exemplo, só para os specs.
import type { Receita } from "./nebula.modelos";

export const receitaExemplo = (parcial: Partial<Receita> = {}): Receita => ({
  id: "r1",
  nome: "Armadura Nebulosa (POD)",
  itemProduzido: { id: "i1", nome: "Armadura Nebulosa (POD)" },
  solicitavel: true,
  ativa: false,
  fonte: "browiki",
  limitePorMembro: null,
  limitePeriodoDias: null,
  componentes: [],
  receitaPeca: null,
  precoVigente: null,
  solicitacoesPendentes: 0,
  disponibilidade: { trazendoPeca: 0, comPecaDoEstoque: 0, faltasTrazendo: [], faltasComPeca: [] },
  ...parcial,
});
