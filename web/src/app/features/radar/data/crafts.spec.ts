import type { Sistema, Variante } from "@betel/radar";
import { type AcaoDosCrafts, agirNosCrafts, CRAFTS_INICIAIS, lerCrafts, mandarParaCrafts } from "./crafts";
import { contarGrau, GRAU_INICIAL, grauValido, nomeDaSubida, type PedidoDeGrau, pedidoDoGrau } from "./grau";
import { montarPlano, type NovoPedido, type Plano, planoEmTexto } from "./lista";
import { quantiaEscrita } from "./numeros";
import { montarOficina, nomeDoItem, type Oficina, type PecaDaOficina, pecaDe, sistemaDe } from "./oficina";
import { pedidoDaMeta, pedidoDaPeca } from "./pedidos";
import { indiceDeExemplo, simuladorDeExemplo } from "./radar.exemplo";
import { buscarReceitas } from "./receitas";

const PO = 900001;
const PEDRA = 900002;
const GEMA = 900003;
const BENCAO = 900004;

const oficina: Oficina = montarOficina(simuladorDeExemplo(), indiceDeExemplo().roadmap);
const receitas = oficina.receitaDe;
const fazer = (...acoes: AcaoDosCrafts[]) =>
  acoes.reduce((e, a) => agirNosCrafts(e, a, receitas), CRAFTS_INICIAIS);
const plano = (...acoes: AcaoDosCrafts[]): Plano => {
  const e = fazer(...acoes);
  return montarPlano(e.lista, receitas, e);
};
const resumo = (p: Plano) => p.materiais.map((m) => [m.item, m.fabricar, m.falta]);
const conta = (custo: Record<string, number>): NovoPedido => ({
  tipo: "conta",
  nome: "Conta",
  detalhe: "",
  icone: GEMA,
  custo: { z: 0, ...custo },
});
function abrir(id: string): { variante: Variante; peca: PecaDaOficina } {
  return pecaDe(sistemaDe(oficina, id) as Sistema, null);
}

describe("lista de crafts", () => {
  const gema: AcaoDosCrafts = { tipo: "acrescentar", item: GEMA };

  it("a mesma receita só aumenta a quantidade; cada conta entra separada", () => {
    expect(fazer(gema, gema).lista).toEqual([{ tipo: "item", item: GEMA, quantidade: 2 }]);
    const nada = { fabricando: false, manuais: [] };
    const um = mandarParaCrafts(CRAFTS_INICIAIS, conta({ [PO]: 1 }), nada, receitas);
    expect(mandarParaCrafts(um, conta({ [PO]: 1 }), nada, receitas).lista.length).toBe(2);
  });

  it("quem contava fabricando continua fabricando na lista", () => {
    const e = mandarParaCrafts(
      CRAFTS_INICIAIS,
      conta({ [GEMA]: 1 }),
      { fabricando: true, manuais: [] },
      receitas,
    );
    expect([...e.fabricar].sort()).toEqual([PEDRA, GEMA]);
  });

  it("muda a quantidade, tira e limpa, sem perder o que a pessoa tem", () => {
    const muda = (quantidade: number): AcaoDosCrafts => ({ tipo: "quantidade", indice: 0, quantidade });
    expect(fazer(gema, muda(5)).lista[0]?.quantidade).toBe(5);
    expect(fazer(gema, muda(0)).lista[0]?.quantidade).toBe(1);
    expect(fazer(gema, { tipo: "tirar", indice: 0 }).lista).toEqual([]);
    const limpo = fazer(gema, { tipo: "tenho", item: PO, quantidade: 3 }, { tipo: "limpar" });
    expect([limpo.lista, limpo.estoque]).toEqual([[], { [PO]: 3 }]);
    expect(
      fazer({ tipo: "preco", item: PO, preco: 9 }, { tipo: "preco", item: PO, preco: 0 }).precos,
    ).toEqual({});
  });

  it("o item pedido é fabricado; os ingredientes, só se a pessoa quiser", () => {
    const comprando = plano(gema, gema);
    expect(resumo(comprando)).toEqual([
      [GEMA, 2, 0],
      [PEDRA, 0, 4],
    ]);
    expect(comprando.materiais.map((m) => m.trocavel)).toEqual([false, true]);
    expect([comprando.taxas, comprando.taxasDeCraft, comprando.modo]).toEqual([100, 100, "comprar"]);
    const fabricando = plano(gema, gema, { tipo: "fabricar-tudo" });
    expect(resumo(fabricando)).toEqual([
      [PEDRA, 4, 0],
      [GEMA, 2, 0],
      [PO, 0, 40],
    ]);
    expect([fabricando.taxas, fabricando.modo]).toEqual([500, "fabricar"]);
    expect(resumo(plano(gema, gema, { tipo: "trocar", item: PEDRA }))).toEqual(resumo(fabricando));
    expect(plano(gema, { tipo: "fabricar-tudo" }, { tipo: "comprar-tudo" }).modo).toBe("comprar");
  });

  it("gasta primeiro o que a pessoa tem e soma pelos preços dela", () => {
    const p = plano(
      gema,
      gema,
      { tipo: "tenho", item: PEDRA, quantidade: 1 },
      { tipo: "preco", item: PEDRA, preco: 1000 },
    );
    expect(resumo(p)).toEqual([
      [GEMA, 2, 0],
      [PEDRA, 0, 3],
    ]);
    expect([p.compra, p.semPreco]).toEqual([3000, 0]);
    // O que já está coberto continua na lista, para dar para corrigir a quantidade.
    expect(resumo(plano(gema, { tipo: "tenho", item: PEDRA, quantidade: 9 }))).toEqual([
      [GEMA, 1, 0],
      [PEDRA, 0, 0],
    ]);
    expect(plano(gema).semPreco).toBe(1);
  });

  it("escreve a lista em texto, sem o que não falta", () => {
    expect(planoEmTexto(plano(gema, gema), (i) => nomeDoItem(oficina, i))).toBe(
      "Zeny em taxas: 100z\n4x Pedra de Exemplo",
    );
  });

  it("lê o que tem a forma certa e descarta o resto", () => {
    const boa = { tipo: "item", item: GEMA, quantidade: 2 };
    const lida = lerCrafts(
      JSON.stringify({
        lista: [
          boa,
          { tipo: "item", item: "x", quantidade: 1 },
          { ...boa, quantidade: 0 },
          { tipo: "conta" },
        ],
        fabricar: [PEDRA],
        estoque: { [PO]: 3, [PEDRA]: "x", [GEMA]: -1 },
        precos: 3,
        grau: { de: 0 },
      }),
    );
    expect(lida).toEqual({
      lista: [boa as never],
      fabricar: [PEDRA],
      estoque: { [PO]: 3 },
      precos: {},
      grau: GRAU_INICIAL,
    });
    for (const texto of [null, "{", "[]", "3"]) expect(lerCrafts(texto)).toEqual(CRAFTS_INICIAIS);
  });
});

describe("o que as contas mandam para a lista", () => {
  it("a peça vai pela soma dos passos, sem as alternativas", () => {
    const aneis = abrir("aneis-de-exemplo");
    const pedido = pedidoDaPeca(oficina, aneis.variante, aneis.peca);
    expect(pedido).toEqual({
      tipo: "conta",
      nome: "Anel de Exemplo (acessório)",
      detalhe: "só a peça",
      icone: 910001,
      custo: { z: 1000, [PEDRA]: 3 },
    });
    const arma = abrir("arma-de-exemplo");
    expect(pedidoDaPeca(oficina, arma.variante, arma.peca)).toEqual(
      jasmine.objectContaining({ custo: { z: 0 } }),
    );
  });

  it("a meta leva o resumo e o que mais entrou na conta", () => {
    const { variante, peca } = abrir("aneis-de-exemplo");
    const pedido = pedidoDaMeta(variante, peca, [], { peca: true, refino: false }, { z: 5 });
    expect(pedido).toEqual(jasmine.objectContaining({ detalhe: "com a peça", custo: { z: 5 } }));
  });
});

describe("aumento de grau", () => {
  const pedir = (p: Partial<PedidoDeGrau>): PedidoDeGrau => ({ ...GRAU_INICIAL, refino: "12", ...p });

  it("opção segura: tentativas em média, com as gemas fabricadas à parte", () => {
    const c = contarGrau(oficina, pedir({ para: 1 }));
    if (c.tipo !== "pronta") throw new Error(c.motivo);
    expect(c.custo.tentativas).toBeCloseTo(1.25, 9);
    expect(c.custo.total).toEqual({ z: 6250, [GEMA]: 6.25 });
    expect(c.fabricando[PEDRA]).toBeCloseTo(12.5, 9);
    expect(c.fabricando.z).toBeCloseTo(6250 + 6.25 * 50, 6);
    expect(c.fabricando[GEMA]).toBeUndefined();
  });

  it("opção comum: a chance de a peça chegar inteira", () => {
    const c = contarGrau(oficina, pedir({ modo: "comum", para: 2 }));
    if (c.tipo !== "pronta") throw new Error(c.motivo);
    expect(c.custo.sobrevive).toBeCloseTo(0.56, 9);
    expect(c.custo.total.z).toBe(3000);
  });

  it("a bênção sobe a chance e entra no custo", () => {
    const c = contarGrau(oficina, pedir({ para: 1, bencao: 10 }));
    if (c.tipo !== "pronta") throw new Error(c.motivo);
    expect(c.custo.etapas[0]?.p).toBeCloseTo(0.9, 9);
    expect(c.custo.total[BENCAO]).toBeGreaterThan(0);
  });

  it("explica quando o refino não alcança o grau", () => {
    const c = contarGrau(oficina, pedir({ refino: "11" }));
    expect(c).toEqual({ tipo: "impossivel", motivo: "Com esse refino não dá para tentar o grau A." });
  });

  it("ajusta o que ficou guardado ao que a tabela aceita", () => {
    const { grau } = oficina;
    expect(grauValido(grau, pedir({ de: 3, para: 2, refino: "9", bencao: 50 }))).toEqual(
      pedir({ de: 3, para: 4, refino: "12", bencao: 10 }),
    );
    expect(grauValido(grau, pedir({ de: 9, para: 9 }))).toEqual(pedir({ de: 3, para: 4 }));
    expect([nomeDaSubida(grau, 0), nomeDaSubida(grau, 3)]).toEqual(["Sem grau para D", "B para A"]);
  });

  it("vai para a lista com o caminho e a opção", () => {
    const pedido = pedir({ de: 1, para: 3 });
    const c = contarGrau(oficina, pedido);
    if (c.tipo !== "pronta") throw new Error(c.motivo);
    expect(pedidoDoGrau(oficina.grau, pedido, c.custo)).toEqual(
      jasmine.objectContaining({ nome: "Grau B", detalhe: "de D a B, opção segura", icone: GEMA }),
    );
  });
});

describe("receitas", () => {
  const achar = (busca: string) => buscarReceitas(oficina, busca).flatMap((g) => g.itens.map((r) => r.p));

  it("busca por produto, ingrediente ou grupo, sem depender de acento", () => {
    expect(achar("")).toEqual([PEDRA, GEMA, BENCAO]);
    expect(achar("GEMA")).toEqual([GEMA]);
    expect(achar("po de")).toEqual([PEDRA, BENCAO]);
    expect(achar("materiais de")).toEqual([PEDRA, GEMA, BENCAO]);
    expect(achar("nada disso")).toEqual([]);
  });

  it("traz a observação e de que servidor veio o dado", () => {
    const notas = buscarReceitas(oficina, "")[0]?.itens.map((r) => r.notas);
    expect(notas).toEqual([
      ["Nota inventada."],
      ["Fonte: servidor de exemplo."],
      ["Não compensa no exemplo."],
    ]);
  });
});

describe("quantia escrita", () => {
  it("aceita pontos, espaços e centavos", () => {
    expect(["1.500.000", "1500000", " 1 500 000 z", "1.500.000,00", "", "abc"].map(quantiaEscrita)).toEqual([
      1500000, 1500000, 1500000, 1500000, 0, 0,
    ]);
  });
});
