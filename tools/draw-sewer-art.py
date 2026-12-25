"""Desenha a arte pixel art do Esgoto secreto (Galeria da Pocinha), sem IA e sem custo.

Gera, em 1 pixel = 1 pixel do jogo, depois amplia 2x sem suavizar (o jogo usa resolution: 2):
  assets/jogo/mercado/esgoto-fundo.png  (480x620 do jogo -> 960x1240)
  assets/jogo/mercado/esgoto-laje.png   (32x10 do jogo  -> 64x20, repetido nas lajes)

A geometria segue src/market.js (cena 'sewer'): alçapão e escada no alto à esquerda
(x 98-137), lajes em zigue-zague (x 80 e 250, largura 130) e chão em y=570.
Uso: python tools/draw-sewer-art.py
"""
from pathlib import Path
import random
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/jogo/mercado'
W, H = 480, 620
rng = random.Random(7)  # semente fixa: o desenho sai sempre igual

# Paleta curta, verde-acinzentada, combinando com a rua.
INK = (23, 31, 29)
BRICK = [(74, 86, 78), (82, 94, 84), (68, 80, 73), (88, 99, 88)]
MORTAR = (49, 60, 55)
DARK = (37, 49, 44)
DEEP = (27, 37, 34)
MOSS = [(84, 112, 62), (104, 134, 70), (66, 92, 54)]
STAIN = (60, 70, 56)
PIPE = [(92, 110, 104), (122, 140, 130), (64, 80, 76), (150, 166, 152)]
RUST = [(150, 92, 52), (176, 116, 62), (118, 70, 42)]
WATER = [(58, 88, 70), (72, 104, 80), (96, 130, 96), (140, 170, 120)]
STONE = [(112, 116, 100), (132, 136, 116), (92, 96, 84)]
LIGHT = (214, 222, 170)
GLOW = (246, 228, 150)

img = Image.new('RGB', (W, H), DEEP)
d = ImageDraw.Draw(img)
px = img.load()


def rect(x, y, w, h, c):
    if w <= 0 or h <= 0:
        return
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)


# 1) Paredes de tijolo com argamassa, variação de cor e rachaduras.
for row, y in enumerate(range(0, H, 9)):
    offset = (row % 2) * 9
    for x in range(-offset, W, 18):
        rect(x, y, 18, 9, rng.choice(BRICK))
        rect(x, y + 8, 18, 1, MORTAR)
        rect(x + 17, y, 1, 9, MORTAR)
        if rng.random() < .18:  # tijolo com sombra no canto
            rect(x + 1, y + 6, 6, 2, STAIN)

# 2) Túnel central em arco (a galeria ao fundo), com aduelas de pedra e um segundo arco mais escuro.
import math


def arch(cx, top, half, rise, bottom, color, ring=None):
    for y in range(top, bottom):
        if y < top + rise:
            k = (top + rise - y) / rise
            w = int(half * math.sqrt(max(0, 1 - k * k)))
        else:
            w = half
        if ring and w > 0:
            rect(cx - w - 4, y, 4, 1, ring[(y // 5) % len(ring)])
            rect(cx + w, y, 4, 1, ring[(y // 5) % len(ring)])
        rect(cx - w, y, w * 2, 1, color)


arch(240, 180, 180, 70, 570, DARK, STONE)
arch(240, 230, 140, 55, 570, DEEP)
for x in range(100, 380, 2):  # chão molhado refletindo dentro do túnel
    if rng.random() < .3:
        rect(x, rng.randrange(520, 566), 1, 1, WATER[1])

# 3) Manchas de umidade escorrendo e musgo.
for _ in range(26):
    x, y = rng.randrange(0, W), rng.randrange(0, H - 80)
    length = rng.randrange(10, 60)
    for k in range(length):
        if 0 <= y + k < H:
            px[x, y + k] = STAIN
            if rng.random() < .35 and x + 1 < W:
                px[x + 1, y + k] = STAIN
for _ in range(40):
    x, y = rng.randrange(0, W - 12), rng.choice([rng.randrange(0, H - 70), rng.randrange(540, 568)])
    for k in range(rng.randrange(4, 12)):
        rect(x + k, y + rng.randrange(0, 3), 1, rng.randrange(1, 4), rng.choice(MOSS))

# 4) Poço de luz do alçapão (canto superior esquerdo) e escada enferrujada.
rect(82, 0, 125, 30, (96, 112, 94))
for y in range(30, 570):  # facho de luz pontilhado do alçapão até o chão
    left = 86 - (y - 30) * 26 // 540
    right = 205 + (y - 30) * 125 // 540
    fade = max(6, 30 - (y - 30) // 25)
    for x in range(max(0, left), min(W, right)):
        if (x + y) % 2 == 0:
            r, g, b = px[x, y]
            px[x, y] = (min(255, r + fade), min(255, g + fade + 4), min(255, b + fade // 2))
rect(82, 26, 125, 4, STONE[1])
# A escada vem da folha areaesgoto.png (tools/build-market-pack.py).

# 5-6) Canos, grades e lâmpadas vêm da folha areaesgoto.png (tools/build-market-pack.py).

# 7) Grafite apagado da turma e placa da galeria (fonte pixel 3x5).
FONT = {'E': '111100110100111', 'A': '010101111101101', 'I': '111010010010111', 'M': '101111111101101',
        'N': '110101101101101', 'G': '011100101101011', 'L': '100100100100111', 'R': '110101110101101',
        'D': '110101101101110', 'P': '110101110100100', 'O': '010101101101010', 'C': '011100100100011',
        'H': '101101111101101', ' ': '000000000000000'}


def text(x, y, msg, color, scale=1):
    for ch in msg:
        bits = FONT[ch]
        for i, bit in enumerate(bits):
            if bit == '1':
                rect(x + (i % 3) * scale, y + (i // 3) * scale, scale, scale, color)
        x += 4 * scale


text(300, 455, 'E AI', (150, 82, 72), 3)
text(300, 475, 'MAN', (172, 132, 64), 3)
rect(166, 538, 148, 16, INK)
rect(168, 540, 144, 12, STONE[2])
text(172, 543, 'GALERIA DA POCINHA', LIGHT)

# 8) Calçada de pedra (y 570-584) e canal de água corrente (abaixo).
rect(0, 568, W, 2, INK)
for x in range(0, W, 16):
    rect(x, 570, 16, 14, rng.choice(STONE))
    rect(x + 15, 570, 1, 14, INK)
rect(0, 570, W, 2, STONE[1])
rect(0, 584, W, 36, WATER[0])
for y in range(586, 620, 4):
    for x in range(rng.randrange(0, 12), W, rng.randrange(18, 30)):
        rect(x, y, rng.randrange(4, 10), 1, rng.choice(WATER[1:3]))
for x in range(0, W, 2):  # espuma na borda
    if rng.random() < .5:
        rect(x, 584, 2, 1, WATER[3])

big = img.resize((W * 2, H * 2), Image.NEAREST)
# Base sem as peças da folha areaesgoto.png; tools/build-market-pack.py monta esgoto-fundo.png por cima.
big.save(OUT / 'esgoto-base.png', optimize=True)

# Laje do esgoto: passarela de grade metálica com vigas enferrujadas (bloco de 32x10, repetido).
tile = Image.new('RGBA', (32, 10), (0, 0, 0, 0))
t = ImageDraw.Draw(tile)
t.rectangle([0, 0, 31, 2], fill=PIPE[3])
t.rectangle([0, 3, 31, 6], fill=PIPE[2])
for x in range(1, 32, 4):
    t.rectangle([x, 3, x + 1, 5], fill=INK)
t.rectangle([0, 7, 31, 7], fill=INK)
t.rectangle([3, 8, 5, 9], fill=RUST[2])
t.rectangle([26, 8, 28, 9], fill=RUST[2])
t.point([(2, 1), (16, 1), (30, 1)], fill=LIGHT)
tile.resize((64, 20), Image.NEAREST).save(OUT / 'esgoto-laje-desenhada.png', optimize=True)
print('Gerado', (OUT / 'esgoto-base.png').relative_to(ROOT), big.size, 'e esgoto-laje-desenhada.png')
