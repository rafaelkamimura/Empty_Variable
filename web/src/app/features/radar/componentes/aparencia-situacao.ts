import type { NomeIcone } from "../../../shared/dominio/icone.component";
import type { TomBadge } from "../../../shared/ui/badge/badge.component";
import type { Situacao } from "../data/conteudos";

/** O ícone e o tom de cada situação, os mesmos no selo e no grafo. */
export const APARENCIA_DA_SITUACAO: Readonly<
  Record<Situacao, { readonly tom: TomBadge; readonly icone: NomeIcone }>
> = {
  latam: { tom: "sucesso", icone: "confere" },
  parcial: { tom: "alerta", icone: "parcial" },
  roadmap: { tom: "acento", icone: "calendario" },
  varios: { tom: "info", icone: "globo" },
  poucos: { tom: "neutro", icone: "globo" },
  kro: { tom: "neutro", icone: "bandeira" },
  anunciado: { tom: "neutro", icone: "megafone" },
};
