import { ChangeDetectionStrategy, Component, model } from "@angular/core";
import { CODIGOS_TIPO_ARMA, ELEMENTOS, type Elemento, type TipoArma, TIPOS_ARMA } from "@betel/simulador";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import { ROTULOS_ELEMENTO } from "../data/estimativa.modelos";
import type { Ataque, TipoDano } from "../data/formulario-estimativa";

type CampoNumerico = "pct" | "acertos" | "ataqueArma" | "nivelArma" | "refinoArma";

/** Seção "Ataque" da estimativa à mão: tipo e propriedade do dano, % e acertos da habilidade e a arma. */
@Component({
  selector: "app-ataque-estimativa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective],
  templateUrl: "./ataque-estimativa.component.html",
  styleUrl: "./estimativa-secao.scss",
})
export class AtaqueEstimativaComponent {
  readonly tipo = model.required<TipoDano>();
  readonly ataque = model.required<Ataque>();

  protected readonly elementos = ELEMENTOS;
  protected readonly rotulosElemento = ROTULOS_ELEMENTO;
  protected readonly tiposArma = CODIGOS_TIPO_ARMA;
  protected readonly rotulosArma = TIPOS_ARMA;

  protected mudarNumero(chave: CampoNumerico, evento: Event): void {
    this.ataque.update((a) => ({ ...a, [chave]: numeroDoEvento(evento) }));
  }

  protected mudarElemento(evento: Event): void {
    const valor = valorDoEvento(evento);
    const elemento = ELEMENTOS.find((e): e is Elemento => e === valor);
    if (elemento) this.ataque.update((a) => ({ ...a, elemento }));
  }

  protected mudarArma(evento: Event): void {
    const valor = valorDoEvento(evento);
    const tipoArma = CODIGOS_TIPO_ARMA.find((t): t is TipoArma => t === valor);
    if (tipoArma) this.ataque.update((a) => ({ ...a, tipoArma }));
  }

  protected mudarTipo(evento: Event): void {
    this.tipo.set(valorDoEvento(evento) === "MAGICO" ? "MAGICO" : "FISICO");
  }
}
