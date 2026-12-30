// Radar RO LATAM (D65, D66): um membro chega pelo menu, abre um conteúdo no grafo, passa por todas as
// abas e repete o caminho no celular. Sem sessão, nem a tela nem os dados abrem.
// A API sobe sem o submodule e serve o exemplo de packages/radar, com dados inventados.
import { type Page, expect, test } from "@playwright/test";
import { ORIGEM } from "../playwright.config";

const MEMBRO = { discordId: "900000000000000651", username: "membro-radar" };

async function entrar(page: Page): Promise<void> {
  const r = await page.request.post("/api/auth/dev-login", { data: MEMBRO, headers: { Origin: ORIGEM } });
  expect(r.status()).toBe(204);
}

const titulo = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });

/** A página não pode rolar para o lado: tabela larga e grafo rolam dentro da própria área. */
async function semRolagemLateral(page: Page): Promise<void> {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
}

test("sem sessão, os dados respondem 401 e a tela leva ao login", async ({ page }) => {
  for (const rota of ["manifesto", "indice", "pesquisas", "simulador", "icones", "busca?q=exemplo"]) {
    expect((await page.request.get(`/api/radar/${rota}`)).status(), rota).toBe(401);
  }
  await page.goto("/radar");
  await expect(page).toHaveURL(/\/login/);
});

test("o membro chega pelo menu e abre um conteúdo ao lado do grafo", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await entrar(page);
  await page.goto("/loja");
  await page
    .getByRole("navigation", { name: "Menu principal" })
    .getByRole("link", { name: "Radar LATAM" })
    .click();
  await expect(titulo(page, "Radar RO LATAM")).toBeFocused();
  await expect(page.getByTestId("radar-contagem")).toHaveText("6 conteúdos");

  await page
    .getByTestId("grafo")
    .getByRole("link", { name: /Anéis de Exemplo/ })
    .click();
  await expect(page).toHaveURL(/\/radar\?.*no=aneis-de-exemplo/);
  // A situação e as fontes aparecem sem abrir mais nada.
  await expect(page.getByTestId("ficha-latam")).toBeVisible();
  await expect(page.getByTestId("ficha-fontes").getByRole("link").first()).toBeVisible();

  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByTestId("ficha-latam")).toHaveCount(0);
});

test("cada aba abre no próprio endereço", async ({ page }) => {
  await entrar(page);
  await page.goto("/radar");
  const abas = page.getByRole("navigation", { name: "Seções do Radar" });
  for (const [aba, endereco] of [
    ["Roadmap", "/radar/roadmap"],
    ["Encantamentos", "/radar/encantamentos"],
    ["Guias", "/radar/guias"],
    ["Mudanças", "/radar/mudancas"],
    ["Pesquisas", "/radar/pesquisas"],
    ["Servidores", "/radar/servidores"],
    ["Divergências", "/radar/divergencias"],
    ["Grafo", "/radar"],
  ] as const) {
    await abas.getByRole("link", { name: aba }).click();
    await expect(page).toHaveURL(`${ORIGEM}${endereco}`);
    await expect(abas.getByRole("link", { name: aba })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
});

test("a busca nos guias leva à seção, e o simulador avisa o que não é confirmado", async ({ page }) => {
  await entrar(page);
  await page.goto("/radar/guias");
  await page.getByTestId("guias-busca").fill("npc de exemplo");
  await page
    .getByTestId("guias-achados")
    .getByRole("link", { name: /Como conseguir/ })
    .click();
  await expect(page).toHaveURL(/\/radar\/guias\/aneis-de-exemplo/);
  await expect(page.getByRole("heading", { level: 2, name: "Como conseguir" })).toBeVisible();

  await page.goto("/radar/encantamentos");
  await expect(page.getByTestId("encantos-nao-confirmado")).toBeVisible();
  await expect(page.getByTestId("encantos-ressalvas")).toContainText("não está confirmada");
  await page.goto("/radar/encantamentos/crafts");
  await expect(titulo(page, /crafts/i)).toBeVisible();
  await page.goto("/radar/encantamentos/grau");
  await expect(titulo(page, /grau/i)).toBeVisible();
});

test("no celular, abre na lista e nenhuma tela rola para o lado", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await entrar(page);
  await page.goto("/radar");
  await expect(page.getByTestId("radar-epoca").first()).toBeVisible();
  await semRolagemLateral(page);
  await page.getByTestId("radar-epoca").getByRole("link", { name: "Masmorra de Exemplo" }).click();
  await expect(page).toHaveURL(`${ORIGEM}/radar/conteudos/masmorra-de-exemplo`);
  await expect(page.getByTestId("ficha-latam")).toBeVisible();
  for (const endereco of [
    "/radar/conteudos/masmorra-de-exemplo",
    "/radar/roadmap",
    "/radar/encantamentos",
    "/radar/encantamentos/crafts",
    "/radar/encantamentos/grau",
    "/radar/guias/aneis-de-exemplo",
    "/radar/mudancas",
    "/radar/pesquisas",
    "/radar/servidores",
    "/radar/divergencias",
  ]) {
    await page.goto(endereco);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do Radar" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await semRolagemLateral(page);
  }
});
