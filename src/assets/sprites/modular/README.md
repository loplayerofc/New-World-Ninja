# Camadas modulares RGBA

Este diretório é o novo caminho opcional para sprites de personagem em camadas.
Ele não substitui ainda o kit indexado em `src/assets/sprites/kit/`.

## Contrato de cada camada

Cada arquivo deve ser PNG RGBA verdadeiro, 256 × 256 px, com células de 64 × 64 px:
- linha 0: frente;
- linha 1: perfil esquerdo;
- linha 2: perfil direito;
- linha 3: costas;
- colunas 0–3: parado, caminhada A, caminhada B, ataque/conjuração.

Todas as camadas devem compartilhar exatamente a mesma âncora, escala, posição dos pés e enquadramento. Pixels vazios devem ter alpha 0. Não desenhar quadriculado, sombra de fundo, texto ou moldura.

## Nomes e ordem de composição

O compositor procura estes arquivos, nesta ordem:
1. `layer-body.png` — corpo/base e pele;
2. `layer-face.png` — rosto, orelhas e detalhes faciais;
3. `layer-eyes.png` — olhos e efeitos oculares;
4. `layer-clothes.png` — roupa, colete e calçados;
5. `layer-hair.png` — cabelo;
6. `layer-accessories.png` — bandana, máscara e acessórios.

O corpo é obrigatório. As demais camadas são opcionais. Todas as camadas são desenhadas na mesma origem (0, 0), sem redimensionamento, com suavização desativada.

## Estado atual

O carregador/compositor está implementado em `src/lib/game/modularKit.ts` e integrado ao criador e ao SpriteBank. Se `layer-body.png` não estiver presente ou tiver dimensão incorreta, o cliente continua usando o kit anterior.

**Ainda não há folhas modulares de produção neste diretório.** Não copie imagens de referência com fundo quadriculado ou folhas conceituais para cá. Cada camada deve ser exportada e validada como PNG RGBA transparente de 256 × 256 antes de ativar o novo kit.
