import { PARAMETROS_V1 } from "./parametros.fixture";
import {
  CAMPO_IGUAIS,
  campoParametro,
  corpoParametros,
  formularioDaVersao,
  pendenciasParametros,
  previaParametros,
  textoParametro,
} from "./parametros.modelos";

describe("parâmetros de pontuação (US-02)", () => {
  it("ida e volta do formulário preserva a v1", () => {
    const f = formularioDaVersao(PARAMETROS_V1);
    expect(f).toEqual(
      jasmine.objectContaining({ base: 100, alpha: 0.5, pctEssencial: 20, tetoCredores: 50 }),
    );
    expect(corpoParametros(f)).toEqual(
      jasmine.objectContaining({ base: 100, alphaCentesimos: 50, tetoCredoresBp: 5000 }),
    );
    expect(textoParametro(PARAMETROS_V1, "alpha")).toBe("0,5");
  });

  it("aponta o campo com erro e recusa a versão igual à vigente", () => {
    const f = formularioDaVersao(PARAMETROS_V1);
    expect(pendenciasParametros(f, PARAMETROS_V1).map((p) => p.campo)).toEqual([CAMPO_IGUAIS]);
    const erros = pendenciasParametros({ ...f, base: 100.5, tetoCredores: 120, alpha: null }, PARAMETROS_V1);
    expect(erros.map((p) => p.campo)).toEqual([
      campoParametro("base"),
      campoParametro("alpha"),
      campoParametro("tetoCredores"),
    ]);
    expect(corpoParametros({ ...f, alpha: 0.555 })).toBeNull();
    expect(pendenciasParametros({ ...f, base: 120 }, PARAMETROS_V1)).toEqual([]);
  });

  it("a prévia mostra os pontos por rank na vigente e na nova (CT-59)", () => {
    const nova = corpoParametros({ ...formularioDaVersao(PARAMETROS_V1), base: 120 });
    expect(previaParametros(PARAMETROS_V1, nova)[0]).toEqual({ rank: 5, atual: 300, nova: 360 });
    expect(previaParametros(PARAMETROS_V1, null)[0]?.nova).toBeNull();
  });
});
