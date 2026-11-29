"""Desenha caixote de madeira e caixa de papelão em vista frontal (pixel art), com a paleta
das caixas da folha 'Spritesheet de Frutas e Sucos em Pixel Art.png'.

Desenha em 1 pixel = 1 pixel do jogo e amplia 2x sem suavizar (resolution: 2).
Uso: python tools/draw-box-art.py
Gera: assets/jogo/objetos/novos/caixote-frente.png e caixa-papelao-frente.png
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'assets/jogo/objetos/novos'
OUT.mkdir(parents=True, exist_ok=True)


def save(img, name):
    img.resize((img.width * 2, img.height * 2), Image.NEAREST).save(OUT / name, optimize=True)
    print(name, img.width * 2, img.height * 2)


# Caixote de madeira 32x24: dois montantes, três tábuas com frestas e pregos.
INK, POST, POST_HI, PLANK, PLANK_HI, PLANK_LO, GAP, NAIL = (
    (52, 30, 18), (122, 74, 38), (150, 96, 52), (176, 112, 60), (204, 142, 84), (140, 86, 44), (84, 52, 30), (226, 204, 160))
crate = Image.new('RGBA', (32, 24), (0, 0, 0, 0))
d = ImageDraw.Draw(crate)
d.rectangle([0, 0, 31, 23], fill=INK)
for top in (1, 9, 17):  # três tábuas
    d.rectangle([1, top, 30, top + 5], fill=PLANK)
    d.rectangle([1, top, 30, top], fill=PLANK_HI)
    d.rectangle([1, top + 5, 30, top + 5], fill=PLANK_LO)
    d.rectangle([1, top + 6, 30, top + 7], fill=GAP)
    for x in (8, 15, 22):  # veios da madeira
        d.point((x, top + 2 + (x % 3)), fill=PLANK_LO)
for x in (1, 27):  # montantes
    d.rectangle([x, 1, x + 3, 22], fill=POST)
    d.rectangle([x, 1, x, 22], fill=POST_HI)
    for y in (3, 11, 19):
        d.point((x + 2, y), fill=NAIL)
d.rectangle([1, 22, 30, 22], fill=PLANK_LO)
save(crate, 'caixote-frente.png')

# Caixa de papelão 26x24: abas no topo, fita adesiva no meio, sombra na lateral.
INK, BODY, BODY_HI, BODY_LO, TAPE, TAPE_HI, MARK = (
    (74, 44, 22), (200, 140, 82), (222, 168, 108), (164, 108, 58), (226, 196, 140), (240, 216, 170), (120, 76, 40))
box = Image.new('RGBA', (26, 24), (0, 0, 0, 0))
d = ImageDraw.Draw(box)
d.rectangle([0, 0, 25, 23], fill=INK)
d.rectangle([1, 1, 24, 22], fill=BODY)
d.rectangle([1, 1, 24, 1], fill=BODY_HI)
d.rectangle([1, 6, 24, 6], fill=BODY_LO)  # dobra das abas
d.rectangle([22, 2, 24, 22], fill=BODY_LO)  # sombra lateral
d.rectangle([10, 1, 15, 11], fill=TAPE)  # fita
d.rectangle([10, 1, 10, 11], fill=TAPE_HI)
d.rectangle([10, 11, 15, 11], fill=BODY_LO)
for cx in (4, 8):  # duas setas "este lado para cima"
    d.point((cx, 13), fill=MARK)
    d.rectangle([cx - 1, 14, cx + 1, 14], fill=MARK)
    d.rectangle([cx, 15, cx, 17], fill=MARK)
d.rectangle([2, 19, 10, 19], fill=MARK)
d.rectangle([1, 22, 24, 22], fill=BODY_LO)
save(box, 'caixa-papelao-frente.png')
