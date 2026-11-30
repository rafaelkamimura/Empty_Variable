import {
  buildDoRascunho,
  chefeInicial,
  type ChefeDoHub,
  enderecoDoSimulador,
  instanciasComChefes,
  notaBuildSalva,
  personagemInicial,
  retornoDoLink,
  retornoErro,
  retornoInfo,
  tokenValido,
} from "./hub.modelos";

const chefe = (idMonstro: number, noSimulador: boolean): ChefeDoHub => ({
  idMonstro,
  nome: `Chefe ${idMonstro}`,
  observacao: null,
  fonte: null,
  monstro: null,
  noSimulador,
});

describe("hub.modelos (D61)", () => {
  it("monta o endereço do quadro com o token depois do #, e sem ele na recarga comum", () => {
    const base = "https://ev.exemplo/emptyvariable/";
    expect(enderecoDoSimulador(base, 3)).toBe(
      "https://ev.exemplo/emptyvariable/simulador-latam/index.html?v=3",
    );
    expect(enderecoDoSimulador(base, 4, "abc.-$")).toBe(
      "https://ev.exemplo/emptyvariable/simulador-latam/index.html?v=4#/?b=abc.-$",
    );
    expect(tokenValido("N4Ig.-$")).toBeTrue();
    expect(tokenValido("a b")).toBeFalse();
  });

  it("só instâncias com chefes, e o primeiro chefe que o simulador conhece", () => {
    const alvos = {
      divinePride: false,
      instancias: [
        { id: "a", nome: "A", nivelMinimo: null, chefes: [] },
        { id: "b", nome: "B", nivelMinimo: null, chefes: [chefe(1, false), chefe(2, true)] },
      ],
    };
    expect(instanciasComChefes(alvos).map((i) => i.id)).toEqual(["b"]);
    expect(chefeInicial([chefe(1, false), chefe(2, true)])).toBe(2);
    expect(chefeInicial([chefe(1, false)])).toBe(1);
    expect(chefeInicial([])).toBe(0);
  });

  it("escolhe o personagem pedido, senão o aberto por último, senão o primeiro", () => {
    const p = (id: string) => ({ id });
    const lista = [p("a"), p("b"), p("c")];
    expect(personagemInicial(lista, "c", "b")).toBe("c");
    expect(personagemInicial(lista, "outro", "b")).toBe("b");
    expect(personagemInicial(lista, null, null)).toBe("a");
    expect(personagemInicial([], "a", null)).toBe("");
  });

  it("lê o rascunho e descreve a ficha salva", () => {
    expect(buildDoRascunho(null)).toBeNull();
    expect(buildDoRascunho("{quebrado")).toBeNull();
    expect(buildDoRascunho('{"level":110}')).toEqual({ level: 110 });
    const salva = {
      personagem: { id: "p", nome: "Ana", nivelBase: 110, classe: "Feiticeiro" },
      equipamentos: 9,
      buildInteira: true,
      avisos: [],
    };
    expect(notaBuildSalva(salva)).toBe("Ficha de Ana atualizada: Feiticeiro, nível 110, 9 equipamento(s).");
    expect(
      notaBuildSalva({ ...salva, personagem: { ...salva.personagem, classe: null, nivelBase: null } }),
    ).toBe("Ficha de Ana atualizada: nível ?, 9 equipamento(s).");
  });
});

describe("retornos do hub", () => {
  it("o link aberto avisa que a build não está numa ficha e dos itens personalizados", () => {
    expect(retornoDoLink(true, true).texto).toContain("ainda não está em nenhuma ficha");
    expect(retornoDoLink(false, false)).toEqual(retornoInfo("Build do link aberta no simulador."));
    expect(retornoDoLink(true, true).avisos[0]).toContain("itens personalizados");
    expect(retornoErro("x")).toEqual({ tom: "erro", texto: "x", avisos: [] });
  });
});
