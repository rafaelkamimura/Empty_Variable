import { ChangeDetectionStrategy, Component } from "@angular/core";
import { CONSIDERA, NAO_CONFIRMADO, NAO_CONSIDERA } from "@betel/simulador";

/** "O que entra na conta": o que a estimativa considera, o que não considera e o que falta confirmar. */
@Component({
  selector: "app-limites-estimativa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Considera</h3>
    <ul>
      @for (linha of considera; track linha) {
        <li>{{ linha }}</li>
      }
    </ul>
    <h3>Não considera</h3>
    <ul data-testid="simulador-nao-considera">
      @for (linha of naoConsidera; track linha) {
        <li>{{ linha }}</li>
      }
    </ul>
    <h3>Ainda não confirmado</h3>
    <ul>
      @for (linha of naoConfirmado; track linha) {
        <li>{{ linha }}</li>
      }
      <li>
        os atributos dos monstros vêm da Divine Pride ou de uma referência do banco de dados coreano e podem
        ser diferentes no LATAM
      </li>
    </ul>
  `,
  styleUrl: "./resultado.scss",
})
export class LimitesEstimativaComponent {
  protected readonly considera = CONSIDERA;
  protected readonly naoConsidera = NAO_CONSIDERA;
  protected readonly naoConfirmado = NAO_CONFIRMADO;
}
