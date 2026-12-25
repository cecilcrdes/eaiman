"""Fundo da fase Topo do Morro: céu de fim de tarde (assets/cenarios/ceu.jpeg puxado para o laranja)
com o morro de casinhas (assets/cenarios/assetsparallax.png) ao fundo.
Saída: assets/jogo/cenarios/morro-ceu.png (480 x 270 px do jogo, salvo em 2x).
As lajes, caixas-d'água, antenas e pipas são desenhadas pelo jogo (src/art.js, morroForeground/roof).
Uso: python tools/build-morro.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets/cenarios'
W, H = 960, 540

sky = Image.open(SRC / 'ceu.jpeg').convert('RGB')
sky = sky.resize((round(sky.width * H / sky.height), H), Image.LANCZOS)
left = (sky.width - W) // 2
sky = sky.crop((left, 0, left + W, H))
# Fim de tarde: mistura com um degradê laranja/rosa, mais forte perto do horizonte.
warm = Image.new('RGB', (W, H))
for y in range(H):
    k = y / H
    color = (int(250 - 40 * (1 - k)), int(170 + 20 * (1 - k)), int(120 + 60 * (1 - k)))
    warm.paste(color, (0, y, W, y + 1))
mask = Image.linear_gradient('L').resize((W, H)).point(lambda v: int(120 + v * .5))
sky = Image.composite(warm, sky, mask)

base_hill = Image.open(SRC / 'assetsparallax.png').convert('RGBA')
out = sky.convert('RGBA')
# Dois morros: um mais longe (menor, mais enevoado) e o principal, com o topo lá no alto.
for width, x, haze_alpha, bright in [(620, 470, 120, .7), (760, -150, 70, .82)]:
    hill = base_hill.resize((width, round(base_hill.height * width / base_hill.width)), Image.LANCZOS)
    hill = ImageEnhance.Brightness(hill).enhance(bright)
    haze = Image.new('RGBA', hill.size, (255, 196, 160, haze_alpha))
    hill = Image.alpha_composite(hill, Image.composite(haze, Image.new('RGBA', hill.size), hill.getchannel('A')))
    out.alpha_composite(hill, (x, H - hill.height + 30))
out.convert('RGB').save(ROOT / 'assets/jogo/cenarios/morro-ceu.png')
print('Gerado assets/jogo/cenarios/morro-ceu.png')
