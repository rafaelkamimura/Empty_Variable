import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  viewChild,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { valorDoEvento } from "../../../shared/utils/evento";

/** D62: campo do link de compartilhamento do simulador público, com o erro junto dele. */
@Component({
  selector: "app-link-simulador",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    <form
      class="formulario"
      novalidate
      data-testid="simulador-link-form"
      (submit)="$event.preventDefault(); enviar()"
    >
      <ui-campo
        rotulo="Link do simulador"
        dica="Aceita o link completo ou o curto de simulador.latam-tools.com.br. A build do link entra no lugar da que está no simulador: grave antes numa ficha o que quiser guardar."
        [erro]="erro() || undefined"
      >
        <input
          uiCampo
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="https://simulador.latam-tools.com.br/s/…"
          #campo
          data-testid="simulador-link"
          [value]="link()"
          (input)="link.set(valor($event))"
        />
      </ui-campo>
      <div>
        <button uiBotao type="submit" data-testid="simulador-importar-link" [carregando]="importando()">
          Abrir o link no simulador
        </button>
      </div>
    </form>
  `,
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class LinkSimuladorComponent {
  readonly link = model.required<string>();
  readonly erro = input("");
  readonly importando = input(false);
  readonly importar = output();

  protected readonly valor = valorDoEvento;
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>("campo");
  private readonly injector = inject(Injector);

  /** §6.4: se o link colado foi recusado na hora, o foco volta ao campo, com o erro junto. */
  protected enviar(): void {
    this.importar.emit();
    afterNextRender(
      () => {
        if (this.erro()) this.campo().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
}
