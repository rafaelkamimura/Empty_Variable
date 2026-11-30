import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { NAO_CONSIDERA } from "@betel/simulador";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import { ALVOS, RESPOSTA_BUILD, SITUACAO } from "../data/estimativa.fixture";
import type { RespostaSimulacao } from "../data/estimativa.modelos";
import { EstimativaPage } from "./estimativa.page";

const esperar = () => new Promise((r) => setTimeout(r));

const RESPOSTA: RespostaSimulacao = {
  tipo: "FISICO",
  porAcerto: { minimo: 1000, maximo: 2000, medio: 1500 },
  total: { minimo: 3000, maximo: 6000, medio: 4500 },
  detalhe: {
    ataqueDeAtributos: 700,
    ataqueDaArma: { minimo: 500, maximo: 800 },
    amplificacao: 43,
    modificadorElementalPct: 100,
    penalidadeDeTamanhoPct: 100,
    defesa: 410,
    passaPelaDefesaPct: 54.44,
    defesaDeAtributos: 170,
    resistencia: 300,
    passaPelaResistenciaPct: 65.71,
  },
  contraHp: { hp: 300_000_000, pctMinimo: 0.001, pctMaximo: 0.002, usosMinimo: 50_000, usosMaximo: 100_000 },
};

describe("EstimativaPage (D57, D59)", () => {
  let perguntar: jasmine.Spy;

  async function abrir(personagem?: string, papel = "MEMBRO") {
    perguntar = jasmine.createSpy("perguntar").and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: Confirmacao, useValue: { perguntar } },
        { provide: AuthService, useValue: { usuario: signal({ papel }) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(EstimativaPage);
    if (personagem) f.componentRef.setInput("personagem", personagem);
    f.autoDetectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    http.expectOne("/api/vinculo").flush(SITUACAO);
    http.expectOne("/api/simulador/alvos").flush(ALVOS);
    await esperar();
    const sel = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s);
    const texto = (s: string) => (sel(s)?.textContent ?? "").replace(/\s+/g, " ");
    /** Controle pelo rótulo do ui-campo. */
    const campo = <T extends HTMLElement = HTMLInputElement>(rotulo: string) =>
      Array.from(el.querySelectorAll("label")).find((l) => l.textContent?.trim() === rotulo)
        ?.control as T | null;
    const mudar = async (rotulo: string, valor: string) => {
      const c = campo<HTMLInputElement | HTMLSelectElement>(rotulo)!;
      c.value = valor;
      c.dispatchEvent(new Event(c instanceof HTMLSelectElement ? "change" : "input"));
      await esperar();
    };
    const botao = (nome: string) =>
      Array.from(el.querySelectorAll("button")).find((b) => b.textContent?.trim().startsWith(nome))!;
    return { http, el, sel, texto, campo, mudar, botao };
  }

  afterEach(() => document.querySelectorAll("app-estimativa-page").forEach((e) => e.remove()));

  it("diz que é uma estimativa e lista o que fica de fora", async () => {
    const { texto, sel } = await abrir();
    expect(texto('[data-testid="simulador-aviso-estimativa"]')).toContain("estimativa");
    for (const linha of NAO_CONSIDERA)
      expect(texto('[data-testid="simulador-nao-considera"]')).toContain(linha);
    expect(sel('[data-testid="simulador-resultado"]')).toBeNull();
  });

  it("escolher instância e chefe preenche o alvo; simular envia os vazios como zero e mostra o resultado", async () => {
    const { http, mudar, campo, texto, sel, botao } = await abrir("p-dk");
    expect(campo("FOR")?.value).toBe("142");
    expect(texto('[data-testid="simulador-nota-build"]')).toContain(
      "Arma: Espada de Duas Mãos +12 · Grau A.",
    );

    await mudar("Instância", "i-covil");
    expect(sel('[data-testid="simulador-sem-chefes"]')).not.toBeNull();
    await mudar("Instância", "i-torre");
    await mudar("Chefe", "20996");
    expect(campo("DEF")?.value).toBe("410");
    expect(texto('[data-testid="simulador-nota-alvo"]')).toContain("Raça: Demônio.");
    expect(texto('[data-testid="simulador-observacao-chefe"]')).toContain("Andar 25.");

    await mudar("VIT", "");
    await mudar("% da habilidade", "500");
    botao("Simular").click();
    const pedido = http.expectOne("/api/simulador/simular");
    expect(pedido.request.body.alvo.vit).toBe(0);
    expect(pedido.request.body.habilidade).toEqual({ pct: 500, acertos: 1 });
    expect(pedido.request.body.arma.refino).toBe(12);
    pedido.flush(RESPOSTA);
    await esperar();
    expect(texto('[data-testid="simulador-resultado"]')).toMatch(/3[.,]000 a 6[.,]000/);
    expect(texto('[data-testid="simulador-resultado"]')).toContain("sem contar cura nem regeneração");
  });

  it("com a build importada parte com os efeitos; mostra o aplicado e o ignorado e oferece as habilidades", async () => {
    const { http, sel, texto, campo, mudar, botao, el } = await abrir("p-sage");
    expect(sel('[data-testid="simulador-nota-efeitos"]')).not.toBeNull();
    expect(campo("FOR")).toBeFalsy();
    botao("Simular").click();
    const pedido = http.expectOne("/api/simulador/simular-build");
    expect(pedido.request.body.personagemId).toBe("p-sage");
    pedido.flush(RESPOSTA_BUILD);
    await esperar();
    expect(sel('[data-testid="simulador-resultado"]')).toBeNull();
    expect(texto('[data-testid="simulador-resultado-build"]')).toContain(
      "Ana-Sage · Feiticeiro 105/50 contra Naght Sieger",
    );
    expect(texto('[data-testid="simulador-aplicados"]')).toContain(
      "Arma: Livro Feiticeiro do Éden +7 — ATQM +180, Dano mágico % +5",
    );
    expect(texto('[data-testid="simulador-aplicados"]')).toContain("Arma, carta: Carta Poring");
    expect(texto('[data-testid="simulador-ignorados"]')).toContain(
      "ATQ de maestria não entra na conta com a build",
    );
    expect(texto('[data-testid="simulador-origem-motor"]')).toContain("versão 5c9afd7");

    await mudar("Habilidade", "Cold Bolt==10");
    botao("Simular").click();
    const segundo = http.expectOne("/api/simulador/simular-build");
    expect(segundo.request.body.habilidade).toBe("Cold Bolt==10");
    segundo.flush({ message: "Nível do alvo inválido." }, { status: 400, statusText: "Bad Request" });
    await esperar();
    expect(el.querySelector('ui-aviso[role="alert"]')?.textContent).toContain("Nível do alvo");
    expect(sel('[data-testid="simulador-resultado-build"]')).toBeNull();

    const caixa = el.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    caixa.checked = false;
    caixa.dispatchEvent(new Event("change"));
    await esperar();
    expect(campo("FOR")).toBeTruthy();
  });

  it("a busca sem nome mostra o erro no campo, com foco; o erro da API também fica no campo", async () => {
    const { http, campo, mudar, botao } = await abrir();
    botao("Buscar pelo nome").click();
    await esperar();
    const nome = campo("Nome do monstro")!;
    expect(nome.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(nome);
    http.expectNone((r) => r.url === "/api/simulador/monstros");

    await mudar("ID do monstro no jogo", "5");
    botao("Buscar monstro").click();
    http
      .expectOne("/api/simulador/monstros/5")
      .flush(
        { message: "Monstro não encontrado na Divine Pride." },
        { status: 404, statusText: "Not Found" },
      );
    await esperar();
    await esperar();
    const id = campo("ID do monstro no jogo")!;
    expect(id.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(id);
  });

  it("o gestor remove o chefe da instância só depois de confirmar", async () => {
    const { http, mudar, botao } = await abrir(undefined, "GESTOR");
    await mudar("Instância", "i-torre");
    await mudar("Chefe", "20996");
    perguntar.and.resolveTo(false);
    botao("Remover Naght Sieger").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledTimes(1);
    http.expectNone((r) => r.method === "DELETE");
    perguntar.and.resolveTo(true);
    botao("Remover Naght Sieger").click();
    await esperar();
    http.expectOne("/api/simulador/instancias/i-torre/chefes/20996").flush({});
    await esperar();
    http.expectOne("/api/simulador/alvos").flush(ALVOS);
  });
});
