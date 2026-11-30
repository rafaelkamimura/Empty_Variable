import type { PersonagemResumo } from "../../../shared/dominio/vinculo";
import { ALVOS, NAGHT, SITUACAO } from "./estimativa.fixture";
import { nomeDoEncaixe, textoDosEfeitos } from "./estimativa.modelos";
import {
  alvoDoMonstro,
  alvoVazio,
  atacanteVazio,
  ataqueInicial,
  bonusFisicoZerado,
  bonusMagicoZerado,
  corpoDaBuild,
  corpoDaSimulacao,
  type FormularioEstimativa,
  pendenciaBuscaNome,
  pendenciaIdMonstro,
  preencherPelaFicha,
} from "./formulario-estimativa";

const ficha = (id: string): PersonagemResumo => SITUACAO.jogador!.personagens.find((p) => p.id === id)!;

const formulario = (parcial: Partial<FormularioEstimativa> = {}): FormularioEstimativa => ({
  tipo: "FISICO",
  atacante: atacanteVazio(),
  ataque: ataqueInicial(),
  bonusFisico: bonusFisicoZerado(),
  bonusMagico: bonusMagicoZerado(),
  alvo: alvoVazio(),
  ...parcial,
});

describe("formulario-estimativa (D57, D59)", () => {
  it("parte da build da ficha: atributos com bônus de classe, talentos, refino, propriedade e a nota", () => {
    const dk = preencherPelaFicha(ficha("p-dk"));
    expect(dk.atacante).toEqual({
      nivelBase: 250,
      str: 142,
      dex: 66,
      int: 0,
      luk: 50,
      pow: 100,
      spl: 0,
      con: 50,
    });
    expect(dk.refinoArma).toBe(12);
    expect(dk.elemento).toBe("FOGO");
    expect(dk.comEfeitos).toBeFalse();
    expect(dk.nota).toContain("Arma: Espada de Duas Mãos +12 · Grau A.");
    expect(dk.nota).toContain("Habilidade da build: Dragonic Breath nv. 10.");

    const antiga = preencherPelaFicha(ficha("p-antigo"));
    expect(antiga.atacante).toEqual({
      nivelBase: 200,
      str: 0,
      dex: 0,
      int: 0,
      luk: 0,
      pow: 0,
      spl: 0,
      con: 0,
    });
    expect(antiga.refinoArma).toBe(0);
    expect(antiga.nota).toContain("não tem os atributos da build");

    expect(preencherPelaFicha(ficha("p-sage")).comEfeitos).toBeTrue();
  });

  it("copia o monstro para o alvo e descreve a fonte e o que ela não trouxe", () => {
    const naght = alvoDoMonstro(NAGHT, "Naght Sieger");
    expect(naght.alvo).toEqual({
      nome: "Naght Sieger",
      nivel: 250,
      hp: 300_000_000,
      def: 410,
      mdef: 80,
      vit: 90,
      int: 220,
      res: 300,
      mres: 200,
      tamanho: "GRANDE",
      elemento: "FANTASMA",
      nivelElemento: 3,
      danoRecebidoPct: 100,
      raca: "DEMONIO",
      chefe: true,
    });
    expect(naght.nota).toContain("não conferidos no LATAM");
    expect(naght.nota).toContain("Raça: Demônio.");

    const poring = alvoDoMonstro({
      ...NAGHT,
      idJogo: 1002,
      nome: "Poring",
      origem: "DIVINE_PRIDE",
      servidor: "LATAM",
      vit: null,
      int: null,
      res: null,
      mres: null,
      danoRecebidoPct: null,
    });
    expect(poring.alvo).toEqual(
      jasmine.objectContaining({ nome: "Poring", vit: null, danoRecebidoPct: 100 }),
    );
    expect(poring.nota).toContain("Atributos da Divine Pride (servidor LATAM).");
    expect(poring.nota).toContain("A fonte não trouxe: VIT, INT, RES, RESM.");
  });

  it("a simulação à mão envia os campos em branco como zero e o HP só se informado", () => {
    const { alvo } = alvoDoMonstro(NAGHT);
    const f = formulario({
      atacante: { ...preencherPelaFicha(ficha("p-dk")).atacante, spl: null },
      ataque: {
        ...ataqueInicial(),
        elemento: "FOGO",
        tipoArma: "ESPADA_DUAS_MAOS",
        ataqueArma: 300,
        nivelArma: 4,
        refinoArma: 12,
        pct: 500,
        acertos: 3,
      },
      bonusFisico: { ...bonusFisicoZerado(), racaPct: 20, atkPct: null },
      alvo: { ...alvo, vit: null },
    });
    expect(corpoDaSimulacao(f)).toEqual({
      tipo: "FISICO",
      atacante: { nivelBase: 250, str: 142, dex: 66, int: 0, luk: 50, pow: 100, spl: 0, con: 50 },
      arma: { tipo: "ESPADA_DUAS_MAOS", ataque: 300, nivel: 4, refino: 12 },
      elementoAtaque: "FOGO",
      bonus: jasmine.objectContaining({ racaPct: 20, atkPct: 0, ignoraPenalidadeDeTamanho: false }),
      habilidade: { pct: 500, acertos: 3 },
      alvo: {
        nivel: 250,
        def: 410,
        mdef: 80,
        vit: 0,
        int: 220,
        res: 300,
        mres: 200,
        tamanho: "GRANDE",
        elemento: "FANTASMA",
        nivelElemento: 3,
        danoRecebidoPct: 100,
        hp: 300_000_000,
      },
    });
    const magico = corpoDaSimulacao(
      formulario({ tipo: "MAGICO", bonusMagico: { ...bonusMagicoZerado(), matkPct: 30 } }),
    );
    expect(magico.bonus).toEqual(jasmine.objectContaining({ matkPct: 30, ignorarMdefPct: 0 }));
    expect("hp" in magico.alvo).toBeFalse();
  });

  it("a simulação com a build envia o personagem, o alvo com ID, nome, raça e chefe e a habilidade", () => {
    const f = formulario({ tipo: "MAGICO", alvo: alvoDoMonstro(NAGHT, "Naght Sieger").alvo });
    const corpo = corpoDaBuild(f, "p-sage", 20996, "");
    expect(corpo.personagemId).toBe("p-sage");
    expect("habilidade" in corpo).toBeFalse();
    expect(corpo.alvo).toEqual(
      jasmine.objectContaining({ idMonstro: 20996, nome: "Naght Sieger", raca: "DEMONIO", chefe: true }),
    );
    const semAlvo = corpoDaBuild(formulario(), "p-sage", null, "Cold Bolt==10");
    expect(semAlvo.habilidade).toBe("Cold Bolt==10");
    expect(semAlvo.alvo).toEqual(jasmine.objectContaining({ nivel: 1, chefe: false }));
    expect("idMonstro" in semAlvo.alvo || "nome" in semAlvo.alvo || "raca" in semAlvo.alvo).toBeFalse();
  });

  it("descreve os efeitos e os encaixes; a busca pede nome e ID válidos", () => {
    expect(textoDosEfeitos([])).toBe("nenhum efeito dele valeu nesta conta");
    expect(
      textoDosEfeitos([
        { rotulo: "ATQM", valor: 180 },
        { rotulo: "DEF", valor: -5 },
      ]),
    ).toBe("ATQM +180, DEF -5");
    expect(nomeDoEncaixe({ slot: "Arma", tipo: "CARTA" })).toBe("Arma, carta");
    expect(nomeDoEncaixe({ slot: "Arma", tipo: "EQUIPAMENTO" })).toBe("Arma");
    expect(pendenciaBuscaNome(" a ").length).toBe(1);
    expect(pendenciaBuscaNome("Bafo")).toEqual([]);
    expect(pendenciaIdMonstro(null).length).toBe(1);
    expect(pendenciaIdMonstro(1.5).length).toBe(1);
    expect(pendenciaIdMonstro(1002)).toEqual([]);
    expect(ALVOS.instancias.length).toBe(2);
  });
});
