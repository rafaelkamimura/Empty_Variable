import { ChangeDetectionStrategy, Component } from "@angular/core";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { DOWNLOAD_LOOTFILTER, REPOSITORIO_LOOTFILTER, ULTIMA_RELEASE } from "../data/lootfilter";

/** Download do RO Loot Filter (sempre a última release do GitHub) e o tutorial de instalação. */
@Component({
  selector: "app-lootfilter-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, BotaoComponent, CartaoComponent, PaginaComponent],
  templateUrl: "./lootfilter.page.html",
  styleUrl: "./lootfilter.page.scss",
})
export class LootfilterPage {
  protected readonly download = DOWNLOAD_LOOTFILTER;
  protected readonly release = ULTIMA_RELEASE;
  protected readonly repositorio = REPOSITORIO_LOOTFILTER;
}
