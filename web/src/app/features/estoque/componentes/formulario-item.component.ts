import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from "@angular/core";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { ImagemItemComponent } from "../../../shared/dominio/imagem-item.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import {
  campoItem,
  idParaPrevia,
  pendenciasItem,
  type RascunhoItem,
  rascunhoDoItem,
  ROTULO_TIPO,
  TIPOS_ITEM,
  type TipoItem,
} from "../data/itens.modelos";

/** Espera sem digitar antes da prévia: "501" não busca também 5 e 50 na Divine Pride. */
export const ESPERA_PREVIA_MS = 600;

/** Conteúdo do painel de item (novo ou edição): nome, tipo e ID no jogo, com a prévia da imagem. */
@Component({
  selector: "app-formulario-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, ImagemItemComponent],
  template: `
    @let e = validacao.erros();
    @let r = rascunho();
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ui-campo rotulo="Nome" [erro]="e.get(campo.nome)">
        <input
          uiCampo
          maxlength="80"
          [attr.data-campo]="campo.nome"
          [value]="r.nome"
          (input)="mudar({ nome: valor($event) })"
        />
      </ui-campo>
      <ui-campo rotulo="Tipo">
        <select uiCampo (change)="mudar({ tipo: tipoDe($event) })">
          @for (t of tipos; track t) {
            <option [value]="t" [selected]="r.tipo === t">{{ rotulos[t] }}</option>
          }
        </select>
      </ui-campo>
      <ui-campo
        rotulo="ID no jogo (opcional)"
        dica="Usado para mostrar a imagem do item."
        [erro]="e.get(campo.idJogo)"
      >
        <input
          uiCampo
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          [attr.data-campo]="campo.idJogo"
          [value]="r.idJogo ?? ''"
          (input)="mudarId(numero($event))"
        />
      </ui-campo>
      @if (previa(); as id) {
        <div class="previa" data-testid="estoque-previa-id">
          <app-imagem-item [idJogo]="id" [nome]="r.nome || 'item'" [tamanho]="72" [ilustracao]="true" />
          <span>Imagem da Divine Pride para o ID {{ id }}. Confira se é o item certo.</span>
        </div>
      }
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">
          {{ item() ? "Salvar item" : "Cadastrar" }}
        </button>
      </div>
    </form>
  `,
  styles: `
    :host {
      display: block;
    }
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    .previa {
      display: flex;
      align-items: center;
      gap: var(--esp-3);
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
  `,
})
export class FormularioItemComponent {
  /** Item em edição; sem ele, é um cadastro novo. */
  readonly item = input<ItemCatalogo | null>(null);
  readonly enviando = input(false);
  readonly enviar = output<RascunhoItem>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoItem;
  protected readonly tipos = TIPOS_ITEM;
  protected readonly rotulos = ROTULO_TIPO;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly rascunho = linkedSignal(() => rascunhoDoItem(this.item() ?? undefined));
  /** ID mostrado na prévia: o do item ao abrir; depois, só após a pausa na digitação. */
  protected readonly previa = linkedSignal<number | null>(() => idParaPrevia(this.item()?.idJogo ?? null));
  private espera: ReturnType<typeof setTimeout> | undefined;
  private readonly pend = computed(() => pendenciasItem(this.rascunho()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.espera));
  }

  protected mudar(parte: Partial<RascunhoItem>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected tipoDe(evento: Event): TipoItem {
    const v = valorDoEvento(evento);
    return (TIPOS_ITEM as readonly string[]).includes(v) ? (v as TipoItem) : "OUTRO";
  }

  protected mudarId(id: number | null): void {
    this.mudar({ idJogo: id });
    clearTimeout(this.espera);
    this.previa.set(null);
    const valido = idParaPrevia(id);
    if (valido !== null) this.espera = setTimeout(() => this.previa.set(valido), ESPERA_PREVIA_MS);
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
