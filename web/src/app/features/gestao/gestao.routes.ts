// Rotas da gestão (diretrizes §3.1): o início e as instâncias. Só gestor e admin (D37).
import type { Routes } from "@angular/router";
import { gestorGuard } from "../../core/guardas";

export const ROTAS_GESTAO: Routes = [
  {
    path: "gestao",
    pathMatch: "full",
    canActivate: [gestorGuard],
    title: "Gestão · Empty Variable",
    loadComponent: () => import("./paginas/gestao-inicio.page").then((m) => m.GestaoInicioPage),
  },
  {
    path: "gestao/instancias",
    canActivate: [gestorGuard],
    title: "Instâncias · Empty Variable",
    loadComponent: () => import("./paginas/instancias.page").then((m) => m.InstanciasPage),
  },
  {
    path: "gestao/instancias/:id",
    canActivate: [gestorGuard],
    title: "Instância · Empty Variable",
    loadComponent: () => import("./paginas/instancia.page").then((m) => m.InstanciaPage),
  },
];
