// Rota do loot filter (diretrizes §3.1): download e tutorial de instalação, para todos os membros.
import type { Routes } from "@angular/router";
import { autenticadoGuard } from "../../core/guardas";

export const ROTAS_LOOTFILTER: Routes = [
  {
    path: "lootfilter",
    canActivate: [autenticadoGuard],
    title: "Loot filter · Empty Variable",
    loadComponent: () => import("./paginas/lootfilter.page").then((m) => m.LootfilterPage),
  },
];
