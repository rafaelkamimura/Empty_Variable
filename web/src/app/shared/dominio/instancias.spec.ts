import { type Instancia, recebeRun, situacaoInstancia, textoMultiplicador } from "./instancias";

const instancia = (ativa: boolean, funcoes: number): Instancia => ({
  id: "i1",
  nome: "Teste",
  codigo: null,
  ativa,
  nivelMinimo: null,
  retorno: null,
  modo: null,
  dificuldade: null,
  requisito: null,
  premiacao: null,
  vigente: {
    id: "v1",
    versao: 1,
    vigenteDesde: "",
    criadaPor: null,
    encontros: [{ id: "e1", nome: "Chefe", codigo: null, multiplicadorCentesimos: 100 }],
    funcoes: Array.from({ length: funcoes }, (_, n) => ({
      id: `f${n}`,
      nome: `F${n}`,
      rank: 3,
      padrao: false,
      classe: { id: `c${n}`, nomeOficial: `C${n}`, apelidoGrupo: null, ativa: true },
    })),
  },
});

describe("instâncias (M15, D43 a D46)", () => {
  it("só instância ativa e com funções recebe run (CT-146)", () => {
    expect(recebeRun(instancia(true, 1))).toBe(true);
    expect(recebeRun(instancia(true, 0))).toBe(false);
    expect(recebeRun(instancia(false, 1))).toBe(false);
    expect(situacaoInstancia(instancia(true, 0)).tipo).toBe("sem-funcoes");
    expect(situacaoInstancia(instancia(false, 2)).tipo).toBe("inativa");
    expect(situacaoInstancia(instancia(true, 2)).texto).toBe("Ativa");
  });

  it("mostra o multiplicador em centésimos como ×1,5", () => {
    expect(textoMultiplicador(150)).toBe("×1,5");
    expect(textoMultiplicador(100)).toBe("×1");
    expect(textoMultiplicador(125)).toBe("×1,25");
  });
});
