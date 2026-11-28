// Validação de formulário de uma etapa só (painel lateral, diretrizes §6.4): o mesmo comportamento
// de ValidacaoPassos, com um passo. O erro de um campo aparece depois de a pessoa sair dele ou de
// tentar enviar; ao tentar enviar com pendência, o foco vai ao primeiro campo inválido.
import { afterNextRender, computed, type Injector, type Signal } from "@angular/core";
import type { Pendencia } from "../../utils/pendencias";
import { campoQueSaiu } from "./foco";
import { focarPrimeiraPendencia, ValidacaoPassos } from "./validacao-passos";

const PASSO = "formulario";

export class ValidacaoFormulario {
  private readonly passos: ValidacaoPassos<typeof PASSO>;
  /** Mensagem de erro visível por campo (`data-campo`). */
  readonly erros: Signal<ReadonlyMap<string, string>>;

  constructor(private readonly pendencias: Signal<readonly Pendencia[]>) {
    this.passos = new ValidacaoPassos(
      computed(() => ({ [PASSO]: pendencias() })),
      [PASSO],
    );
    this.erros = this.passos.erros;
  }

  /** Ligado ao `(focusout)` do formulário: marca como tocado o campo que perdeu o foco. */
  sair(evento: FocusEvent): void {
    const campo = campoQueSaiu(evento);
    if (campo !== null) this.passos.tocar(campo);
  }

  /**
   * Tentativa de envio: sem pendência, devolve true; com pendência, mostra todos os erros, foca o
   * primeiro campo inválido dentro de `raiz` e devolve false.
   */
  enviar(raiz: HTMLElement, injector: Injector): boolean {
    const lista = this.pendencias();
    if (lista.length === 0) return true;
    this.passos.tentar(PASSO);
    const campos = lista.map((p) => p.campo);
    afterNextRender(() => focarPrimeiraPendencia(raiz, campos, PASSO), { injector });
    return false;
  }

  limpar(): void {
    this.passos.limpar();
  }
}
