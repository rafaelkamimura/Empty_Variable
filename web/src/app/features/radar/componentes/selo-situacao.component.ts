import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { IconeComponent, type NomeIcone } from "../../../shared/dominio/icone.component";
import { BadgeComponent, type TomBadge } from "../../../shared/ui/badge/badge.component";
import { ROTULO_SITUACAO, type Situacao } from "../data/conteudos";

const APARENCIA: Readonly<Record<Situacao, { readonly tom: TomBadge; readonly icone: NomeIcone }>> = {
  latam: { tom: "sucesso", icone: "confere" },
  parcial: { tom: "alerta", icone: "parcial" },
  roadmap: { tom: "acento", icone: "calendario" },
  varios: { tom: "info", icone: "globo" },
  poucos: { tom: "neutro", icone: "globo" },
  kro: { tom: "neutro", icone: "bandeira" },
  anunciado: { tom: "neutro", icone: "megafone" },
};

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

  protected readonly aparencia = computed(() => APARENCIA[this.situacao()]);
  protected readonly rotulo = computed(() => ROTULO_SITUACAO[this.situacao()]);
}
