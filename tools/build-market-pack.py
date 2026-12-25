"""Aplica as folhas de peças do Mercado nas cenas do jogo:
  assets/cenarios/areaesgoto.png            -> esgoto secreto (mercado/esgoto-fundo.png e esgoto-laje.png)
  assets/cenarios/estacionamento mercado.png -> pátio de descarga (mercado/unloading-bg.png) e garagem (mercado/garage-yard-bg.png)

As peças são coladas por cima das bases (esgoto-base.png, unloading-base.png, garage-yard-base.png),
então dá para rodar de novo quantas vezes quiser. Posições em px do jogo; as imagens saem em 2x.
Uso: python tools/build-market-pack.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets/cenarios'
OUT = ROOT / 'assets/jogo/mercado'
S = 2  # px da imagem por px do jogo

sewer = Image.open(SRC / 'areaesgoto.png').convert('RGBA')
lot = Image.open(SRC / 'estacionamento mercado.png').convert('RGBA')

# Caixas das peças nas folhas (x0, y0, x1, y1).
ES = {'deck': (180, 45, 419, 142), 'plank': (24, 189, 142, 211), 'ladder': (337, 181, 420, 368), 'sign': (610, 231, 750, 319),
      'pipe_v1': (782, 184, 838, 365), 'pipe_v2': (873, 184, 927, 365), 'pipe_v3': (958, 184, 1023, 365), 'manhole': (1048, 271, 1176, 358),
      'outflow': (950, 398, 1075, 556), 'grate_pipe': (1097, 398, 1217, 507), 'pipe_short': (196, 400, 262, 549), 'tee': (291, 400, 437, 506),
      'valve': (619, 400, 729, 549), 'clamp': (841, 431, 927, 522), 'lamp': (1233, 405, 1323, 533), 'pipe_h': (23, 442, 169, 506), 'elbow': (465, 441, 579, 547),
      'puddle1': (24, 591, 159, 640), 'drip1': (183, 589, 318, 648), 'barrel': (448, 586, 548, 674), 'box_float': (555, 595, 665, 674), 'crate_float': (337, 605, 443, 676),
      'rat': (945, 588, 1032, 642), 'debris': (1137, 591, 1219, 634), 'puddle2': (24, 667, 158, 720), 'drip2': (185, 658, 316, 724), 'bottle': (399, 671, 465, 725),
      'can_float': (503, 678, 573, 726), 'can_float2': (607, 677, 668, 724), 'crate': (773, 664, 844, 730), 'grate': (954, 659, 1026, 732), 'junk': (1043, 686, 1124, 729),
      'bracket': (1045, 58, 1164, 129), 'bracket2': (1194, 58, 1313, 131)}
LOT = {'door1': (24, 40, 154, 175), 'door2': (169, 40, 300, 175), 'door3': (315, 40, 445, 175), 'door4': (461, 40, 591, 175),
       'dock_open': (631, 23, 771, 175), 'dock_closed': (797, 23, 937, 175), 'caution': (720, 221, 824, 297), 'exclusive': (833, 221, 938, 297),
       'speed': (738, 309, 806, 378), 'no_parking': (833, 315, 938, 372), 'stripe': (379, 332, 674, 352), 'stripe_short': (34, 607, 154, 629),
       'curb': (179, 606, 296, 629), 'trolley': (328, 615, 412, 719), 'boxes': (634, 627, 712, 718), 'crate': (722, 633, 789, 718),
       'barrel_blue': (803, 646, 849, 719), 'barrel_red': (854, 646, 899, 719), 'extinguisher': (921, 646, 959, 711), 'panel': (971, 596, 1019, 730),
       'camera': (1036, 596, 1088, 641), 'lamp': (1107, 593, 1149, 627), 'dumpster': (1058, 651, 1151, 730), 'cone': (34, 655, 78, 718),
       'cone2': (93, 655, 137, 718), 'rail': (160, 661, 260, 718), 'bollard': (276, 654, 301, 718), 'pallet': (430, 650, 521, 719),
       'pallet_blue': (533, 660, 622, 719), 'forklift': (990, 444, 1174, 565), 'pallet_jack': (1192, 474, 1311, 563), 'oil': (1174, 600, 1237, 637),
       'fire_sign': (926, 609, 957, 640)}


def isolate(img):
    """Fica só com a peça da caixa: apaga pedaços de peças vizinhas que entraram no recorte."""
    import numpy as np
    from scipy import ndimage
    rgba = np.array(img)
    solid = rgba[..., 3] > 40
    labels, n = ndimage.label(ndimage.binary_dilation(solid, iterations=2))
    if n <= 1:
        return img
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    keep = np.isin(labels, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * .2])
    rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
    return Image.fromarray(rgba)


def cut(sheet, box, w=None, h=None, flip=False):
    img = isolate(sheet.crop(box))
    if w and not h:
        h = img.height * w / img.width
    if h and not w:
        w = img.width * h / img.height
    img = img.resize((max(1, round(w * S)), max(1, round(h * S))), Image.LANCZOS)
    return img.transpose(Image.FLIP_LEFT_RIGHT) if flip else img


def put(base, img, x, y, anchor='top'):
    """Cola a peça com o canto em (x, y) do jogo; anchor='bottom' usa y como a base da peça."""
    top = y * S - (img.height if anchor == 'bottom' else 0)
    base.alpha_composite(img, (round(x * S), round(top)))


def build_sewer():
    # Geometria de src/market.js (cena 'sewer'): escada x 98-137 / y 36-164, lajes em x 80 e 250 (largura 130)
    # de y 525 subindo de 45 em 45, chão em y 570, água perigosa em x<55 e x>405.
    base = Image.open(OUT / 'esgoto-base.png').convert('RGBA')
    seg = cut(sewer, ES['pipe_h'], h=16)
    for x in range(150, 470, seg.width // S - 2):
        put(base, seg, x, 16)
    put(base, cut(sewer, ES['tee'], h=26), 296, 10)
    for x, key, top in [(8, 'pipe_v1', 60), (8, 'pipe_v2', 180), (8, 'pipe_v3', 300), (448, 'pipe_v2', 40), (448, 'pipe_v1', 160), (448, 'pipe_v3', 280)]:
        put(base, cut(sewer, ES[key], h=118), x, top)
    put(base, cut(sewer, ES['valve'], h=48), 438, 400)
    put(base, cut(sewer, ES['elbow'], w=38), 2, 410)
    put(base, cut(sewer, ES['ladder'], w=42, h=132), 96, 34)
    put(base, cut(sewer, ES['sign'], w=56), 146, 60)
    for x, y in [(60, 210), (402, 120), (402, 330), (60, 400)]:
        put(base, cut(sewer, ES['lamp'], h=30), x, y)
    put(base, cut(sewer, ES['grate'], w=26), 210, 170)
    put(base, cut(sewer, ES['grate'], w=26), 250, 300)
    # Saídas de água nas laterais (onde a água machuca) e lixo boiando.
    put(base, cut(sewer, ES['outflow'], h=70), 410, 572, 'bottom')
    put(base, cut(sewer, ES['grate_pipe'], h=46, flip=True), 0, 556, 'bottom')
    put(base, cut(sewer, ES['barrel'], w=34), 432, 600, 'bottom')
    put(base, cut(sewer, ES['crate_float'], w=34), 14, 602, 'bottom')
    put(base, cut(sewer, ES['bottle'], w=20), 440, 612, 'bottom')
    put(base, cut(sewer, ES['can_float'], w=18), 30, 614, 'bottom')
    # Chão: poças, entulho e um rato.
    put(base, cut(sewer, ES['puddle1'], w=70), 110, 576, 'bottom')
    put(base, cut(sewer, ES['puddle2'], w=60), 290, 576, 'bottom')
    put(base, cut(sewer, ES['debris'], w=34), 200, 572, 'bottom')
    put(base, cut(sewer, ES['junk'], w=32), 360, 572, 'bottom')
    put(base, cut(sewer, ES['rat'], w=24), 255, 572, 'bottom')
    put(base, cut(sewer, ES['crate'], w=22), 76, 572, 'bottom')
    # Limo escorrendo e mãos-francesas embaixo de cada laje.
    for i in range(10):
        x, y = (250 if i % 2 else 80), 525 - i * 45
        put(base, cut(sewer, ES['drip1' if i % 3 else 'drip2'], w=46), x + 40, y + 9)
        if i == 0:
            continue  # a laje mais baixa fica em cima da placa GALERIA DA POCINHA
        put(base, cut(sewer, ES['bracket' if i % 2 else 'bracket2'], w=30), x + 2, y + 9)
        put(base, cut(sewer, ES['bracket' if i % 2 else 'bracket2'], w=30, flip=True), x + 98, y + 9)
    base.convert('RGB').save(OUT / 'esgoto-fundo.png')
    # Laje: tábua de madeira (32 x 10 px do jogo), repetida pelo jogo.
    cut(sewer, ES['plank'], w=32, h=10).save(OUT / 'esgoto-laje.png')


def build_unloading():
    # Portas 1-4 no muro do pátio (as mesmas posições do fundo antigo) e placas entre elas.
    base = Image.open(OUT / 'unloading-base.png').convert('RGBA')
    for i, key in enumerate(['door1', 'door2', 'door3', 'door4']):
        put(base, cut(lot, LOT[key], w=80, h=50), 39 + i * 100, 9)
    put(base, cut(lot, LOT['stripe'], w=400, h=5), 39, 59)
    put(base, cut(lot, LOT['speed'], w=16), 122, 22)
    put(base, cut(lot, LOT['caution'], w=20), 220, 18)
    put(base, cut(lot, LOT['no_parking'], w=20), 320, 24)
    put(base, cut(lot, LOT['exclusive'], w=24), 4, 22)
    for x in [60, 160, 260, 360]:
        put(base, cut(lot, LOT['lamp'], w=14), x + 13, 1)
    put(base, cut(lot, LOT['camera'], w=16), 452, 8)
    put(base, cut(lot, LOT['panel'], h=34), 428, 18)
    put(base, cut(lot, LOT['extinguisher'], h=18), 462, 44)
    put(base, cut(lot, LOT['bollard'], h=16), 4, 266, 'bottom')
    put(base, cut(lot, LOT['cone'], h=14), 466, 268, 'bottom')
    base.save(OUT / 'unloading-bg.png')


def build_garage():
    # Garagem do Seu Maneco: muro com porta de recebimento (y até ~128) e pátio embaixo.
    base = Image.open(OUT / 'garage-yard-base.png').convert('RGBA')
    put(base, cut(lot, LOT['camera'], w=18), 96, 34)
    put(base, cut(lot, LOT['camera'], w=18, flip=True), 366, 34)
    put(base, cut(lot, LOT['panel'], h=40), 6, 66)
    put(base, cut(lot, LOT['fire_sign'], w=10), 372, 74)
    put(base, cut(lot, LOT['extinguisher'], h=20), 372, 86)
    put(base, cut(lot, LOT['caution'], w=30), 440, 60)
    put(base, cut(lot, LOT['dumpster'], w=44), 18, 131, 'bottom')
    put(base, cut(lot, LOT['pallet'], w=30), 400, 131, 'bottom')
    put(base, cut(lot, LOT['barrel_blue'], h=22), 434, 131, 'bottom')
    put(base, cut(lot, LOT['barrel_red'], h=22), 450, 131, 'bottom')
    put(base, cut(lot, LOT['stripe'], w=200, h=4), 140, 131)
    put(base, cut(lot, LOT['cone'], h=14), 6, 268, 'bottom')
    put(base, cut(lot, LOT['cone2'], h=14), 462, 268, 'bottom')
    base.save(OUT / 'garage-yard-bg.png')


build_sewer()
build_unloading()
build_garage()
print('Esgoto, pátio e garagem atualizados em', OUT)
