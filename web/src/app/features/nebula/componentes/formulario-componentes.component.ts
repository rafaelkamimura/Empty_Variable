import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from "@angular/core";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { marcadoDoEvento, numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import type { Receita } from "../data/nebula.modelos";
import {
  CAMPO_COMPONENTES,
  campoComponente,
  type ComponenteEditavel,
  componentesDaReceita,
  corpoComponentes,
  novoComponente,
  pendenciasComponentes,
  receitasDaPeca,
} from "../data/receitas.modelos";

/** Editor dos componentes de uma receita, com a peça-base e a receita dela (opcional). */
@Component({
  selector: "app-formulario-componentes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  templateUrl: "./formulario-componentes.component.html",
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    .marcar {
      display: flex;
      align-items: center;
      gap: var(--esp-2);
      min-height: 2.75rem;
    }
    .marcar input {
      inline-size: 1.25rem;
      block-size: 1.25rem;
      accent-color: var(--acento);
    }
    .erro {
      margin: 0;
      color: var(--erro);
      font-size: var(--fs-s);
    }
  `,
})
export class FormularioComponentesComponent {
  readonly receita = input.required<Receita>();
  /** Todas as receitas, para escolher a da peça-base. */
  readonly receitas = input.required<readonly Receita[]>();
  readonly itens = input.required<readonly ItemCatalogo[]>();
  readonly enviando = input(false);
  readonly enviar = output<ReturnType<typeof corpoComponentes>>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoComponente;
  protected readonly campoLista = CAMPO_COMPONENTES;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly marcado = marcadoDoEvento;
  protected readonly componentes = linkedSignal<readonly ComponenteEditavel[]>(() =>
    componentesDaReceita(this.receita()),
  );
  protected readonly receitaPecaId = linkedSignal<string | null>(
    () => this.receita().receitaPeca?.id ?? null,
  );
  protected readonly temPeca = computed(() => this.componentes().some((c) => c.pecaBase));
  protected readonly daPeca = computed(() => receitasDaPeca(this.receitas(), this.componentes()));
  private readonly pend = computed(() => pendenciasComponentes(this.componentes()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(i: number, parte: Partial<ComponenteEditavel>): void {
    this.componentes.update((lista) => lista.map((c, n) => (n === i ? { ...c, ...parte } : c)));
  }

  protected adicionar(): void {
    this.componentes.update((lista) => [...lista, novoComponente()]);
    focarDepois(this.injector, () => primeiroControle(this.linhas().at(-1)));
  }

  protected remover(i: number): void {
    this.componentes.update((lista) => lista.filter((_, n) => n !== i));
    focarAposRemover(
      this.injector,
      () => this.linhas(),
      i,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar]"),
    );
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(corpoComponentes(this.componentes(), this.receitaPecaId()));
  }

  private linhas(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-linha]"));
  }
}
