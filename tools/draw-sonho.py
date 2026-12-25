"""Desenha o sonho (o doce recheado que o Luketa vende para ajudar a avó) em pixel art 16x16:
pão frito dourado, açúcar polvilhado por cima e o creme aparecendo no corte.
É o que os Canários arremessam antes de achar o item especial.
Saída: assets/jogo/objetos/sonho.png   Uso: python tools/draw-sonho.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK, DARK, GOLD, LIGHT, SUGAR, CREAM, CREAM_D = (74, 40, 22), (160, 92, 40), (214, 142, 64), (238, 188, 104), (255, 250, 236), (255, 224, 120), (232, 178, 70)
ART = [
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkllllllkk...',
    '..kllsllslllgk..',
    '.klslllllsllggk.',
    '.kllllsllllsggk.',
    'kccccccccccccgdk',
    'kCCCCCCCCCCCCdgk',
    'kgggcCCCCCcggddk',
    '.kgggggggggggdk.',
    '.kdggggggggggdk.',
    '..kddgggggdddk..',
    '...kkddddddkk...',
    '.....kkkkkk.....',
    '................',
]
COLORS = {'k': INK, 'd': DARK, 'g': GOLD, 'l': LIGHT, 's': SUGAR, 'c': CREAM, 'C': CREAM_D}
img = Image.new('RGBA', (16, 16))
for y, row in enumerate(ART):
    for x, ch in enumerate(row):
        if ch in COLORS:
            img.putpixel((x, y), COLORS[ch] + (255,))
img.save(ROOT / 'assets/jogo/objetos/sonho.png')
print('Gerado assets/jogo/objetos/sonho.png')
