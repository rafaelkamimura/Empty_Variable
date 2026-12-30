import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  type OnDestroy,
  signal,
  viewChild,
} from "@angular/core";

/**
 * Contêiner para a tabela que não cabe na tela nem vira cartão sem perder o sentido (diretrizes
 * §6.6). A rolagem fica dentro dele, também pelo teclado, e a página nunca rola para o lado.
 *
 * Só quando o conteúdo passa da largura é que aparece a dica e a área entra na ordem do Tab. A
 * tabela dentro dele leva `larga`: `<table uiTabela padrao larga>`.
 *
 * @nivel molecula
 */
@Component({
  selector: "ui-area-rolavel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (rola()) {
      <p class="dica">Role para o lado para ver todas as colunas.</p>
    }
    <div
      #area
      class="area"
      [attr.tabindex]="rola() ? 0 : null"
      [attr.role]="rola() ? 'region' : null"
      [attr.aria-label]="rola() ? rotulo() : null"
    >
      <div #conteudo class="conteudo"><ng-content /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .dica {
      margin: 0 0 var(--esp-1);
      font-size: var(--fs-xs);
      color: var(--texto-suave);
    }
    /* Sem o position, o que é absoluto lá dentro (.sr-only) escaparia da área e a página rolaria. */
    .area {
      position: relative;
      overflow-x: auto;
      border: 1px solid var(--borda);
      border-radius: var(--raio-m);
    }
    .conteudo {
      width: max-content;
      min-width: 100%;
    }
  `,
})
export class AreaRolavelComponent implements AfterViewInit, OnDestroy {
  /** Nome da área para leitores de tela (ex.: o título da tabela). */
  readonly rotulo = input.required<string>();

  protected readonly rola = signal(false);

  private readonly area = viewChild.required<ElementRef<HTMLElement>>("area");
  private readonly conteudo = viewChild.required<ElementRef<HTMLElement>>("conteudo");
  private observador: ResizeObserver | null = null;

  ngAfterViewInit(): void {
    const area = this.area().nativeElement;
    // Observa os dois: a área muda com a janela, e o conteúdo, com os dados.
    this.observador = new ResizeObserver(() => this.rola.set(area.scrollWidth > area.clientWidth));
    this.observador.observe(area);
    this.observador.observe(this.conteudo().nativeElement);
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
  }
}
