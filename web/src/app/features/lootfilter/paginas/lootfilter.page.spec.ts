import { TestBed } from "@angular/core/testing";
import { LootfilterPage } from "./lootfilter.page";

describe("LootfilterPage", () => {
  function montar(): HTMLElement {
    const fixture = TestBed.createComponent(LootfilterPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it("baixa o programa da última release, sem versão fixa no endereço", () => {
    const el = montar();
    expect(el.querySelector('[data-testid="lootfilter-baixar"]')?.getAttribute("href")).toBe(
      "https://github.com/rafaelkamimura/rolootfilter/releases/latest/download/RO.Loot.Filter.exe",
    );
    expect(el.querySelector('[data-testid="lootfilter-release"]')?.getAttribute("href")).toBe(
      "https://github.com/rafaelkamimura/rolootfilter/releases/latest",
    );
  });

  it("ensina a instalar na ordem: fechar o jogo antes de aplicar", () => {
    const passos = Array.from(montar().querySelectorAll('[data-testid="lootfilter-passos"] li')).map(
      (li) => li.textContent ?? "",
    );
    const fechar = passos.findIndex((p) => p.includes("Feche o jogo"));
    const aplicar = passos.findIndex((p) => p.includes("APPLY"));
    expect(passos.length).toBe(6);
    expect(fechar).toBeGreaterThan(-1);
    expect(aplicar).toBeGreaterThan(fechar);
  });
});
