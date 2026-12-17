# Spritesheets de animação do personagem

PNG RGBA com transparência, exportados do gerador `src/lib/game/playerAnimations.ts` usando o visual padrão de Genin de Konoha. Cada arquivo contém uma ação, quadros em colunas e direções em linhas, nesta ordem: sul, oeste, leste, norte. A célula artística mede 64×64 px; o jogo preserva o footprint lógico de 32 px.

`manifest.json` registra dimensões, quantidade de quadros, FPS e repetição de cada clipe. Há 21 folhas: `idle`, `walk`, `run`, `attack`, `skill1`–`skill12`, `dash`, `damage`, `death`, `victory` e `buff`.

As folhas são referências/exportações persistentes. O jogo continua compondo os mesmos clipes em runtime sobre a aparência escolhida pelo jogador, para manter cabelo, pele, olhos, vila e rank personalizáveis.
