import { decodeReplay } from "rrfparser";
import type { Evento, Replay } from "./analise";
addEventListener("message", async ({ data }: { data: ArrayBuffer }) => {
  try {
    if (!new TextDecoder().decode(data.slice(0, 39)).startsWith("<< Ragnarok Replay File Version 0.05 >>"))
      throw Error();
    const r = decodeReplay(data);
    const duracao = r.sessionInfo.durationMs;
    if (!duracao || duracao > 86400000) throw Error();
    const pcs = new Map<number, number>();
    for (const x of r.entities.values()) if (x.kind === "pc") pcs.set(x.aid, pcs.size + 1);
    function id(a: number) {
      const x = r.entities.get(a);
      if (x?.kind === "mob") return -x.view;
      if (x && ["homun", "bionic", "elem", "pet"].includes(x.kind)) return -1;
      return pcs.get(a) ?? 0;
    }
    const chefes = new Map<number, number>();
    const eventos: Evento[] = [];
    const especies = new Map<number, string>();
    for (const x of r.damage) {
      for (const aid of [x.source, x.target]) {
        const m = r.entities.get(aid);
        if (m?.kind === "mob" && m.isBoss) {
          chefes.set(m.view, (chefes.get(m.view) ?? 0) + 1);
          const nome = m.name?.replace(/#\d+$/, "").trim();
          if (nome) especies.set(m.view, nome.slice(0, 100));
        }
      }
      eventos.push([x.time, 0, id(x.source), id(x.target), x.skillId, x.damage]);
    }
    for (const x of r.skillCasts) eventos.push([x.time, 1, id(x.source), id(x.target), x.skillId, 0]);
    for (const x of r.kills) if (id(x.aid)) eventos.push([x.time, 2, id(x.aid), 0, 0, 0]);
    if (!eventos.length || eventos.length > 80000 || pcs.size > 500) throw Error();
    eventos.sort((a, b) => a[0] - b[0]);
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
    const resultado: Replay = {
      hash,
      identidade: {
        classes: [...pcs.keys()].map((a) => r.entities.get(a)?.view ?? null),
        nomes: [...pcs.keys()].map((a) =>
          (r.entities.get(a)?.name?.trim() || (r.sessionInfo.aid === a ? r.sessionInfo.player : "")).slice(
            0,
            80,
          ),
        ),
        gravador: pcs.get(r.sessionInfo.aid) ?? 0,
        arquivo: "replay.rrf",
        chefes: [...chefes.keys()].map((id) => ({ id, nome: especies.get(id) ?? "" })),
      },
      versao: 1,
      duracao,
      gravado: r.sessionInfo.recordedAt.toISOString(),
      personagens: pcs.size,
      chefe: [...chefes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0,
      eventos,
    };
    postMessage(resultado);
  } catch {
    postMessage(null);
  }
});
