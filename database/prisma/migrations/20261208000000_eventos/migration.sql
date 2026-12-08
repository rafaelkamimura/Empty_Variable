-- Páginas de evento do clã: o gestor monta a página com blocos (CMS simples) e os membros leem o publicado.
CREATE TABLE "evento" (
  "id" UUID PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "titulo" TEXT NOT NULL,
  "chamada" TEXT NOT NULL DEFAULT '',
  "resumo" TEXT NOT NULL DEFAULT '',
  "rodape" TEXT NOT NULL DEFAULT '',
  "destaques" JSONB NOT NULL,
  "secoes" JSONB NOT NULL,
  "publicado_em" TIMESTAMPTZ(3),
  "criado_por_id" UUID REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evento_conteudo_check" CHECK (
    jsonb_typeof("destaques") = 'array' AND jsonb_typeof("secoes") = 'array'
  )
);
CREATE UNIQUE INDEX "evento_slug_key" ON "evento"("slug");
CREATE INDEX "evento_publicado_em_idx" ON "evento"("publicado_em");

-- Primeiro evento: o regulamento preliminar do campeonato de PvP, já publicado.
INSERT INTO "evento" ("id", "slug", "titulo", "chamada", "resumo", "rodape", "publicado_em", "destaques", "secoes")
VALUES (
  gen_random_uuid(),
  'campeonato-de-pvp',
  'Campeonato de PvP',
  'Clã Empty Variable · Ragnarok Online',
  'Equipes 3x3 que mudam a cada rodada, pontuação individual e pick/ban de classes. Aqui está o regulamento preliminar.',
  'Empty Variable · Regulamento preliminar · dezembro de 2026',
  CURRENT_TIMESTAMP,
  $destaques$[
  {
    "valor": "12",
    "rotulo": "jogadores"
  },
  {
    "valor": "3x3",
    "rotulo": "equipes de 3"
  },
  {
    "valor": "4",
    "rotulo": "rodadas"
  },
  {
    "valor": "8",
    "rotulo": "partidas"
  }
]$destaques$::jsonb,
  $secoes$[
  {
    "tipo": "passos",
    "titulo": "Como funciona",
    "atalho": "Formato",
    "introducao": "Os times são só o jeito de jogar: quem acumula pontos é cada jogador. Como os times mudam, ninguém forma uma panela fixa.",
    "itens": [
      {
        "titulo": "Sorteio",
        "texto": "Os 12 inscritos são sorteados em 4 times de 3.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Rodada",
        "texto": "Cada rodada tem 2 partidas ao mesmo tempo (Time 1 x Time 2 e Time 3 x Time 4). Cada partida é uma melhor de 2.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Votação do MVP",
        "texto": "Quando todas as partidas terminam, cada time vota no seu MVP. Só votam os 3 integrantes, e pode votar em si mesmo. Empate: o Juiz decide.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Draft",
        "texto": "Os 4 MVPs viram capitães e escolhem os jogadores dos times da rodada seguinte. A ordem de escolha dos capitães é sorteada, e repetir parceiros é permitido.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Ranking individual",
        "texto": "Após as 4 rodadas, os 12 jogadores são ordenados pelos pontos acumulados.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Mata-mata",
        "texto": "Os times finais são montados pelo ranking e disputam uma chave eliminatória.",
        "lista": [],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": []
  },
  {
    "tipo": "placar",
    "titulo": "Pontuação individual",
    "atalho": "Pontuação",
    "introducao": "O resultado da melhor de 2 vale para cada integrante do time, e todos recebem os mesmos pontos.",
    "itens": [
      {
        "titulo": "Vitória",
        "texto": "O time vence os dois jogos. Cada integrante ganha 3 pontos.",
        "lista": [
          "+3",
          "+3",
          "+3"
        ],
        "destaque": "2 x 0",
        "tom": "positivo"
      },
      {
        "titulo": "Empate",
        "texto": "Cada time vence um jogo. Cada integrante ganha 1 ponto.",
        "lista": [
          "+1",
          "+1",
          "+1"
        ],
        "destaque": "1 x 1",
        "tom": "neutro"
      },
      {
        "titulo": "Derrota",
        "texto": "O time perde os dois jogos. Ninguém ganha pontos.",
        "lista": [
          "+0",
          "+0",
          "+0"
        ],
        "destaque": "0 x 2",
        "tom": "negativo"
      }
    ],
    "notas": [
      "Em quatro rodadas, o máximo possível por jogador é 12 pontos."
    ]
  },
  {
    "tipo": "sequencia",
    "titulo": "Pick/ban de classes",
    "atalho": "Pick/ban",
    "introducao": "Todas as classes estão liberadas. Em cada jogo, o time X (quem começa) e o time Y seguem esta ordem:",
    "itens": [
      {
        "titulo": "Ban X",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "negativo"
      },
      {
        "titulo": "Ban Y",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "negativo"
      },
      {
        "titulo": "1 pick de cada time",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "positivo"
      },
      {
        "titulo": "Ban X",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "negativo"
      },
      {
        "titulo": "Ban Y",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "negativo"
      },
      {
        "titulo": "2 picks de cada time",
        "texto": "",
        "lista": [],
        "destaque": "",
        "tom": "positivo"
      }
    ],
    "notas": []
  },
  {
    "tipo": "lista",
    "titulo": "Regras do pick/ban",
    "atalho": "",
    "introducao": "",
    "itens": [
      {
        "titulo": "",
        "texto": "Cada time termina com 3 classes, uma por jogador, sem repetir classe dentro do time.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "",
        "texto": "A classe banida fica bloqueada para os dois times. Fora as banidas, a mesma classe pode aparecer nos dois times.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "",
        "texto": "Quem começa alterna entre as rodadas, e o primeiro é sorteado.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "",
        "texto": "No segundo jogo da melhor de 2 há um novo draft completo, sem considerar os picks e bans do primeiro.",
        "lista": [],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": []
  },
  {
    "tipo": "cartoes",
    "titulo": "Restrições",
    "atalho": "Restrições",
    "introducao": "Tudo que não estiver nesta lista é proibido.",
    "itens": [
      {
        "titulo": "Equipamentos",
        "texto": "Só armas e equipamentos de NPC, com refino no máximo no valor seguro. O Juiz pode conferir antes de cada rodada.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Cartas e buffs",
        "texto": "Sem cartas e sem buffs externos.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Consumíveis",
        "texto": "Limites por jogador, valendo para a partida inteira (os dois jogos):",
        "lista": [
          "100 poções brancas",
          "5 poções verdes",
          "50 poções azuis (para SP)"
        ],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Tempo",
        "texto": "Cada partida dura 5 minutos. Se o empate continuar, vence o time com mais jogadores vivos. Com o mesmo número de vivos, a luta segue até as poções acabarem.",
        "lista": [],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": []
  },
  {
    "tipo": "cartoes",
    "titulo": "Desempate no ranking",
    "atalho": "Desempate",
    "introducao": "O desempate só define a ordem entre os empatados e não dá pontos.",
    "itens": [
      {
        "titulo": "2 jogadores",
        "texto": "Confronto direto 1x1, com cada um escolhendo a classe às escuras.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "3 ou mais jogadores",
        "texto": "Free-for-all, também com classes às escuras. O último vivo fica com a melhor colocação entre os empatados, o penúltimo eliminado com a seguinte, e assim por diante.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Regras do free-for-all",
        "texto": "",
        "lista": [
          "Aliança causa desclassificação do desempate.",
          "Se os dois últimos morrerem juntos, a luta é repetida só entre eles."
        ],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": [
      "Exemplo: o 5º e o 6º colocados têm 7 pontos e o 4º tem 8. Quem vencer o desempate fica em 5º e nunca passa o 4º.",
      "Quem não se apresentar no dia do PvP toma W.O. e está eliminado do campeonato, e o campeonato segue para a próxima partida."
    ]
  },
  {
    "tipo": "chave",
    "titulo": "Chave do mata-mata",
    "atalho": "Mata-mata",
    "introducao": "O formato final é de chaves, como na Copa do Mundo. Os times de 3 saem do ranking em “cobrinha”, para que cada time tenha um jogador forte, um médio e um fraco.",
    "itens": [
      {
        "titulo": "Time A",
        "texto": "1º · 8º · 9º",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Time D",
        "texto": "4º · 5º · 12º",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Time B",
        "texto": "2º · 7º · 10º",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "Time C",
        "texto": "3º · 6º · 11º",
        "lista": [],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": [
      "Ilustração preliminar: os confrontos das semifinais, o número de jogos por confronto e a disputa de 3º lugar ainda serão definidos."
    ]
  },
  {
    "tipo": "lista",
    "titulo": "Ainda em aberto",
    "atalho": "Em aberto",
    "introducao": "",
    "itens": [
      {
        "titulo": "",
        "texto": "Premiação.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "",
        "texto": "Inscrições, prazos, data de início e quem será o Juiz.",
        "lista": [],
        "destaque": "",
        "tom": ""
      },
      {
        "titulo": "",
        "texto": "Detalhes das chaves do mata-mata.",
        "lista": [],
        "destaque": "",
        "tom": ""
      }
    ],
    "notas": []
  }
]$secoes$::jsonb
);
