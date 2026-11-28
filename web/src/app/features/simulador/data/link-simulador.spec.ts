import { lerLinkColado } from "./link-simulador";

describe("lerLinkColado (D62)", () => {
  const LINK = "https://simulador.latam-tools.com.br/s/N4IgTokenDeTeste.-$/";

  it("aceita só os dois endereços do simulador, já limpos", () => {
    expect(lerLinkColado(`  ${LINK}  `)).toEqual({ link: LINK });
    expect(lerLinkColado(`<${LINK}>`)).toEqual({ link: LINK });
    expect(lerLinkColado("short.latam-tools.com.br/Ukxuq4")).toEqual({
      link: "short.latam-tools.com.br/Ukxuq4",
    });
    expect(lerLinkColado("https://simulador.latam-tools.com.br/#/?b=abc")).toEqual({
      link: "https://simulador.latam-tools.com.br/#/?b=abc",
    });
  });

  it("explica o que corrigir: vazio, outro endereço e link grande demais", () => {
    const vazio = lerLinkColado("   ");
    expect("erro" in vazio && vazio.erro).toContain("Cole o link");
    for (const fora of [
      "https://exemplo.com/s/abc/",
      "https://simulador.latam-tools.com.br.exemplo.com/s/abc/",
      "https://exemplo.com/?u=simulador.latam-tools.com.br",
      "isto não é um link",
    ]) {
      const lido = lerLinkColado(fora);
      expect("erro" in lido && lido.erro).toContain("não é do simulador");
    }
    const grande = lerLinkColado(`https://simulador.latam-tools.com.br/s/${"A".repeat(70_000)}/`);
    expect("erro" in grande && grande.erro).toContain("grande demais");
  });
});
