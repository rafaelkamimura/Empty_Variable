// Montagem comum dos specs das páginas da gestão (só os specs importam; não tem testes próprios).
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { Confirmacao } from "../../../core/confirmacao";

export const esperar = () => new Promise((r) => setTimeout(r));

export function montar<T>(pagina: Type<T>, entradas: Record<string, unknown> = {}) {
  const perguntar = jasmine.createSpy("perguntar").and.resolveTo(true);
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
  const f = TestBed.createComponent(pagina);
  for (const [nome, valor] of Object.entries(entradas)) f.componentRef.setInput(nome, valor);
  f.autoDetectChanges();
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  /** Controle pelo rótulo (em todo o documento: o painel lateral fica fora da página). */
  const campo = <C extends HTMLElement = HTMLInputElement>(rotulo: string, n = 0) =>
    (Array.from(document.querySelectorAll("label")).filter((l) => l.textContent?.trim() === rotulo)[n]
      ?.control ?? null) as C | null;
  const digitar = async (rotulo: string, valor: string, n = 0) => {
    const c = campo<HTMLInputElement | HTMLSelectElement>(rotulo, n)!;
    c.value = valor;
    c.dispatchEvent(new Event(c instanceof HTMLSelectElement ? "change" : "input"));
    await esperar();
  };
  const botao = (nome: string) =>
    Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim().startsWith(nome))!;
  const remover = () => el.remove();
  return { f, el, http, perguntar, campo, digitar, botao, remover };
}
