# New World Ninja — Vontade do Fogo (versão Vite)

Port + melhorias do jogo [loplayerofc/New-World-Ninja](https://github.com/loplayerofc/New-World-Ninja)
para React + Vite + Tailwind. Roda como página estática (um único `index.html`), sem servidor nem banco.

## Mapa e locais (expansível)
- O mapa é o **Konoha real** do repositório original (`z7.bin`), embutido como texto em `src/lib/game/worldData.ts`.
- `src/lib/game/locations.ts` define **vilas** (zonas seguras: Konoha, Suna, Kiri, Kumo, Iwa e aldeias menores) e **zonas de caça**
  (nível sugerido + monstros). Para expandir o mundo, basta acrescentar linhas nessa tabela: nome no mapa, viagem rápida,
  pontos de respawn regionais e aviso de área são gerados automaticamente.
- Pontos de respawn são distribuídos individualmente por toda a malha do mapa (em geral, 1–2 por célula de 22 tiles), sem aglomerar os monstros em pequenos acampamentos. Cada ponto recebe a fauna da área correspondente; ilhas e terras distantes são alcançadas pela viagem rápida.
- 13 monstros (7 novos: urso, hiena, ninja renegado, marionete, lobo sombrio, cultista do Eclipse, golem de pedra).

## Sistemas
- **Árvore Shuriken** (`skilltree.ts`, `SkillTree.tsx`): grafo estilo *Path of Exile* com ~120 nós em forma de shuriken (maestrias, nós menores,
  notáveis, pedras-chave com desvantagem e nós especiais). Bônus acumulam com **tetos** (críticos, esquiva, recarga, etc.) para não quebrar o jogo.
- **Bot configurável** (`K`): poções (vida/chakra), jutsu de cura, Kawarimi, ordem de skills, fusões/dojutsu (nunca/grupo/sempre), alvo preferido,
  ignorar elites, raio de busca e reserva de chakra. O ciclo de caça automática mira e percorre apenas monstros e respawns da região atual; não há bônus nem contador de combo.
- **Mapa-múndi** (`N`): arrastar, zoom, nomes de vilas/zonas e viagem rápida por clique.
- **12 linhagens**: Shinobi Comum; Dojutsu (Sharingan, Mangekyō, Byakugan, Tenseigan, Rinnegan, Jōgan, Ketsuryūgan); Kekkei Genkai de clã (Senju/Mokuton,
  Yuki/Hyōton, Kaguya, Uzumaki). Tudo em `DOJUTSUS` (`constants.ts`): elementos garantidos, passivas e habilidade (slot 8).
- 7 elementos (Fogo, Água, Vento, Terra, Raio, Yin, Yang), 21 Kekkei Genkai e 8 Kekkei Tōta.
- História (prólogo + capítulos por saga + Diário `J`), tutorial guiado, HUD ninja compacto (menu no topo), controles touch, backup de save.

## Pipeline de sprites
- O avatar preserva a personalização de aparência/rank: `src/assets/sprites/kit/body.png` + `kit/hair.png` são compostos em células transparentes de 64×64.
- `src/lib/game/playerAnimations.ts` monta 21 spritesheets RGBA independentes e nomeadas: idle, walk, run, attack, skill1–skill12, dash, damage, death, victory e buff. Cada sheet tem quadros em colunas, quatro direções cardinais em linhas, temporização própria e recorte por célula. As exportações PNG persistentes do visual padrão ficam em `src/assets/sprites/animations/`; em jogo, os clipes são recompostos em runtime com o avatar selecionado para manter pele, cabelo, olhos, vila e rank personalizáveis. A arte de 64px continua ocupando um tile de 32px no mundo.
- O jogo e o criador usam o mesmo gerador de clipes. No criador, os botões de prévia mostram parado, andar, correr, ataque, jutsu do elemento escolhido e Shunshin; em jogo, os clipes são acionados por movimento, combate, dano, habilidades e dojutsu.
- Para substituir as camadas por um kit modular, use `src/assets/sprites/modular/layer-{body,face,eyes,clothes,hair,accessories}.png` (cada uma 256×256, grade 4×4 de 64px, fundo transparente); o kit só é ativado quando todas as seis camadas passam pela validação.
- Overrides legados ficam em `src/assets/sprites/`: `player.png` ou `player-<rank>.png`, `npc-<id>.png` e `monster-<id>.png`. São grades 4×4 com células quadradas; as imagens são verificadas antes de serem usadas.

## Verificação local
`npm ci` seguido de `npm run check` executa o typecheck e o build de produção.
