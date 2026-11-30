import { DOCUMENT } from "@angular/common";
import { afterNextRender, inject, Injector } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { type Event as EventoRota, NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";

/** Caminho da URL sem a query e o fragmento: trocar só o filtro (`?categoria=`) não é trocar de página. */
export function caminhoDe(url: string): string {
  return url.split(/[?#]/, 1)[0] ?? url;
}

/**
 * Leva o foco ao h1 da página (§7). O h1 ganha `tabindex="-1"` para poder receber o foco; sem h1, vai para o `main`.
 * Focar o título faz o leitor de tela anunciá-lo.
 */
export function focarTitulo(documento: Document): void {
  const principal = documento.querySelector<HTMLElement>("main");
  const alvo = principal?.querySelector<HTMLElement>("h1") ?? principal;
  if (!alvo) return;
  if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
  alvo.focus();
}

/**
 * Ao trocar de página, o foco vai para o h1 da nova (§7): sem isso, quem usa leitor de tela não percebe a navegação.
 * A primeira navegação (abrir o app) não mexe no foco, nem a que só muda a query. Chame num contexto de injeção.
 */
export function focarTituloAoNavegar(): void {
  const router = inject(Router);
  const injector = inject(Injector);
  const documento = inject(DOCUMENT);
  let anterior: string | null = null;
  router.events
    .pipe(
      filter((e: EventoRota): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(),
    )
    .subscribe((e) => {
      const caminho = caminhoDe(e.urlAfterRedirects);
      const trocou = anterior !== null && caminho !== anterior;
      anterior = caminho;
      if (trocou) afterNextRender(() => focarTitulo(documento), { injector });
    });
}
