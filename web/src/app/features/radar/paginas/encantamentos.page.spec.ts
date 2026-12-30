import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { CHAVE_DOS_CRAFTS } from "../data/crafts";
import { CHAVE_DAS_ESCOLHAS } from "../data/escolhas";
import { indiceDeExemplo, manifestoDeExemplo, simuladorDeExemplo } from "../data/radar.exemplo";
import { EncantamentosPage } from "./encantamentos.page";

const esperar = () => new Promise((r) => setTimeout(r));
const texto = (e: Element | null | undefined): string => e?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const textos = (el: Element, seletor: string): string[] =>
  Array.from(el.querySelectorAll(seletor)).map(texto);

async function abrir(endereco: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [{ path: "radar/encantamentos", component: EncantamentosPage }],
        withComponentInputBinding(),
      ),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopAnimations(),
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(endereco);
  http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
  http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
  http.expectOne("/api/radar/simulador").flush(simuladorDeExemplo());
  await esperar();
  harness.detectChanges();
  const el = harness.routeNativeElement as HTMLElement;
  const area = (id: string): HTMLElement => {
    const achado = document.querySelector<HTMLElement>(`[data-testid=${id}]`);
    if (!achado) throw new Error(`Sem ${id} na tela`);
    return achado;
  };
  const depois = async () => {
    await esperar();
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  const clicar = async (alvo: Element | null | undefined) => {
    if (!alvo) throw new Error("Nada para clicar");
    (alvo as HTMLElement).click();
    await depois();
  };
  const escolher = async (id: string, valor: string) => {
    const campo = area(id) as HTMLSelectElement;
    campo.value = valor;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
    await depois();
  };
  return { el, area, clicar, escolher, depois, router: TestBed.inject(Router) };
}

describe("Página de encantamentos", () => {
  beforeEach(() => {
    localStorage.removeItem(CHAVE_DAS_ESCOLHAS);
    localStorage.removeItem(CHAVE_DOS_CRAFTS);
  });
  afterEach(() => localStorage.removeItem(CHAVE_DAS_ESCOLHAS));

  it("abre no primeiro sistema, com as ressalvas à vista", async () => {
    const { el, area } = await abrir("/radar/encantamentos");
    expect(textos(area("encantos-sistemas"), "h2")).toEqual(["1º tri/2027", "2º tri/2027"]);
    expect(texto(area("encantos-sistemas").querySelector("[aria-current]"))).toBe("Anéis Não confirmado");
    expect(texto(area("encantos-nao-confirmado"))).toBe("Não confirmado");
    const ressalvas = textos(area("encantos-ressalvas"), "li");
    expect(ressalvas).toEqual([
      "A chegada ao LATAM não está confirmada: 1º tri/2027, se vierem junto com o episódio.",
      "Chances inventadas.",
      "Os dados vêm do kRO e de outros servidores, salvo quando o texto cita o LATAM. A versão daqui pode mudar.",
    ]);
    expect(area("encantos-ressalvas").closest("details")).toBeNull();
    expect(textos(el, "app-slot-encantar h3")).toEqual(["Slot 2", "Slot 1"]);
    expect(textos(el, "app-slot-encantar .estado")).toEqual(["Vazio", "Espera o slot 2"]);
  });

  it("sorteia, mostra o gasto e o resultado, e libera o slot seguinte", async () => {
    spyOn(Math, "random").and.returnValue(0.1);
    const { el, area, clicar } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo");
    await clicar(area("encantos-sortear"));
    expect(texto(area("encantos-atual"))).toBe("Fogo Nv 1");
    expect(texto(area("encantos-tentativas"))).toBe("1 tentativa");
    expect(textos(area("encantos-registros"), "li")).toEqual(["Slot 2: saiu Fogo Nv 1"]);
    expect(textos(el, "app-slot-encantar .estado")).toEqual(["Vazio"]);
    await clicar(area("encantos-subir"));
    expect(texto(area("encantos-atual"))).toBe("Fogo Nv 2");
    expect(textos(area("encantos-registros"), "li")[0]).toBe("Slot 2: subiu para Fogo Nv 2");
  });

  it("o foco não se perde quando o botão usado some", async () => {
    const { area, clicar } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo");
    area("encantos-sortear").focus();
    await clicar(area("encantos-sortear"));
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Slot 2");
  });

  it("repete até sair o que a pessoa quer, com a chance por volta", async () => {
    const { area, clicar, escolher } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo");
    await escolher("encantos-desejo", "gelo");
    expect(texto(area("encantos-volta"))).toBe("Chance por tentativa: 40%.");
    await clicar(area("encantos-repetir"));
    expect(texto(area("encantos-atual"))).toBe("Gelo Nv 1");
    expect(localStorage.getItem(CHAVE_DAS_ESCOLHAS)).toContain('"gelo"');
  });

  it("escolha: cada opção mostra o efeito; o sistema sem reset recomeça em outra peça", async () => {
    const { el, area, clicar } = await abrir("/radar/encantamentos?sistema=arma-de-exemplo");
    const opcoes = area("encantos-opcoes").querySelectorAll("button");
    expect(Array.from(opcoes).map(texto)).toEqual(["ComumComum +1"]);
    await clicar(opcoes[0]);
    expect(texto(area("encantos-atual"))).toBe("Comum Nv 1");
    const outra = Array.from(el.querySelectorAll("button")).find((b) => texto(b) === "Começar em outra peça");
    await clicar(outra);
    expect(textos(el, "app-slot-encantar .estado")).toEqual(["Vazio"]);
  });

  it("troca de sistema pelo endereço e lembra o último", async () => {
    const { el, escolher, router } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo");
    await escolher("encantos-escolher-sistema", "arma-de-exemplo");
    expect(router.url).toBe("/radar/encantamentos?sistema=arma-de-exemplo");
    expect(texto(el.querySelector("app-cabecalho-sistema h2"))).toBe("Arma de Exemplo");
    await router.navigateByUrl("/radar/encantamentos");
    await esperar();
    expect(texto(el.querySelector("app-cabecalho-sistema h2"))).toBe("Arma de Exemplo");
  });

  it("como conseguir a peça, comprando ou fabricando os materiais", async () => {
    const { el, clicar } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo");
    const obter = el.querySelector("app-obter-peca") as HTMLElement;
    const custo = () => textos(obter, "[data-testid=encantos-custo] li");
    expect(custo()).toEqual(["1.000z", "3 Pedra de Exemplo"]);
    const fabricando = Array.from(obter.querySelectorAll("button")).find((b) => texto(b) === "Fabricando");
    await clicar(fabricando);
    expect(custo()).toEqual(["1.300z", "30 Pó de Exemplo"]);
  });

  it("a ficha do item abre pelo endereço, segue para outro item e volta", async () => {
    const { area, clicar, router } = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo&item=900002");
    const painel = () => document.querySelector("app-ficha-item") as HTMLElement;
    expect(texto(area("ficha-item-receita"))).toContain("Como fabricar 1100z10 Pó de Exemplo");
    await clicar(area("ficha-item-receita").querySelector("a"));
    expect(router.url).toContain("item=900001");
    expect(texto(area("ficha-item-origens"))).toContain("Drop Masmorra de Exemplo");
    expect(texto(area("ficha-item-origens"))).toContain("Monstro de Exemplo");
    expect(texto(area("ficha-item-origens"))).toContain("As chances são do kRO");
    const voltar = Array.from(painel().querySelectorAll("a")).find((a) => texto(a).startsWith("Voltar"));
    expect(texto(voltar)).toBe("Voltar a Pedra de Exemplo");
    await clicar(voltar);
    expect(router.url).toContain("item=900002");
    expect(texto(painel())).not.toContain("Voltar a");
  });

  it("meta e custo: a média aparece já, e a variação depois de simular", async () => {
    const { el, area, clicar, depois } = await abrir(
      "/radar/encantamentos?sistema=aneis-de-exemplo&modo=custo",
    );
    expect(texto(area("encantos-modos").querySelector("[aria-current]"))).toBe("Meta e custo");
    expect(texto(area("meta-numeros"))).toBe(
      "10.500z cobrado pelos NPCs 5,0 voltas até sair tudo, com 4,0 resets",
    );
    const linhas = () =>
      Array.from(area("meta-materiais").querySelectorAll("tbody tr")).map((tr) => textos(tr, "td"));
    expect(linhas()[1]).toEqual(["Pó de Exemplo", "10", "calculando", "calculando"]);
    await new Promise((r) => setTimeout(r, 400));
    await depois();
    expect(linhas()[1]?.[2]).toMatch(/^\d+$/);
    // Aceitar também a SOR deixa o sorteio certo: some a variação e não há mais reset.
    const slot1 = el.querySelector("app-slot-meta[aria-label='Slot 1']") as HTMLElement;
    await clicar(Array.from(slot1.querySelectorAll("button")).find((b) => texto(b).startsWith("SOR")));
    expect(texto(area("meta-numeros"))).toBe("500z cobrado pelos NPCs");
    expect(linhas()).toEqual([
      ["Zeny", "500z"],
      ["Pó de Exemplo", "2"],
      ["Pedra de Exemplo", "1"],
    ]);
  });

  it("meta e custo: o que não dá para alcançar é explicado, e o modo segue ao trocar de sistema", async () => {
    const { el, area, clicar, escolher, router } = await abrir(
      "/radar/encantamentos?sistema=aneis-de-exemplo&modo=custo",
    );
    for (const caixa of Array.from(el.querySelectorAll<HTMLInputElement>("app-slot-meta input"))) {
      await clicar(caixa);
    }
    expect(texto(el.querySelector(".conta"))).toContain("Inclua pelo menos um slot na conta.");
    await escolher("encantos-escolher-sistema", "arma-de-exemplo");
    expect(router.url).toBe("/radar/encantamentos?sistema=arma-de-exemplo&modo=custo");
    await escolher("meta-alvo", "2");
    expect(textos(area("meta-materiais"), "tbody td")).toEqual(["Pó de Exemplo", "3"]);
  });
});
