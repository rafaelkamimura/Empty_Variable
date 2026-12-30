import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Icones } from "@betel/radar";

/**
 * Ícone de um item do jogo, recortado da folha única que a API serve. Decorativo: o nome do item
 * sempre aparece ao lado. O endereço é relativo ao `<base href>`, como o das outras imagens.
 */
@Component({
  selector: "app-icone-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "aria-hidden": "true",
    "[style.width.px]": "lado()",
    "[style.height.px]": "lado()",
    "[style.background-image]": "posicao() ? 'url(api/radar/icones)' : null",
    "[style.background-size]": "largura()",
    "[style.background-position]": "posicao()",
  },
  template: "",
  styles: `
    :host {
      display: inline-block;
      flex: none;
      background-repeat: no-repeat;
      image-rendering: pixelated;
    }
  `,
})
export class IconeItemComponent {
  readonly icones = input.required<Icones>();
  readonly item = input.required<number>();
  /** O dobro do tamanho, para o destaque. */
  readonly ampliado = input(false, { transform: booleanAttribute });

  private readonly escala = computed(() => (this.ampliado() ? 2 : 1));
  protected readonly lado = computed(() => this.icones().lado * this.escala());
  protected readonly largura = computed(() => `${this.icones().colunas * this.lado()}px auto`);
  /** Null quando a folha não tem o item. */
  protected readonly posicao = computed(() => {
    const { ids, colunas } = this.icones();
    const i = ids[this.item()];
    if (i === undefined) return null;
    return `${-(i % colunas) * this.lado()}px ${-Math.floor(i / colunas) * this.lado()}px`;
  });
}
