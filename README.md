# Narutibia Web — Vontade do Fogo

Versão **jogável** do projeto [Cliente-NTO](https://github.com/loplayerofc/Cliente-NTO) rodando no navegador
(Next.js + PostgreSQL/Drizzle). Visual ninja em pixel art procedural, HUD personalizado e ambientação noturna de Konoha.

## O que tem no jogo

- **Mundo real**: o mapa de Konoha e arredores (`z7.bin` do repositório original) convertido em camadas semânticas
  (`scripts/build-world.mjs` → `public/world/world.bin`): chão, água, florestas, casas, rochedos e lanternas.
- **Arte 100% procedural** (sem depender do `Tibia.spr`): tiles com transição de bordas, árvores (bordo, sakura, pinheiro),
  casas com telhados, lanternas, ninjas por rank (Aluno → Jounin), monstros e NPCs (Hokage, Tsunade, Iruka, Kakashi, Anko, Teuchi).
- **Atmosfera**: ciclo dia/noite de 20 min, iluminação dinâmica (lanternas, janelas, jutsus), folhas de bordo, vagalumes,
  neve, vinheta, trilha ambiente sintetizada (koto pentatônico + vento + grilos).
- **HUD**: retrato do personagem, vida/chakra/XP, alvo, minimapa circular, pergaminho de missão, barra de jutsus com recarga,
  log colorido, toasts de saga/rank/nível, diálogos com retrato.
- **Sistemas do repositório original**: 4 ranks, 5 elementos, 10 fusões, Árvore Shuriken (pontos = etapas + 2×sagas + 2×ranks),
  missões (5 etapas = 1 saga, 3 sagas = 1 rank), tabela de saque curada (`public/data/drop-table.json`), mochila e equipamentos.
- **Combate**: kunai automático, jutsus elementais (Katon, Suiton, Fuuton, Doton, Raiton), fusões em área, Kawarimi, poções,
  caça automática (`H`), viagem rápida (`B`).
- **Persistência**: shinobis salvos no PostgreSQL (sem contas; chave do dono no navegador), autosave e **Hall dos Shinobis**.

## Controles

`WASD`/setas andam · clique no chão anda · clique/`Tab` mira · `1`–`7` jutsus (`F1`/`F2` fusões) · `E` falar ·
`H` caça automática · `I` mochila · `T` árvore · `C` shinobi · `B` viagem · `M` som · `+`/`-` zoom.

## Desenvolvimento

```bash
npm run dev            # servidor de desenvolvimento
npx drizzle-kit push   # aplica src/db/schema.ts
node scripts/build-world.mjs <pasta web/idle do repo original>   # regenera public/world/world.bin
```

Código do jogo em `src/lib/game/` (`engine.ts` lógica, `renderer.ts` desenho, `art.ts` sprites/tiles procedurais,
`world.ts` mapa e pathfinding, `constants.ts` regras) e interface em `src/components/`.
