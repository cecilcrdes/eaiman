"""Latinhas coletáveis em pixel art (8 x 12 px do jogo, salvas em 2x), uma por cor/valor:
  vermelha = 5, rosa = 10, verde = 15, azul = 20 latinhas.
Saída: assets/jogo/objetos/latinha-{vermelha,rosa,verde,azul}.png   Uso: python tools/draw-latinhas.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK, METAL, METAL_L, METAL_D, WHITE = (40, 32, 38), (178, 184, 190), (226, 230, 234), (120, 126, 134), (250, 246, 236)
COLORS = {
    'vermelha': ((214, 58, 52), (244, 110, 96), (150, 34, 34)),
    'rosa': ((232, 102, 164), (250, 156, 202), (170, 60, 118)),
    'verde': ((70, 170, 84), (128, 214, 128), (40, 112, 54)),
    'azul': ((58, 120, 214), (118, 176, 246), (34, 74, 150)),
}
# k contorno, t tampa (metal), L brilho da tampa, D sombra da tampa, c cor, l brilho, d sombra, w faixa branca
ART = [
    '.kkkkkk.',
    'kLttttDk',
    'kDDDDDDk',
    'klccccdk',
    'klccccdk',
    'kwwwwwwk',
    'klcwccdk',
    'klccccdk',
    'klccccdk',
    'kDDDDDDk',
    'kttttttk',
    '.kkkkkk.',
]
for name, (c, l, d) in COLORS.items():
    pal = {'k': INK, 't': METAL, 'L': METAL_L, 'D': METAL_D, 'c': c, 'l': l, 'd': d, 'w': WHITE}
    img = Image.new('RGBA', (8, 12))
    for y, row in enumerate(ART):
        for x, ch in enumerate(row):
            if ch in pal:
                img.putpixel((x, y), pal[ch] + (255,))
    img.resize((16, 24), Image.NEAREST).save(ROOT / f'assets/jogo/objetos/latinha-{name}.png')
    print('Gerado', f'latinha-{name}.png')
