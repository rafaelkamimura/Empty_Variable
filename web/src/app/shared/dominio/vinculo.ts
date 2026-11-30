// Jogador, personagem e vínculo com a conta, como a API devolve. Usados pelo vínculo, pela gestão e
// pelo simulador, por isso moram em shared/dominio (§3.1).
import type { AtributosBuild, EquipamentoFicha } from "./build";

export type StatusSolicitacao = "PENDENTE" | "APROVADA" | "REJEITADA";

export interface PersonagemResumo {
  id: string;
  nome: string;
  ativo: boolean;
  classeId?: string | null;
  nivelBase?: number | null;
  build?: string | null;
  equipamentos?: Record<string, EquipamentoFicha>;
  atributos?: AtributosBuild;
  classe?: { nomeOficial: string; apelidoGrupo: string | null } | null;
}

export interface Jogador {
  id: string;
  apelido: string;
  criadoEm: string;
  usuario: { id: string; discordUsername: string; globalName: string | null } | null;
  personagens: PersonagemResumo[];
}

export interface Solicitacao {
  id: string;
  status: StatusSolicitacao;
  motivo: string | null;
  apelidoProposto: string | null;
  personagensNovos: string[];
  fichas?: {
    nome: string;
    classeId: string;
    nivelBase: number;
    build: string | null;
    equipamentos?: Record<string, EquipamentoFicha>;
    atributos?: AtributosBuild;
  }[];
  criadaEm: string;
  analisadaEm: string | null;
  usuario: { id: string; discordUsername: string; globalName: string | null };
  jogador: { id: string; apelido: string; personagens: { id: string; nome: string }[] } | null;
  analisadaPor: { id: string; discordUsername: string } | null;
}

export interface SituacaoVinculo {
  jogador: { id: string; apelido: string; personagens: PersonagemResumo[] } | null;
  solicitacao: Solicitacao | null;
}
