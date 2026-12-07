import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { GestaoGruposPage } from "./gestao-grupos.page";
import { botao, configurar, esperar, grupoAberto, opcoes, outroGrupo } from "./grupos-teste.spec";

const passoAtual = (el: HTMLElement) =>
  el
    .querySelector(".mat-step-header[aria-selected=true]")
    ?.textContent?.trim()
    .replace(/^\d+\s*/, "");
const proximoDoPasso = (el: HTMLElement) => {
  const cabecalhos = Array.from(el.querySelectorAll(".mat-step-header"));
  const atual = cabecalhos.findIndex((c) => c.getAttribute("aria-selected") === "true");
  const acoes = el.querySelectorAll("ui-acoes-passo")[atual]!;
  return acoes.querySelector<HTMLButtonElement>("button:not([matStepperPrevious])")!;
};

function iniciar(grupo?: string, confirma = true) {
  const ctx = configurar(confirma);
  const f = TestBed.createComponent(GestaoGruposPage);
  if (grupo) f.componentRef.setInput("grupo", grupo);
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  f.autoDetectChanges();
  ctx.http.expectOne("/api/gestao/grupos").flush([grupoAberto, outroGrupo]);
  ctx.http.expectOne("/api/gestao/grupos/opcoes").flush(opcoes);
  return { ...ctx, f, el };
}

const linkDoGrupo = (el: HTMLElement, nome: string) =>
  Array.from(el.querySelectorAll<HTMLAnchorElement>("[data-testid='grupos-lista'] a")).find((a) =>
    a.textContent?.includes(nome),
  )!;

describe("GestaoGruposPage", () => {
  afterEach(() => document.querySelectorAll("app-gestao-grupos-page").forEach((e) => e.remove()));

  it("novo grupo: o Próximo não avança com pendência, mostra o erro e foca o campo; cria o grupo no fim", async () => {
    const { http, el, avisar } = iniciar();
    const navegar = spyOn(TestBed.inject(Router), "navigate").and.resolveTo(true);
    await esperar();
    expect(el.querySelector("[data-testid='grupos-lista']")?.textContent).toContain("Torre da Constelação");

    proximoDoPasso(el).click();
    await esperar();
    expect(passoAtual(el)).toBe("Instância");
    const instancia = el.querySelector<HTMLSelectElement>("app-novo-grupo select")!;
    expect(document.activeElement).toBe(instancia);
    expect(instancia.getAttribute("aria-invalid")).toBe("true");

    instancia.value = "i-torre";
    instancia.dispatchEvent(new Event("change"));
    proximoDoPasso(el).click();
    await esperar();
    expect(passoAtual(el)).toBe("Classes obrigatórias");

    // Reserva sem classe: o foco vai à classe dela.
    botao(el, "Adicionar vaga").click();
    await esperar();
    const reservas = () => el.querySelectorAll("app-reservas-grupo")[0]!;
    const classe = reservas().querySelector<HTMLSelectElement>("select")!;
    expect(document.activeElement).toBe(classe);
    proximoDoPasso(el).click();
    await esperar();
    expect(passoAtual(el)).toBe("Classes obrigatórias");
    expect(document.activeElement).toBe(classe);
    classe.value = "c-mtk";
    classe.dispatchEvent(new Event("change"));
    proximoDoPasso(el).click();
    await esperar();
    // Ainda falta a importância: o foco vai à primeira estrela.
    const estrelas = reservas().querySelectorAll<HTMLInputElement>("input[type=radio]");
    expect(document.activeElement).toBe(estrelas[0]!);
    estrelas[4]!.click();
    await esperar();
    proximoDoPasso(el).click();
    await esperar();
    expect(passoAtual(el)).toBe("Classes secundárias");
    expect(el.querySelector("[aria-label='Classes obrigatórias já escolhidas']")?.textContent).toContain(
      "Mestre Celestial (importância 5)",
    );
    proximoDoPasso(el).click();
    await esperar();

    const horario = el.querySelector<HTMLInputElement>("input[type=datetime-local]")!;
    horario.value = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    horario.dispatchEvent(new Event("input"));
    proximoDoPasso(el).click();
    await esperar();
    expect(passoAtual(el)).toBe("Revisão");
    expect(el.textContent).toContain("11 de 12 vagas");

    botao(el, "Confirmar e criar grupo").click();
    const req = http.expectOne((r) => r.method === "POST" && r.url === "/api/gestao/grupos");
    expect(req.request.body.instanciaId).toBe("i-torre");
    expect(req.request.body.vagas.length).toBe(12);
    expect(req.request.body.agendadoEm).toMatch(/-03:00$/);
    req.flush({ ...grupoAberto, id: "g-2" });
    await esperar();
    expect(avisar).toHaveBeenCalledWith("Grupo criado. Agora escale os personagens.");
    expect(navegar).toHaveBeenCalledWith(["/gestao/grupos"], { queryParams: { grupo: "g-2" } });
  });

  it("reservas: remover do meio e adicionar mantém a ordem, foca a nova e não herda o erro de outra", async () => {
    const { el } = iniciar();
    await esperar();
    const instancia = el.querySelector<HTMLSelectElement>("app-novo-grupo select")!;
    instancia.value = "i-torre";
    instancia.dispatchEvent(new Event("change"));
    proximoDoPasso(el).click();
    await esperar();
    const obrigatorias = () => el.querySelectorAll("app-reservas-grupo")[0]!;
    const linhas = () => Array.from(obrigatorias().querySelectorAll<HTMLElement>("[data-linha]"));
    const adicionar = () => botao(obrigatorias(), "Adicionar vaga");
    for (let i = 0; i < 3; i++) {
      adicionar().click();
      await esperar();
    }
    const [a, b, c] = linhas().map((l) => l.getAttribute("data-chave"));
    // A pessoa mexe na 2ª e sai do campo: o erro dela aparece.
    const classeB = linhas()[1]!.querySelector("select")!;
    classeB.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await esperar();
    expect(linhas()[1]!.textContent).toContain("Escolha a classe.");

    botao(linhas()[1]!, "Remover").click();
    await esperar();
    adicionar().click();
    await esperar();
    const chaves = linhas().map((l) => l.getAttribute("data-chave"));
    expect(chaves.slice(0, 2)).toEqual([a, c]);
    expect(chaves[2]).not.toBe(b);
    expect(linhas().map((l) => l.querySelector("legend")?.textContent)).toEqual([
      "Reserva 1",
      "Reserva 2",
      "Reserva 3",
    ]);
    // Foco no primeiro campo da reserva nova, que nasce sem erro.
    expect(document.activeElement).toBe(linhas()[2]!.querySelector("select"));
    expect(linhas()[2]!.querySelector(".ui-campo-erro")).toBeNull();

    // Uma obrigatória removida e uma secundária adicionada não compartilham o estado "tocado".
    botao(linhas()[0]!, "Remover").click();
    botao(linhas()[0]!, "Remover").click();
    botao(linhas()[0]!, "Remover").click();
    await esperar();
    proximoDoPasso(el).click();
    await esperar();
    const secundarias = el.querySelectorAll("app-reservas-grupo")[1]!;
    botao(secundarias, "Adicionar vaga").click();
    await esperar();
    expect(secundarias.querySelector(".ui-campo-erro")).toBeNull();
  });

  it("escala: Fechar grupo sem a obrigatória mostra o erro e foca a vaga; com ela, salva e fecha", async () => {
    const { http, el, avisar } = iniciar("g-1");
    await esperar();
    expect(el.querySelector("[data-testid='grupos-editor'] h2")?.textContent).toContain(
      "Torre da Constelação",
    );

    botao(el, "Fechar grupo").click();
    await esperar();
    const vaga1 = el.querySelector<HTMLSelectElement>("[data-vaga='0']")!;
    expect(document.activeElement).toBe(vaga1);
    expect(el.textContent).toContain("Preencha 1 vaga(s) obrigatória(s) para fechar o grupo.");
    http.expectNone((r) => r.method === "PATCH");

    // Só personagens da classe da reserva aparecem na obrigatória.
    const opcoesVaga = Array.from(vaga1.options).map((o) => o.textContent?.trim());
    expect(opcoesVaga).toEqual(["Vaga em aberto", "Ana-MTK · Ana", "Beto-MTK · Beto"]);
    vaga1.value = "p-ana";
    vaga1.dispatchEvent(new Event("change"));
    await esperar();
    botao(el, "Fechar grupo").click();
    const req = http.expectOne((r) => r.method === "PATCH" && r.url === "/api/gestao/grupos/g-1");
    expect(req.request.body.fechar).toBeTrue();
    expect(req.request.body.vagas[0].personagemId).toBe("p-ana");
    expect(req.request.body.ocupacaoAnterior[0]).toBeNull();
    req.flush({ ...grupoAberto, fechadoEm: "2026-11-23T15:00:00.000Z", vagas: req.request.body.vagas });
    await esperar();
    expect(avisar).toHaveBeenCalledWith("Grupo fechado.");
    expect(el.querySelector("[data-testid='grupos-lista']")?.textContent).toContain("Fechado");
    expect(el.querySelector("[data-vaga='0']")?.hasAttribute("disabled")).toBeTrue();
  });

  it("editar classes: troca a classe da vaga, tira quem não é dela e salva a composição com a escala", async () => {
    const { http, el, avisar } = iniciar("g-1");
    await esperar();
    const campo = (id: string) => el.querySelector<HTMLSelectElement>(`[data-campo='${id}']`)!;
    const vaga1 = () => el.querySelector<HTMLSelectElement>("[data-vaga='0']")!;
    vaga1().value = "p-ana";
    vaga1().dispatchEvent(new Event("change"));
    await esperar();
    expect(campo("vagas.0.classeId")).toBeNull();

    const editar = el.querySelector<HTMLButtonElement>("[data-testid='grupos-editar-classes']")!;
    expect(editar.getAttribute("aria-pressed")).toBe("false");
    editar.click();
    await esperar();
    expect(editar.getAttribute("aria-pressed")).toBe("true");
    expect(campo("vagas.0.tipo").value).toBe("OBRIGATORIA");
    expect(campo("vagas.0.classeId").value).toBe("c-mtk");
    // Vaga livre: só o tipo, sem classe nem importância.
    expect(campo("vagas.1.tipo").value).toBe("LIVRE");
    expect(campo("vagas.1.classeId")).toBeNull();

    campo("vagas.0.classeId").value = "c-ani";
    campo("vagas.0.classeId").dispatchEvent(new Event("change"));
    await esperar();
    expect(vaga1().value).toBe("");
    expect(el.querySelector("[data-testid='grupos-saidas']")?.textContent).toContain("Ana-MTK (vaga 1)");
    expect(Array.from(vaga1().options).map((o) => o.textContent?.trim())).toEqual([
      "Vaga em aberto",
      "Ana-Ani · Ana",
    ]);

    botao(el, "Salvar escala").click();
    const req = http.expectOne((r) => r.method === "PATCH" && r.url === "/api/gestao/grupos/g-1");
    expect(req.request.body.vagas[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-ani",
      importancia: 5,
      personagemId: null,
    });
    expect(req.request.body.composicaoAnterior[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 5,
    });
    req.flush({ ...grupoAberto, vagas: req.request.body.vagas });
    await esperar();
    expect(avisar).toHaveBeenCalledWith("Escala salva.");
    // Salvo: a edição fecha e a vaga mostra a classe nova.
    expect(campo("vagas.0.classeId")).toBeNull();
    expect(el.querySelector("[data-testid='grupos-saidas']")).toBeNull();
    expect(el.querySelector("[data-testid='grupos-editor']")?.textContent).toContain("Animista");
  });

  it("editar classes: reserva sem classe não salva, mostra o que falta e foca o campo", async () => {
    const { http, el } = iniciar("g-1");
    await esperar();
    const campo = (id: string) => el.querySelector<HTMLSelectElement>(`[data-campo='${id}']`)!;
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-editar-classes']")!.click();
    await esperar();
    campo("vagas.1.tipo").value = "SECUNDARIA";
    campo("vagas.1.tipo").dispatchEvent(new Event("change"));
    await esperar();
    expect(campo("vagas.1.classeId").getAttribute("aria-invalid")).not.toBe("true");

    botao(el, "Salvar escala").click();
    await esperar();
    http.expectNone((r) => r.method === "PATCH");
    expect(document.activeElement).toBe(campo("vagas.1.classeId"));
    expect(campo("vagas.1.classeId").getAttribute("aria-invalid")).toBe("true");
    expect(el.querySelector("ui-pendencias")?.textContent).toContain("Vaga 2: escolha a classe.");

    // Com pendência, a edição não fecha.
    botao(el, "Concluir a edição das classes").click();
    await esperar();
    expect(campo("vagas.1.classeId")).not.toBeNull();

    campo("vagas.1.classeId").value = "c-ani";
    campo("vagas.1.classeId").dispatchEvent(new Event("change"));
    const estrela = el.querySelector<HTMLInputElement>("[data-campo='vagas.1.importancia'][value='3']")!;
    estrela.click();
    await esperar();
    expect(el.querySelector("ui-pendencias")).toBeNull();
    botao(el, "Salvar escala").click();
    const req = http.expectOne((r) => r.method === "PATCH");
    expect(req.request.body.vagas[1]).toEqual({
      tipo: "SECUNDARIA",
      classeId: "c-ani",
      importancia: 3,
      personagemId: null,
    });
    req.flush({ ...grupoAberto, vagas: req.request.body.vagas });
  });

  it("cancelar grupo: pede confirmação, cancela e a escala fica só para leitura", async () => {
    const { http, el, avisar, perguntar } = iniciar("g-1");
    await esperar();
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-cancelar']")!.click();
    await esperar();
    expect(perguntar).toHaveBeenCalledWith(
      jasmine.objectContaining({ titulo: "Cancelar o grupo?", confirmar: "Cancelar grupo", perigo: true }),
    );
    const req = http.expectOne("/api/gestao/grupos/g-1/cancelar");
    expect(req.request.method).toBe("POST");
    req.flush({ ...grupoAberto, canceladoEm: "2026-11-23T15:00:00.000Z" });
    await esperar();
    expect(avisar).toHaveBeenCalledWith("Grupo cancelado.");
    expect(linkDoGrupo(el, "Torre da Constelação").textContent).toContain("Cancelado");
    const editor = el.querySelector("[data-testid='grupos-editor']")!;
    expect(editor.textContent).toContain("Cancelado");
    expect(el.querySelector("[data-vaga='0']")?.hasAttribute("disabled")).toBeTrue();
    expect(el.querySelector("[data-testid='grupos-cancelar']")).toBeNull();
    expect(el.querySelector("[data-testid='grupos-editar-classes']")).toBeNull();
    expect(botao(el, "Salvar escala")).toBeUndefined();
  });

  it("registrar run: o grupo fechado leva ao registro da run com o grupo", async () => {
    const ctx = configurar();
    const f = TestBed.createComponent(GestaoGruposPage);
    f.componentRef.setInput("grupo", "g-1");
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    f.autoDetectChanges();
    const fechado = { ...grupoAberto, fechadoEm: "2026-11-23T15:00:00.000Z" };
    ctx.http.expectOne("/api/gestao/grupos").flush([fechado, outroGrupo]);
    ctx.http.expectOne("/api/gestao/grupos/opcoes").flush(opcoes);
    await esperar();

    const link = el.querySelector<HTMLAnchorElement>("[data-testid='grupos-registrar-run']")!;
    expect(link.textContent).toContain("Registrar run");
    expect(link.getAttribute("href")).toContain("/gestao/runs/nova?grupo=g-1");
  });

  it("registrar run: grupo aberto não oferece o registro da run", async () => {
    const { el } = iniciar("g-1");
    await esperar();
    expect(el.querySelector("[data-testid='grupos-registrar-run']")).toBeNull();
  });

  it("mudar data e hora: valida o campo, salva o novo horário e mantém a escala não salva", async () => {
    const { http, el, avisar } = iniciar("g-1");
    await esperar();
    // Uma escolha não salva na escala, para conferir que ela continua depois de reagendar.
    const vaga1 = () => el.querySelector<HTMLSelectElement>("[data-vaga='0']")!;
    vaga1().value = "p-ana";
    vaga1().dispatchEvent(new Event("change"));
    await esperar();

    el.querySelector<HTMLButtonElement>("[data-testid='grupos-reagendar']")!.click();
    await esperar();
    const campo = () => el.querySelector<HTMLInputElement>("[data-testid='grupos-novo-horario']")!;
    expect(document.activeElement).toBe(campo());
    // Abre com o horário atual do grupo (23:30Z = 20:30 em São Paulo).
    expect(campo().value).toBe("2026-11-24T20:30");

    // O mesmo horário (e já no passado) não é enviado: o erro aparece no campo, que recebe o foco.
    const salvar = () => el.querySelector<HTMLButtonElement>("[data-testid='grupos-salvar-horario']")!;
    salvar().click();
    await esperar();
    http.expectNone("/api/gestao/grupos/g-1/reagendar");
    expect(campo().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(campo());

    const novo = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    campo().value = novo;
    campo().dispatchEvent(new Event("input"));
    await esperar();
    salvar().click();
    const req = http.expectOne("/api/gestao/grupos/g-1/reagendar");
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({ agendadoEm: `${novo}:00-03:00` });
    req.flush({ ...grupoAberto, agendadoEm: "2099-12-07T01:00:00.000Z", vagas: [...grupoAberto.vagas] });
    await esperar();

    expect(avisar).toHaveBeenCalledWith("Data e hora do grupo alteradas.");
    const editor = el.querySelector("[data-testid='grupos-editor']")!;
    expect(editor.textContent).toContain("06/12/2099 22:00");
    expect(linkDoGrupo(el, "Torre da Constelação").textContent).toContain("06/12 22:00");
    // O formulário fechou e a escolha não salva continua na vaga.
    expect(el.querySelector("[data-testid='grupos-novo-horario']")).toBeNull();
    expect(el.querySelector("[data-testid='grupos-reagendar']")).not.toBeNull();
    expect(vaga1().value).toBe("p-ana");
  });

  it("mudar data e hora: erro da API fica no formulário; grupo cancelado não oferece a mudança", async () => {
    const { http, el } = iniciar("g-1");
    await esperar();
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-reagendar']")!.click();
    await esperar();
    const campo = el.querySelector<HTMLInputElement>("[data-testid='grupos-novo-horario']")!;
    campo.value = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    campo.dispatchEvent(new Event("input"));
    await esperar();
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-salvar-horario']")!.click();
    http
      .expectOne("/api/gestao/grupos/g-1/reagendar")
      .flush({ mensagem: "Este grupo foi cancelado." }, { status: 409, statusText: "Conflict" });
    await esperar();
    expect(el.textContent).toContain("A data e hora não foram alteradas");
    expect(el.querySelector("[data-testid='grupos-novo-horario']")).not.toBeNull();

    // Cancelado: o botão de mudar a data e hora some.
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-cancelar']")!.click();
    await esperar();
    http
      .expectOne("/api/gestao/grupos/g-1/cancelar")
      .flush({ ...grupoAberto, canceladoEm: "2026-11-23T15:00:00.000Z" });
    await esperar();
    expect(el.querySelector("[data-testid='grupos-reagendar']")).toBeNull();
    expect(el.querySelector("[data-testid='grupos-novo-horario']")).toBeNull();
  });

  it("cancelar grupo: sem confirmar não chama a API; erro da API aparece na tela", async () => {
    const semConfirmar = iniciar("g-1", false);
    await esperar();
    semConfirmar.el.querySelector<HTMLButtonElement>("[data-testid='grupos-cancelar']")!.click();
    await esperar();
    semConfirmar.http.expectNone("/api/gestao/grupos/g-1/cancelar");
    semConfirmar.el.remove();
    TestBed.resetTestingModule();

    const { http, el } = iniciar("g-1");
    await esperar();
    el.querySelector<HTMLButtonElement>("[data-testid='grupos-cancelar']")!.click();
    await esperar();
    http
      .expectOne("/api/gestao/grupos/g-1/cancelar")
      .flush({ mensagem: "Este grupo já foi cancelado." }, { status: 409, statusText: "Conflict" });
    await esperar();
    expect(el.textContent).toContain("O grupo não foi cancelado");
    expect(el.querySelector("[data-testid='grupos-cancelar']")).not.toBeNull();
  });

  it("escala que mudou no servidor: mostra o erro e mantém as escolhas até recarregar", async () => {
    const { http, el } = iniciar("g-1");
    await esperar();
    const vaga2 = el.querySelector<HTMLSelectElement>("[data-vaga='1']")!;
    vaga2.value = "p-beto";
    vaga2.dispatchEvent(new Event("change"));
    botao(el, "Salvar escala").click();
    http
      .expectOne((r) => r.method === "PATCH")
      .flush(
        { mensagem: "A escala mudou. Atualize a página antes de salvar." },
        { status: 409, statusText: "Conflict" },
      );
    await esperar();
    expect(el.textContent).toContain("A escala não foi salva");
    expect(el.querySelector<HTMLSelectElement>("[data-vaga='1']")!.value).toBe("p-beto");
    botao(el, "Recarregar a escala").click();
    http.expectOne("/api/gestao/grupos").flush([grupoAberto]);
    http.expectOne("/api/gestao/grupos/opcoes").flush(opcoes);
    await esperar();
    expect(el.querySelector<HTMLSelectElement>("[data-vaga='1']")!.value).toBe("");
  });

  it("lista de grupos: links com aria-current; sem alteração, navega sem perguntar", async () => {
    const { el, perguntar } = iniciar("g-1");
    const navegar = spyOn(TestBed.inject(Router), "navigateByUrl").and.resolveTo(true);
    await esperar();
    const atual = linkDoGrupo(el, "Torre da Constelação");
    const outro = linkDoGrupo(el, "Torre (ontem)");
    expect(atual.getAttribute("aria-current")).toBe("page");
    expect(outro.getAttribute("aria-current")).toBeNull();
    expect(outro.getAttribute("href")).toBe("/gestao/grupos?grupo=g-0");
    outro.click();
    await esperar();
    expect(perguntar).not.toHaveBeenCalled();
    expect(navegar).toHaveBeenCalled();
  });

  it("escala alterada: trocar de grupo pergunta; recusando, fica no grupo com as escolhas", async () => {
    const { el, perguntar } = iniciar("g-1", false);
    const router = TestBed.inject(Router);
    const navegarUrl = spyOn(router, "navigateByUrl").and.resolveTo(true);
    const navegar = spyOn(router, "navigate").and.resolveTo(true);
    await esperar();
    const vaga2 = el.querySelector<HTMLSelectElement>("[data-vaga='1']")!;
    vaga2.value = "p-beto";
    vaga2.dispatchEvent(new Event("change"));
    await esperar();

    linkDoGrupo(el, "Torre (ontem)").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledWith(
      jasmine.objectContaining({
        descricao: "As mudanças na escala de Torre da Constelação serão perdidas.",
        confirmar: "Descartar mudanças",
      }),
    );
    expect(navegarUrl).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
    expect(el.querySelector<HTMLSelectElement>("[data-vaga='1']")!.value).toBe("p-beto");

    // Também pelo "Novo grupo".
    botao(el, "Novo grupo").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledTimes(2);
    expect(navegarUrl).not.toHaveBeenCalled();
  });

  it("escala alterada: o beforeunload avisa; aceitando a pergunta, troca de grupo", async () => {
    const { el, f, perguntar } = iniciar("g-1", true);
    const navegar = spyOn(TestBed.inject(Router), "navigate").and.resolveTo(true);
    await esperar();
    const antesDeSair = (e: BeforeUnloadEvent) =>
      (f.componentInstance as unknown as { avisarAntesDeSair(e: BeforeUnloadEvent): void }).avisarAntesDeSair(
        e,
      );
    const semAlteracao = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    antesDeSair(semAlteracao);
    expect(semAlteracao.defaultPrevented).toBeFalse();

    const vaga2 = el.querySelector<HTMLSelectElement>("[data-vaga='1']")!;
    vaga2.value = "p-beto";
    vaga2.dispatchEvent(new Event("change"));
    await esperar();
    // Disparar o evento de verdade recarregaria o Karma: chama o handler do host.
    const comAlteracao = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    antesDeSair(comAlteracao);
    expect(comAlteracao.defaultPrevented).toBeTrue();

    linkDoGrupo(el, "Torre (ontem)").click();
    await esperar();
    expect(perguntar).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(["/gestao/grupos"], { queryParams: { grupo: "g-0" } });
  });

  it("enquanto salva, os links da lista ficam aria-disabled e não navegam", async () => {
    const { el, http } = iniciar("g-1");
    const navegarUrl = spyOn(TestBed.inject(Router), "navigateByUrl").and.resolveTo(true);
    await esperar();
    botao(el, "Salvar escala").click();
    await esperar();
    const outro = linkDoGrupo(el, "Torre (ontem)");
    expect(outro.getAttribute("aria-disabled")).toBe("true");
    outro.click();
    await esperar();
    expect(navegarUrl).not.toHaveBeenCalled();
    http.expectOne((r) => r.method === "PATCH").flush(grupoAberto);
    await esperar();
    expect(outro.getAttribute("aria-disabled")).toBeNull();
  });
});
