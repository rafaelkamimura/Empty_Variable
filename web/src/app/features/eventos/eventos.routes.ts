// Rotas dos eventos (diretrizes §3.1): a aba de todos os membros e o editor da gestão (gestor).
import type { Routes } from "@angular/router";
import { autenticadoGuard, gestorGuard } from "../../core/guardas";
import { sairSemSalvarGuard } from "../../core/sair-sem-salvar.guard";

export const ROTAS_EVENTOS: Routes = [
  {
    path: "eventos",
    canActivate: [autenticadoGuard],
    title: "Eventos · Empty Variable",
    loadComponent: () => import("./paginas/eventos.page").then((m) => m.EventosPage),
  },
  {
    path: "eventos/:slug",
    canActivate: [autenticadoGuard],
    title: "Evento · Empty Variable",
    loadComponent: () => import("./paginas/evento.page").then((m) => m.EventoPage),
  },
  {
    path: "gestao/eventos/novo",
    canActivate: [gestorGuard],
    canDeactivate: [sairSemSalvarGuard],
    title: "Novo evento · Empty Variable",
    loadComponent: () => import("./paginas/gestao-evento.page").then((m) => m.GestaoEventoPage),
  },
  {
    path: "gestao/eventos/:id",
    canActivate: [gestorGuard],
    canDeactivate: [sairSemSalvarGuard],
    title: "Editar evento · Empty Variable",
    loadComponent: () => import("./paginas/gestao-evento.page").then((m) => m.GestaoEventoPage),
  },
];
