import type { CustoTotal, Sistema, Variante } from "@betel/radar";
import {
  encruzilhadasDe,
  etapasDa,
  type Extras,
  fazerConta,
  linhasDoResultado,
  montarPedido,
  SEM_EXTRAS,
  simular,
} from "./conta";
import { exigirSlot, metaPadrao, type MetaDoRadar, QUALQUER } from "./meta";
import { aplicarMudanca, linhasParaMarcar, type MudancaDaMeta, nivelFinal } from "./meta-edicao";
import { resumoDaMeta } from "./pedidos";
import { simuladorDeExemplo } from "./radar.exemplo";

const PO = 900001;
const PEDRA = 900002;

function abrir(i: number): { variante: Variante; peca: number } {
  const sistema = simuladorDeExemplo().sistemas[i] as Sistema;
  const variante = sistema.variantes[0] as Variante;
  return { variante, peca: variante.pecas[0]?.[0] ?? 0 };
}
const aneis = () => abrir(0);
const arma = () => abrir(1);
const mudar = (variante: Variante, metas: MetaDoRadar[], ...mudancas: MudancaDaMeta[]) =>
  mudancas.reduce((m, x) => aplicarMudanca(variante, m, x), metas);

function calcular(
  { variante, peca }: { variante: Variante; peca: number },
  metas: MetaDoRadar[],
  extras: Extras = SEM_EXTRAS,
) {
  const conta = fazerConta(montarPedido(variante, peca, metas, extras));
  if (conta.tipo !== "pronta") throw new Error(conta.tipo);
  return conta.custo;
}

describe("mudar a meta", () => {
  it("no sorteio dá para aceitar várias; sem nenhuma, volta a aceitar qualquer uma", () => {
    const { variante } = aneis();
    const marcar = (linha: string): MudancaDaMeta => ({ tipo: "marcar", slot: 2, linha });
    const linhas = (...m: MudancaDaMeta[]) => mudar(variante, metaPadrao(variante), ...m)[0]?.linhas;
    expect(linhas(marcar("fogo"))).toEqual(["fogo"]);
    expect(linhas(marcar("fogo"), marcar("gelo"))).toEqual(["fogo", "gelo"]);
    expect(linhas(marcar("fogo"), marcar("fogo"))).toEqual([QUALQUER]);
    expect(linhas(marcar("fogo"), marcar(QUALQUER))).toEqual([QUALQUER]);
  });

  it("na escolha vale uma só, inclusive a que só vem subindo outra", () => {
    const { variante } = arma();
    const slot = exigirSlot(variante, 4);
    const entrada = slot.entrar[0];
    expect(entrada && linhasParaMarcar(slot, entrada).map((l) => l.id)).toEqual(["comum", "nobre"]);
    const metas = mudar(variante, metaPadrao(variante), { tipo: "marcar", slot: 4, linha: "nobre" });
    expect(metas[0]).toEqual(jasmine.objectContaining({ linhas: ["nobre"], alvo: 1 }));
  });

  it("aceitando qualquer um não há o que subir", () => {
    const { variante } = aneis();
    const slot = exigirSlot(variante, 2);
    const [qualquer] = metaPadrao(variante);
    const [fogo] = mudar(variante, metaPadrao(variante), { tipo: "marcar", slot: 2, linha: "fogo" });
    expect(qualquer && nivelFinal(slot, qualquer)).toBe(1);
    expect(fogo && nivelFinal(slot, fogo)).toBe(3);
  });

  it("incluir, níveis e caminho mudam só o slot pedido", () => {
    const { variante } = aneis();
    const metas = mudar(
      variante,
      metaPadrao(variante),
      { tipo: "incluir", slot: 1, incluir: false },
      { tipo: "niveis", slot: 2, alvo: 2 },
      { tipo: "caminho", slot: 2, caminho: { de: 1, opcao: 0 } },
    );
    expect(metas.map((m) => [m.n, m.fora === true, m.alvo, m.rota])).toEqual([
      [2, false, 2, { 1: 0 }],
      [1, true, 1, {}],
    ]);
    expect(mudar(variante, metas, { tipo: "caminho", slot: 2, caminho: null })[0]?.rota).toEqual({});
  });
});

describe("conta da meta", () => {
  it("cada sorteio perdido refaz tudo: voltas, resets e materiais na média", () => {
    const caso = aneis();
    // Slot 2 aceita qualquer um; slot 1 quer FOR, que sai em 20%: 5 voltas e 4 resets, a 50% cada.
    const custo = calcular(caso, metaPadrao(caso.variante));
    expect(custo.ciclos).toBeCloseTo(5, 9);
    expect(custo.resets).toBeCloseTo(4, 9);
    expect(custo.total.z).toBeCloseTo(5 * 500 + 8 * 1000, 6);
    expect(custo.total[PO]).toBeCloseTo(10, 9);
    expect(custo.total[PEDRA]).toBeCloseTo(5 + 8, 9);
    expect(etapasDa(custo).map((e) => e.nome)).toEqual([
      "Slot 2: sorteio, 100% de sair o que serve",
      "Slot 1: sorteio, 20% de sair o que serve",
      "Reset",
    ]);
  });

  it("soma a peça e o refino garantido quando a pessoa pede", () => {
    const caso = aneis();
    const comPeca = calcular(caso, metaPadrao(caso.variante), { peca: true, refino: true });
    expect(etapasDa(comPeca)[0]?.nome).toBe("Fabricar o anel");
    const outra = arma();
    // A reforma da arma é uma alternativa à compra: não entra na soma.
    const comRefino = calcular(outra, metaPadrao(outra.variante), { peca: true, refino: true });
    expect(etapasDa(comRefino)[0]?.nome).toBe("Refinador de exemplo, de +9 a +12, 3 vezes");
    expect(comRefino.total[PEDRA]).toBe(3);
  });

  it("sem slot e sem peça não há conta; com meta fora do alcance, diz o motivo", () => {
    const { variante, peca } = aneis();
    const nada = metaPadrao(variante).map((m) => ({ ...m, fora: true }));
    expect(fazerConta(montarPedido(variante, peca, nada, SEM_EXTRAS))).toEqual({ tipo: "vazia" });
    const [primeira, ...resto] = metaPadrao(variante);
    const alta = [{ ...(primeira as MetaDoRadar), min: 3 }, ...resto];
    expect(fazerConta(montarPedido(variante, peca, alta, SEM_EXTRAS))).toEqual({
      tipo: "impossivel",
      motivo: "O slot 2 não chega a essa meta.",
    });
  });

  it("mostra os níveis com mais de um caminho e respeita o que a pessoa fixou", () => {
    const caso = aneis();
    const slot = exigirSlot(caso.variante, 2);
    slot.subir.push({ de: 1, r: "Garantida", c: { [PO]: 50 }, z: 0, res: [[1, 2]] });
    const metas = mudar(caso.variante, metaPadrao(caso.variante), { tipo: "marcar", slot: 2, linha: "fogo" });
    expect(encruzilhadasDe(caso.variante, calcular(caso, metas), 2)).toEqual([
      { de: 1, rotulo: "Nv 1", opcoes: ["Subir", "Garantida"], escolhida: 1 },
    ]);
    const fixada = mudar(caso.variante, metas, { tipo: "caminho", slot: 2, caminho: { de: 1, opcao: 0 } });
    expect(encruzilhadasDe(caso.variante, calcular(caso, fixada), 2)[0]?.escolhida).toBe(0);
  });

  it("resume a meta por extenso", () => {
    const { variante } = aneis();
    const metas = mudar(variante, metaPadrao(variante), { tipo: "marcar", slot: 1, linha: "SOR" });
    expect(resumoDaMeta(variante, metas)).toBe("slot 2: qualquer um; slot 1: FOR +1 ou SOR +1");
  });
});

describe("variação do custo", () => {
  it("diz até onde metade e 9 em 10 rodadas gastam", () => {
    const rodadas: CustoTotal[] = Array.from({ length: 10 }, (_, i) => ({ z: i, [PO]: 10 * i }));
    expect(linhasDoResultado({ z: 4.5, [PO]: 45 }, rodadas)).toEqual([
      { item: null, media: 4.5, metade: 5, quase: 9 },
      { item: PO, media: 45, metade: 50, quase: 90 },
    ]);
    expect(linhasDoResultado({ z: 0, [PO]: 45 }, null)).toEqual([
      { item: PO, media: 45, metade: null, quase: null },
    ]);
  });

  it("simula em lotes e a média das rodadas fica perto da conta exata", async () => {
    const caso = aneis();
    const metas = metaPadrao(caso.variante);
    const pedido = montarPedido(caso.variante, caso.peca, metas, SEM_EXTRAS);
    const rodadas = await new Promise<CustoTotal[] | null>((pronto) => simular(pedido, pronto));
    expect(rodadas?.length).toBe(2500);
    const media = (rodadas ?? []).reduce((s, r) => s + (r[PO] ?? 0), 0) / 2500;
    // Média exata 10, desvio de uma rodada perto de 9: 1,5 é mais de 8 desvios da média.
    expect(Math.abs(media - 10)).toBeLessThan(1.5);
  });

  it("cancelar impede o resultado de chegar", async () => {
    const caso = aneis();
    const pedido = montarPedido(caso.variante, caso.peca, metaPadrao(caso.variante), SEM_EXTRAS);
    const chegou = jasmine.createSpy();
    simular(pedido, chegou)();
    await new Promise((r) => setTimeout(r, 80));
    expect(chegou).not.toHaveBeenCalled();
  });
});
