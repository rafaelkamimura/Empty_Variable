// Acessibilidade da casca (diretrizes §7): link "Ir para o conteúdo", foco no h1 ao trocar de página e
// espaço para o topo fixo ao rolar até um elemento focado.
import { type Page, expect, test } from "@playwright/test";
import { ORIGEM } from "../playwright.config";

const ADMIN = { discordId: "900000000000000001", username: "admin-casca" };

async function entrar(page: Page): Promise<void> {
  const r = await page.request.post("/api/auth/dev-login", { data: ADMIN, headers: { Origin: ORIGEM } });
  expect(r.status()).toBe(204);
}

test("o primeiro Tab mostra 'Ir para o conteúdo', que leva o foco ao título", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/estoque");
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toBeVisible();

  await page.keyboard.press("Tab");
  const pular = page.getByRole("link", { name: "Ir para o conteúdo" });
  await expect(pular).toBeFocused();
  const caixa = await pular.boundingBox();
  expect(caixa?.y ?? -1).toBeGreaterThanOrEqual(0);

  await page.keyboard.press("Enter");
  await expect(titulo).toBeFocused();
  await expect(page).toHaveURL(/\/admin\/estoque$/);
});

test("ao trocar de página pelo menu, o foco vai para o h1 da nova", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/estoque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Menu principal" })
    .getByRole("link", { name: "Patches do cliente" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Patches do cliente" })).toBeFocused();
});

test("rolar até um elemento deixa espaço para o topo fixo", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/estoque");
  const espaco = await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop);
  expect(parseFloat(espaco)).toBeGreaterThanOrEqual(64);
});
