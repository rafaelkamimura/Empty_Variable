import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  alterado,
  type ConteudoEditavel,
  type DestaqueEditavel,
  destaqueNovo,
  MAX_DESTAQUES,
} from "../data/eventos.modelos";

/** Cabeçalho do evento no editor: título, chamada, resumo, rodapé e os destaques (números do topo). */
@Component({
  selector: "app-editor-cabecalho-evento",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  template: `
    @let c = conteudo();
    <ui-campo rotulo="Título" [erro]="erroTitulo()">
      <input
        uiCampo
        maxlength="80"
        data-campo="titulo"
        [value]="c.titulo"
        (input)="mudar({ titulo: valor($event) })"
      />
    </ui-campo>
    <ui-campo rotulo="Chamada" dica="Linha pequena acima do conteúdo.">
      <input uiCampo maxlength="80" [value]="c.chamada" (input)="mudar({ chamada: valor($event) })" />
    </ui-campo>
    <ui-campo rotulo="Resumo" dica="Uma ou duas frases, logo abaixo do título.">
      <textarea
        uiCampo
        rows="2"
        maxlength="300"
        [value]="c.resumo"
        (input)="mudar({ resumo: valor($event) })"
      ></textarea>
    </ui-campo>
    <ui-campo rotulo="Rodapé">
      <input uiCampo maxlength="160" [value]="c.rodape" (input)="mudar({ rodape: valor($event) })" />
    </ui-campo>

    <h3>Destaques</h3>
    <p class="ajuda">Números grandes no topo da página, como “12 jogadores”.</p>
    @for (d of c.destaques; track d.chave; let i = $index) {
      <ui-grupo-campos [legenda]="'Destaque ' + (i + 1)" larguraCampo="p" data-linha>
        <ui-campo rotulo="Valor">
          <input
            uiCampo
            maxlength="12"
            [value]="d.valor"
            (input)="mudarDestaque(i, { valor: valor($event) })"
          />
        </ui-campo>
        <ui-campo rotulo="Rótulo">
          <input
            uiCampo
            maxlength="40"
            [value]="d.rotulo"
            (input)="mudarDestaque(i, { rotulo: valor($event) })"
          />
        </ui-campo>
        <button
          uiBotao
          slot="acoes"
          variante="fantasma"
          tamanho="p"
          type="button"
          data-acao="remover"
          [attr.aria-label]="'Remover destaque ' + (i + 1)"
          (click)="removerDestaque(i)"
        >
          Remover
        </button>
      </ui-grupo-campos>
    }
    @if (c.destaques.length < maximo) {
      <div>
        <button uiBotao type="button" data-acao="adicionar" (click)="adicionarDestaque()">
          Adicionar destaque
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    h3 {
      margin: var(--esp-2) 0 0;
      color: var(--texto-forte);
      font-size: var(--fs-l);
    }
    .ajuda {
      margin: 0;
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
  `,
})
export class EditorCabecalhoEventoComponent {
  readonly conteudo = model.required<ConteudoEditavel>();
  /** Erro visível do título (o único campo obrigatório do cabeçalho). */
  readonly erroTitulo = input<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly maximo = MAX_DESTAQUES;
  protected readonly valor = valorDoEvento;

  protected mudar(parte: Partial<ConteudoEditavel>): void {
    this.conteudo.update((c) => ({ ...c, ...parte }));
  }

  protected mudarDestaque(i: number, parte: Partial<DestaqueEditavel>): void {
    this.mudar({ destaques: alterado(this.conteudo().destaques, i, parte) });
  }

  protected adicionarDestaque(): void {
    this.mudar({ destaques: [...this.conteudo().destaques, destaqueNovo()] });
    focarDepois(this.injector, () => primeiroControle(this.linhas().at(-1)));
  }

  protected removerDestaque(i: number): void {
    this.mudar({ destaques: this.conteudo().destaques.filter((_, n) => n !== i) });
    focarAposRemover(
      this.injector,
      () => this.linhas(),
      i,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar]"),
    );
  }

  private linhas(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-linha]"));
  }
}
