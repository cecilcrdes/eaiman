"""Desenha em pixel art (por código, sem IA) a arte das cutscenes:
  assets/jogo/cutscenes/teatro.png      palco do teatro da escola (480x270 -> 960x540)
  assets/jogo/cutscenes/diretora.png    personagens em pé (24x48 -> 48x96)
  assets/jogo/cutscenes/professora.png
  assets/jogo/cutscenes/professor.png
  assets/jogo/cutscenes/bento.png       Bento conforme o GDD: black power, costeletas, camisa laranja, jeans, tênis
  assets/jogo/cutscenes/trofeu.png      troféu da Estrela (20x24 -> 40x48)

Os PNGs podem ser retocados à mão (LibreSprite/Aseprite). Rodar este script de novo sobrescreve os arquivos.
Uso: python tools/draw-cutscene-art.py
"""
from pathlib import Path
import random
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'assets/jogo/cutscenes'
OUT.mkdir(parents=True, exist_ok=True)
INK = (33, 29, 34)


def tools(d):
    def rect(x, y, w, h, c):
        if w > 0 and h > 0:
            d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)
    return rect


def save(img, name):
    img.resize((img.width * 2, img.height * 2), Image.NEAREST).save(OUT / name)
    print('Gerado', name)


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


def person(name, skin, hair, hair_style, top, top_style, bottom, bottom_style, shoes, extra=None):
    """Pessoa adulta de frente, 24x48, contorno escuro e sombreamento simples."""
    img = Image.new('RGBA', (24, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect = tools(d)
    cx = 12
    # pernas / saia
    if bottom_style == 'skirt':
        rect(cx - 6, 29, 12, 9, bottom)
        rect(cx - 6, 29, 12, 1, shade(bottom, 1.2))
        rect(cx - 4, 38, 3, 6, skin)
        rect(cx + 1, 38, 3, 6, skin)
    else:
        rect(cx - 5, 29, 4, 15, bottom)
        rect(cx + 1, 29, 4, 15, bottom)
        rect(cx - 5, 29, 10, 2, shade(bottom, .8))
        rect(cx - 1, 31, 2, 13, shade(bottom, .75))
    rect(cx - 6, 44, 5, 3, shoes)
    rect(cx + 1, 44, 5, 3, shoes)
    rect(cx - 6, 46, 5, 1, shade(shoes, .6))
    rect(cx + 1, 46, 5, 1, shade(shoes, .6))
    # tronco e braços
    rect(cx - 6, 16, 12, 14, top)
    rect(cx - 6, 16, 12, 2, shade(top, 1.15))
    rect(cx + 4, 18, 2, 12, shade(top, .8))
    rect(cx - 9, 17, 3, 10, top)
    rect(cx + 6, 17, 3, 10, shade(top, .85))
    rect(cx - 9, 27, 3, 3, skin)
    rect(cx + 6, 27, 3, 3, skin)
    if top_style == 'blazer':
        rect(cx - 2, 16, 4, 10, (236, 232, 220))
        rect(cx - 1, 17, 2, 6, (186, 60, 66))
        for y in (20, 24):
            rect(cx - 4, y, 1, 1, (226, 196, 110))
    elif top_style == 'tie':
        rect(cx - 1, 16, 2, 10, (64, 92, 140))
        rect(cx - 2, 16, 4, 1, (236, 232, 220))
    elif top_style == 'cardigan':
        rect(cx - 1, 16, 2, 14, (236, 226, 196))
        rect(cx - 6, 28, 12, 2, shade(top, .7))
    elif top_style == 'tshirt':
        rect(cx - 9, 21, 3, 6, skin)
        rect(cx + 6, 21, 3, 6, skin)
        rect(cx - 2, 16, 4, 1, shade(top, .7))
    # pescoço e cabeça
    rect(cx - 2, 13, 4, 3, shade(skin, .85))
    rect(cx - 5, 3, 10, 11, skin)
    rect(cx + 3, 4, 2, 10, shade(skin, .85))
    rect(cx - 3, 8, 2, 2, (255, 255, 255))
    rect(cx + 1, 8, 2, 2, (255, 255, 255))
    rect(cx - 2, 8, 1, 2, INK)
    rect(cx + 2, 8, 1, 2, INK)
    rect(cx - 1, 12, 3, 1, shade(skin, .6))
    # cabelo
    if hair_style == 'bun':
        rect(cx - 5, 2, 10, 3, hair)
        rect(cx - 6, 3, 2, 6, hair)
        rect(cx + 4, 3, 2, 6, hair)
        rect(cx - 3, -0, 6, 3, hair)
    elif hair_style == 'long':
        rect(cx - 6, 1, 12, 4, hair)
        rect(cx - 7, 3, 3, 16, hair)
        rect(cx + 4, 3, 3, 16, hair)
    elif hair_style == 'short':
        rect(cx - 5, 1, 10, 3, hair)
        rect(cx - 6, 2, 2, 5, hair)
        rect(cx + 4, 2, 2, 5, hair)
    elif hair_style == 'afro':  # black power bem cheio + costeletas
        for y in range(-1, 7):
            half = 8 if 1 <= y <= 5 else 6
            rect(cx - half, max(0, y), half * 2, 1, hair)
        rect(cx - 6, 7, 2, 6, hair)
        rect(cx + 4, 7, 2, 6, hair)
        rect(cx - 6, 1, 3, 2, shade(hair, 1.6))
    if extra == 'glasses':
        rect(cx - 4, 7, 4, 3, INK)
        rect(cx + 0, 7, 4, 3, INK)
        rect(cx - 3, 8, 2, 1, (170, 210, 220))
        rect(cx + 1, 8, 2, 1, (170, 210, 220))
    if extra == 'mustache':
        rect(cx - 3, 11, 6, 1, hair)
    # contorno de 1px em volta de tudo
    alpha = img.getchannel('A')
    outline = Image.new('RGBA', img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(outline)
    px = alpha.load()
    for y in range(48):
        for x in range(24):
            if px[x, y] == 0 and any(0 <= x + dx < 24 and 0 <= y + dy < 48 and px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                od.point((x, y), fill=INK + (255,))
    outline.alpha_composite(img)
    save(outline, name)


person('diretora.png', (150, 96, 70), (62, 56, 58), 'bun', (52, 70, 120), 'blazer', (52, 70, 120), 'skirt', (40, 36, 40), 'glasses')
person('professora.png', (226, 176, 140), (120, 72, 44), 'long', (92, 150, 110), 'cardigan', (70, 80, 100), 'pants', (120, 70, 50))
person('professor.png', (206, 150, 110), (88, 70, 60), 'short', (230, 220, 190), 'tie', (120, 96, 70), 'pants', (60, 50, 44), 'mustache')
person('bento.png', (110, 66, 44), (28, 24, 28), 'afro', (232, 128, 52), 'tshirt', (70, 104, 160), 'pants', (236, 236, 226))

# Troféu da Estrela
img = Image.new('RGBA', (20, 24), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
rect = tools(d)
GOLD, GOLD_HI, GOLD_LO = (238, 196, 72), (252, 232, 140), (180, 132, 40)
star = ['000010000', '000111000', '111111111', '011111110', '001111100', '011101110', '110000011']
for j, row in enumerate(star):
    for i, b in enumerate(row):
        if b == '1':
            rect(5 + i, 1 + j, 1, 1, GOLD_HI if j < 3 else GOLD)
rect(6, 9, 8, 6, GOLD)
rect(6, 9, 8, 1, GOLD_HI)
rect(12, 10, 2, 5, GOLD_LO)
rect(9, 15, 2, 3, GOLD_LO)
rect(5, 18, 10, 2, GOLD)
rect(4, 20, 12, 3, (120, 72, 50))
rect(4, 20, 12, 1, (160, 104, 70))
save(img, 'trofeu.png')

# Palco do teatro (480x270)
rng = random.Random(5)
img = Image.new('RGB', (480, 270), (36, 26, 40))
d = ImageDraw.Draw(img)
rect = tools(d)
rect(0, 0, 480, 270, (36, 26, 40))
# fundo do palco e luz
rect(40, 30, 400, 150, (66, 44, 70))
for x in range(40, 440, 2):
    for y in range(30, 180, 2):
        if ((x - 240) ** 2) / 160 ** 2 + ((y - 150) ** 2) / 90 ** 2 < 1 and (x + y) % 4 == 0:
            r, g, b = img.getpixel((x, y))
            img.putpixel((x, y), (min(255, r + 26), min(255, g + 22), min(255, b + 10)))
# faixa da gincana
rect(120, 38, 240, 26, (150, 40, 52))
rect(124, 42, 232, 18, (206, 70, 78))
FONT = {'A': '010101111101101', 'B': '110101110101110', 'D': '110101101101110', 'E': '111100110100111', 'H': '101101111101101',
        'L': '100100100100111', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010', ' ': '000000000000000'}
x = 240 - (len('BATALHA DAS ESTRELAS') * 4 - 1)
for ch in 'BATALHA DAS ESTRELAS':
    for i, bit in enumerate(FONT[ch]):
        if bit == '1':
            rect(x + (i % 3) * 2, 46 + (i // 3) * 2, 2, 2, (252, 236, 180))
    x += 8
# cortinas vermelhas com dobras
for side in (0, 1):
    for k in range(10):
        x0 = k * 6 if side == 0 else 474 - k * 6
        h = 200 - k * 4
        rect(x0, 0, 6, h, (150, 34, 50) if k % 2 else (178, 46, 62))
        rect(x0 + (0 if side == 0 else 5), 0, 1, h, (110, 24, 38))
rect(0, 0, 480, 18, (150, 34, 50))
for x in range(0, 480, 12):
    rect(x, 16, 12, 6, (178, 46, 62))
    rect(x, 22, 12, 2, (226, 172, 72))
# piso do palco
rect(30, 180, 420, 36, (150, 98, 58))
for y in range(184, 216, 6):
    rect(30, y, 420, 1, (118, 74, 42))
rect(30, 178, 420, 3, (226, 172, 72))
rect(30, 216, 420, 8, (92, 58, 36))
# refletores no chão do palco
for x in (90, 390):
    rect(x, 170, 12, 8, (60, 60, 66))
    rect(x + 2, 168, 8, 3, (250, 236, 170))
# plateia: fileiras de cabeças escuras
rect(0, 224, 480, 46, (24, 18, 28))
for row in range(3):
    y = 230 + row * 13
    for x in range(-4 + row * 7, 484, 16):
        c = rng.choice([(54, 40, 46), (66, 48, 40), (44, 36, 50), (72, 54, 46)])
        rect(x, y, 12, 10, c)
        rect(x + 2, y - 3, 8, 4, c)
save(img, 'teatro.png')
