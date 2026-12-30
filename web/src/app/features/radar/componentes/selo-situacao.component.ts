import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { IconeComponent } from "../../../shared/dominio/icone.component";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { ROTULO_SITUACAO, type Situacao } from "../data/conteudos";
import { APARENCIA_DA_SITUACAO } from "./aparencia-situacao";

/** Onde o conteúdo está hoje, com ícone e texto (D65: nunca só pela cor). */
@Component({
  selector: "app-selo-situacao",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, IconeComponent],
  template: `
    <ui-badge [tom]="aparencia().tom">
      <app-icone [nome]="aparencia().icone" [tamanho]="14" [traco]="2" />
      {{ rotulo() }}
    </ui-badge>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
  `,
})
export class SeloSituacaoComponent {
  readonly situacao = input.required<Situacao>();

  protected readonly aparencia = computed(() => APARENCIA_DA_SITUACAO[this.situacao()]);
  protected readonly rotulo = computed(() => ROTULO_SITUACAO[this.situacao()]);
}
