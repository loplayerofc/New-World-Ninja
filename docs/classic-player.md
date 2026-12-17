# Personagem e uniformes

O atlas `src/assets/sprites/classic/graduacoes.png` mede 1280 × 2304 px. Ele contém cinco colunas de ações e nove linhas de camadas. Cada bloco de 256 × 256 px tem quatro poses de 64 × 64 nas colunas e, nas linhas, sul, oeste, leste e norte.

As ações, em ordem, são caminhada, corrida, ataque com kunai, selos de mão e Shunshin. As seis primeiras linhas seguem a ordem de graduação da tabela. As três últimas são cabelos curto, espetado e longo em tons de cinza. O jogo aplica a cor escolhida ao cabelo e posiciona os olhos conforme a pose. A animação de selos é compartilhada pelos doze atalhos de habilidade. O mapa continua responsável pelos efeitos de combate.

| Graduação | Identificador | Sagas para um personagem novo | Estágio ocular |
| --- | --- | ---: | ---: |
| Academia | aluno | 0 | 1 |
| Genin | genin | 3 | 2 |
| Chunin | chunin | 6 | 3 |
| Tokubetsu Jonin | tokubetsu | 9 | 3 |
| Jonin | jounin | 12 | 4 |
| Kage | kage | 15 | 4 |

Personagens existentes conservam o identificador da graduação, os pontos recebidos e a cor da pele. A promoção seguinte ocorre ao completar o próximo múltiplo de três sagas. A criação exige uma técnica ocular e usa pele fixa. A prévia do uniforme não muda a graduação inicial.

## Verificação

1. Execute `npm run check` e inicie o jogo com `npm run dev`.
2. Na criação, alterne os seis uniformes e os três cortes. Confira a cor escolhida, as quatro direções e as ações. Escolha Kage por último.
3. Em Linhagem, confira que Próximo permanece desabilitado até a escolha de uma técnica ocular.
4. Entre no mapa e confirme que o personagem começa na Academia. Recarregue e confira o retrato e o personagem.
5. Verifique as promoções da tabela e confirme que a 18ª saga mantém Kage e o último estágio ocular.
