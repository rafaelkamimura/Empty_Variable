import type { ReferenciaInstancia } from "../../../shared/dominio/instancias";
import { instanciaExemplo } from "./instancia.fixture";
import {
  campoInstancia,
  classesSemPadrao,
  corpoNovaInstancia,
  deReferencia,
  instanciaVazia,
  pendenciasNovaInstancia,
  pontosPrevia,
  referenciasLivres,
  tomDaSituacao,
} from "./instancia.modelos";
import { novoEncontro } from "./versao-instancia";

const REFERENCIA: ReferenciaInstancia = {
  nome: "Torre sem Fim",
  nivelMinimo: 50,
  retorno: "SEMANAL",
  detalheRetorno: null,
  modo: "GRUPO",
  dificuldade: "MEDIA",
  requisito: null,
  premiacao: "Itens",
};

describe("instâncias da gestão (D43 a D46)", () => {
  it("a referência da browiki pré-preenche o cadastro, sem multiplicador (D44)", () => {
    const n = deReferencia(REFERENCIA);
    expect(n).toEqual({
      nome: "Torre sem Fim",
      nivelMinimo: 50,
      retorno: "SEMANAL",
      modo: "GRUPO",
      dificuldade: "MEDIA",
      requisito: "",
      premiacao: "Itens",
    });
    expect("multiplicador" in n).toBe(false);
  });

  it("a lista da browiki esconde as já configuradas; as sem versão continuam (D56)", () => {
    const cripta = { ...REFERENCIA, nome: "cripta" };
    expect(referenciasLivres([instanciaExemplo()], [REFERENCIA, cripta])).toEqual([REFERENCIA]);
    expect(referenciasLivres([instanciaExemplo({ vigente: null })], [cripta])).toEqual([cripta]);
  });

  it("o cadastro pede nome, nível válido e encontros; o corpo limpa os textos", () => {
    const enc = { ...novoEncontro("Chefe"), multiplicador: 1 };
    expect(pendenciasNovaInstancia(instanciaVazia(), [enc]).map((p) => p.campo)).toEqual([
      campoInstancia.nome,
    ]);
    expect(
      pendenciasNovaInstancia({ ...instanciaVazia(), nome: "Cripta", nivelMinimo: 301 }, [enc]).map(
        (p) => p.campo,
      ),
    ).toEqual([campoInstancia.nivel]);
    expect(
      corpoNovaInstancia({ ...deReferencia(REFERENCIA), nome: " Torre ", requisito: "  " }, [enc]),
    ).toEqual({
      nome: "Torre",
      nivelMinimo: 50,
      retorno: "SEMANAL",
      modo: "GRUPO",
      dificuldade: "MEDIA",
      requisito: null,
      premiacao: "Itens",
      encontros: [{ nome: "Chefe", multiplicadorCentesimos: 100 }],
    });
  });

  it("a prévia usa B e α da v1: rank 5 completo vale 300 × multiplicador", () => {
    expect(pontosPrevia(5, 1)).toBe(300);
    expect(pontosPrevia(5, 1.5)).toBe(450);
    expect(pontosPrevia(null, 1)).toBeNull();
    expect(pontosPrevia(3, 0)).toBeNull();
  });

  it("lista as classes sem função padrão e dá o tom do selo", () => {
    expect(classesSemPadrao(instanciaExemplo())).toEqual(["Arcebispo"]);
    expect(tomDaSituacao(instanciaExemplo())).toBe("neutro");
    expect(tomDaSituacao(instanciaExemplo({ ativa: true }))).toBe("sucesso");
    expect(tomDaSituacao(instanciaExemplo({ vigente: null }))).toBe("alerta");
  });
});
