import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { modeloDeGrupo } from "../data/modelo-grupo.modelos.spec";
import { botao, configurar, esperar } from "./grupos-teste.spec";
import { RepetirGrupoPage } from "./repetir-grupo.page";

function iniciar(entradas: { grupo?: string; run?: string }) {
  const ctx = configurar();
  const f = TestBed.createComponent(RepetirGrupoPage);
  for (const [nome, valor] of Object.entries(entradas)) f.componentRef.setInput(nome, valor);
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  f.autoDetectChanges();
  return { ...ctx, f, el };
}

const modeloPedido =
  (parametro: "grupo" | "run", id: string) =>
  (r: { url: string; params: { get(n: string): string | null } }) =>
    r.url === "/api/gestao/grupos/modelo" && r.params.get(parametro) === id;

describe("RepetirGrupoPage", () => {
  afterEach(() => document.querySelectorAll("app-repetir-grupo-page").forEach((e) => e.remove()));

  it("a partir de um grupo: mostra as vagas e quem ficou de fora, valida a data e cria o grupo", async () => {
    const { http, el, avisar } = iniciar({ grupo: "g-1" });
    const navegar = spyOn(TestBed.inject(Router), "navigate").and.resolveTo(true);
    await esperar();
    http.expectOne(modeloPedido("grupo", "g-1")).flush(modeloDeGrupo);
    await esperar();

    expect(el.querySelector("[data-testid='grupos-modelo-origem']")?.textContent).toContain(
      "a partir do grupo de 13/12/2026 20:30",
    );
    const vagas = el.querySelectorAll("[data-testid='grupos-modelo-vagas'] > li");
    expect(vagas.length).toBe(12);
    expect(vagas[0]!.textContent).toContain("Obrigatória · Mestre Celestial (importância 5)");
    expect(vagas[0]!.textContent).toContain("Ana-MTK (Ana)");
    expect(vagas[1]!.textContent).toContain("Sem personagem");
    expect(el.textContent).toContain("Beto-GX: o personagem está inativo.");

    // Sem data: o botão não fica desabilitado; mostra o erro e leva o foco ao campo.
    const horario = el.querySelector<HTMLInputElement>("[data-testid='grupos-modelo-horario']")!;
    botao(el, "Criar grupo").click();
    await esperar();
    expect(el.textContent).toContain("Informe a data e a hora.");
    expect(document.activeElement).toBe(horario);
    http.expectNone((r) => r.method === "POST");

    horario.value = "2099-12-16T21:00";
    horario.dispatchEvent(new Event("input"));
    botao(el, "Criar grupo").click();
    const req = http.expectOne((r) => r.method === "POST" && r.url === "/api/gestao/grupos");
    expect(req.request.body.instanciaId).toBe("i-torre");
    expect(req.request.body.agendadoEm).toBe("2099-12-16T21:00:00-03:00");
    expect(req.request.body.vagas[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 5,
      personagemId: "p-ana",
    });
    req.flush({
      id: "g-2",
      agendadoEm: "2099-12-17T00:00:00.000Z",
      fechadoEm: null,
      canceladoEm: null,
      vagas: [],
    });
    await esperar();
    expect(avisar).toHaveBeenCalledWith("Grupo criado. Confira a escala.");
    expect(navegar).toHaveBeenCalledWith(["/gestao/grupos"], { queryParams: { grupo: "g-2" } });
    http.verify();
  });

  it("a partir de uma run: pede o modelo da run; o erro da criação fica na tela", async () => {
    const { http, el } = iniciar({ run: "r-1" });
    await esperar();
    http.expectOne(modeloPedido("run", "r-1")).flush({
      ...modeloDeGrupo,
      origem: { tipo: "RUN", id: "r-1", data: "2026-12-13T00:00:00.000Z" },
      fora: [],
    });
    await esperar();
    expect(el.querySelector("[data-testid='grupos-modelo-origem']")?.textContent).toContain(
      "a partir da run de 13/12/2026",
    );

    const horario = el.querySelector<HTMLInputElement>("[data-testid='grupos-modelo-horario']")!;
    horario.value = "2099-12-16T21:00";
    horario.dispatchEvent(new Event("input"));
    botao(el, "Criar grupo").click();
    http
      .expectOne((r) => r.method === "POST" && r.url === "/api/gestao/grupos")
      .flush(
        { message: "Use personagens ativos de jogadores vinculados." },
        { status: 400, statusText: "Bad Request" },
      );
    await esperar();
    expect(el.textContent).toContain("O grupo não foi criado");
    expect(el.textContent).toContain("Use personagens ativos de jogadores vinculados.");
    http.verify();
  });

  it("sem origem, explica de onde partir e não chama a API; instância desativada não mostra o formulário", async () => {
    const semOrigem = iniciar({});
    await esperar();
    expect(semOrigem.el.textContent).toContain("Falta escolher de onde partir");
    semOrigem.http.verify();
    semOrigem.el.remove();
    TestBed.resetTestingModule();

    const { http, el } = iniciar({ grupo: "g-1" });
    await esperar();
    http
      .expectOne(modeloPedido("grupo", "g-1"))
      .flush({ ...modeloDeGrupo, instancia: { ...modeloDeGrupo.instancia, ativa: false } });
    await esperar();
    expect(el.textContent).toContain("A instância está desativada");
    expect(el.querySelector("[data-testid='grupos-modelo-horario']")).toBeNull();
  });
});
