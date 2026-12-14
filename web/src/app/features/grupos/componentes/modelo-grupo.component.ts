import { DatePipe } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from "@angular/core";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { valorDoEvento } from "../../../shared/utils/evento";
import { partidaDe, preenchidas, TOTAL_VAGAS } from "../data/grupos.modelos";
import {
  CAMPO_HORARIO_MODELO,
  type ModeloGrupo,
  pedidoDaVaga,
  pendenciasModelo,
} from "../data/modelo-grupo.modelos";

/**
 * Grupo novo a partir de um grupo ou de uma run que já aconteceu: mostra de onde veio, as 12 vagas
 * como vão ficar e quem ficou de fora, e pede só a data e hora. Quem usa recebe o horário (ISO com
 * fuso) em `criar` e faz a chamada.
 */
@Component({
  selector: "app-modelo-grupo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, AvisoComponent, BotaoComponent, CampoComponent, CampoControleDirective],
  templateUrl: "./modelo-grupo.component.html",
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-4);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    p,
    ul {
      margin: 0;
    }
    section {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-3);
    }
    .origem {
      color: var(--texto-suave);
      overflow-wrap: anywhere;
    }
    .vagas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vagas li {
      display: grid;
      gap: var(--esp-1);
      padding: var(--esp-3);
      border: 1px solid var(--borda);
      border-radius: var(--raio-m);
      background: var(--cartao);
      overflow-wrap: anywhere;
    }
    .pede {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .quem {
      color: var(--texto-forte);
      font-weight: 600;
    }
    .aberta {
      color: var(--texto-apagado);
      font-weight: 400;
    }
    form {
      display: grid;
      grid-template-columns: minmax(0, 24rem);
      gap: var(--esp-3);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class ModeloGrupoComponent {
  readonly modelo = input.required<ModeloGrupo>();
  readonly salvando = input(false);
  /** Erro da última tentativa, para ficar na tela junto do campo. */
  readonly erroEnvio = input<string | null>(null);
  /** Data e hora do grupo novo, ISO com fuso de São Paulo. */
  readonly criar = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = CAMPO_HORARIO_MODELO;
  protected readonly totalVagas = TOTAL_VAGAS;
  protected readonly valor = valorDoEvento;
  protected readonly pedido = pedidoDaVaga;
  protected readonly horario = signal("");
  /** Relógio da pendência "no futuro": atualizado a cada tentativa de criar. */
  private readonly agora = signal(Date.now());
  private readonly pend = computed(() => pendenciasModelo(this.horario(), this.agora()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);
  protected readonly escalados = computed(() => preenchidas(this.modelo().vagas));

  protected enviar(): void {
    this.agora.set(Date.now());
    if (this.salvando() || !this.validacao.enviar(this.host, this.injector)) return;
    const partida = partidaDe(this.horario());
    if (partida !== null) this.criar.emit(partida);
  }
}
