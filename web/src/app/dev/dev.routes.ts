// Rotas de desenvolvimento. No build de produção este arquivo é trocado por dev.routes.producao.ts
// (fileReplacements em angular.json), então nada daqui chega ao bundle publicado.
import type { Routes } from "@angular/router";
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
