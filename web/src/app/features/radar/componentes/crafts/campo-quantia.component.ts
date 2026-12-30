import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import { numero, quantiaEscrita } from "../../data/numeros";

/**
 * Campo para uma quantia inteira, que pode passar do milhão: aceita e mostra os pontos ("1.500.000").
 * Avisa ao sair do campo, já com o número; vazio vale zero.
 */
@Component({
  selector: "app-campo-quantia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective],
  template: `
    <ui-campo [rotulo]="rotulo()" [rotuloOculto]="rotuloOculto()">
      <input
        uiCampo
        type="text"
        inputmode="numeric"
        autocomplete="off"
        maxlength="15"
        [value]="texto()"
        (change)="mudou($event)"
      />
    </ui-campo>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      max-width: 150px;
    }
    input {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class CampoQuantiaComponent {
  readonly rotulo = input.required<string>();
  readonly rotuloOculto = input(false, { transform: booleanAttribute });
  readonly valor = input.required<number>();
  readonly minimo = input(0);
  readonly mudar = output<number>();

  protected readonly texto = computed(() => this.escrever(this.valor()));

  protected mudou(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const valor = Math.max(this.minimo(), quantiaEscrita(campo.value));
    // Se o número for o mesmo de antes, o Angular não reescreve o campo ("1500" ficaria sem o ponto).
    campo.value = this.escrever(valor);
    if (valor !== this.valor()) this.mudar.emit(valor);
  }

  private escrever(n: number): string {
    return n > 0 ? numero(n, 0) : "";
  }
}
