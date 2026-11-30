import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconeComponent } from "../../../shared/dominio/icone.component";
import {
  type Instancia,
  ROTULO_DIFICULDADE,
  ROTULO_RETORNO,
  situacaoInstancia,
} from "../../../shared/dominio/instancias";
import { tomDe } from "../../../shared/dominio/visual";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { tomDaSituacao } from "../data/instancia.modelos";

/** Cartão de uma instância na lista: situação, nível, retorno, dificuldade e o tamanho da versão vigente. */
@Component({
  selector: "app-cartao-instancia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, CartaoComponent, IconeComponent, RouterLink],
  template: `
    @let i = instancia();
    <a uiCartao [routerLink]="['/gestao/instancias', i.id]">
      <span slot="cabecalho" class="topo">
        <span class="arte" [style.color]="cor()" aria-hidden="true">
          <app-icone nome="espadas" [tamanho]="32" [traco]="1.4" />
        </span>
        <ui-badge [tom]="tom()">{{ situacao().texto }}</ui-badge>
      </span>
      <strong class="nome">{{ i.nome }}</strong>
      <span class="meta">
        {{ i.nivelMinimo ? "Nível " + i.nivelMinimo : "Nível —" }}
        @if (i.retorno) {
          · {{ rotuloRetorno[i.retorno] }}
        }
        @if (i.dificuldade) {
          · {{ rotuloDificuldade[i.dificuldade] }}
        }
      </span>
      <span slot="rodape" class="meta">
        v{{ i.vigente?.versao ?? "—" }} · {{ i.vigente?.encontros?.length ?? 0 }} encontro(s) ·
        {{ i.vigente?.funcoes?.length ?? 0 }} função(ões)
      </span>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }
    a {
      height: 100%;
    }
    .topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-2);
    }
    .nome {
      font-size: var(--fs-l);
      overflow-wrap: anywhere;
    }
    .meta {
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
  `,
})
export class CartaoInstanciaComponent {
  readonly instancia = input.required<Instancia>();

  protected readonly rotuloRetorno = ROTULO_RETORNO;
  protected readonly rotuloDificuldade = ROTULO_DIFICULDADE;
  protected readonly situacao = computed(() => situacaoInstancia(this.instancia()));
  protected readonly tom = computed(() => tomDaSituacao(this.instancia()));
  protected readonly cor = computed(() => tomDe(this.instancia().nome));
}
