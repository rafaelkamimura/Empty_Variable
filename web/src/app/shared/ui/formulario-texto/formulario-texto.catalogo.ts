import { ChangeDetectionStrategy, Component } from "@angular/core";
import type { Pendencia } from "../../utils/pendencias";
import { FormularioTextoComponent } from "./formulario-texto.component";

const motivo = (t: string): Pendencia[] =>
  t.trim().length < 3
    ? [{ campo: "cat.motivo", mensagem: "Explique o motivo, com ao menos 3 caracteres." }]
    : [];

/** Exemplos do catálogo: com valor inicial, com regra e contexto, e de ação perigosa. */
@Component({
  selector: "ui-formulario-texto-catalogo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormularioTextoComponent],
  template: `
    <ui-formulario-texto rotulo="Apelido no grupo" campo="cat.apelido" acao="Salvar apelido" inicial="MTK" />
    <ui-formulario-texto
      rotulo="Motivo"
      campo="cat.motivo"
      acao="Rejeitar"
      [perigo]="true"
      [pendencias]="motivo"
    >
      <p>Envie vazio para ver o erro no campo, com o foco nele.</p>
    </ui-formulario-texto>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-5);
      max-width: 28rem;
    }
    p {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class FormularioTextoCatalogoComponent {
  protected readonly motivo = motivo;
}
