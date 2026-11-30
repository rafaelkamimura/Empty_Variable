import { ChangeDetectionStrategy, Component, input, model } from "@angular/core";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { marcadoDoEvento, numeroDoEvento } from "../../../shared/utils/evento";
import { CAMPOS_FISICOS, CAMPOS_MAGICOS } from "../data/estimativa.modelos";
import type { BonusFisicoDigitado, BonusMagicoDigitado, TipoDano } from "../data/formulario-estimativa";

/** Seção dos bônus digitados de equipamentos, cartas e buffs, do tipo de dano escolhido. */
@Component({
  selector: "app-bonus-estimativa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective],
  template: `
    <p class="dica">
      @if (modoBuild()) {
        Opcional. O que você digitar soma aos efeitos que o sistema lê dos itens da build.
      } @else {
        Tudo começa em zero. Some o que os seus itens dão; à mão o sistema não lê os efeitos.
      }
    </p>
    <div class="grade bonus">
      @if (tipo() === "FISICO") {
        @let f = bonusFisico();
        @for (campo of camposFisicos; track campo[0]) {
          <ui-campo [rotulo]="campo[1]">
            <input
              uiCampo
              type="number"
              inputmode="numeric"
              min="0"
              [value]="f[campo[0]] ?? ''"
              (input)="mudarFisico(campo[0], $event)"
            />
          </ui-campo>
        }
        <label class="marcar">
          <input
            type="checkbox"
            [checked]="f.ignoraPenalidadeDeTamanho"
            (change)="ignorarPenalidade($event)"
          />
          Ignora a penalidade de tamanho
        </label>
      } @else {
        @let m = bonusMagico();
        @for (campo of camposMagicos; track campo[0]) {
          <ui-campo [rotulo]="campo[1]">
            <input
              uiCampo
              type="number"
              inputmode="numeric"
              min="0"
              [value]="m[campo[0]] ?? ''"
              (input)="mudarMagico(campo[0], $event)"
            />
          </ui-campo>
        }
      }
    </div>
  `,
  styleUrl: "./estimativa-secao.scss",
  styles: `
    .bonus {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
    }
  `,
})
export class BonusEstimativaComponent {
  readonly tipo = input.required<TipoDano>();
  readonly modoBuild = input.required<boolean>();
  readonly bonusFisico = model.required<BonusFisicoDigitado>();
  readonly bonusMagico = model.required<BonusMagicoDigitado>();

  protected readonly camposFisicos = CAMPOS_FISICOS;
  protected readonly camposMagicos = CAMPOS_MAGICOS;

  protected mudarFisico(chave: (typeof CAMPOS_FISICOS)[number][0], evento: Event): void {
    this.bonusFisico.update((b) => ({ ...b, [chave]: numeroDoEvento(evento) }));
  }

  protected ignorarPenalidade(evento: Event): void {
    this.bonusFisico.update((b) => ({ ...b, ignoraPenalidadeDeTamanho: marcadoDoEvento(evento) }));
  }

  protected mudarMagico(chave: (typeof CAMPOS_MAGICOS)[number][0], evento: Event): void {
    this.bonusMagico.update((b) => ({ ...b, [chave]: numeroDoEvento(evento) }));
  }
}
