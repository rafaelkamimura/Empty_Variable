import { instanciaExemplo } from "./instancia.fixture";
import {
  campoEncontro,
  campoFuncao,
  corpoVersao,
  edicaoDaVigente,
  type EncontroEditavel,
  type FuncaoEditavel,
  pendenciasEncontros,
  pendenciasFuncoes,
} from "./versao-instancia";

const enc = (chave: string, nome: string, multiplicador: number | null): EncontroEditavel => ({
  chave,
  nome,
  multiplicador,
});
const fn = (chave: string, p: Partial<FuncaoEditavel> = {}): FuncaoEditavel => ({
  chave,
  classeId: "c1",
  nome: "Tanque",
  rank: 5,
  padrao: false,
  ...p,
});

describe("versão da instância (D44 a D46)", () => {
  it("o editor parte da versão vigente; sem encontros, começa com um Chefe", () => {
    const { encontros, funcoes } = edicaoDaVigente(instanciaExemplo());
    expect(encontros.map((e) => [e.nome, e.multiplicador])).toEqual([["Guardião", 1.2]]);
    expect(funcoes.map((f) => [f.classeId, f.nome, f.rank, f.padrao])).toEqual([
      ["c1", "Tanque", 4, true],
      ["c2", "Suporte", 3, false],
    ]);
    expect(new Set([...encontros, ...funcoes].map((l) => l.chave)).size).toBe(3);
    const vazia = edicaoDaVigente(instanciaExemplo({ vigente: null }));
    expect(vazia.encontros.map((e) => e.nome)).toEqual(["Chefe"]);
    expect(vazia.funcoes).toEqual([]);
  });

  it("aponta cada pendência dos encontros no campo da linha", () => {
    expect(pendenciasEncontros([enc("a", "Chefe", 1.5)])).toEqual([]);
    expect(pendenciasEncontros([enc("a", " ", 0)]).map((p) => p.campo)).toEqual([
      campoEncontro("a", "nome"),
      campoEncontro("a", "multiplicador"),
    ]);
    expect(pendenciasEncontros([enc("a", "A", 1.234)])[0]?.mensagem).toContain("até 2 casas");
    const repetido = pendenciasEncontros([enc("a", "A", 1), enc("b", "a ", 2)]);
    expect(repetido).toEqual([
      { campo: campoEncontro("b", "nome"), mensagem: "Já existe um encontro com este nome." },
    ]);
  });

  it("aponta classe, nome, rank, nome repetido e padrão duplicado nas funções", () => {
    expect(pendenciasFuncoes([fn("a", { padrao: true })])).toEqual([]);
    const p = pendenciasFuncoes([
      fn("a", { rank: 6, padrao: true }),
      fn("b", { nome: "tanque", rank: 2, padrao: true }),
      fn("c", { classeId: "", nome: "" }),
    ]);
    expect(p.map((x) => x.campo)).toEqual([
      campoFuncao("a", "rank"),
      campoFuncao("b", "nome"),
      campoFuncao("b", "padrao"),
      campoFuncao("c", "classe"),
      campoFuncao("c", "nome"),
    ]);
  });

  it("o corpo leva o multiplicador em centésimos e os nomes sem espaços", () => {
    expect(corpoVersao([enc("a", " Chefe ", 1.5)], [fn("b", { nome: " Tanque", padrao: true })])).toEqual({
      encontros: [{ nome: "Chefe", multiplicadorCentesimos: 150 }],
      funcoes: [{ classeId: "c1", nome: "Tanque", rank: 5, padrao: true }],
    });
  });
});
