import {
  anuncioVazio,
  campoAnuncio,
  corpoAnuncio,
  efeitoDoAnuncio,
  MAXIMO_MENSAGEM_ANUNCIO,
  pendenciasAnuncio,
} from "./anuncios.modelos";

describe("Anúncios: regras do formulário", () => {
  const pronto = { titulo: "Pontos zerados", mensagem: "Os pontos foram refeitos.", mencionarTodos: false };

  it("rascunho vazio tem pendência no título e na mensagem", () => {
    expect(pendenciasAnuncio(anuncioVazio()).map((p) => p.campo)).toEqual([
      campoAnuncio.titulo,
      campoAnuncio.mensagem,
    ]);
  });

  it("rascunho preenchido não tem pendência", () => {
    expect(pendenciasAnuncio(pronto)).toEqual([]);
  });

  it("título curto demais ou longo demais é pendência", () => {
    expect(pendenciasAnuncio({ ...pronto, titulo: " ab " }).length).toBe(1);
    expect(pendenciasAnuncio({ ...pronto, titulo: "x".repeat(101) }).length).toBe(1);
  });

  it("mensagem acima do limite diz quanto ela tem", () => {
    const [p] = pendenciasAnuncio({ ...pronto, mensagem: "x".repeat(MAXIMO_MENSAGEM_ANUNCIO + 5) });
    expect(p?.campo).toBe(campoAnuncio.mensagem);
    expect(p?.mensagem).toContain("2005");
  });

  it("o corpo vai sem espaços nas pontas e com as quebras de linha", () => {
    expect(corpoAnuncio({ titulo: "  Aviso ", mensagem: "\nUm\n\nDois \n", mencionarTodos: true })).toEqual({
      titulo: "Aviso",
      mensagem: "Um\n\nDois",
      mencionarTodos: true,
    });
  });

  it("a confirmação diz se todos serão notificados", () => {
    expect(efeitoDoAnuncio({ ...pronto, mencionarTodos: true })).toContain("@everyone");
    expect(efeitoDoAnuncio(pronto)).toContain("Ninguém será notificado");
  });
});
