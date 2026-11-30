import { DecimalPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
  nomeDoEncaixe,
  type RespostaBuild,
  ROTULOS_ELEMENTO,
  ROTULOS_TIPO_DANO,
  textoDosEfeitos,
} from "../data/estimativa.modelos";

/** D59: resultado com a build da ficha: o dano, o que foi aplicado, o que foi ignorado e os atributos. */
@Component({
  selector: "app-resultado-build",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: "./resultado-build.component.html",
  styleUrl: "./resultado.scss",
})
export class ResultadoBuildComponent {
  readonly resultado = input.required<RespostaBuild>();

  protected readonly rotulosElemento = ROTULOS_ELEMENTO;
  protected readonly rotulosTipoDano = ROTULOS_TIPO_DANO;
  protected readonly efeitos = textoDosEfeitos;
  protected readonly encaixe = nomeDoEncaixe;
}
