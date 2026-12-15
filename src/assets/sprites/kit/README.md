# Kit de sprites do personagem

Este diretório contém as folhas-base usadas por `src/lib/game/kit.ts`.

## Formatos obrigatórios

- `body.png`: PNG RGBA de 256 × 192 px; grade 4 × 3; cada célula mede 64 × 64 px.
  - Linha 1: frente.
  - Linha 2: perfil lateral esquerdo (o renderizador espelha para a direita).
  - Linha 3: costas.
  - Colunas: parado, passo A, passo B, ataque/conjuração.
- `hair.png`: PNG RGBA de 1920 × 64 px; 30 células de 64 × 64 px em uma faixa horizontal.
  - Índices 0–27: estilos/partes de cabelo.
  - Índice 28: faixa frontal.
  - Índice 29: nó/faixa traseira.

## Codificação de cor

As folhas atuais do kit não são sprites coloridos convencionais. Elas usam os canais RGB como índices de paleta (nibbles de 4 bits), preservando o alpha para transparência. O compositor substitui esses índices pelas cores escolhidas no criador.

**Não substitua estas imagens por sprites PNG coloridos comuns sem também atualizar `kit.ts`.** Uma folha colorida convencional deve usar o caminho de spritesheet externa em `src/assets/sprites/` ou receber um compositor próprio.

## Regras para novos recursos

- Fundo com alpha 0 real; não usar quadriculado desenhado.
- Não redimensionar células individualmente nem adicionar margens.
- Manter a mesma âncora dos pés e a mesma posição do corpo em todas as células.
- Perfil precisa ser coerente com frente; costas não podem mostrar olhos.
- Pixel art sem antialiasing; manter vizinho-mais-próximo no redimensionamento.
- Testar o PNG final no criador e no mapa antes de substituir os arquivos atuais.

## Personalização

`Look` controla vila, cabelo, cor do cabelo, tom de pele e cor natural dos olhos. Linhagens com dojutsu podem substituir a cor natural dos olhos por meio da configuração de linhagem.
