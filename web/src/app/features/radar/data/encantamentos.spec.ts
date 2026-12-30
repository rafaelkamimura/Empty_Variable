import type { Sistema, Variante } from "@betel/radar";
import { fraseDaChance, opcoesDeSubida, voltaAte } from "./chances";
import { ESCOLHAS_INICIAIS, lerEscolhas } from "./escolhas";
import { alternarManual, contadorDeMateriais, passosDaFabricacao } from "./fabricacao";
import { fichaDoItem } from "./ficha-item";
import { type AcaoDaMesa, agir, type Mesa, MESA_VAZIA } from "./mesa";
import { exigirSlot, metaPadrao, metaValida, mudarDesejo, QUALQUER } from "./meta";
import { contar, numero, porcentagem, zenyCurto, zenyExato } from "./numeros";
import { fabricacoesDe, montarOficina, nomeNoNivel, type Oficina, pecaDe, sistemaDe } from "./oficina";
import { agruparLinhas } from "./opcoes";
import { indiceDeExemplo, simuladorDeExemplo } from "./radar.exemplo";

const PO = 900001;
const PEDRA = 900002;
const GEMA = 900003;
const BENCAO = 900004;

const montar = (): Oficina => montarOficina(simuladorDeExemplo(), indiceDeExemplo().roadmap);
function abrir(oficina: Oficina, id: string): { sistema: Sistema; variante: Variante } {
  const sistema = sistemaDe(oficina, id);
  if (!sistema) throw new Error(`Sem ${id}`);
  return { sistema, variante: pecaDe(sistema, null).variante };
}
/** Sorteador que devolve os valores na ordem. */
function sorte(...valores: number[]): () => number {
  return () => {
    const v = valores.shift();
    if (v === undefined) throw new Error("Sorteou mais do que o teste previa");
    return v;
  };
}

describe("números dos encantamentos", () => {
  it("escreve quantidades, zeny e chances em pt-BR", () => {
    expect([numero(1234), numero(3.42), numero(250.4)]).toEqual(["1.234", "3,4", "250"]);
    expect(zenyExato(950000)).toBe("950.000z");
    expect([950000, 1.25e6, 34.2e6, 3.4e9].map(zenyCurto)).toEqual([
      "950.000z",
      "1,25 mi z",
      "34,2 mi z",
      "3,40 bi z",
    ]);
    expect([porcentagem(0.125), porcentagem(0.00125)]).toEqual(["12,5%", "0,125%"]);
    expect([contar(1, "reset", "resets"), contar(2, "reset", "resets")]).toEqual(["1 reset", "2 resets"]);
  });
});

describe("oficina", () => {
  it("junta os sistemas pela época, na ordem do roadmap", () => {
    const dados = simuladorDeExemplo();
    const [aneis, arma] = dados.sistemas as [Sistema, Sistema];
    dados.sistemas = [
      { ...arma, id: "de-fora", quando: "fora" },
      { ...arma, id: "antigo", quando: "2020-T1" },
      { ...arma, id: "atual", quando: "hoje" },
      aneis,
    ];
    const oficina = montarOficina(dados, indiceDeExemplo().roadmap);
    expect(oficina.grupos.map((g) => [g.nome, g.sistemas.map((s) => s.id)])).toEqual([
      ["Já no LATAM", ["atual"]],
      ["1º tri/2027", ["aneis-de-exemplo"]],
      ["Fora do roadmap do LATAM", ["de-fora", "antigo"]],
    ]);
  });

  it("acha a peça pedida ou a primeira, e como conseguir cada uma", () => {
    const { sistema, variante } = abrir(montar(), "aneis-de-exemplo");
    expect(pecaDe(sistema, 1).peca.nome).toBe("Anel de Exemplo");
    expect(fabricacoesDe(variante, 910001).map((f) => f.r)).toEqual(["Fabricar o anel"]);
  });

  it("nome do encanto: o bônus nos atributos, o nível nos outros", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const [fogo] = exigirSlot(variante, 2).linhas;
    const [forca] = exigirSlot(variante, 1).linhas;
    expect(fogo && nomeNoNivel(fogo, 2)).toBe("Fogo Nv 2");
    expect(forca && nomeNoNivel(forca, 1)).toBe("FOR +1");
  });

  it("filtra as opções sem depender de acento e junta por grupo", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const resumo = (n: number, filtro: string) =>
      agruparLinhas(exigirSlot(variante, n).linhas, filtro).map((g) => [g.nome, g.linhas.map((l) => l.id)]);
    expect(resumo(1, "")).toEqual([["Atributo", ["FOR", "SOR"]]]);
    expect(resumo(2, "ICE")).toEqual([["", ["gelo"]]]);
    expect(resumo(2, "nada")).toEqual([]);
  });
});

describe("fabricação dos materiais", () => {
  it("comprando pronto, o custo não muda; fabricando, abre as receitas até o fim", () => {
    const { receitaDe } = montar();
    const custo = { z: 10, [GEMA]: 2 };
    expect(contadorDeMateriais(receitaDe, { fabricando: false, manuais: [] })(custo)).toEqual(custo);
    // 2 gemas = 4 pedras + 100z; 4 pedras = 40 pós + 400z.
    expect(contadorDeMateriais(receitaDe, { fabricando: true, manuais: [] })(custo)).toEqual({
      z: 510,
      [PO]: 40,
    });
  });

  it("receita opcional só entra na conta quando a pessoa põe", () => {
    const { receitaDe } = montar();
    const custo = { z: 0, [BENCAO]: 3 };
    const passo = (manuais: number[]) => passosDaFabricacao(custo, receitaDe, manuais)[0];
    expect(passo([])?.naConta).toBe(false);
    expect(passo([BENCAO])?.naConta).toBe(true);
    expect(passo([BENCAO])?.custo).toEqual({ z: 0, [PO]: 3 });
    expect(alternarManual([], BENCAO, receitaDe)).toEqual([BENCAO]);
    expect(alternarManual([BENCAO], BENCAO, receitaDe)).toEqual([]);
  });

  it("duas receitas que pedem uma à outra não ficam na conta juntas", () => {
    const { receitaDe } = montar();
    const base = receitaDe[BENCAO];
    if (!base) throw new Error("Sem receita");
    const emCirculo = {
      1: { ...base, p: 1, m: { 2: 1 } },
      2: { ...base, p: 2, m: { 1: 1 } },
    };
    expect(alternarManual([1], 2, emCirculo)).toEqual([2]);
    expect(passosDaFabricacao({ z: 0, 1: 1 }, emCirculo, [2]).length).toBeGreaterThan(0);
  });

  it("lista os passos da peça para baixo", () => {
    const { receitaDe } = montar();
    const passos = passosDaFabricacao({ z: 0, [PEDRA]: 1, [GEMA]: 2 }, receitaDe, []);
    expect(passos.map((p) => [p.item, p.quantidade])).toEqual([
      [GEMA, 2],
      [PEDRA, 5],
    ]);
  });
});

describe("meta dos slots", () => {
  it("aceita qualquer sorteio, menos no último sorteado", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    expect(metaPadrao(variante).map((m) => [m.n, m.linhas, m.alvo])).toEqual([
      [2, [QUALQUER], 3],
      [1, ["FOR"], 1],
    ]);
  });

  it("volta à inicial quando a guardada não combina mais com os dados", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const [primeiro, segundo] = metaPadrao(variante);
    if (!primeiro || !segundo) throw new Error("Sem meta");
    const boa = [{ ...primeiro, linhas: ["gelo"] }, segundo];
    expect(metaValida(variante, boa)).toEqual(boa);
    expect(metaValida(variante, [{ ...primeiro, linhas: ["sumiu"] }, segundo])).toEqual(metaPadrao(variante));
    expect(metaValida(variante, [primeiro])).toEqual(metaPadrao(variante));
    expect(metaValida(variante, undefined)).toEqual(metaPadrao(variante));
  });

  it("não deixa pedir um nível que o sorteio não dá", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const meta = mudarDesejo(variante, metaPadrao(variante), { slot: 2, via: 0, linha: "gelo", min: 3 });
    expect(meta[0]).toEqual(jasmine.objectContaining({ linhas: ["gelo"], min: 1 }));
  });
});

describe("chances", () => {
  it("cada volta refaz os slots anteriores", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const meta = mudarDesejo(variante, metaPadrao(variante), { slot: 2, via: 0, linha: "gelo" });
    const volta = voltaAte({}, variante, meta, 1, 0);
    expect(volta.map((v) => [v.slot.n, v.quer, v.chance])).toEqual([
      [2, "Gelo", 0.4],
      [1, "FOR", 0.2],
    ]);
    expect([fraseDaChance(0.04), fraseDaChance(0.4)]).toEqual(["1 em 25", "40%"]);
  });

  it("diz o que pode acontecer em cada subida", () => {
    const aneis = abrir(montar(), "aneis-de-exemplo").variante;
    expect(opcoesDeSubida(exigirSlot(aneis, 2), { linha: "fogo", nivel: 2 })).toEqual([
      jasmine.objectContaining({ chance: 0.25, resultados: ["25% vai a Nv 3", "75% cai a Nv 1"] }),
    ]);
    const arma = abrir(montar(), "arma-de-exemplo").variante;
    expect(opcoesDeSubida(exigirSlot(arma, 4), { linha: "comum", nivel: 2 })).toEqual([
      jasmine.objectContaining({ rotulo: "Enobrecer", chance: 1, resultados: ["100% vira Nobre"] }),
    ]);
  });
});

describe("mesa do modo Encantar", () => {
  const { variante } = abrir(montar(), "aneis-de-exemplo");
  const meta = metaPadrao(variante);
  const fazer = (mesa: Mesa, acao: AcaoDaMesa, ...valores: number[]) =>
    agir(mesa, variante, acao, { meta, precos: {} }, sorte(...valores));
  const comFogo = () => fazer(MESA_VAZIA, { tipo: "sortear", slot: 2, via: 0 }, 0.1);

  it("sorteia, cobra e anota", () => {
    const mesa = comFogo();
    expect(mesa.encantos).toEqual({ 2: { linha: "fogo", nivel: 1 } });
    expect(mesa.gasto).toEqual({ z: 500, [PO]: 2 });
    expect(mesa.tentativas).toBe(1);
    expect(mesa.registros[0]).toEqual({
      id: 1,
      texto: "Slot 2: saiu Fogo Nv 1",
      tom: "neutro",
      item: 920001,
    });
    expect(MESA_VAZIA.encantos).toEqual({});
  });

  it("subir: diz se deu certo, se caiu ou se ficou igual", () => {
    const subiu = fazer(comFogo(), { tipo: "subir", slot: 2, subida: 0 }, 0.1);
    expect(subiu.registros[0]?.texto).toBe("Slot 2: subiu para Fogo Nv 2");
    expect(subiu.ultimo).toEqual({ slot: 2, bom: true });
    const caiu = fazer(subiu, { tipo: "subir", slot: 2, subida: 1 }, 0.9);
    expect(caiu.registros[0]).toEqual(
      jasmine.objectContaining({ texto: "Slot 2: falhou e caiu para Fogo Nv 1", tom: "ruim" }),
    );
    const igual = fazer(caiu, { tipo: "subir", slot: 2, subida: 0 }, 0.9);
    expect(igual.registros[0]?.texto).toBe("Slot 2: falhou e ficou em Fogo Nv 1");
    expect(igual.gasto).toEqual({ z: 900, [PO]: 5 });
  });

  it("repete a subida até o nível pedido", () => {
    // Sobe a 2, falha e cai a 1, sobe a 2, sobe a 3.
    const mesa = fazer(comFogo(), { tipo: "subir-ate", slot: 2, nivel: 3 }, 0.1, 0.9, 0.1, 0.1);
    expect(mesa.encantos[2]).toEqual({ linha: "fogo", nivel: 3 });
    expect(mesa.registros[0]?.texto).toBe("Slot 2: chegou a Fogo Nv 3 em 4 tentativas");
    expect(mesa.tentativas).toBe(5);
  });

  it("repetir até sair: conta os sorteios e os resets, e o resultado serve", () => {
    const mesa = agir(comFogo(), variante, { tipo: "repetir", slot: 1, via: 0 }, { meta, precos: {} });
    expect(mesa.encantos[1]).toEqual({ linha: "FOR", nivel: 1 });
    expect(mesa.encantos[2]).toBeDefined();
    expect(mesa.registros[0]?.texto).toMatch(
      /^Slot 1: saiu FOR \+1 depois de [\d.]+ tentativas? e \d+ resets?/,
    );
    expect(mesa.ultimo).toEqual({ slot: 1, bom: true });
  });

  it("o reset pode falhar e cobra cada tentativa", () => {
    const mesa = fazer(comFogo(), { tipo: "resetar" }, 0.9, 0.1);
    expect(mesa.encantos).toEqual({});
    expect(mesa.resets).toBe(2);
    expect(mesa.gasto).toEqual({ z: 2500, [PO]: 2, [PEDRA]: 2 });
    expect(mesa.registros[0]?.texto).toBe("Encantos limpos na 2ª tentativa de reset");
  });

  it("outra peça mantém o gasto; zerar apaga tudo", () => {
    const outra = fazer(comFogo(), { tipo: "outra-peca" });
    expect([outra.encantos, outra.gasto["z"]]).toEqual([{}, 500]);
    expect(fazer(outra, { tipo: "zerar" })).toBe(MESA_VAZIA);
  });

  it("escolha: coloca o encanto pedido, sem sorteio", () => {
    const arma = abrir(montar(), "arma-de-exemplo").variante;
    const acao: AcaoDaMesa = { tipo: "colocar", slot: 4, via: 0, linha: "comum" };
    const mesa = agir(MESA_VAZIA, arma, acao, { meta: metaPadrao(arma), precos: {} }, sorte());
    expect(mesa.encantos).toEqual({ 4: { linha: "comum", nivel: 1 } });
    expect(mesa.registros[0]?.texto).toBe("Slot 4: Comum Nv 1");
  });
});

describe("ficha do item", () => {
  it("junta a receita, as origens e para que serve", () => {
    const pedra = fichaDoItem(montar(), PEDRA);
    expect(pedra?.receita?.custo).toEqual({ z: 100, [PO]: 10 });
    expect(pedra?.receita?.notas).toEqual(["Nota inventada."]);
    expect(pedra?.fabrica).toEqual([{ item: GEMA, nome: "Gema de Exemplo" }]);
    expect(pedra?.sistemas.map((s) => s.id)).toEqual(["aneis-de-exemplo", "arma-de-exemplo"]);
    expect(fichaDoItem(montar(), GEMA)?.receita?.notas).toEqual(["Fonte: servidor de exemplo."]);
    expect(fichaDoItem(montar(), GEMA)?.grau).toBe(true);
  });

  it("avisa quando ninguém achou a origem, e não inventa ficha", () => {
    expect(fichaDoItem(montar(), 900005)?.semOrigem).toBe("Nenhuma fonte de exemplo diz onde conseguir.");
    expect(fichaDoItem(montar(), 1)).toBeNull();
  });

  it("encanto: o slot, o sistema e o efeito de cada nível", () => {
    const fogo = fichaDoItem(montar(), 920002);
    expect(fogo?.descricao).toBe("Encanto do slot 2: Anéis");
    expect(fogo?.efeitos).toEqual([
      ["Nv 1", "Fogo +1"],
      ["Nv 2", "Fogo +2"],
      ["Nv 3", "Fogo +3"],
    ]);
  });
});

describe("escolhas guardadas no navegador", () => {
  it("lê o que tem a forma certa e descarta o resto", () => {
    const { variante } = abrir(montar(), "aneis-de-exemplo");
    const metas = { "a/b": metaPadrao(variante), "c/d": [{ n: "1" }], "e/f": 3 };
    const texto = JSON.stringify({
      sistema: "aneis-de-exemplo",
      pecas: { a: 1, b: "x" },
      metas,
      extras: { "a/b": { peca: true, refino: false }, "c/d": { peca: 1 } },
      contagem: { fabricando: true, manuais: [BENCAO, "x"] },
    });
    expect(lerEscolhas(texto)).toEqual({
      sistema: "aneis-de-exemplo",
      pecas: { a: 1 },
      metas: { "a/b": metaPadrao(variante) },
      extras: { "a/b": { peca: true, refino: false } },
      contagem: { fabricando: true, manuais: [BENCAO] },
    });
  });

  it("texto estragado volta ao inicial", () => {
    for (const texto of [null, "", "{", "[]", "3", "null"]) {
      expect(lerEscolhas(texto)).toEqual(ESCOLHAS_INICIAIS);
    }
  });
});
