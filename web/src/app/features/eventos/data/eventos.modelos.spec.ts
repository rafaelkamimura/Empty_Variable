import {
  alterado,
  atalhosDe,
  movido,
  paraConteudo,
  paraEdicao,
  pendenciasDoCabecalho,
  secaoNova,
} from "./eventos.modelos";
import { conteudoExemplo } from "./evento.fixture";

describe("eventos.modelos", () => {
  it("vai e volta entre o formato da API e o do editor sem perder nada", () => {
    expect(paraConteudo(paraEdicao(conteudoExemplo))).toEqual(conteudoExemplo);
  });

  it("no editor, cada linha tem a própria chave", () => {
    const edicao = paraEdicao(conteudoExemplo);
    const chaves = [...edicao.secoes.map((s) => s.chave), ...edicao.secoes[2]!.itens.map((i) => i.chave)];
    expect(new Set(chaves).size).toBe(chaves.length);
  });

  it("listas e notas são um item por linha, sem linhas vazias", () => {
    const edicao = paraEdicao(conteudoExemplo);
    const secao = edicao.secoes[0]!;
    const salvo = paraConteudo({
      ...edicao,
      titulo: "  Com espaços  ",
      secoes: [
        {
          ...secao,
          notas: "\nPrimeira\n  \nSegunda",
          itens: alterado(secao.itens, 0, { lista: " +3 \n\n+3\n+3 " }),
        },
      ],
    });
    expect(salvo.titulo).toBe("Com espaços");
    expect(salvo.secoes[0]!.itens[0]!.lista).toEqual(["+3", "+3", "+3"]);
    expect(salvo.secoes[0]!.notas).toEqual(["Primeira", "Segunda"]);
  });

  it("a chave nasce com quatro times; os outros blocos, com um item", () => {
    expect(secaoNova("chave").itens.length).toBe(4);
    expect(secaoNova("passos").itens.length).toBe(1);
  });

  it("mover devolve uma lista nova e respeita os limites", () => {
    const lista = ["a", "b", "c"];
    expect(movido(lista, 0, -1)).toBe(lista);
    expect(movido(lista, 2, 1)).toBe(lista);
    expect(movido(lista, 0, 1)).toEqual(["b", "a", "c"]);
    expect(lista).toEqual(["a", "b", "c"]);
  });

  it("só as seções com atalho entram no menu da página", () => {
    expect(atalhosDe(conteudoExemplo)).toEqual([
      { indice: 0, nome: "Pontuação" },
      { indice: 2, nome: "Mata-mata" },
    ]);
  });

  it("o título é obrigatório", () => {
    const edicao = paraEdicao(conteudoExemplo);
    expect(pendenciasDoCabecalho(edicao)).toEqual({});
    expect(pendenciasDoCabecalho({ ...edicao, titulo: " a " }).titulo).toContain("pelo menos 3");
  });
});
