import { type Signal, signal } from "@angular/core";
import { mensagemDeErro } from "../../../core/erro";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";

/** Uma resposta da API guardada em memória: pedida quando alguém precisa, e uma vez só. */
export interface Recurso<T> {
  readonly valor: Signal<Carregavel<T>>;
  /** Pede à API. Se já está guardada ou a caminho, não pede de novo, a menos que `forcar`. */
  carregar(forcar?: boolean): Promise<void>;
}

export function recurso<T>(pedir: () => Promise<T>): Recurso<T> {
  const valor = signal<Carregavel<T>>(carregando());
  let pedindo = false;
  return {
    valor: valor.asReadonly(),
    async carregar(forcar = false) {
      if (pedindo || (!forcar && valor().estado === "pronto")) return;
      pedindo = true;
      valor.set(carregando());
      try {
        valor.set(pronto(await pedir()));
      } catch (erro) {
        valor.set(comErro(mensagemDeErro(erro)));
      } finally {
        pedindo = false;
      }
    },
  };
}
