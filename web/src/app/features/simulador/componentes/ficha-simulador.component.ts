import { ChangeDetectionStrategy, Component, computed, input, model, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { valorDoEvento } from "../../../shared/utils/evento";

/** O que o simulador precisa de cada ficha do membro. */
export interface FichaDoMembro {
  readonly id: string;
  readonly nome: string;
}

/** Ficha do membro que o simulador abre e grava: personagem, "Abrir" e "Salvar na ficha". */
@Component({
  selector: "app-ficha-simulador",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, RouterLink],
  template: `
    @if (personagens().length) {
      <ui-campo rotulo="Personagem">
        <select uiCampo (change)="personagemId.set(valor($event))">
          @for (p of personagens(); track p.id) {
            <option [value]="p.id" [selected]="p.id === personagemId()">{{ p.nome }}</option>
          }
        </select>
      </ui-campo>
      <div class="acoes">
        <button
          uiBotao
          type="button"
          data-testid="simulador-abrir-build"
          [carregando]="acao() === 'abrir'"
          (click)="abrir.emit()"
        >
          Abrir no simulador
        </button>
        <button
          uiBotao
          variante="principal"
          type="button"
          data-testid="simulador-salvar-build"
          [carregando]="acao() === 'salvar'"
          (click)="salvar.emit()"
        >
          Salvar na ficha de {{ selecionado()?.nome }}
        </button>
      </div>
    } @else {
      <p class="dica" data-testid="simulador-sem-personagens">
        Você ainda não tem personagens no vínculo: o simulador funciona, mas não há ficha para abrir nem para
        gravar. <a routerLink="/vinculo">Cadastre um personagem</a>.
      </p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      align-content: start;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
    .dica {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class FichaSimuladorComponent {
  readonly personagens = input.required<readonly FichaDoMembro[]>();
  readonly personagemId = model.required<string>();
  /** Ação em andamento, para o botão dela mostrar que está carregando. */
  readonly acao = input<string | null>(null);
  readonly abrir = output();
  readonly salvar = output();

  protected readonly valor = valorDoEvento;
  protected readonly selecionado = computed(() =>
    this.personagens().find((p) => p.id === this.personagemId()),
  );
}
