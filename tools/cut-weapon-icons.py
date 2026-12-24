"""Recorta os 4 itens de ataque de assets/personagens/armas1.png em ícones separados
(assets/jogo/interface/arma-<id>.png), na ordem da folha: badogue, ioiô, mola, pião.
O brilho e as estrelinhas em volta ficam de fora (só as partes grandes de cada bloco).
Uso: python tools/cut-weapon-icons.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
ORDER = ['badogue', 'ioio', 'mola', 'peao']
sheet = Image.open(ROOT / 'assets/personagens/armas1.png').convert('RGBA')
solid = np.array(sheet.getchannel('A')) > 200
rows = np.where(solid.any(axis=1))[0]
# Blocos verticais separados por faixas vazias.
blocks, start = [], rows[0]
for a, b in zip(rows, rows[1:]):
    if b - a > 12:
        blocks.append((start, a + 1))
        start = b
blocks.append((start, rows[-1] + 1))
assert len(blocks) == 4, blocks
out = ROOT / 'assets/jogo/interface'
for name, (y0, y1) in zip(ORDER, blocks):
    part = solid[y0:y1]
    labels, n = ndimage.label(ndimage.binary_dilation(part, iterations=2))
    sizes = ndimage.sum(part, labels, range(1, n + 1))
    keep = np.isin(labels, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * .15])
    ys, xs = np.where(keep & part)
    x0, x1, yy0, yy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    icon = np.array(sheet.crop((x0, y0 + yy0, x1, y0 + yy1)))
    icon[..., 3] = np.where(keep[yy0:yy1, x0:x1], icon[..., 3], 0)
    Image.fromarray(icon).save(out / f'arma-{name}.png')
    print('Gerado', f'arma-{name}.png', icon.shape[1], 'x', icon.shape[0])
