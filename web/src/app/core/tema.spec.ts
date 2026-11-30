import { TestBed } from "@angular/core/testing";
import { CHAVE_TEMA, escolhaTemaDe, Tema } from "./tema";

describe("Tema (§2.6)", () => {
  afterEach(() => {
    localStorage.removeItem(CHAVE_TEMA);
    delete document.documentElement.dataset["tema"];
  });

  it("valor desconhecido ou ausente vira o escuro", () => {
    expect(escolhaTemaDe(null)).toBe("escuro");
    expect(escolhaTemaDe("rosa")).toBe("escuro");
    expect(escolhaTemaDe("automatico")).toBe("automatico");
  });

  it("lê a escolha salva", () => {
    localStorage.setItem(CHAVE_TEMA, "claro");
    expect(TestBed.inject(Tema).escolha()).toBe("claro");
  });

  it("escolher aplica no <html> e salva", () => {
    const tema = TestBed.inject(Tema);
    tema.escolher("claro");
    expect(document.documentElement.dataset["tema"]).toBe("claro");
    expect(localStorage.getItem(CHAVE_TEMA)).toBe("claro");
    expect(tema.escolha()).toBe("claro");
  });
});
