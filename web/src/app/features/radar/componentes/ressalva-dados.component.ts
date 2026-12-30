import { ChangeDetectionStrategy, Component } from "@angular/core";

/** De onde vêm os dados dos encantamentos, crafts e grau. Um texto só, para as telas não divergirem. */
@Component({
  selector: "app-ressalva-dados",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `Os dados vêm do kRO e de outros servidores, salvo quando o texto cita o LATAM. A versão daqui
  pode mudar.`,
})
export class RessalvaDadosComponent {}
