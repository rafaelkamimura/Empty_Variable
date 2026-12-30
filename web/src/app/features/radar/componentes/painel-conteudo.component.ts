import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  input,
  output,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import type { ConteudoDoRadar } from "../data/conteudos";
import { FichaConteudoComponent } from "./ficha-conteudo.component";

/** A ficha do conteúdo escolhido, ao lado do grafo. Rola por dentro, para o grafo continuar à vista. */
@Component({
  selector: "app-painel-conteudo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BotaoComponent, FichaConteudoComponent],
  template: `
    <section aria-labelledby="painel-titulo" data-testid="radar-painel">
      <h2 #titulo id="painel-titulo" tabindex="-1">{{ conteudo().titulo }}</h2>
      <div class="acoes">
        <a uiBotao [routerLink]="['/radar/conteudos', conteudo().id]">Abrir com as pesquisas</a>
        <button uiBotao variante="fantasma" (click)="fechar.emit()">Fechar</button>
      </div>
      <app-ficha-conteudo [conteudo]="conteudo()" />
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      /* A altura é a do grafo ao lado, seja qual for o tamanho da ficha. */
      contain: size;
      overflow-y: auto;
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--superficie);
      /* A ficha se arruma pela largura do painel, não pela da página. */
      container: conteudo / inline-size;
    }
    section {
      display: grid;
      gap: var(--esp-3);
      padding: var(--esp-4);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-xl);
      color: var(--texto-forte);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class PainelConteudoComponent {
  readonly conteudo = input.required<ConteudoDoRadar>();
  readonly fechar = output();

  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>("titulo");

  constructor() {
    // Quem escolhe pelo teclado ou por leitor de tela vai direto para a ficha que abriu.
    effect(() => {
      this.conteudo();
      this.titulo().nativeElement.focus();
    });
  }
}
