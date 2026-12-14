# Spritesheets personalizadas

Coloque aqui arquivos **PNG** e eles substituem automaticamente a arte procedural (sem mexer em código).

| Arquivo                     | Substitui                                   |
|-----------------------------|---------------------------------------------|
| `player.png`                | o personagem (todos os ranks)               |
| `player-aluno.png` ...      | o personagem em um rank (`aluno`, `genin`, `chunin`, `jounin`) |
| `npc-hokage.png` ...        | um NPC (`hokage`, `tsunade`, `iruka`, `kakashi`, `anko`, `teuchi`) |
| `monster-wolf.png` ...      | um monstro (`mouse`, `wolf`, `boxer`, `bandit`, `icewolf`, `samurai`) |

## Formato
- Grade de **4 colunas × 4 linhas**, células de **32×32 px** (imagem de 128×128 px; outras resoluções são redimensionadas para isso).
- Linhas (direção): `0` = frente (sul), `1` = esquerda (oeste), `2` = direita (leste), `3` = costas (norte).
- Colunas (quadro): `0` = parado, `1` e `2` = caminhada, `3` = ataque / conjuração.
- Fundo transparente. Os pés ficam na parte de baixo da célula.
