import { ChangeDetectionStrategy, Component, input, model, output } from "@angular/core";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { marcadoDoEvento, numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import { ATRIBUTOS_ATACANTE } from "../data/estimativa.modelos";
import type { Atacante, TipoDano } from "../data/formulario-estimativa";
import type { FichaDoMembro } from "./ficha-simulador.component";

/**
 * Seção "Personagem" da estimativa: a ficha de partida, os efeitos da build (D59) e, à mão, o nível e
 * os atributos totais do atacante.
 */
@Component({
  selector: "app-personagem-estimativa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective],
  templateUrl: "./personagem-estimativa.component.html",
  styleUrl: "./estimativa-secao.scss",
})
export class PersonagemEstimativaComponent {
  readonly personagens = input.required<readonly FichaDoMembro[]>();
  readonly personagemId = input.required<string>();
  /** Escolha de outra ficha (a página preenche o atacante com ela). */
  readonly escolher = output<string>();
  readonly comEfeitos = model.required<boolean>();
  readonly modoBuild = input.required<boolean>();
  readonly nota = input<string | null>(null);
  readonly habilidades = input.required<readonly { valor: string; nome: string }[]>();
  readonly habilidade = model.required<string>();
  readonly tipo = model.required<TipoDano>();
  readonly atacante = model.required<Atacante>();

  protected readonly atributos = ATRIBUTOS_ATACANTE;
  protected readonly valor = valorDoEvento;
  protected readonly marcado = marcadoDoEvento;

  protected mudarAtributo(chave: keyof Atacante, evento: Event): void {
    this.atacante.update((a) => ({ ...a, [chave]: numeroDoEvento(evento) }));
  }

  protected tipoDe(evento: Event): TipoDano {
    return valorDoEvento(evento) === "MAGICO" ? "MAGICO" : "FISICO";
  }
}
