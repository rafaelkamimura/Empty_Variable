import { ChangeDetectionStrategy, Component, model } from "@angular/core";
import { ELEMENTOS, type Elemento, TAMANHOS, type Tamanho } from "@betel/simulador";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { marcadoDoEvento, numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import { CAMPOS_ALVO, RACAS, ROTULOS_ELEMENTO, ROTULOS_TAMANHO } from "../data/estimativa.modelos";
import type { AlvoFormulario } from "../data/formulario-estimativa";

type CampoNumerico = (typeof CAMPOS_ALVO)[number][0] | "nivelElemento";

/** Atributos do alvo, preenchidos pelo chefe ou pela busca e editáveis à mão. */
@Component({
  selector: "app-atributos-alvo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective],
  templateUrl: "./atributos-alvo.component.html",
  styleUrl: "./estimativa-secao.scss",
})
export class AtributosAlvoComponent {
  readonly alvo = model.required<AlvoFormulario>();

  protected readonly campos = CAMPOS_ALVO;
  protected readonly tamanhos = TAMANHOS;
  protected readonly elementos = ELEMENTOS;
  protected readonly racas = RACAS;
  protected readonly rotulosTamanho = ROTULOS_TAMANHO;
  protected readonly rotulosElemento = ROTULOS_ELEMENTO;
  protected readonly valor = valorDoEvento;
  protected readonly marcado = marcadoDoEvento;

  protected mudar(parte: Partial<AlvoFormulario>): void {
    this.alvo.update((a) => ({ ...a, ...parte }));
  }

  protected mudarNumero(chave: CampoNumerico, evento: Event): void {
    this.mudar({ [chave]: numeroDoEvento(evento) });
  }

  protected mudarTamanho(evento: Event): void {
    const v = valorDoEvento(evento);
    const tamanho = TAMANHOS.find((t): t is Tamanho => t === v);
    if (tamanho) this.mudar({ tamanho });
  }

  protected mudarElemento(evento: Event): void {
    const v = valorDoEvento(evento);
    const elemento = ELEMENTOS.find((e): e is Elemento => e === v);
    if (elemento) this.mudar({ elemento });
  }
}
