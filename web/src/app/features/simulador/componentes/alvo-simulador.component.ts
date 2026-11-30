import { ChangeDetectionStrategy, Component, computed, input, model, output } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import { chefeInicial, type InstanciaDoHub } from "../data/hub.modelos";

/** Chefe de instância como alvo do simulador. Chefe fora da lista do simulador não pode ser escolhido. */
@Component({
  selector: "app-alvo-simulador",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    <ui-campo rotulo="Instância">
      <select uiCampo (change)="escolherInstancia(valor($event))">
        @for (i of instancias(); track i.id) {
          <option [value]="i.id" [selected]="i.id === instanciaId()">{{ i.nome }}</option>
        }
      </select>
    </ui-campo>
    <ui-campo rotulo="Chefe">
      <select uiCampo (change)="chefeId.set(+valor($event))">
        @for (c of chefes(); track c.idMonstro) {
          <option [value]="c.idMonstro" [disabled]="!c.noSimulador" [selected]="c.idMonstro === chefeId()">
            {{ c.nome }}{{ c.noSimulador ? "" : " (fora do simulador)" }}
          </option>
        }
      </select>
    </ui-campo>
    <div>
      <button uiBotao type="button" data-testid="simulador-usar-alvo" (click)="usarAlvo.emit()">
        Usar como alvo
      </button>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      align-content: start;
    }
  `,
})
export class AlvoSimuladorComponent {
  readonly instancias = input.required<readonly InstanciaDoHub[]>();
  readonly instanciaId = model.required<string>();
  readonly chefeId = model.required<number>();
  readonly usarAlvo = output();

  protected readonly valor = valorDoEvento;
  protected readonly chefes = computed(
    () => this.instancias().find((i) => i.id === this.instanciaId())?.chefes ?? [],
  );

  /** Outra instância: fica escolhido o primeiro chefe que o simulador conhece. */
  protected escolherInstancia(id: string): void {
    this.instanciaId.set(id);
    this.chefeId.set(chefeInicial(this.chefes()));
  }
}
