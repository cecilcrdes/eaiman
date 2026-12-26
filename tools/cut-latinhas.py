"""Recorta as latinhas coletáveis da folha assets/jogo/objetos/Folha de Sprites Pixel Art Retro-1.png
(a lata em pé de cada cor) e salva em 2x para o jogo (8 x 12 px do jogo):
  vermelha = 5, rosa = 10, verde = 15, azul = 20 latinhas.
Saída: assets/jogo/objetos/latinha-{vermelha,rosa,verde,azul}.png   Uso: python tools/cut-latinhas.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
sheet = Image.open(ROOT / 'assets/jogo/objetos/Folha de Sprites Pixel Art Retro-1.png').convert('RGBA')
alpha = np.array(sheet.getchannel('A')) > 40
labels, n = ndimage.label(ndimage.binary_dilation(alpha, iterations=2))
boxes = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndimage.find_objects(labels)]
# Fileira do meio da folha: 12 latas (em pé, amassada, deitada) x 4 cores, da esquerda para a direita.
row = sorted([b for b in boxes if 380 < (b[1] + b[3]) / 2 < 640 and (b[2] - b[0]) > 30], key=lambda b: b[0])
assert len(row) == 12, len(row)
order = ['vermelha', 'azul', 'verde', 'rosa']
for k, name in enumerate(order):
    x0, y0, x1, y1 = row[k * 3]          # a primeira de cada trio é a lata em pé
    can = sheet.crop((x0, y0, x1, y1))
    h = 24
    w = max(10, round(can.width * h / can.height))
    out = Image.new('RGBA', (16, 24))
    out.alpha_composite(can.resize((min(16, w), h), Image.LANCZOS), ((16 - min(16, w)) // 2, 0))
    out.save(ROOT / f'assets/jogo/objetos/latinha-{name}.png')
    print('Gerado', f'latinha-{name}.png', 'de', (x0, y0, x1, y1))
