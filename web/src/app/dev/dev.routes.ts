// Rotas e itens de menu de desenvolvimento. No build de produção este arquivo é trocado por dev.routes.producao.ts
// (fileReplacements em angular.json), então nada daqui chega ao bundle publicado.
import type { Routes } from "@angular/router";
import type { ItemMenu } from "../layout/menu-lateral.component";
import { ROTAS_RADAR } from "../features/radar/radar.routes";

export const ROTAS_DEV: Routes = [
  {
    path: "dev/catalogo",
    title: "Catálogo · Empty Variable",
    loadComponent: () => import("./catalogo/catalogo.page").then((m) => m.CatalogoPage),
  },
  {
    path: "dev/catalogo/:entrada",
    title: "Catálogo · Empty Variable",
    loadComponent: () => import("./catalogo/catalogo.page").then((m) => m.CatalogoPage),
  },
  // O Radar abre só em desenvolvimento até ter todas as telas (D65).
  ...ROTAS_RADAR,
];

/** Itens do menu principal que só aparecem em desenvolvimento, depois dos da versão publicada. */
export const MENU_DEV: readonly ItemMenu[] = [{ rota: "/radar", rotulo: "Radar LATAM", icone: "radar" }];
