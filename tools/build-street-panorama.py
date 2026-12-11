"""Monta o panorama longo da Rua da Feirinha a partir da arte original.

Lê STREET_SEGMENTS em src/market.js (o mesmo layout usado pelas plataformas) e
recorta/espelha trechos de cenario_fase1_casas.png e cenario_fase1_chao.png.

Uso: python tools/build-street-panorama.py
Gera: assets/personagens/cenario_fase1_casas_longa.png e cenario_fase1_chao_longa.png
"""
from pathlib import Path
import json
import re
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets/personagens'
source = (ROOT / 'src/market.js').read_text(encoding='utf-8')
block = re.search(r'const STREET_SEGMENTS=\[(.*?)\];', source, re.S).group(1)
# Converte o literal JS ({src:[a,b],dst:n,flip:true}) em JSON.
block = re.sub(r'//[^\n]*', '', block)  # ignora comentários
segments = json.loads('[' + re.sub(r'(\w+):', r'"\1":', block) + ']')
width = int(re.search(r'const STREET_WIDTH=(\d+)', source).group(1))

# Retoques na arte original antes de montar a rua (o PNG original não é alterado).
# Pilares cinza, no estilo das colunas das torres amarelas.
PILLAR = [(35, 31, 32), (160, 149, 137), (141, 132, 129), (124, 117, 117), (94, 87, 88), (35, 31, 32)]
# A laje amarela em x 1148-1250 (y 149-157) flutuava na frente da grade: ganha dois pilares até o chão.
PILLARS = [(1153, 158, 199), (1240, 158, 199)]


def retouch(image):
    for x0, top, bottom in PILLARS:
        for dx, color in enumerate(PILLAR):
            for y in range(top, bottom):
                image.putpixel((x0 + dx, y), color + (255,))
        for dx in range(-1, len(PILLAR) + 1):  # capitel e base
            image.putpixel((x0 + dx, top), PILLAR[0] + (255,))
            image.putpixel((x0 + dx, bottom - 2), PILLAR[4] + (255,))
            image.putpixel((x0 + dx, bottom - 1), PILLAR[0] + (255,))
    return image


for name in ('cenario_fase1_casas', 'cenario_fase1_chao'):
    original = Image.open(ART / f'{name}.png').convert('RGBA')
    if name == 'cenario_fase1_casas':
        original = retouch(original)
    panorama = Image.new('RGBA', (width, original.height), (0, 0, 0, 0))
    for seg in segments:
        a, b = seg['src']
        piece = original.crop((a, 0, b, original.height))
        if seg.get('flip'):
            piece = ImageOps.mirror(piece)
        panorama.paste(piece, (seg['dst'], 0))
    target = ART / f'{name}_longa.png'
    panorama.save(target, optimize=True)
    print('Gerado', target.relative_to(ROOT), panorama.size)
