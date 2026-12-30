import { DOCUMENT } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  viewChildren,
} from "@angular/core";
import type { Variante } from "@betel/radar";
import type { Contagem } from "../../data/fabricacao";
import type { AcaoDaMesa, Mesa } from "../../data/mesa";
import type { MetaDoRadar } from "../../data/meta";
import type { Oficina } from "../../data/oficina";
import type { DesejoDoSorteio } from "./entrada-sorteio.component";
import { ResumoMesaComponent } from "./resumo-mesa.component";
import { SlotEncantarComponent } from "./slot-encantar.component";

/** Encantar a peça slot por slot, com a sorte do jogo, vendo o gasto somar. */
@Component({
  selector: "app-modo-encantar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResumoMesaComponent, SlotEncantarComponent],
  template: `
    <div class="slots" data-testid="encantos-slots">
      @for (s of variante().slots; track s.n) {
        <app-slot-encantar
          [oficina]="oficina()"
          [variante]="variante()"
          [mesa]="mesa()"
          [metas]="metas()"
          [numero]="s.n"
          [proximo]="proximo()"
          tabindex="-1"
          (acao)="fazer($event)"
          (desejo)="desejo.emit($event)"
        />
      }
    </div>
    <app-resumo-mesa
      [oficina]="oficina()"
      [variante]="variante()"
      [mesa]="mesa()"
      [contagem]="contagem()"
      (acao)="fazer($event)"
      (fabricando)="fabricando.emit($event)"
      (receita)="receita.emit($event)"
    />
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-4);
      min-width: 0;
    }
    .slots {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
      gap: var(--esp-4);
      align-items: start;
    }
  `,
})
export class ModoEncantarComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly mesa = input.required<Mesa>();
  readonly metas = input.required<readonly MetaDoRadar[]>();
  readonly contagem = input.required<Contagem>();
  readonly acao = output<AcaoDaMesa>();
  readonly desejo = output<DesejoDoSorteio>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();

  /** Os slots são encantados na ordem: o primeiro vazio é o da vez. */
  protected readonly proximo = computed(
    () => this.variante().slots.find((s) => this.mesa().encantos[s.n] === undefined)?.n ?? null,
  );
  private readonly slots = viewChildren(SlotEncantarComponent, { read: ElementRef });
  private readonly documento = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  /**
   * O botão usado costuma sumir ou desligar depois da ação (o slot muda de estado). Se o foco se
   * perder, vai para o slot da ação, ou para o primeiro quando ela vale para a peça toda.
   */
  protected fazer(acao: AcaoDaMesa): void {
    const indice = "slot" in acao ? this.variante().slots.findIndex((s) => s.n === acao.slot) : 0;
    this.acao.emit(acao);
    afterNextRender(
      () => {
        if (this.documento.activeElement !== this.documento.body) return;
        const alvo: HTMLElement | undefined = this.slots()[indice]?.nativeElement;
        alvo?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
