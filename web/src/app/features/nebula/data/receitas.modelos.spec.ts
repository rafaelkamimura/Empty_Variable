import { receitaExemplo } from "./receita.fixture";
import {
  CAMPO_COMPONENTES,
  campoComponente,
  campoLimite,
  campoPreco,
  type ComponenteEditavel,
  componentesDaReceita,
  corpoComponentes,
  noEstoque,
  pendenciasComponentes,
  pendenciasLimite,
  pendenciasPreco,
  receitasDaPeca,
  situacaoReceita,
  textoLimite,
} from "./receitas.modelos";

const comp = (chave: string, p: Partial<ComponenteEditavel> = {}): ComponenteEditavel => ({
  chave,
  itemId: "a",
  quantidade: 1,
  pecaBase: false,
  ...p,
});

describe("receitas da Nebula (T-42, D32, D35)", () => {
  it("situacaoReceita: ativa, a validar e sem preço", () => {
    expect(situacaoReceita(receitaExemplo({ ativa: true })).tipo).toBe("ativa");
    expect(situacaoReceita(receitaExemplo()).tipo).toBe("sem-preco");
    expect(
      situacaoReceita(receitaExemplo({ precoVigente: { versao: 1, precoComPeca: 10, precoTrazendoPeca: 5 } }))
        .tipo,
    ).toBe("validar");
    // Peça-base não solicitável não precisa de preço
    expect(situacaoReceita(receitaExemplo({ solicitavel: false })).tipo).toBe("validar");
    expect(textoLimite({ limitePorMembro: 1, limitePeriodoDias: 30 })).toBe("1 a cada 30 dias");
  });

  it("componentes: aponta vazio, item faltando ou repetido, quantidade e duas peças-base no campo", () => {
    expect(pendenciasComponentes([]).map((p) => p.campo)).toEqual([CAMPO_COMPONENTES]);
    expect(pendenciasComponentes([comp("x", { quantidade: 50 })])).toEqual([]);
    const p = pendenciasComponentes([
      comp("a", { itemId: "" }),
      comp("b", { quantidade: 0, pecaBase: true }),
      comp("c", { quantidade: 1.5, pecaBase: true }),
    ]);
    expect(p.map((x) => x.campo)).toEqual([
      campoComponente("a", "item"),
      campoComponente("b", "quantidade"),
      campoComponente("c", "item"),
      campoComponente("c", "quantidade"),
      campoComponente("c", "pecaBase"),
    ]);
  });

  it("a receita da peça-base só vai com peça-base; o editor parte da receita", () => {
    const r = receitaExemplo({
      componentes: [{ id: "c1", item: { id: "peca", nome: "Peça" }, quantidade: 1, pecaBase: true }],
      receitaPeca: { id: "rp", nome: "Peça" },
    });
    const lista = componentesDaReceita(r);
    expect(lista.map((c) => [c.itemId, c.quantidade, c.pecaBase])).toEqual([["peca", 1, true]]);
    expect(corpoComponentes(lista, "rp").receitaPecaId).toBe("rp");
    expect(corpoComponentes([{ ...lista[0]!, pecaBase: false }], "rp").receitaPecaId).toBeNull();
    const daPeca = receitaExemplo({ id: "rp", itemProduzido: { id: "peca", nome: "Peça" } });
    expect(receitasDaPeca([r, daPeca], lista).map((x) => x.id)).toEqual(["rp"]);
  });

  it("preço pede os dois valores; limite, os dois ou nenhum", () => {
    expect(pendenciasPreco({ comPeca: 10, trazendoPeca: null }).map((p) => p.campo)).toEqual([
      campoPreco.trazendoPeca,
    ]);
    expect(pendenciasPreco({ comPeca: 10, trazendoPeca: 5 })).toEqual([]);
    expect(pendenciasLimite({ quantidade: null, dias: null })).toEqual([]);
    expect(pendenciasLimite({ quantidade: 1, dias: null }).map((p) => p.campo)).toEqual([campoLimite.dias]);
  });

  it("o estoque de cada item vem das faltas calculadas pela API", () => {
    const r = receitaExemplo({
      disponibilidade: {
        trazendoPeca: 0,
        comPecaDoEstoque: 0,
        faltasTrazendo: [{ itemId: "a", item: "A", tenho: 2, preciso: 5, falta: 3 }],
        faltasComPeca: [],
      },
    });
    expect(noEstoque(r, "a")).toBe(2);
    expect(noEstoque(r, "b")).toBe(0);
  });
});
