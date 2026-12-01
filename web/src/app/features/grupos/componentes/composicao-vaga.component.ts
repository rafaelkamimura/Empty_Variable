import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { agruparClasses } from "../../../shared/dominio/grupos-classes";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  campoVaga,
  type ClasseGrupo,
  type Composicao,
  ROTULO_TIPO_VAGA,
  type TipoVaga,
} from "../data/grupos.modelos";
import { ImportanciaComponent } from "./importancia.component";

const TIPOS: readonly TipoVaga[] = ["OBRIGATORIA", "SECUNDARIA", "LIVRE"];

/**
 * O que uma vaga de um grupo já agendado pede: tipo e, nas reservas, classe e importância. Só
 * apresenta e avisa a troca em `mudar`; quem usa aplica a regra (`comComposicao`).
 */
@Component({
  selector: "app-composicao-vaga",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective, ImportanciaComponent],
  template: `
    @let v = vaga();
    @let e = erros();
    <ui-campo rotulo="Tipo">
      <select
        uiCampo
        [attr.data-campo]="campo.tipo(posicao())"
        [disabled]="desabilitado()"
        (change)="mudarTipo(valor($event))"
      >
        @for (t of tipos; track t) {
          <option [value]="t" [selected]="v.tipo === t">{{ rotuloTipo[t] }}</option>
        }
      </select>
    </ui-campo>
    @if (v.tipo !== "LIVRE") {
      <ui-campo rotulo="Classe" [erro]="e.get(campo.classe(posicao()))">
        <select
          uiCampo
          [attr.data-campo]="campo.classe(posicao())"
          [disabled]="desabilitado()"
          (change)="mudar.emit({ classeId: valor($event) || null })"
        >
          <option value="" [selected]="v.classeId === null">Escolha</option>
          @for (g of gruposDeClasses(); track g.nome) {
            <optgroup [label]="g.nome">
              @for (c of g.classes; track c.id) {
                <option [value]="c.id" [selected]="v.classeId === c.id">{{ c.nomeOficial }}</option>
              }
            </optgroup>
          }
          @if (v.classeId && !conhecida()) {
            <option [value]="v.classeId" selected>Classe indisponível</option>
          }
        </select>
      </ui-campo>
      <app-importancia
        [valor]="v.importancia"
        [campo]="campo.importancia(posicao())"
        [erro]="e.get(campo.importancia(posicao()))"
        [desabilitado]="desabilitado()"
        (mudar)="mudar.emit({ importancia: $event })"
      />
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class ComposicaoVagaComponent {
  readonly vaga = input.required<Composicao>();
  /** Posição da vaga no grupo, de 0 a 11 (entra nos ids dos campos). */
  readonly posicao = input.required<number>();
  readonly classes = input.required<readonly ClasseGrupo[]>();
  /** Erros visíveis por campo (`campoVaga`). */
  readonly erros = input<ReadonlyMap<string, string>>(new Map());
  readonly desabilitado = input(false);
  readonly mudar = output<Partial<Composicao>>();

  protected readonly campo = campoVaga;
  protected readonly tipos = TIPOS;
  protected readonly rotuloTipo = ROTULO_TIPO_VAGA;
  protected readonly valor = valorDoEvento;
  protected readonly gruposDeClasses = computed(() => agruparClasses(this.classes()));
  /** A classe salva ainda está entre as ativas (senão aparece como indisponível). */
  protected readonly conhecida = computed(() => this.classes().some((c) => c.id === this.vaga().classeId));

  protected mudarTipo(tipo: string): void {
    const escolhido = TIPOS.find((t) => t === tipo);
    if (escolhido !== undefined) this.mudar.emit({ tipo: escolhido });
  }
}
