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
segments = json.loads('[' + re.sub(r'(\w+):', r'"\1":', block) + ']')
width = int(re.search(r'const STREET_WIDTH=(\d+)', source).group(1))

for name in ('cenario_fase1_casas', 'cenario_fase1_chao'):
    original = Image.open(ART / f'{name}.png').convert('RGBA')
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
