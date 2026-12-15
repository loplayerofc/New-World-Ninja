# Sprites modulares do jogador

Coloque nesta pasta as sete folhas PNG do pacote `new-world-ninja-modular-aligned-v2.zip`:

- `layer-body.png`
- `layer-outfit.png`
- `layer-face.png`
- `layer-eyes.png`
- `layer-hair_short.png`
- `layer-hair_spiky.png`
- `layer-hair_long.png`

Cada arquivo deve ser RGBA, 256x256 px, com grade 4x4 de células 64x64. Linhas: frente, esquerda, direita, costas. Colunas: parado, caminhada A, caminhada B, ataque/conjuração.

O carregador aceita os nomes acima, normaliza os nomes dos cabelos com underscore e trata acessórios como camada opcional. Ordem de composição: corpo, roupa, rosto, olhos, um único cabelo selecionado e acessórios opcionais.

A camada de rosto já contém os olhos naturais. A camada `layer-eyes.png` é um overlay; não existe recoloração manual dos olhos. Variações oculares especiais devem ser fornecidas como arquivos `layer-eyes-<tecnica>-<estagio>.png` e só devem ser acionadas pela linhagem/técnica.

Não redimensione nem aplique suavização nas folhas. O corpo e a roupa usam a linha de pés y=61 em todas as células.
