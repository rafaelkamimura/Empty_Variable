import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { it, expect } from "vitest";
import { CONFIGURACAO, type Configuracao } from "../src/configuracao.js";
import { criarApp } from "./suporte/app-de-teste.js";

// Smoke local opcional. O arquivo privado permanece fora do repositório.
const arquivo = process.env.REPLAY_TESTE;
it.skipIf(!arquivo)(
  "importa a gravação de referência, navega e reabre do banco",
  async () => {
    const ctx = await criarApp();
    const browser = await chromium.launch({ channel: "chrome", headless: true });
    try {
      const dono = await ctx.login("9138"),
        visitante = await ctx.login("9139");

      await ctx.app.listen(0, "127.0.0.1");
      const base = await ctx.app.getUrl();
      ctx.app.get<Configuracao>(CONFIGURACAO).appOrigin = base;
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const sessao = async (cookie: string) => {
        await page.context().clearCookies();
        if (cookie)
          await page
            .context()
            .addCookies([{ name: "betel_sessao", value: cookie.slice(cookie.indexOf("=") + 1), url: base }]);
      };
      await sessao(dono);
      page.setDefaultTimeout(7000);
      page.on("pageerror", (err) => console.log(err.message));
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 260));
      });
      await page.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== base) return route.abort();
        const path = url.pathname;
        if (path.startsWith("/api/")) {
          return route.continue();
        }
        return route.fulfill({
          path: join(
            process.env.REPLAY_BUILD ?? "../web/dist/web/browser",
            path === "/" || path === "/login" || path === "/replays" || path.startsWith("/replays/")
              ? "index.html"
              : path,
          ),
        });
      });
      const t = (id: string) => page.getByTestId("replays-" + id);
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (url: string) => {
              document.documentElement.dataset.link = url;
            },
          },
        }),
      );
      await page.goto(base + "/replays");
      await t("arquivo").setInputFiles({
        name: "invalido.rrf",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("teste"),
      });
      await page.getByText(/Não foi possível ler o replay/).waitFor();
      await t("arquivo").setInputFiles(arquivo!);
      await t("aba-0")
        .waitFor()
        .catch(async (e) => {
          console.log((await page.locator("main").innerText()).slice(-500));
          throw e;
        });
      const foto = async (nome: string) => {
        await page.waitForTimeout(300);
        if (process.env.REPLAY_FOTOS)
          await page.screenshot({ path: join(process.env.REPLAY_FOTOS, nome + ".png"), fullPage: true });
      };
      await page.getByText("Lex Aeterna", { exact: false }).first().waitFor();
      await expect.poll(() => t("dano-chefe").innerText()).toBe("543.888.478");
      await expect.poll(() => t("dano-grupo").innerText()).toBe("1.005.592");
      const grafico = t("grafico");
      await grafico.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const box = await grafico.boundingBox();
      if (!box) throw Error("Gráfico ausente");
      const hover = async (ms: number) =>
        page.mouse.move(box.x + (box.width * ms) / 220797, box.y + box.height / 2);
      await hover(129500);
      const dica = t("dica");
      await expect.poll(() => dica.innerText()).toContain("1.127.034");
      for (const texto of ["7.600", "1.127.025", "Espinhos Furiosos", "Aura Assassina", "02:09,414"])
        expect(await dica.innerText()).toContain(texto);
      await foto("dica");
      await hover(82500);
      await expect.poll(() => dica.innerText()).toContain("144.725.233");
      expect(await dica.innerText()).toContain("Firmamento");
      await page.keyboard.press("Escape");
      await dica.waitFor({ state: "hidden" });
      await grafico.press("Home");
      await grafico.press("ArrowRight");
      await expect.poll(() => dica.innerText()).toContain("00:01,000");
      await page.mouse.move(0, 0);
      await grafico.blur();
      const tabela = await t("jogadores").innerText();
      expect(tabela).not.toContain("Personagem 01");
      const primeira = () => t("jogadores").locator("tbody tr").first().getAttribute("data-testid");
      const suporte = (await t("nome-8").innerText()).trim();
      expect(suporte).not.toBe("");
      expect(await primeira()).toBe("replays-linha-7");
      const icones = t("jogadores").locator("tbody img.classe");
      expect(await icones.count()).toBe(10);
      expect(await icones.first().getAttribute("src")).toBe("icones-classes/4302.png");
      await t("nome-4").click();
      await expect.poll(() => t("total-habilidades").innerText()).toBe("69.788.413");
      for (const [id, valor] of [
        [5289, "68.577.667"],
        [5292, "1.111.997"],
        [5001, "44.964"],
        [0, "38.931"],
        [2036, "14.854"],
      ]) {
        expect(await t("habilidade-" + id).innerText()).toContain(valor);
      }
      await foto("painel-habilidades");
      await t("ordenar-recebido").click();
      await expect.poll(primeira).toBe("replays-linha-5");
      expect(await icones.first().getAttribute("src")).toBe("icones-classes/4254.png");
      await t("ordenar-recebido").click();
      await expect.poll(primeira).toBe("replays-linha-6");
      await t("ordenar-causado").click();
      await expect.poll(primeira).toBe("replays-linha-7");
      await t("ordenar-causado").click();
      await expect.poll(primeira).toBe("replays-linha-8");
      expect(await icones.first().getAttribute("src")).toBe("icones-classes/4256.png");
      await t("ordenar-causado").click();
      await t("nome-7").click();
      await expect.poll(() => t("classe").getAttribute("src")).toBe("icones-classes/4302.png");
      for (const id of [5474, 5473]) {
        const icone = t("habilidade-" + id).locator("img");
        expect(await icone.getAttribute("src")).toBe("api/imagens/habilidade/" + id);
      }
      await expect.poll(() => t("total-habilidades").innerText()).toBe("405.807.841");
      await t("chefe").selectOption("20995");
      await expect.poll(() => t("dano-chefe").innerText()).toBe("60");
      await expect.poll(() => t("dano-grupo").innerText()).toBe("3.557");
      await expect.poll(() => t("painel").innerText()).toContain("Betelgeuse");
      await t("chefe").selectOption("20994");
      await t("ver-golpes").click();
      await expect.poll(() => t("ator").inputValue()).toBe("7");
      await expect.poll(() => t("filtro").inputValue()).toBe("Dano causado");
      await t("aba-0").click();
      await t("fechar").click();
      await t("causado-4").click();
      await expect.poll(() => t("total-habilidades").innerText()).toBe("69.788.413");
      await t("linha-7").click({ position: { x: 3, y: 6 } });
      await expect.poll(() => t("total-habilidades").innerText()).toBe("405.807.841");
      await expect.poll(() => t("totais").innerText()).toContain("405.807.841");
      expect(await t("totais").innerText()).toContain(await t("recebido-7").innerText());
      await grafico.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const area = await grafico.boundingBox();
      if (!area) throw Error("Gráfico ausente");
      await page.mouse.click(area.x + (area.width * 82500) / 220797, area.y + 80);
      await expect
        .poll(async () => Math.abs(Number(await t("tempo").inputValue()) - 82500))
        .toBeLessThan(250);
      await expect.poll(() => t("status").innerText()).toContain("144.725.233");
      expect(await t("status").innerText()).toContain("Combate");
      const acoes = t("acoes");
      expect(await acoes.innerText()).not.toContain("Firmamento");
      const velocidade = t("velocidade");
      expect(await velocidade.inputValue()).toBe("1");
      await velocidade.selectOption("0.5");
      await t("play").click();
      await expect.poll(() => acoes.innerText()).toContain("144.725.233");
      await velocidade.selectOption("1");
      expect(await t("play").getAttribute("aria-label")).toBe("Pausar");
      await t("play").click();
      expect(await acoes.innerText()).toContain("Firmamento");
      expect(await acoes.innerText()).not.toContain("Lex Aeterna");
      await page.mouse.move(area.x + (area.width * 129500) / 220797, area.y + 80);
      await expect.poll(() => dica.innerText()).not.toContain("1.127.025");
      await page.mouse.move(0, 0);
      await t("grupo").click();
      await expect.poll(() => t("totais").innerText()).toContain("543.888.478");
      await t("causado-8").click();
      await expect.poll(() => t("total-habilidades").innerText()).toBe("0");
      await expect.poll(() => acoes.innerText()).toContain("Lex Aeterna");
      expect(await acoes.innerText()).toContain(suporte + " → Betelgeuse");
      expect(await acoes.innerText()).not.toContain("Firmamento");
      await t("recebido-1").click();
      await expect.poll(() => t("total-habilidades").innerText()).toBe("49.343.510");
      await t("ver-recebido").click();
      await expect.poll(() => t("ator").inputValue()).toBe("1");
      await expect.poll(() => t("filtro").inputValue()).toBe("Dano recebido");
      await t("aba-0").click();
      await t("recebido").click();
      await foto("recebido");
      await t("recebido").click();
      await t("marco").first().click();
      await page.getByText("Intervalo de 5 ms").waitFor();
      await foto("eventos");
      await t("aba-1").click();
      expect(await t("tempo").inputValue()).toBe("129202");
      await foto("linha");
      await t("aba-0").click();
      await foto("geral");
      await t("combate").click();
      await expect.poll(() => t("tempo").getAttribute("min")).toBe("76478");
      await t("tempo").focus();
      await page.keyboard.press("ArrowRight");
      expect(await t("tempo").inputValue()).toBe("129203");
      await t("play").click();
      await page.waitForFunction(
        () =>
          Number(document.querySelector<HTMLInputElement>('[data-testid="replays-tempo"]')?.value) > 129203,
      );
      await t("play").click();
      expect(await acoes.innerText()).not.toContain("Morte");
      await t("grupo").click();
      await expect.poll(() => acoes.locator('[data-tipo="Morte"]').count()).toBe(2);
      expect(await acoes.locator("img").count()).toBeGreaterThan(0);
      expect(await t("download-inicial").innerText()).toContain("Bloquear");
      await t("salvar").click();
      await t("salvar").waitFor({ state: "hidden" });
      await expect.poll(() => t("visibilidade").innerText()).toContain("Público");
      await t("copiar").click();
      const link = await page.locator("html").getAttribute("data-link");
      expect(link).toMatch(new RegExp("^" + base + "/replays/[a-f0-9-]{36}$"));
      await t("baixar").waitFor();
      const [download] = await Promise.all([page.waitForEvent("download"), t("baixar").click()]);
      expect((await readFile(await download.path())).equals(await readFile(arquivo!))).toBe(true);
      expect(await t("liberar").innerText()).toContain("Bloquear");
      await t("liberar").click();
      await expect.poll(() => t("liberar").innerText()).toContain("Liberar");
      await t("liberar").click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Liberar download" }).click();
      await expect.poll(() => t("liberar").innerText()).toContain("Bloquear");
      await t("editar").click();
      await t("titulo").fill("Torre em grupo");
      await t("gravar-detalhes").click();
      await page.getByRole("heading", { name: "Torre em grupo" }).first().waitFor();
      await t("marcadores").click();
      await t("nota").fill("Pico do combate");
      await t("nota").press("Enter");
      await t("ir-marca").waitFor();
      const posicao = await t("tempo").inputValue();
      await t("momento").click();
      const momento = link + "?ms=" + posicao;
      expect(await page.locator("html").getAttribute("data-link")).toBe(momento);
      await t("seguinte").click();
      await expect.poll(async () => Number(await t("tempo").inputValue())).toBeGreaterThan(Number(posicao));
      await t("ir-marca").click();
      await expect.poll(() => t("tempo").inputValue()).toBe(posicao);
      await grafico.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const rect = await grafico.boundingBox();
      if (!rect) throw Error();
      await page.mouse.move(rect.x + rect.width * 0.2, rect.y + 100);
      await page.mouse.down();
      await page.mouse.move(rect.x + rect.width * 0.7, rect.y + 100, { steps: 6 });
      await page.mouse.up();
      await t("limpar-trecho").waitFor();
      expect(Number(await t("tempo").getAttribute("min"))).toBeGreaterThan(76478);
      await t("limpar-trecho").click();
      await expect.poll(() => t("tempo").getAttribute("min")).toBe("76478");
      await sessao("");
      await page.goto(momento);
      await page.getByTestId("login-discord").waitFor();
      await sessao(visitante);
      await page.goto(base + "/");
      await t("jogadores").waitFor();
      expect(page.url()).toBe(momento);
      expect(await t("tempo").inputValue()).toBe(posicao);
      expect(await t("ir-marca").count()).toBe(0);
      expect(await t("baixar").count()).toBe(1);
      expect(await t("liberar").count()).toBe(0);
      expect(await t("trava").count()).toBe(0);
      await t("voltar").click();
      await t("favorito").first().click();
      await expect.poll(() => t("favorito").first().getAttribute("aria-pressed")).toBe("true");
      await t("favoritos").click();
      await t("busca").fill("Inexistente xyz");
      await page.getByText(/Nenhum replay encontrado/).waitFor();
      await t("busca").fill("Torre em grupo");
      await t("resultado").waitFor();
      expect(await t("resultado").innerText()).toContain("Vitória");
      await t("ordem").selectOption("longos");
      await t("copiar").first().waitFor();
      await foto("biblioteca");
      await t("copiar").first().click();
      expect(await page.locator("html").getAttribute("data-link")).toBe(link);
      await sessao(dono);
      await page.goto(link!);
      await t("nome-4").click();
      await expect.poll(() => t("classe").getAttribute("src")).toBe("icones-classes/4254.png");
      await t("trava").click();
      await expect.poll(() => t("visibilidade").innerText()).toContain("Privado");
      expect(await t("copiar").count()).toBe(0);
      await sessao(visitante);
      await page.goto(link!);
      await t("indisponivel").waitFor();
      await sessao(dono);
      await page.goto(base + "/replays");
      await page.reload();
      await t("abrir").first().click();
      await t("aba-1").waitFor();
      expect(await t("visibilidade").innerText()).toContain("Privado");
      await t("trava").click();
      await expect.poll(() => t("visibilidade").innerText()).toContain("Público");
      expect(await t("jogadores").innerText()).toBe(tabela);
      for (const width of [360, 320, 640]) {
        await page.setViewportSize({ width, height: 850 });
        await page.evaluate(() => document.documentElement.setAttribute("data-tema", "claro"));
        for (const aba of [0, 1, 2]) {
          await t("aba-" + aba).click();
          await expect.poll(() => t("aba-" + aba).getAttribute("aria-pressed")).toBe("true");
          if (aba === 0) {
            await t("mobile-recebido").click();
            await t("recebido-4").click();
            await t("habilidade-5289").waitFor();
            if (width === 360) await foto("painel-celular");
            await page.keyboard.press("Escape");
            await t("painel").waitFor({ state: "hidden" });
            await expect.poll(() => t("totais").innerText()).toContain("69.788.413");
            await t("grupo").click();
          }
          if (width === 360) await foto("celular-" + aba);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
      }
      await page.getByRole("button", { name: "Remover original" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Remover original" }).click();
      await t("anexar").waitFor();
      await t("voltar").click();
      await t("arquivo").setInputFiles(arquivo!);
      await page.route("**/api/replays/*/arquivo", (route) => route.fulfill({ status: 503 }), { times: 1 });
      await t("salvar").click();
      await page.getByText(/Análise salva, mas o envio/).waitFor();
      await t("anexar").click();
      await t("baixar").waitFor();
      expect(await page.getByText(/Análise salva, mas o envio/).count()).toBe(0);
    } finally {
      await browser.close();
      await ctx.fechar();
    }
  },
  60000,
);
