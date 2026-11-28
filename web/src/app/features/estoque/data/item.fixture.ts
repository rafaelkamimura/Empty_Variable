// Item de catálogo para os testes do estoque (só specs importam).
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";

export const itemCatalogo = (parcial: Partial<ItemCatalogo> = {}): ItemCatalogo => ({
  id: "i1",
  nome: "Alma de Betelgeuse",
  idJogo: 1000397,
  tipo: "MATERIAL",
  negociavel: true,
  vinculadoConta: false,
  ativo: true,
  precoVigente: 500,
  motivoInelegivel: null,
  reservaMinima: 10,
  limitePorMembro: null,
  limitePeriodoDias: null,
  ...parcial,
});
