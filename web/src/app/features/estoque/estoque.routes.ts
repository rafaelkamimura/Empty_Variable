// Rotas do estoque e do catálogo de itens (diretrizes §3.1): só o admin.
import type { Routes } from "@angular/router";
import { adminGuard } from "../../core/guardas";

export const ROTAS_ESTOQUE: Routes = [
  {
    path: "admin/estoque",
    canActivate: [adminGuard],
    title: "Estoque · Empty Variable",
    loadComponent: () => import("./paginas/estoque.page").then((m) => m.EstoquePage),
  },
  {
    path: "admin/itens",
    canActivate: [adminGuard],
    title: "Itens · Empty Variable",
    loadComponent: () => import("./paginas/itens.page").then((m) => m.ItensPage),
  },
];
