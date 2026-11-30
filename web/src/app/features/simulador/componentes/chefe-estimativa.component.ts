import { ChangeDetectionStrategy, Component, computed, input, model, output } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import type { ChefeAlvo, InstanciaAlvo } from "../data/simulador.modelos";

/**
 * Alvo pela instância: a instância e o chefe dela. Para o gestor, cadastrar o monstro buscado como
 * chefe da instância ou remover o chefe escolhido.
 */
@Component({
  selector: "app-chefe-estimativa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    <div class="grade">
      <ui-campo rotulo="Instância" class="largo">
        <select uiCampo (change)="instanciaId.set(valor($event)); escolherChefe.emit(null)">
          <option value="" [selected]="instanciaId() === ''">Escolha a instância</option>
          @for (i of instancias(); track i.id) {
            <option [value]="i.id" [selected]="i.id === instanciaId()">
              {{ i.nome }}{{ i.chefes.length ? " (" + i.chefes.length + ")" : "" }}
            </option>
          }
        </select>
      </ui-campo>
      @if (instancia()?.chefes?.length) {
        <ui-campo rotulo="Chefe" class="largo">
          <select uiCampo (change)="escolherChefe.emit(idDoChefe($event))">
            <option value="" [selected]="chefeId() === null">Escolha o chefe</option>
            @for (c of instancia()?.chefes ?? []; track c.idMonstro) {
              <option [value]="c.idMonstro" [selected]="c.idMonstro === chefeId()">{{ c.nome }}</option>
            }
          </select>
        </ui-campo>
      }
    </div>
    @if (instancia(); as i) {
      @if (!i.chefes.length) {
        <p class="dica" data-testid="simulador-sem-chefes">
          Esta instância ainda não tem chefes cadastrados. Busque o monstro pelo ID do jogo ou preencha os
          atributos do alvo.
        </p>
      }
      @if (gestor()) {
        <div class="linha">
          <ui-campo rotulo="Nome do chefe (opcional)">
            <input
              uiCampo
              maxlength="80"
              [value]="nomeNovoChefe()"
              (input)="nomeNovoChefe.set(valor($event))"
            />
          </ui-campo>
          <button uiBotao type="button" [carregando]="acao() === 'cadastrar'" (click)="pedirCadastro()">
            Cadastrar o monstro {{ idMonstro() ?? "" }} como chefe
          </button>
          @if (chefe(); as c) {
            <button uiBotao type="button" [carregando]="acao() === 'remover'" (click)="remover.emit(c)">
              Remover {{ c.nome }} da instância
            </button>
          }
        </div>
      }
    }
    @if (chefe()?.observacao; as observacao) {
      <p class="dica" data-testid="simulador-observacao-chefe">{{ observacao }}</p>
    }
  `,
  styleUrl: "./estimativa-secao.scss",
})
export class ChefeEstimativaComponent {
  readonly instancias = input.required<readonly InstanciaAlvo[]>();
  readonly instanciaId = model.required<string>();
  readonly chefeId = input.required<number | null>();
  /** ID do monstro buscado, que o gestor pode cadastrar como chefe. */
  readonly idMonstro = input.required<number | null>();
  readonly gestor = input(false);
  readonly acao = input<string | null>(null);
  readonly escolherChefe = output<number | null>();
  /** Cadastrar o monstro buscado como chefe, com o nome digitado (vazio usa o do monstro). */
  readonly cadastrar = output<string>();
  readonly remover = output<ChefeAlvo>();
  /** Nome do chefe a cadastrar; a página o limpa depois do cadastro. */
  readonly nomeNovoChefe = model.required<string>();

  protected readonly valor = valorDoEvento;
  protected readonly instancia = computed(() => this.instancias().find((i) => i.id === this.instanciaId()));
  protected readonly chefe = computed(() =>
    this.instancia()?.chefes.find((c) => c.idMonstro === this.chefeId()),
  );

  protected idDoChefe(evento: Event): number | null {
    const valor = valorDoEvento(evento);
    return valor === "" ? null : Number(valor);
  }

  protected pedirCadastro(): void {
    this.cadastrar.emit(this.nomeNovoChefe().trim());
  }
}
