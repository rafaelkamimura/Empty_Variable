import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { Confirmacao } from "../../../core/confirmacao";
import type { SituacaoVinculo } from "../../../shared/dominio/vinculo";
import {
  CHAVE_BUILD,
  CHAVE_MONSTRO,
  CHAVE_PERSONAGEM_ABERTO,
  type InstanciaDoHub,
} from "../data/hub.modelos";
import { SimuladorPage } from "./simulador.page";

const esperar = () => new Promise((r) => setTimeout(r));

const SITUACAO: SituacaoVinculo = {
  jogador: {
    id: "j1",
    apelido: "Ana",
    personagens: [
      { id: "p-antigo", nome: "Ana-Antiga", ativo: true, nivelBase: 200, equipamentos: {} },
      { id: "p-dk", nome: "Ana-DK", ativo: true, nivelBase: 250, equipamentos: {} },
      { id: "p-sage", nome: "Ana-Sage", ativo: true, nivelBase: 105, equipamentos: {} },
      { id: "p-fora", nome: "Ana-Inativa", ativo: false, nivelBase: 1, equipamentos: {} },
    ],
  },
  solicitacao: null,
};

const INSTANCIAS: InstanciaDoHub[] = [
  { id: "i-covil", nome: "Covil de Vermes", nivelMinimo: 140, chefes: [] },
  {
    id: "i-torre",
    nome: "Torre da Constelação",
    nivelMinimo: 240,
    chefes: [
      {
        idMonstro: 990001,
        nome: "Rainha Verme",
        observacao: null,
        fonte: null,
        monstro: null,
        noSimulador: false,
      },
      {
        idMonstro: 20996,
        nome: "Naght Sieger",
        observacao: null,
        fonte: null,
        monstro: null,
        noSimulador: true,
      },
    ],
  },
];

describe("SimuladorPage (D61, D62)", () => {
  const CHAVES = [CHAVE_BUILD, CHAVE_MONSTRO, CHAVE_PERSONAGEM_ABERTO, "ro-set-compare"];
  let perguntar: jasmine.Spy;

  async function abrir(personagem?: string) {
    perguntar = jasmine.createSpy("perguntar").and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: Confirmacao, useValue: { perguntar } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(SimuladorPage);
    if (personagem) f.componentRef.setInput("personagem", personagem);
    f.autoDetectChanges();
    http.expectOne("/api/vinculo").flush(SITUACAO);
    http.expectOne("/api/simulador/alvos").flush({ divinePride: false, instancias: INSTANCIAS });
    http
      .match((p) => p.url.endsWith("simulador-latam/origem.json"))
      .forEach((p) => p.flush({ imagens: null }));
    await esperar();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const sel = <T extends Element = HTMLElement>(s: string) => el.querySelector<T & Element>(s) as T | null;
    const nota = () => sel('[data-testid="simulador-nota"]')?.textContent?.trim() ?? "";
    const clicar = async (testid: string) => {
      sel<HTMLButtonElement>(`[data-testid="${testid}"]`)!.click();
      await esperar();
    };
    return { f, c: f.componentInstance, http, el, sel, nota, clicar };
  }

  beforeEach(() => CHAVES.forEach((chave) => localStorage.removeItem(chave)));
  afterEach(() => {
    CHAVES.forEach((chave) => localStorage.removeItem(chave));
    document.querySelectorAll("app-simulador-page").forEach((e) => e.remove());
  });

  it("carrega o simulador servido pelo sistema e só lista instâncias com chefes e personagens ativos", async () => {
    const { el, sel } = await abrir();
    expect(sel('[data-testid="simulador-quadro"]')?.getAttribute("src")).toContain(
      "simulador-latam/index.html",
    );
    const [personagem, instancia, chefe] = Array.from(el.querySelectorAll("select"));
    expect(Array.from(personagem!.options).map((o) => o.text)).toEqual(["Ana-Antiga", "Ana-DK", "Ana-Sage"]);
    expect(Array.from(instancia!.options).map((o) => o.text)).toEqual(["Torre da Constelação"]);
    expect(chefe!.value).toBe("20996");
    expect(chefe!.options[0]!.disabled).toBeTrue();
    expect(el.textContent).toContain("licença MIT");
  });

  it("abre a build do personagem pedido na URL: grava o rascunho do simulador e limpa a comparação", async () => {
    localStorage.setItem("ro-set-compare", "{}");
    const { http, nota, el } = await abrir("p-sage");
    http.expectOne("/api/simulador/personagens/p-sage/build").flush({
      personagem: { id: "p-sage", nome: "Ana-Sage" },
      build: { class: 8, level: 105 },
      avisos: ["aviso"],
    });
    await esperar();
    expect(JSON.parse(localStorage.getItem(CHAVE_BUILD) ?? "")).toEqual({ class: 8, level: 105 });
    expect(localStorage.getItem("ro-set-compare")).toBeNull();
    expect(localStorage.getItem(CHAVE_PERSONAGEM_ABERTO)).toBe("p-sage");
    expect(nota()).toBe("Build de Ana-Sage aberta no simulador.");
    expect(el.querySelector('[data-testid="simulador-avisos"]')?.textContent).toContain("aviso");
  });

  it("aponta o chefe como alvo do simulador", async () => {
    const { clicar, nota } = await abrir();
    await clicar("simulador-usar-alvo");
    expect(localStorage.getItem(CHAVE_MONSTRO)).toBe("20996");
    expect(nota()).toBe("Alvo do simulador: Naght Sieger.");
  });

  it("grava na ficha a build do simulador e pede confirmação se ela veio de outro personagem", async () => {
    const { c, http, clicar, nota, el } = await abrir();
    await clicar("simulador-salvar-build");
    expect(nota()).toContain("ainda não tem uma build");

    localStorage.setItem(CHAVE_BUILD, JSON.stringify({ class: 8, level: 110 }));
    localStorage.setItem(CHAVE_PERSONAGEM_ABERTO, "p-dk");
    const personagem = el.querySelector("select")!;
    personagem.value = "p-sage";
    personagem.dispatchEvent(new Event("change"));
    perguntar.and.resolveTo(false);
    await clicar("simulador-salvar-build");
    expect(perguntar).toHaveBeenCalledTimes(1);
    expect(perguntar.calls.mostRecent().args[0].descricao).toContain("não foi aberta da ficha de Ana-Sage");
    http.expectNone("/api/simulador/personagens/p-sage/build");

    perguntar.and.resolveTo(true);
    const envio = c.salvar();
    await esperar();
    const pedido = http.expectOne("/api/simulador/personagens/p-sage/build");
    expect(pedido.request.method).toBe("POST");
    expect(pedido.request.body).toEqual({ build: { class: 8, level: 110 } });
    pedido.flush({
      personagem: { id: "p-sage", nome: "Ana-Sage", nivelBase: 110, classe: "Feiticeiro" },
      equipamentos: 9,
      buildInteira: true,
      avisos: [],
    });
    await envio;
    await esperar();
    expect(nota()).toBe("Ficha de Ana-Sage atualizada: Feiticeiro, nível 110, 9 equipamento(s).");
    expect(localStorage.getItem(CHAVE_PERSONAGEM_ABERTO)).toBe("p-sage");

    const falha = c.salvar();
    http
      .expectOne("/api/simulador/personagens/p-sage/build")
      .flush(
        { message: "O simulador não devolveu uma build válida." },
        { status: 400, statusText: "Bad Request" },
      );
    await falha;
    await esperar();
    expect(nota()).toContain("não devolveu uma build válida");
  });

  describe("link do simulador público (D62)", () => {
    const TOKEN = "N4IgTokenDeTeste.-$";
    const LINK = `https://simulador.latam-tools.com.br/s/${TOKEN}/`;
    const IMPORTADA = JSON.stringify({ class: 8, level: 105 });
    /** Faz o papel da interface do simulador: grava o rascunho da build que abriu. */
    const interfaceGrava = () => setTimeout(() => localStorage.setItem(CHAVE_BUILD, IMPORTADA));

    async function colar(sel: (s: string) => HTMLElement | null, texto: string) {
      const campo = sel('[data-testid="simulador-link"]') as HTMLInputElement;
      campo.value = texto;
      campo.dispatchEvent(new Event("input"));
      await esperar();
      return campo;
    }

    it("recusa outro endereço junto do campo, com o foco nele, sem chamar a API", async () => {
      const { sel, http, clicar } = await abrir();
      const campo = await colar(sel, "https://exemplo.com/s/abc/");
      await clicar("simulador-importar-link");
      expect(campo.getAttribute("aria-invalid")).toBe("true");
      expect(document.activeElement).toBe(campo);
      const erro = document.getElementById(campo.getAttribute("aria-describedby")!.split(" ").pop()!);
      expect(erro?.textContent).toContain("não é do simulador");
      http.expectNone("/api/simulador/link");
    });

    it("abre a build do link: a API confere, a interface recebe o token e a build fica sem ficha", async () => {
      localStorage.setItem(CHAVE_PERSONAGEM_ABERTO, "p-sage");
      localStorage.setItem("ro-set-compare", "{}");
      const { c, sel, http, nota, el } = await abrir();
      const campo = await colar(sel, ` ${LINK} `);
      const importacao = c.importar();
      const pedido = http.expectOne("/api/simulador/link");
      expect(pedido.request.body).toEqual({ link: LINK });
      pedido.flush({ token: TOKEN, personalizados: true });
      await esperar();
      // O quadro já carregado troca de endereço sem entrada no histórico; o endereço novo leva o token.
      expect((c as unknown as { endereco: () => string }).endereco()).toContain(`#/?b=${TOKEN}`);
      interfaceGrava();
      await importacao;
      await esperar();
      expect(perguntar).not.toHaveBeenCalled();
      expect(localStorage.getItem(CHAVE_BUILD)).toBe(IMPORTADA);
      expect(localStorage.getItem(CHAVE_PERSONAGEM_ABERTO)).toBeNull();
      expect(localStorage.getItem("ro-set-compare")).toBeNull();
      expect(campo.value).toBe("");
      expect(nota()).toContain("ainda não está em nenhuma ficha");
      expect(el.querySelector('[data-testid="simulador-avisos"]')?.textContent).toContain(
        "itens personalizados",
      );
    });

    it("pergunta antes de trocar um rascunho com trabalho não gravado; o inicial da interface troca direto", async () => {
      const { c, sel, http } = await abrir();
      perguntar.and.resolveTo(false);
      const mexida = JSON.stringify({ class: 8, level: 110 });
      localStorage.setItem(CHAVE_BUILD, mexida);
      await colar(sel, LINK);
      await c.importar();
      expect(perguntar).toHaveBeenCalledTimes(1);
      expect(perguntar.calls.mostRecent().args[0].descricao).toContain(
        "o que não foi gravado numa ficha se perde",
      );
      http.expectNone("/api/simulador/link");
      expect(localStorage.getItem(CHAVE_BUILD)).toBe(mexida);

      const inicial = JSON.stringify({ class: 1, level: 99 });
      localStorage.setItem(CHAVE_BUILD, inicial);
      window.dispatchEvent(
        new StorageEvent("storage", { key: CHAVE_BUILD, oldValue: null, newValue: inicial }),
      );
      const importacao = c.importar();
      await esperar();
      http.expectOne("/api/simulador/link").flush({ token: TOKEN, personalizados: false });
      interfaceGrava();
      await importacao;
      expect(perguntar).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem(CHAVE_BUILD)).toBe(IMPORTADA);
    });

    it("mostra o erro da API junto do campo e não mexe no rascunho", async () => {
      const { c, sel, http } = await abrir();
      const rascunho = JSON.stringify({ class: 8, level: 110 });
      localStorage.setItem(CHAVE_BUILD, rascunho);
      const campo = await colar(sel, "https://short.latam-tools.com.br/Ukxuq4");
      const importacao = c.importar();
      await esperar();
      http
        .expectOne("/api/simulador/link")
        .flush(
          { message: "Não foi possível abrir o link curto agora. Tente o link completo." },
          { status: 502, statusText: "Bad Gateway" },
        );
      await importacao;
      await esperar();
      expect(sel("app-link-simulador")?.textContent).toContain("Não foi possível abrir o link curto agora.");
      expect(localStorage.getItem(CHAVE_BUILD)).toBe(rascunho);
      expect(campo.value).toBe("https://short.latam-tools.com.br/Ukxuq4");
    });

    it("se a interface não abrir a build no prazo, devolve o rascunho que estava e avisa", async () => {
      const { c, sel, http, nota } = await abrir();
      const rascunho = JSON.stringify({ class: 8, level: 110 });
      localStorage.setItem(CHAVE_BUILD, rascunho);
      localStorage.setItem("ro-set-compare", "{}");
      localStorage.setItem(CHAVE_PERSONAGEM_ABERTO, "p-sage");
      c.prazoDoQuadroMs = 0;
      await colar(sel, LINK);
      const importacao = c.importar();
      await esperar();
      http.expectOne("/api/simulador/link").flush({ token: TOKEN, personalizados: false });
      await importacao;
      await esperar();
      expect(sel("app-link-simulador")?.textContent).toContain("não abriu a build do link");
      expect(localStorage.getItem(CHAVE_BUILD)).toBe(rascunho);
      expect(localStorage.getItem("ro-set-compare")).toBe("{}");
      expect(localStorage.getItem(CHAVE_PERSONAGEM_ABERTO)).toBe("p-sage");
      expect(nota()).toBe("");
    });
  });
});
