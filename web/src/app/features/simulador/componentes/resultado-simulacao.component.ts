import { DecimalPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { RespostaSimulacao } from "../data/estimativa.modelos";

/** Resultado da estimativa à mão: dano por acerto e por uso, contra o HP, e como a conta foi feita. */
@Component({
  selector: "app-resultado-simulacao",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: "./resultado-simulacao.component.html",
  styleUrl: "./resultado.scss",
})
export class ResultadoSimulacaoComponent {
  readonly resultado = input.required<RespostaSimulacao>();
}
