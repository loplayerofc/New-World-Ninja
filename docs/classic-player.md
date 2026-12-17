# Personagem modular

A criação grava `look.sprite = "classic"` e exige uma técnica ocular. A pele vem do corpo-base. Personagens já salvos sem esse campo continuam com o visual anterior.

Cada PNG em `src/assets/sprites/classic/` tem 256 × 256 px. Use células de 64 × 64 px, com a mesma origem em todas as camadas. O mapa desenha cada célula em 32 unidades antes do zoom.

| Linha | Direção |
| --- | --- |
| 0 | Sul |
| 1 | Oeste |
| 2 | Leste |
| 3 | Norte |

As colunas são repouso, passo A, passagem e passo B. A caminhada alterna 0–1 e 2–3 a cada casa. A interpolação do movimento controla o instante da troca. Corpo e cabelo já incluem o deslocamento vertical da cabeça.

Para exportar as três poses para um atlas de OT, use as linhas de origem 3, 2, 0 e 1 como colunas norte, leste, sul e oeste. As linhas de destino usam as colunas de origem 0, 1 e 3. Esse PNG intermediário ainda requer importação no editor do cliente de destino.

## Teste manual

1. Crie um shinobi, escolha cada corte e mude a cor. Confira a caminhada nas quatro direções.
2. Confirme que Próximo fica desabilitado em Linhagem até a seleção de uma técnica ocular.
3. Volte uma etapa e confira se a escolha permanece. Selecione os elementos e entre no mapa.
4. Caminhe por várias casas, pare e recarregue o jogo. Compare o cabelo e os olhos no mapa e no retrato.
