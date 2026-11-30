import { DOCUMENT } from "@angular/common";
import { inject, Injectable, signal } from "@angular/core";

/** Escolha de tema da pessoa (§2.6): o escuro é o padrão; o automático segue o sistema. */
export type EscolhaTema = "escuro" | "claro" | "automatico";

export const ESCOLHAS_TEMA: readonly EscolhaTema[] = ["escuro", "claro", "automatico"];

/** Chave no localStorage. O script do index.html lê a mesma chave antes do Angular subir. */
export const CHAVE_TEMA = "ev-tema";

export const escolhaTemaDe = (valor: string | null): EscolhaTema =>
  ESCOLHAS_TEMA.find((e) => e === valor) ?? "escuro";

/**
 * Tema do app: guarda a escolha no navegador e a aplica no `data-tema` do <html>, onde os tokens
 * trocam de valor (styles/_tokens.scss). O index.html aplica a escolha salva antes do Angular subir,
 * para a tela não piscar; aqui ela só é lida e trocada.
 */
@Injectable({ providedIn: "root" })
export class Tema {
  private readonly raiz = inject(DOCUMENT).documentElement;
  readonly escolha = signal<EscolhaTema>(escolhaTemaDe(this.ler()));

  escolher(escolha: EscolhaTema): void {
    this.escolha.set(escolha);
    this.raiz.dataset["tema"] = escolha;
    try {
      localStorage.setItem(CHAVE_TEMA, escolha);
    } catch {
      // Sem armazenamento (modo privado restrito): o tema vale só nesta visita.
    }
  }

  private ler(): string | null {
    try {
      return localStorage.getItem(CHAVE_TEMA);
    } catch {
      return null;
    }
  }
}
