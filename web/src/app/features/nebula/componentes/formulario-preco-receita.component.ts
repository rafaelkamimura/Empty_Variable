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
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { numeroDoEvento } from "../../../shared/utils/evento";
import type { Receita } from "../data/nebula.modelos";
import {
  campoLimite,
  campoPreco,
  limiteDaReceita,
  pendenciasLimite,
  pendenciasPreco,
  precoDaReceita,
  type RascunhoLimite,
  type RascunhoPreco,
} from "../data/receitas.modelos";

/**
 * Preço (D32) ou limite por membro (D35) de uma Nebulosa: dois campos numéricos, conforme `modo`.
 * O preço novo cria uma versão; o limite com os dois campos vazios remove o limite.
 */
@Component({
  selector: "app-formulario-preco-receita",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  template: `
    @let e = validacao.erros();
    @let v = valores();
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ui-grupo-campos [legenda]="modo() === 'preco' ? 'Preço em pontos' : 'No máximo'" larguraCampo="p">
        @for (c of campos(); track c.campo) {
          <ui-campo [rotulo]="c.rotulo" [dica]="c.dica" [erro]="e.get(c.campo)">
            <input
              uiCampo
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              [attr.data-campo]="c.campo"
              [value]="v[c.chave] ?? ''"
              (input)="mudar(c.chave, $event)"
            />
          </ui-campo>
        }
      </ui-grupo-campos>
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">
          {{ modo() === "preco" ? "Nova versão de preço" : "Salvar limite" }}
        </button>
      </div>
    </form>
  `,
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class FormularioPrecoReceitaComponent {
  readonly receita = input.required<Receita>();
  readonly modo = input.required<"preco" | "limite">();
  readonly enviando = input(false);
  readonly enviarPreco = output<RascunhoPreco>();
  readonly enviarLimite = output<RascunhoLimite>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly valores = linkedSignal<Record<string, number | null>>(() =>
    this.modo() === "preco" ? { ...precoDaReceita(this.receita()) } : { ...limiteDaReceita(this.receita()) },
  );
  protected readonly campos = computed(() =>
    this.modo() === "preco"
      ? [
          { chave: "comPeca", campo: campoPreco.comPeca, rotulo: "Com a peça do estoque", dica: undefined },
          {
            chave: "trazendoPeca",
            campo: campoPreco.trazendoPeca,
            rotulo: "Trazendo a peça",
            dica: undefined,
          },
        ]
      : [
          {
            chave: "quantidade",
            campo: campoLimite.quantidade,
            rotulo: "Por membro",
            dica: "Os dois vazios: sem limite.",
          },
          { chave: "dias", campo: campoLimite.dias, rotulo: "A cada (dias)", dica: undefined },
        ],
  );
  private readonly pend = computed(() => {
    const v = this.valores();
    return this.modo() === "preco"
      ? pendenciasPreco({ comPeca: v["comPeca"] ?? null, trazendoPeca: v["trazendoPeca"] ?? null })
      : pendenciasLimite({ quantidade: v["quantidade"] ?? null, dias: v["dias"] ?? null });
  });
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(chave: string, evento: Event): void {
    this.valores.update((v) => ({ ...v, [chave]: numeroDoEvento(evento) }));
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    const v = this.valores();
    if (this.modo() === "preco")
      this.enviarPreco.emit({ comPeca: v["comPeca"] ?? null, trazendoPeca: v["trazendoPeca"] ?? null });
    else this.enviarLimite.emit({ quantidade: v["quantidade"] ?? null, dias: v["dias"] ?? null });
  }
}
