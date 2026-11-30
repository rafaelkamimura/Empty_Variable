import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AuthService } from "../../../core/auth.service";
import { PARAMETROS_V1 } from "../data/parametros.fixture";
import { ClassesPage } from "./classes.page";
import { JogadoresPage } from "./jogadores.page";
import { esperar, montar } from "./montar-pagina.spec";
import { ParametrosPage } from "./parametros.page";
import { SaldosPage } from "./saldos.page";

describe("páginas de cadastros da gestão", () => {
  afterEach(() =>
    document
      .querySelectorAll("app-classes-page, app-jogadores-page, app-parametros-page, app-saldos-page")
      .forEach((e) => e.remove()),
  );

  it("saldos: lista do maior para o menor e abre o histórico do jogador no painel", async () => {
    const { http, el, botao } = montar(SaldosPage);
    http.expectOne("/api/saldos").flush([{ jogadorId: "j1", apelido: "Ana", saldo: 1500 }]);
    await esperar();
    expect(el.querySelector('[data-testid="gestao-saldos"]')?.textContent).toContain("Ana");
    botao("Histórico").click();
    await esperar();
    http
      .expectOne("/api/extrato/j1")
      .flush({ jogador: { id: "j1", apelido: "Ana" }, saldo: 1500, lancamentos: [] });
    await esperar();
    expect(document.querySelector("ui-painel-lateral app-extrato")).not.toBeNull();
  });

  it("classes: o apelido abre no painel, com o atual preenchido; vazio remove", async () => {
    const { http, el, campo, digitar, botao } = montar(ClassesPage);
    http.expectOne("/api/classes").flush([
      { id: "m", nomeOficial: "Arcano", apelidoGrupo: "Magus", ativa: true, funcoes: [] },
      { id: "g", nomeOficial: "Executor", apelidoGrupo: null, ativa: false, funcoes: [] },
    ]);
    await esperar();
    expect(el.querySelector('[data-testid="gestao-classes"]')?.textContent).toContain("Inativa");
    botao("Apelido").click();
    await esperar();
    expect(campo("Apelido no grupo")?.value).toBe("Magus");
    await digitar("Apelido no grupo", " ");
    botao("Salvar apelido").click();
    const pedido = http.expectOne("/api/classes/m");
    expect(pedido.request.body).toEqual({ apelidoGrupo: null });
  });

  it("jogadores: rejeitar pede o motivo no campo, com foco; aprovar envia direto", async () => {
    TestBed.overrideProvider(AuthService, {
      useValue: { usuario: signal({ id: "eu" }), carregar: () => Promise.resolve() },
    });
    const { http, campo, digitar, botao } = montar(JogadoresPage);
    http
      .expectOne((r) => r.url === "/api/vinculo/solicitacoes")
      .flush([
        {
          id: "s1",
          status: "PENDENTE",
          motivo: null,
          apelidoProposto: "Lia",
          personagensNovos: ["Lia-MTK"],
          criadaEm: "2026-11-20T12:00:00.000Z",
          analisadaEm: null,
          usuario: { id: "u1", discordUsername: "lia", globalName: null },
          jogador: null,
        },
      ]);
    http.expectOne("/api/jogadores").flush([]);
    await esperar();
    const rejeitarNoPainel = () =>
      Array.from(document.querySelectorAll<HTMLButtonElement>("ui-painel-lateral button")).find(
        (b) => b.textContent?.trim() === "Rejeitar",
      )!;
    botao("Rejeitar").click();
    await esperar();
    rejeitarNoPainel().click();
    await esperar();
    const motivo = campo("Motivo")!;
    expect(motivo.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(motivo);
    http.expectNone("/api/vinculo/solicitacoes/s1/rejeitar");
    await digitar("Motivo", "Não é do grupo");
    rejeitarNoPainel().click();
    const pedido = http.expectOne("/api/vinculo/solicitacoes/s1/rejeitar");
    expect(pedido.request.body).toEqual({ motivo: "Não é do grupo" });
  });

  it("parâmetros: a versão igual à vigente avisa; mudada mostra a prévia, confirma e envia", async () => {
    const { http, el, perguntar, digitar, botao } = montar(ParametrosPage);
    http.expectOne("/api/config-pontuacao").flush([PARAMETROS_V1]);
    await esperar();
    expect(el.querySelector('[data-testid="gestao-versao-vigente"]')?.textContent).toBe("v1");
    botao("Nova versão").click();
    await esperar();
    botao("Criar versão v2").click();
    await esperar();
    expect(document.querySelector('ui-painel-lateral ui-aviso[role="alert"]')?.textContent).toContain(
      "igual à vigente",
    );
    expect(perguntar).not.toHaveBeenCalled();

    await digitar("B (pontos base)", "120");
    const celulas = document.querySelectorAll(
      '[data-testid="gestao-previa-parametros"] tbody tr:first-child td',
    );
    expect(Array.from(celulas).map((c) => c.textContent?.trim())).toEqual(["5", "300", "360"]);
    botao("Criar versão v2").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledTimes(1);
    const pedido = http.expectOne((r) => r.method === "POST" && r.url === "/api/config-pontuacao");
    expect(pedido.request.body).toEqual(
      jasmine.objectContaining({ base: 120, alphaCentesimos: 50, tetoCredoresBp: 5000 }),
    );
  });
});
