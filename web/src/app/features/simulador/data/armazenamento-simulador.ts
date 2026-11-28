import { DOCUMENT } from "@angular/common";
import { inject, Injectable } from "@angular/core";

/**
 * Armazenamento do navegador que a interface do simulador usa (mesma origem do sistema). É por ele
 * que a tela troca a build e o alvo com o simulador. Nenhum método lança: com o armazenamento
 * bloqueado, a leitura devolve null e a gravação devolve false.
 */
@Injectable({ providedIn: "root" })
export class ArmazenamentoSimulador {
  private readonly janela = inject(DOCUMENT).defaultView;

  ler(chave: string): string | null {
    try {
      return this.janela?.localStorage.getItem(chave) ?? null;
    } catch {
      return null;
    }
  }

  gravar(chave: string, valor: string): boolean {
    try {
      this.janela?.localStorage.setItem(chave, valor);
      return true;
    } catch {
      return false;
    }
  }

  remover(chave: string): void {
    try {
      this.janela?.localStorage.removeItem(chave);
    } catch {
      return;
    }
  }

  /**
   * Espera a interface do simulador gravar uma chave (o rascunho de uma build que ela abriu).
   * @returns O valor gravado, ou null se ele não apareceu dentro do prazo
   */
  async aguardar(chave: string, prazoMs: number, intervaloMs: number): Promise<string | null> {
    const limite = Date.now() + prazoMs;
    let valor = this.ler(chave);
    while (valor === null && Date.now() < limite) {
      await new Promise((resolver) => setTimeout(resolver, intervaloMs));
      valor = this.ler(chave);
    }
    return valor;
  }
}
