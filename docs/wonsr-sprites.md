# Sprites WONSR no New World Ninja

Este pacote visual foi importado dos arquivos licenciados entregues pelo responsável do projeto, sem iniciar OTX e sem alterar IDs ou regras de jogo.

## Segunda integração

O mapa cobre 13 monstros, 6 NPCs e 106 itens. Hiena (1816), Teuchi (591) e os cinco itens sem arte usam aproximações. A grama incorpora a luminosidade do piso 106.

Projéteis seguem oito direções a partir do leste. Throwkunai e Katon Gokakyu usam valores Lua 35 e 39 convertidos para DAT 36 e 40. Água, terra e fusão usam escolhas visuais. Terra tem suporte no renderizador, mas a técnica atual cria espinhos. O efeito 135 estava vazio. Usamos 33. Cura e Kawarimi usam 846 e 126. Os demais efeitos são escolhas visuais, com animação compartilhada nas fusões.

## Histórico da primeira integração

- 132.900 entradas SPR, DAT completo (18.186 itens, IDs 100–18285; 1.977 outfits, 1.231 efeitos e 171 projéteis).
- 106 IDs de inventário encontrados no OTB; 101 imagens não vazias. Os itens 8474, 8472, 9141, 7290 e 9980 mantêm o ícone procedural, pois o DAT referencia sprite 0.
- 12 monstros importados (hiena permanece procedural). Os IDs vêm dos XMLs da WONSR quando há equivalente; shadowwolf usa Black Wolf, rogue usa Renegade, puppet usa Kuroari; cultist foi selecionado visualmente e precisa de aprovação.
- 5 NPCs importados (Hokage, Tsunade, Iruka, Kakashi, Anko); Teuchi permanece na arte atual.
- Efeito de espinhos com 6 fases, selecionado visualmente. Outros efeitos/projéteis continuam usando o renderer atual.
- As animações de criaturas mantêm quatro direções e os quadros de caminhada da base; o ataque reutiliza um quadro de movimento (não é um clipe de ataque original). A personalização do jogador não foi modificada.

## Reprodução local

Instale Python 3.10+ e Pillow: `python -m pip install Pillow`.

```sh
python scripts/import-wonsr-sprites.py --spr "Tibia.spr" --dat "Tibia.dat" inspect
python scripts/import-wonsr-sprites.py --spr "Tibia.spr" --dat "Tibia.dat" export --mapping scripts/wonsr-sprite-map.json
python scripts/import-wonsr-sprites.py --spr "Tibia.spr" --dat "Tibia.dat" catalog outfit 1 400 catalog-outfits.png
```

Use `export --root /caminho/temporario --png` para gerar também PNGs separados sem sobrescrever os arquivos gráficos legados. O export normalmente gera três JSONs contendo os PNGs comprimidos como data URLs para a build estática; o navegador não necessita dos grandes arquivos SPR/DAT. O mapa explícito associa chaves do jogo a IDs DAT do cliente, e deve ser revisado se o pack mudar. Não confundir itemId do jogo (ID servidor OTB) com ID DAT cliente.

Para validar a build: `npm ci` e `npm run check`. No jogo, confira a orientação dos monstros ao mover e atacar, os ícones no inventário, o efeito de espinhos e a posição dos pés do urso/golem. As artes procedurais são mantidas como fallback.
