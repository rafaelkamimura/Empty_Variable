import { habilidade, ator, type Evento, type Replay } from "./analise";

export function danosPorAlvo(r: Replay, eventos: Evento[], alvo: number) {
  const jogadores = Array.from({ length: r.personagens }, (_, i) => ({
    id: i + 1,
    nome: ator(i + 1, r.identidade),
    causado: 0,
    recebido: 0,
  }));
  const invocacoes = { id: -1, nome: "Invocações", causado: 0, recebido: 0 };
  const chefes = new Map<number, { id: number; nome: string; causado: number; recebido: number }>();
  const todos = { id: 0, nome: "Todos os alvos", causado: 0, recebido: 0 };
  for (const id of new Set([r.chefe, ...(r.identidade?.chefes.map((x) => x.id) ?? [])])) {
    if (id > 1) chefes.set(id, { id, nome: ator(-id, r.identidade), causado: 0, recebido: 0 });
  }
  for (const [, tipo, origem, destino, , valor] of eventos) {
    if (tipo !== 0) continue;
    const causado = origem > 0 || origem === -1;
    if (destino > 0) {
      todos.recebido += valor;
      const c = chefes.get(-origem);
      if (c) c.recebido += valor;
      if (!alvo || origem === -alvo) jogadores[destino - 1].recebido += valor;
    } else if (causado) {
      todos.causado += valor;
      const c = chefes.get(-destino);
      if (c) c.causado += valor;
      if (!alvo || destino === -alvo) (origem === -1 ? invocacoes : jogadores[origem - 1]).causado += valor;
    }
  }

  if (invocacoes.causado) jogadores.push(invocacoes);
  const total = chefes.get(alvo) ?? todos;
  return { opcoes: [...chefes.values(), todos], total, jogadores };
}

export type Coluna = "causado" | "recebido";
type Linha = ReturnType<typeof danosPorAlvo>["jogadores"][number];

export function ordenarDanos(linhas: Linha[], campo: Coluna, desc: boolean) {
  return [...linhas].sort((a, b) => {
    // Invocações são um agregado sem dono e ficam no rodapé.
    if (a.id === -1 || b.id === -1) return Number(a.id === -1) - Number(b.id === -1);
    return (desc ? -1 : 1) * (a[campo] - b[campo]) || a.nome.localeCompare(b.nome, "pt-BR") || a.id - b.id;
  });
}

export function porHabilidade(eventos: Evento[], alvo: number, personagem: number | null) {
  const totais = new Map<number, number>();
  for (const [, tipo, origem, destino, id, dano] of eventos) {
    if (tipo !== 0 || origem !== personagem || destino > 0 || (alvo && destino !== -alvo) || !dano) continue;
    totais.set(id, (totais.get(id) ?? 0) + dano);
  }
  return Array.from(totais, ([id, dano]) => {
    return {
      id,
      dano,
      nome: id === 0 ? "Ataque básico" : habilidade(id),
    };
  }).sort((a, b) => b.dano - a.dano || a.id - b.id);
}
