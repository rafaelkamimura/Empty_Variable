// Rotas do estoque (diretrizes §3.1): só o admin.
import type { Routes } from "@angular/router";
import { adminGuard } from "../../core/guardas";

export const ROTAS_ESTOQUE: Routes = [
  {
    path: "admin/estoque",
    canActivate: [adminGuard],
    title: "Estoque · Empty Variable",
    loadComponent: () => import("./paginas/estoque.page").then((m) => m.EstoquePage),
  },
];
