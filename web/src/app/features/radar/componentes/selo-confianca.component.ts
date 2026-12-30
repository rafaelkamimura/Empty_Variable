import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Confianca } from "@betel/radar";
import { IconeComponent, type NomeIcone } from "../../../shared/dominio/icone.component";
import { BadgeComponent, type TomBadge } from "../../../shared/ui/badge/badge.component";
import { ROTULO_CONFIANCA } from "../data/conteudos";

const APARENCIA: Readonly<Record<Confianca, { readonly tom: TomBadge; readonly icone: NomeIcone }>> = {
  oficial: { tom: "sucesso", icone: "escudo" },
  cruzada: { tom: "info", icone: "elo" },
  estimativa: { tom: "alerta", icone: "aproximado" },
  aberta: { tom: "neutro", icone: "interrogacao" },
};

/** De onde vem a certeza de uma resposta, com ícone e texto (D65: nunca só pela cor). */
@Component({
  selector: "app-selo-confianca",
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
export class SeloConfiancaComponent {
  readonly confianca = input.required<Confianca>();

  protected readonly aparencia = computed(() => APARENCIA[this.confianca()]);
  protected readonly rotulo = computed(() => ROTULO_CONFIANCA[this.confianca()]);
}
