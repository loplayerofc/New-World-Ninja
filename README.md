# New World Ninja — Vontade do Fogo (versão Vite)

Port + melhorias do jogo [loplayerofc/New-World-Ninja](https://github.com/loplayerofc/New-World-Ninja)
para React + Vite + Tailwind. Roda como página estática (um único `index.html`), sem servidor nem banco.

## Mapa e locais (expansível)
- O mapa é o **Konoha real** do repositório original (`z7.bin`), embutido como texto em `src/lib/game/worldData.ts`.
- `src/lib/game/locations.ts` define **vilas** (zonas seguras: Konoha, Suna, Kiri, Kumo, Iwa e aldeias menores) e **zonas de caça**
  (nível sugerido + monstros). Para expandir o mundo, basta acrescentar linhas nessa tabela: nome no mapa, viagem rápida,
  acampamentos e aviso de região são gerados automaticamente.
- Monstros ficam em **acampamentos** (3–4 por grupo, bem espaçados) — nada de mobs espalhados. Ilhas e terras distantes são alcançadas pela viagem rápida.
- 13 monstros (7 novos: urso, hiena, ninja renegado, marionete, lobo sombrio, cultista do Eclipse, golem de pedra).

## Sistemas
- **Árvore Shuriken** (`skilltree.ts`, `SkillTree.tsx`): grafo estilo *Path of Exile* com ~120 nós em forma de shuriken (maestrias, nós menores,
  notáveis, pedras-chave com desvantagem e nós especiais). Bônus acumulam com **tetos** (críticos, esquiva, recarga, etc.) para não quebrar o jogo.
- **Bot configurável** (`K`): poções (vida/chakra), jutsu de cura, Kawarimi, ordem de skills, fusões/dojutsu (nunca/grupo/sempre), alvo preferido,
  manter combo, ignorar elites, raio de busca, reserva de chakra e **viagem automática** até a zona da missão.
- **Mapa-múndi** (`N`): arrastar, zoom, nomes de vilas/zonas e viagem rápida por clique.
- **12 linhagens**: Shinobi Comum; Dojutsu (Sharingan, Mangekyō, Byakugan, Tenseigan, Rinnegan, Jōgan, Ketsuryūgan); Kekkei Genkai de clã (Senju/Mokuton,
  Yuki/Hyōton, Kaguya, Uzumaki). Tudo em `DOJUTSUS` (`constants.ts`): elementos garantidos, passivas e habilidade (slot 8).
- 7 elementos (Fogo, Água, Vento, Terra, Raio, Yin, Yang), 21 Kekkei Genkai e 8 Kekkei Tōta.
- História (prólogo + capítulos por saga + Diário `J`), tutorial guiado, HUD ninja compacto (menu no topo), controles touch, backup de save.

## Spritesheets novas
Coloque PNGs em `src/assets/sprites/` (veja o README da pasta): `player.png`, `npc-<id>.png`, `monster-<id>.png` (grade 4×4, células 32×32).
