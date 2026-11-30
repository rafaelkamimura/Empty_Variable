// Rotas da gestão (diretrizes §3.1): início, instâncias e cadastros. Só gestor e admin (D37).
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
  {
    path: "gestao/saldos",
    canActivate: [gestorGuard],
    title: "Saldos · Empty Variable",
    loadComponent: () => import("./paginas/saldos.page").then((m) => m.SaldosPage),
  },
  {
    path: "gestao/jogadores",
    canActivate: [gestorGuard],
    title: "Jogadores · Empty Variable",
    loadComponent: () => import("./paginas/jogadores.page").then((m) => m.JogadoresPage),
  },
  {
    path: "gestao/classes",
    canActivate: [gestorGuard],
    title: "Classes · Empty Variable",
    loadComponent: () => import("./paginas/classes.page").then((m) => m.ClassesPage),
  },
  {
    path: "gestao/parametros",
    canActivate: [gestorGuard],
    title: "Parâmetros · Empty Variable",
    loadComponent: () => import("./paginas/parametros.page").then((m) => m.ParametrosPage),
  },
];
