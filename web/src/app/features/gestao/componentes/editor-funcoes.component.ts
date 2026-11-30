import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
} from "@angular/core";
import type { Classe } from "../../../shared/dominio/cadastros";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { marcadoDoEvento, numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import { campoFuncao, type FuncaoEditavel, novaFuncao } from "../data/versao-instancia";

/** Funções e ranks de uma versão (D45): classe, nome, rank de 1 a 5 e se é a função padrão da classe. */
@Component({
  selector: "app-editor-funcoes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  templateUrl: "./editor-funcoes.component.html",
  styles: `
    :host {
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
    .vazio {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class EditorFuncoesComponent {
  readonly funcoes = model.required<readonly FuncaoEditavel[]>();
  readonly classes = input.required<readonly Classe[]>();
  readonly erros = input<ReadonlyMap<string, string>>(new Map());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoFuncao;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly marcado = marcadoDoEvento;

  protected mudar(i: number, parte: Partial<FuncaoEditavel>): void {
    this.funcoes.update((lista) => lista.map((f, n) => (n === i ? { ...f, ...parte } : f)));
  }

  protected nomeDaClasse(c: Classe): string {
    return c.apelidoGrupo ?? c.nomeOficial;
  }

  /** A função nova parte da primeira classe ativa; o foco vai para ela. */
  protected adicionar(): void {
    const classe = this.classes().find((c) => c.ativa)?.id ?? "";
    this.funcoes.update((lista) => [...lista, novaFuncao(classe)]);
    focarDepois(this.injector, () => primeiroControle(this.linhas().at(-1)));
  }

  protected remover(i: number): void {
    this.funcoes.update((lista) => lista.filter((_, n) => n !== i));
    focarAposRemover(
      this.injector,
      () => this.linhas(),
      i,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar-funcao]"),
    );
  }

  private linhas(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-linha]"));
  }
}
