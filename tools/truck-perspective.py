"""Caminhões vistos parcialmente de cima (3/4), a partir das folhas de assets/jogo/mercado/.

O desenho original é "extrudado": o teto do baú e da cabine vira uma face clara acima
do recorte, como numa projeção oblíqua.
  - de frente (pátio de descarga): o teto sobe em direção ao fundo, afinando um pouco;
  - de lado (garagem): o teto aparece logo acima da lateral, como vista um pouco de cima.
As rodas e o para-choque não são extrudados.

Uso: python tools/truck-perspective.py
Gera: assets/jogo/objetos/novos/caminhao-{frente,lado}-{vermelho,roxo}.png
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
SHEETS = ROOT / 'assets/jogo/mercado'
OUT = ROOT / 'assets/jogo/objetos/novos'
RED = 'Sprites de Caminhão Mercado em Pixel Art-1.png'
PURPLE = 'Caminhão Mercado em Pixel Art-2.png'
INK = np.array([35, 31, 36, 255], dtype=np.uint8)
# nome: (folha, ponto dentro do caminhão, vista, tamanho no jogo)
TRUCKS = {
    # Tamanhos proporcionais ao personagem (27 px de altura no jogo).
    'caminhao-frente-vermelho': (RED, (270, 520), 'front', (72, 120)),
    'caminhao-frente-roxo': (PURPLE, (760, 760), 'front', (72, 120)),
    'caminhao-lado-vermelho': (RED, (1080, 520), 'side', (150, 72)),
    'caminhao-lado-roxo': (PURPLE, (790, 260), 'side', (150, 72)),
}


def crop(sheet, point):
    image = np.asarray(Image.open(SHEETS / sheet).convert('RGBA')).copy()
    mask = image[:, :, 3] > 40
    labels, _ = ndimage.label(ndimage.binary_dilation(mask, iterations=3))
    keep = (labels == labels[point[1], point[0]]) & mask
    ys, xs = np.where(keep)
    piece = image[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
    piece[~keep[ys.min():ys.max() + 1, xs.min():xs.max() + 1]] = 0
    return piece


ROOF = np.array([228, 230, 234], dtype=np.int16)  # teto de baú/cabine: branco acinzentado


def extrude(piece, view):
    h, w = piece.shape[:2]
    solid = piece[:, :, 3] > 40
    # Só a carroceria sobe: ignora a faixa das rodas/para-choque (parte de baixo).
    body = solid.copy()
    body[int(h * (0.62 if view == 'side' else 0.70)):, :] = False
    if view == 'front':  # espelhos retrovisores não têm teto: só as colunas do baú sobem
        tops = np.array([np.argmax(body[:, x]) if body[:, x].any() else h for x in range(w)])
        body[:, tops > tops.min() + h * 0.12] = False
    # Profundidade do teto visível: longo na vista de frente (o baú se estende para o fundo),
    # curto na de lado (só o topo, câmera um pouco acima).
    depth = int(h * (0.80 if view == 'front' else 0.26))
    out = np.zeros((h + depth + 2, w, 4), dtype=np.uint8)
    face = np.full(out.shape[:2], -1, dtype=np.int16)
    ys, xs = np.where(body)
    for d in range(1, depth + 1):
        if view == 'front':
            shrink = 1 - 0.10 * d / depth  # o fundo do teto afina (ponto de fuga)
            nx = np.round(w / 2 + (xs - w / 2) * shrink).astype(int)
        else:
            nx = xs
        ny = ys + depth + 2 - d
        free = face[ny, nx] < 0
        face[ny[free], nx[free]] = d
    fy, fx = np.where(face >= 0)
    d = face[fy, fx].astype(np.int16)
    shade = (14 - 34 * d / depth).astype(np.int16)[:, None]  # mais claro perto, mais escuro ao fundo
    c = np.clip(ROOF + shade, 0, 255)
    step = max(8, depth // 6) if view == 'front' else 46
    ribs = ((d % step) < 3) if view == 'front' else ((fx % step) < 3)
    c[ribs] = np.clip(c[ribs] - 34, 0, 255)  # nervuras do teto
    # Bordas laterais do teto mais escuras, para dar volume.
    region0 = face >= 0
    near = ndimage.binary_erosion(region0, iterations=6)
    rim = region0[fy, fx] & ~near[fy, fx]
    c[rim] = np.clip(c[rim] - 40, 0, 255)
    out[fy, fx, :3] = c
    out[fy, fx, 3] = 255
    region = out[:, :, 3] > 0
    edge = region & ~ndimage.binary_erosion(region, iterations=4)  # contorno que sobrevive à redução
    out[edge] = INK
    out[depth + 2:, :w][solid] = piece[solid]
    return out


def fit(arr, size):
    img = Image.fromarray(arr, 'RGBA')
    tw, th = size[0] * 2, size[1] * 2
    scale = min(tw / img.width, th / img.height)
    img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    canvas.alpha_composite(img, ((tw - img.width) // 2, th - img.height))
    canvas.putalpha(canvas.getchannel('A').point(lambda a: 255 if a > 110 else 0))
    return canvas


for name, (sheet, point, view, size) in TRUCKS.items():
    fit(extrude(crop(sheet, point), view), size).save(OUT / f'{name}.png', optimize=True)
    print(f'{name}.png', view)
