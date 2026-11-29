"""Recorta objetos das folhas novas de assets/jogo/objetos/ em PNGs pequenos usados pelo jogo.

Cada objeto é achado pelo ponto (x, y) dentro dele, em pixels da folha original;
o recorte vai para o tamanho de destino (2x o tamanho no jogo, por causa de resolution: 2),
centralizado e apoiado na base, sem distorcer.

Uso: python tools/extract-objects.py
Gera: assets/jogo/objetos/novos/*.png e os caminhões de assets/jogo/mercado/ (as caixas em vista frontal vêm de tools/draw-box-art.py)
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
OBJ = ROOT / 'assets/jogo/objetos'
OUT = OBJ / 'novos'
URB = 'Sprites urbanos em pixel art retro-2.png'
FRU = 'Spritesheet de Frutas e Sucos em Pixel Art.png'
TRUCK_RED = '../mercado/Sprites de Caminhão Mercado em Pixel Art-1.png'
TRUCK_PURPLE = '../mercado/Caminhão Mercado em Pixel Art-2.png'
# nome de saída: (folha, ponto dentro do objeto, tamanho no jogo)
OBJECTS = {
    'bandeira-vermelha': (URB, (230, 190), (24, 28)),
    'latinha-vermelha': (URB, (100, 470), (12, 15)),
    'saco-lixo': (URB, (120, 830), (25, 28)),
    'laranja': (FRU, (104, 100), (10, 10)),
    'suco-laranja': (FRU, (100, 570), (12, 15)),
    # Caminhões do pátio de descarga (de frente, descendo a tela) e da garagem (de lado, cruzando).
    'caminhao-frente-vermelho': (TRUCK_RED, (270, 520), (48, 58)),
    'caminhao-lado-vermelho': (TRUCK_RED, (1080, 520), (90, 38)),
    'caminhao-frente-roxo': (TRUCK_PURPLE, (760, 760), (48, 58)),
    'caminhao-lado-roxo': (TRUCK_PURPLE, (790, 260), (90, 38)),
}
cache = {}
OUT.mkdir(exist_ok=True)
for name, (sheet, (px, py), (w, h)) in OBJECTS.items():
    if sheet not in cache:
        image = Image.open(OBJ / sheet).convert('RGBA')
        mask = np.asarray(image)[:, :, 3] > 40
        labels, _ = ndimage.label(ndimage.binary_dilation(mask, iterations=3))
        cache[sheet] = (image, labels)
    image, labels = cache[sheet]
    label = labels[py, px]
    if not label:
        raise SystemExit(f'{name}: o ponto {px},{py} não cai em nenhum objeto de {sheet}')
    ys, xs = np.where((labels == label) & (np.asarray(image)[:, :, 3] > 40))
    piece = image.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    tw, th = w * 2, h * 2
    scale = min(tw / piece.width, th / piece.height)
    piece = piece.resize((max(1, round(piece.width * scale)), max(1, round(piece.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    canvas.alpha_composite(piece, ((tw - piece.width) // 2, th - piece.height))
    # Limpa a franja semitransparente do redimensionamento para manter a borda nítida.
    alpha = canvas.getchannel('A').point(lambda a: 255 if a > 110 else 0)
    canvas.putalpha(alpha)
    canvas.save(OUT / f'{name}.png', optimize=True)
    print(f'{name}.png', canvas.size)
