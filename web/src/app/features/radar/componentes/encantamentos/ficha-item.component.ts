import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvisoComponent } from "../../../../shared/ui/aviso/aviso.component";
import type { FichaDoItem } from "../../data/ficha-item";
import { idDaSecao } from "../../data/guias";
import type { Oficina } from "../../data/oficina";
import { EfeitosComponent } from "./efeitos.component";
import { IconeItemComponent } from "./icone-item.component";
import { MateriaisComponent } from "./materiais.component";
import { OrigensComponent } from "./origens.component";

/** O que um item faz, como se consegue e para que serve. Fica dentro do painel lateral. */
@Component({
  selector: "app-ficha-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    AvisoComponent,
    EfeitosComponent,
    IconeItemComponent,
    MateriaisComponent,
    OrigensComponent,
  ],
  templateUrl: "./ficha-item.component.html",
  styleUrl: "./ficha-item.component.scss",
})
export class FichaItemComponent {
  readonly oficina = input.required<Oficina>();
  readonly ficha = input.required<FichaDoItem>();
  /** O item de onde a pessoa veio, para voltar a ele. */
  readonly anterior = input<{ readonly item: number; readonly nome: string } | null>(null);

  protected readonly secao = idDaSecao;
  private readonly topo = viewChild.required<ElementRef<HTMLElement>>("topo");
  private readonly injector = inject(Injector);
  private aberta: number | null = null;

  constructor() {
    // De um item para outro, o link clicado some da tela: o foco vai para o começo da ficha nova.
    effect(() => {
      const { item } = this.ficha();
      const trocou = this.aberta !== null && this.aberta !== item;
      this.aberta = item;
      if (trocou) {
        afterNextRender(() => this.topo().nativeElement.focus(), { injector: this.injector });
      }
    });
  }
}
