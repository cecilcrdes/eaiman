"""Monta o cenário do Campinho (fase 3) com as peças de assets/cenarios/campinho.png e campinho2.png.

Gera, em escala 2x (1 px do jogo = 2 px da imagem):
  assets/jogo/cenarios/campinho-rua.png         fundo de 2.400 px do jogo (muros, alambrados, props), repetido na fase
  assets/jogo/cenarios/campinho-ceu.png         céu (de assets/cenarios/ceu.jpeg)
  assets/jogo/cenarios/campinho-chao.png        ladrilho do chão (meio-fio, grama com linha branca, terra)
  assets/jogo/cenarios/campinho-plataforma.png  ladrilho das plataformas (tábua de banco)

As caixas abaixo são coordenadas nas folhas originais. Para trocar uma peça, mude a caixa
ou a ordem em BACK/PROPS e rode de novo: python tools/build-campinho.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets/cenarios'
OUT = ROOT / 'assets/jogo/cenarios'
OUT_SCALE = 2            # px da imagem por px do jogo
PIECE_SCALE = .7         # px do jogo por px da folha (muro ~50 px, criança ~32 px)
WIDTH, HEIGHT, GROUND = 2400, 270, 224

sheet1 = Image.open(SRC / 'campinho.png').convert('RGBA')
sheet2 = Image.open(SRC / 'campinho2.png').convert('RGBA')

# Faixas de fundo (muro/alambrado com calçada embaixo): (folha, x0, y0, x1, y1)
R0, R1, R2 = (14, 151), (165, 300), (314, 455)
WALL_HOUSE, WALL, FENCE_HOUSES, FENCE, FENCE_TANK = (1, 18, *R0[:1], 170, R0[1]), (1, 180, R0[0], 334, R0[1]), (1, 345, R0[0], 500, R0[1]), (1, 512, R0[0], 667, R0[1]), (1, 678, R0[0], 835, R0[1])
WALL_ROOFS, WALL_BROKEN, WALL_HOUSE2 = (1, 846, R0[0], 1000, R0[1]), (1, 1010, R0[0], 1164, R0[1]), (1, 1175, R0[0], 1330, R0[1])
MESH, MESH2, GATE, MESH3, BANNER = (1, 18, R1[0], 170, R1[1]), (1, 180, R1[0], 334, R1[1]), (1, 345, R1[0], 500, R1[1]), (1, 512, R1[0], 667, R1[1]), (1, 678, R1[0], 835, R1[1])
ZINC, ZINC_FRAME = (1, 846, R1[0], 1000, R1[1]), (1, 1008, R1[0], 1166, R1[1])
SHELTER, MESH_WALL, MESH_WALL2, MESH_LOW, RAMP = (1, 15, R2[0], 427, R2[1]), (1, 430, R2[0], 594, R2[1]), (1, 676, R2[0], 836, R2[1]), (1, 846, R2[0], 1006, R2[1]), (1, 1006, R2[0], 1216, R2[1])

BACK = [WALL_HOUSE, WALL, FENCE_HOUSES, FENCE, FENCE_TANK, BANNER, WALL_ROOFS, MESH, GATE, MESH2, SHELTER,
        MESH_WALL, WALL_BROKEN, MESH3, FENCE_HOUSES, MESH_LOW, RAMP, WALL_HOUSE2, ZINC, ZINC_FRAME, WALL, FENCE_TANK, MESH, WALL_HOUSE]

# Objetos na frente do muro: (folha, caixa, x no jogo, escala extra)
P1 = lambda i: (1, BOX1[i])
P2 = lambda i: (2, BOX2[i])
BOX1 = {11: (1180, 471, 1250, 585), 12: (1258, 471, 1328, 585), 29: (801, 535, 878, 585), 31: (965, 535, 1040, 585), 43: (898, 592, 925, 662),
        61: (890, 649, 998, 693), 71: (1254, 644, 1333, 695), 80: (889, 696, 1004, 747), 27: (554, 532, 724, 593), 46: (1056, 591, 1106, 635),
        33: (1112, 534, 1193, 586), 82: (1060, 697, 1160, 747), 41: (776, 592, 840, 747)}
BOX2 = {12: (29, 312, 226, 425), 13: (249, 310, 455, 428), 14: (477, 326, 730, 422), 15: (749, 321, 874, 379), 18: (1235, 320, 1276, 422),
        19: (1279, 320, 1320, 422), 30: (925, 441, 1020, 533), 31: (1026, 467, 1159, 530), 40: (671, 553, 710, 603), 41: (712, 553, 752, 603),
        42: (755, 555, 794, 603), 44: (951, 538, 1104, 612), 46: (1234, 547, 1282, 605), 54: (943, 588, 1044, 674), 76: (753, 657, 830, 742),
        78: (1132, 667, 1179, 741), 83: (930, 683, 1086, 741), 32: (1168, 441, 1209, 531), 28: (808, 454, 859, 526), 17: (1031, 327, 1218, 426)}
PROPS = [
    (P1(11), 40, 1), (P2(15), 150, 1), (P2(40), 210, 1), (P2(41), 222, 1), (P2(42), 234, 1),
    (P2(12), 330, .95), (P2(18), 440, 1), (P1(80), 520, 1), (P2(30), 640, 1), (P1(12), 720, 1),
    (P2(14), 830, 1), (P1(43), 1010, 1), (P2(31), 1040, 1), (P1(61), 1150, 1), (P2(44), 1250, 1),
    (P1(41), 1390, 1), (P2(13), 1470, .95), (P2(19), 1620, 1), (P1(71), 1680, 1), (P1(29), 1760, 1),
    (P2(83), 1860, 1), (P1(11), 1990, 1), (P2(54), 2060, 1), (P2(76), 2150, 1), (P2(78), 2215, 1), (P2(28), 2260, 1), (P1(31), 2330, 1),
]


def piece(sheet_id, box, scale=1.0):
    sheet = sheet1 if sheet_id == 1 else sheet2
    img = sheet.crop(box)
    s = PIECE_SCALE * OUT_SCALE * scale
    return img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)


def build_street():
    out = Image.new('RGBA', (WIDTH * OUT_SCALE, HEIGHT * OUT_SCALE), (0, 0, 0, 0))
    bottom = (GROUND + 3) * OUT_SCALE    # a calçada do muro some atrás do chão
    x = 0
    while x < out.width:
        for spec in BACK:
            img = piece(spec[0], spec[1:])
            out.alpha_composite(img, (x, bottom - img.height))
            x += img.width - 2
            if x >= out.width:
                break
    for (sheet_id, box), gx, extra in PROPS:
        img = piece(sheet_id, box, extra)
        out.alpha_composite(img, (gx * OUT_SCALE, GROUND * OUT_SCALE + 2 - img.height))
    out.save(OUT / 'campinho-rua.png')


def build_sky():
    sky = Image.open(SRC / 'ceu.jpeg').convert('RGB')
    h = HEIGHT * OUT_SCALE
    sky = sky.resize((round(sky.width * h / sky.height), h), Image.LANCZOS)
    left = (sky.width - 480 * OUT_SCALE) // 2
    sky.crop((left, 0, left + 480 * OUT_SCALE, h)).save(OUT / 'campinho-ceu.png')


def build_tiles():
    # Chão: 24 x 46 px do jogo = meio-fio, grama com a linha branca, terra.
    w, h = 24 * OUT_SCALE, 46 * OUT_SCALE
    tile = Image.new('RGBA', (w, h))
    curb = sheet2.crop((640, 663, 724, 678)).resize((w, 5 * OUT_SCALE), Image.LANCZOS)
    grass = sheet2.crop((110, 579, 177, 646)).transpose(Image.FLIP_TOP_BOTTOM).resize((w, 27 * OUT_SCALE), Image.LANCZOS)
    soil = sheet1.crop((660, 725, 770, 744)).resize((w, 14 * OUT_SCALE), Image.LANCZOS)
    tile.alpha_composite(grass, (0, 5 * OUT_SCALE))
    tile.alpha_composite(soil, (0, 32 * OUT_SCALE))
    tile.alpha_composite(curb, (0, 0))
    tile.save(OUT / 'campinho-chao.png')
    # Plataforma: tábua do banco de madeira (sem os pés), 20 x 12 px do jogo.
    plank = sheet2.crop((760, 384, 866, 398)).resize((20 * OUT_SCALE, 12 * OUT_SCALE), Image.LANCZOS)
    plank.save(OUT / 'campinho-plataforma.png')


build_street()
build_sky()
build_tiles()
print('Campinho gerado em', OUT)
