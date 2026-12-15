# Sprites modulares do jogador

Coloque nesta pasta as sete folhas PNG do pacote de sprites:

- `layer-body.png`
- `layer-outfit.png`
- `layer-face.png`
- `layer-eyes.png`
- `layer-hair_short.png`
- `layer-hair_spiky.png`
- `layer-hair_long.png`

## Contrato obrigatório das folhas

- PNG RGBA transparente, exatamente 256x256 px.
- Grade 4x4, células de 64x64 px, sem margem entre células.
- Linhas: frente, esquerda, direita, costas.
- Colunas: parado, caminhada A, caminhada B, ataque/conjuração.
- Base e roupa terminam no mesmo limite inferior local (borda exclusiva y=61) nas 16 células.
- A folha de olhos não deve conter pixels na linha de costas.
- Cada pose deve permanecer dentro da própria célula.

O carregador valida dimensões, transparência, presença das 16 poses e o alinhamento da base com a roupa. Se uma folha falhar, a composição modular é recusada e o jogo usa o visual de fallback, em vez de desenhar camadas desalinhadas.

## Ordem de composição

1. Corpo/base
2. Roupa
3. Rosto
4. Olhos
5. Um único cabelo selecionado
6. Acessórios (opcional, quando houver folha)

Pele exposta da base, rosto, mãos e pescoço recebe o mesmo tom escolhido. A recoloração preserva a transparência, o sombreado e os contornos escuros. A cor do cabelo altera os tons internos sem tingir o contorno quase preto.

## Olhos e linhagem

A folha `layer-face.png` fornece o rosto natural. `layer-eyes.png` é a camada neutra de olhos, não um seletor livre de cor.

Variações de técnicas oculares podem ser adicionadas como:

- `layer-eyes-sharingan-1.png`
- `layer-eyes-sharingan-2.png`
- `layer-eyes-byakugan-1.png`
- `layer-eyes-rinnegan-1.png`

Use o identificador real da técnica/linhagem e o estágio correspondente. O jogo só procura uma variação quando a linhagem é do tipo ocular e possui uma cor ocular definida. Clãs de Kekkei Genkai de sangue (por exemplo, Senju, Yuki, Kaguya e Uzumaki) mantêm os olhos naturais, salvo se também receberem uma técnica ocular explícita.

Não redimensione as folhas nem aplique suavização. O renderizador amplia cada célula de 64px para o tamanho de personagem do jogo usando pixel art sem interpolação.
