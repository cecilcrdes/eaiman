"""Desenha em pixel art (por código, sem IA) os cenários novos da Escola:
  assets/jogo/cenarios/escola-refeitorio.png  (1600x270 do jogo -> 3200x540)
  assets/jogo/cenarios/escola-quadra.png      (1600x270 do jogo -> 3200x540)

Os PNGs podem ser retocados à mão (LibreSprite/Aseprite). Se rodar este script de novo,
ele sobrescreve os arquivos: guarde uma cópia dos retoques antes.
Uso: python tools/draw-school-art.py
"""
from pathlib import Path
import random
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/jogo/cenarios'
W, H = 1600, 270
INK = (35, 33, 38)

FONT = {  # 3x5
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110', 'E': '111100110100111',
    'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101010',
    'L': '100100100100111', 'M': '101111111101101', 'N': '110101101101101', 'O': '010101101101010', 'P': '110101110100100',
    'Q': '010101101011001', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010', 'U': '101101101101111',
    'V': '101101101101010', 'X': '101101010101101', 'Z': '111001010100111', '!': '010010010000010', '.': '000000000000010',
    '-': '000000111000000', ' ': '000000000000000', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111',
    '3': '110001010001110', '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001110',
}


def canvas():
    img = Image.new('RGB', (W, H), (0, 0, 0))
    return img, ImageDraw.Draw(img)


def make_tools(d):
    def rect(x, y, w, h, c):
        if w > 0 and h > 0:
            d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)

    def text(x, y, msg, color, scale=1, center=False):
        if center:
            x -= (len(msg) * 4 - 1) * scale // 2
        for ch in msg:
            for i, bit in enumerate(FONT.get(ch, FONT[' '])):
                if bit == '1':
                    rect(x + (i % 3) * scale, y + (i // 3) * scale, scale, scale, color)
            x += 4 * scale
    return rect, text


def save(img, name):
    img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / name)
    print('Gerado', name)


def doorway(rect, x):
    """Batente de porta dupla na emenda entre ambientes."""
    rect(x, 120, 34, 104, INK)
    rect(x + 3, 124, 28, 100, (92, 118, 128))
    rect(x + 16, 124, 2, 100, INK)
    rect(x + 6, 132, 8, 18, (170, 205, 210))
    rect(x + 20, 132, 8, 18, (170, 205, 210))
    rect(x - 3, 116, 40, 5, (226, 214, 180))


def cafeteria():
    rng = random.Random(11)
    img, d = canvas()
    rect, text = make_tools(d)
    # parede: creme em cima, azulejo verde até a meia altura, rodapé
    rect(0, 0, W, H, (226, 214, 180))
    rect(0, 0, W, 22, (120, 104, 88))
    rect(0, 22, W, 3, (246, 236, 206))
    for y in range(132, 224, 8):
        for x in range((y // 8) % 2 * 4, W, 8):
            rect(x, y, 8, 8, (118, 168, 140) if (x // 8 + y // 8) % 2 else (132, 182, 152))
            rect(x, y, 8, 1, (96, 140, 116))
            rect(x, y, 1, 8, (96, 140, 116))
    rect(0, 128, W, 4, (82, 120, 100))
    # luminárias
    for x in range(40, W, 160):
        rect(x, 22, 2, 14, INK)
        rect(x - 18, 36, 38, 5, (240, 236, 210))
        rect(x - 18, 41, 38, 1, (180, 172, 150))
    # janelas altas
    for x in range(110, W, 320):
        rect(x, 44, 70, 52, INK)
        rect(x + 3, 47, 64, 46, (176, 214, 222))
        rect(x + 34, 47, 2, 46, INK)
        rect(x + 3, 68, 64, 2, INK)
        rect(x + 6, 50, 10, 4, (232, 246, 246))
    # placa e cardápio (o lanche favorito do Luketa é misto quente)
    rect(560, 30, 180, 22, (64, 102, 86))
    rect(562, 32, 176, 18, (88, 132, 110))
    text(650, 35, 'REFEITORIO', (246, 236, 206), 2, center=True)
    rect(800, 52, 112, 64, (60, 52, 46))
    rect(804, 56, 104, 56, (46, 70, 58))
    text(856, 60, 'CARDAPIO', (246, 236, 206), 1, center=True)
    for i, item in enumerate(['ARROZ', 'FEIJAO', 'MISTO QUENTE', 'SALADA', 'SUCO']):
        text(812, 72 + i * 8, '- ' + item, (226, 214, 160))
    # balcão de servir com bandejas e panelas
    rect(420, 150, 330, 74, (164, 168, 170))
    rect(420, 150, 330, 6, (214, 218, 216))
    rect(420, 156, 330, 2, (110, 114, 118))
    for x in range(436, 740, 40):
        rect(x, 140, 30, 10, (196, 200, 202))
        rect(x + 2, 142, 26, 6, [(214, 150, 70), (236, 214, 120), (150, 92, 60), (120, 160, 90)][(x // 40) % 4])
    for x in (470, 600, 690):
        rect(x, 120, 26, 20, (150, 156, 160))
        rect(x - 2, 118, 30, 4, (196, 200, 202))
        for k in range(3):
            rect(x + 6 + k * 6, 110 - k * 2, 2, 6, (246, 246, 240))
    # cartazes
    rect(260, 62, 60, 40, (246, 236, 206))
    rect(264, 66, 52, 18, (214, 110, 86))
    text(290, 88, 'LAVE AS', INK, 1, center=True)
    text(290, 94, 'MAOS', INK, 1, center=True)
    rect(1180, 58, 90, 46, (246, 236, 206))
    rect(1184, 62, 82, 22, (238, 196, 80))
    text(1225, 88, 'NAO DESPERDICE', INK, 1, center=True)
    text(1225, 95, 'COMIDA', INK, 1, center=True)
    # mesas compridas com bancos (decoração no fundo)
    for x in list(range(60, 400, 170)) + list(range(940, W - 60, 170)):
        rect(x, 196, 120, 6, (196, 138, 84))
        rect(x, 196, 120, 1, (226, 176, 116))
        rect(x + 6, 202, 4, 22, (120, 84, 54))
        rect(x + 110, 202, 4, 22, (120, 84, 54))
        rect(x - 6, 210, 132, 4, (150, 104, 66))
        rect(x + 20 + rng.randrange(0, 60), 190, 10, 6, (210, 214, 210))
    # piso quadriculado
    for y in range(224, H, 8):
        for x in range(0, W, 8):
            rect(x, y, 8, 8, (206, 196, 172) if (x // 8 + y // 8) % 2 else (176, 164, 140))
    rect(0, 224, W, 2, INK)
    doorway(rect, 8)
    save(img, 'escola-refeitorio.png')


def court():
    rng = random.Random(23)
    img, d = canvas()
    rect, text = make_tools(d)
    # parede de concreto com faixa pintada e janelas altas
    rect(0, 0, W, H, (196, 194, 184))
    for y in range(30, 224, 12):
        rect(0, y, W, 1, (176, 174, 164))
    rect(0, 120, W, 14, (64, 112, 160))
    rect(0, 134, W, 6, (236, 196, 72))
    for x in range(60, W, 140):
        rect(x, 36, 90, 26, INK)
        rect(x + 3, 39, 84, 20, (180, 214, 226))
        for k in range(1, 4):
            rect(x + k * 22, 39, 1, 20, INK)
    # estrutura do telhado
    rect(0, 0, W, 16, (92, 96, 100))
    for x in range(0, W, 80):
        d.line([(x, 16), (x + 40, 30)], fill=(70, 74, 80), width=2)
        d.line([(x + 80, 16), (x + 40, 30)], fill=(70, 74, 80), width=2)
    rect(0, 30, W, 2, (70, 74, 80))
    # faixa da gincana
    rect(560, 70, 480, 28, (178, 52, 60))
    rect(564, 74, 472, 20, (214, 76, 80))
    text(800, 78, 'BATALHA DAS ESTRELAS', (250, 236, 180), 3, center=True)
    text(800, 102, 'QUADRA POLIESPORTIVA', (60, 60, 60), 1, center=True)
    # arquibancada com torcida
    colors = [(214, 110, 150), (100, 150, 190), (236, 196, 72), (110, 170, 110), (214, 120, 80)]
    for step in range(4):
        y = 152 + step * 18
        rect(0, y, 380, 18, (150, 146, 136) if step % 2 else (164, 160, 150))
        rect(0, y, 380, 2, (200, 196, 186))
        rect(1220, y, 380, 18, (150, 146, 136) if step % 2 else (164, 160, 150))
        rect(1220, y, 380, 2, (200, 196, 186))
        for base in (0, 1220):
            for x in range(base + 10 + step * 6, base + 370, 22):
                if rng.random() < .7:
                    c = rng.choice(colors)
                    rect(x, y - 12, 8, 10, c)
                    rect(x + 1, y - 18, 6, 6, rng.choice([(140, 90, 60), (200, 150, 110), (90, 60, 40)]))
    # tabelas de basquete e trave
    for x in (470, 1110):
        rect(x, 104, 4, 120, (70, 74, 80))
        rect(x - 22, 90, 48, 32, (246, 246, 240))
        rect(x - 22, 90, 48, 2, INK)
        rect(x - 8, 102, 20, 12, (214, 76, 80))
        rect(x - 6, 104, 16, 8, (246, 246, 240))
        rect(x - 8, 122, 20, 2, (230, 120, 60))
    rect(760, 176, 80, 48, (246, 246, 240))
    rect(764, 180, 72, 44, (150, 160, 166))
    for k in range(764, 836, 6):
        rect(k, 180, 1, 44, (196, 204, 208))
    # piso da quadra com linhas
    rect(0, 224, W, H - 224, (64, 132, 110))
    rect(0, 224, W, 2, INK)
    for x in (120, 800, 1480):
        rect(x, 226, 2, 44, (240, 240, 230))
    d.ellipse([760, 232, 840, 268], outline=(240, 240, 230), width=2)
    rect(0, 230, W, 2, (240, 240, 230))
    doorway(rect, 8)
    # porta da sala de aula no fim (onde começa a batalha com a Michelly)
    rect(1520, 112, 60, 112, INK)
    rect(1524, 116, 52, 108, (170, 110, 70))
    rect(1568, 168, 4, 4, (236, 214, 120))
    rect(1514, 98, 72, 14, (64, 102, 86))
    text(1550, 102, 'SALA 7A', (246, 236, 206), 1, center=True)
    save(img, 'escola-quadra.png')


cafeteria()
court()
