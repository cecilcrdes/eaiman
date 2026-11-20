"""Mapeia os quadros das folhas de inimigos (1536x1024) sem modificar as imagens.

Inclui os rivais de cada fase, o segundo rival do Mercado e o Neymar (recortes manuais).

As folhas não seguem uma grade regular: há 5 linhas de alturas diferentes e os
quadros encostam uns nos outros. Este script encontra as linhas pela transparência,
separa os quadros pelos "vales" entre os bonecos e descarta fragmentos estreitos.

Uso: python tools/map-enemy-atlases.py
Gera: assets/jogo/inimigos-animacoes.js
"""
from pathlib import Path
from PIL import Image
import json

ROOT = Path(__file__).resolve().parents[1]
JOGO = ROOT / 'assets/jogo'
# Chave = caminho usado em assets/jogo/config.js (relativo a assets/jogo).
SHEETS = [('inimigos/' + p.name, p) for p in sorted((JOGO / 'inimigos').glob('*-sheet.png'))]
SHEETS.append(('../personagens/Folha de sprites inimigo2 fase1.png',
               ROOT / 'assets/personagens/Folha de sprites inimigo2 fase1.png'))
# Folhas com caixas e riscos de movimento entre os bonecos: recortes definidos à mão.
MANUAL = {
    '../personagens/Sprite Sheet de Neymar e Caixas fase1.png': {
        'idle': (3, [(20, 15, 140, 250), (175, 15, 140, 250)]),
        'carry': (8, [(975, 15, 150, 262), (1135, 15, 170, 262), (1325, 15, 165, 262)]),
        'throw': (8, [(728, 275, 182, 235), (548, 520, 185, 240)]),
    },
}
ALPHA = 150          # opacidade mínima considerada parte do boneco
MIN_FRAME_WIDTH = 60 # recortes menores são pedaços (braço, pé, meio boneco) do quadro vizinho
BACK_FRAMES = 4      # a linha de corrida termina com 4 quadros de costas


def bands_of(mask, width, height):
    px = mask.load()
    rows = [any(px[x, y] for x in range(0, width, 2)) for y in range(height)]
    bands, start = [], None
    for y, filled in enumerate(rows + [False]):
        if filled and start is None:
            start = y
        elif not filled and start is not None:
            if y - start > 40:
                bands.append((start, y))
            start = None
    return bands


def frames_of(mask, band, width):
    y0, y1 = band
    px = mask.load()
    count = [sum(1 for y in range(y0, y1) if px[x, y]) for x in range(width)]
    segments, start = [], None
    for x, v in enumerate(count + [0]):
        if v and start is None:
            start = x
        elif not v and start is not None:
            if x - start > 20:
                segments.append((start, x))
            start = None
    narrow = sorted(e - s for s, e in segments if e - s < 130) or [90]
    estimate = narrow[len(narrow) // 2]
    frames = []
    for s, e in segments:
        parts = max(1, round((e - s) / estimate))
        cuts = [s]
        for i in range(1, parts):
            guess = s + round((e - s) * i / parts)
            window = range(guess - int(estimate * .3), guess + int(estimate * .3))
            cuts.append(min(window, key=lambda x: count[x]))
        cuts.append(e)
        for a, b in zip(cuts, cuts[1:]):
            box = mask.crop((a, y0, b, y1)).getbbox()
            if not box or box[2] - box[0] < MIN_FRAME_WIDTH:
                continue
            x, y, w, h = a + box[0], y0 + box[1], box[2] - box[0], box[3] - box[1]
            # Âncora: centro da cabeça (evita "balanço" quando braços e pernas abrem) e base do pé.
            head = mask.crop((x, y, x + w, y + min(h, 60))).getbbox()
            center = (head[0] + head[2]) / 2 if head else w / 2
            frames.append({'rect': [x, y, w, h], 'anchor': [round(center, 1), h]})
    return frames


atlases = {}
for key, poses in MANUAL.items():
    path = (JOGO / key).resolve()
    if not path.exists():
        print('Ignorada (arquivo ausente):', key)
        continue
    mask = Image.open(path).convert('RGBA').getchannel('A').point(lambda a: 255 if a > ALPHA else 0)
    animations = {}
    for pose, (fps, regions) in poses.items():
        frames = []
        for x, y, w, h in regions:
            l, t, r, b = mask.crop((x, y, x + w, y + h)).getbbox()
            head = mask.crop((x, y + t, x + w, y + t + 60)).getbbox()
            center = (head[0] + head[2]) / 2 if head else (l + r) / 2
            frames.append({'rect': [x, y, w, h], 'anchor': [round(center, 1), b]})
        animations[pose] = {'fps': fps, 'frames': frames}
    heights = sorted(f['anchor'][1] for f in animations['idle']['frames'])
    atlases[key] = {'referenceHeight': heights[len(heights) // 2], 'animations': animations}
    print(f'{path.name}: recortes manuais')

for key, path in SHEETS:
    if not path.exists():
        print('Ignorada (arquivo ausente):', key)
        continue
    image = Image.open(path).convert('RGBA')
    width, height = image.size
    mask = image.getchannel('A').point(lambda a: 255 if a > ALPHA else 0)
    bands = bands_of(mask, width, height)
    if len(bands) < 2:
        print('Ignorada (layout desconhecido):', path.name)
        continue
    idle = frames_of(mask, bands[0], width)[:4]
    run = frames_of(mask, bands[1], width)
    run = run[4:len(run) - BACK_FRAMES] or run[:6]
    # Descarta quadros cuja cabeça/tronco foi cortado pelo vizinho (borda colada a outro boneco).
    px = mask.load()
    def clipped(f):
        x, y, w, h = f['rect']
        top = range(y, y + int(h * .45))
        left = sum(1 for yy in top if px[x, yy] and x > 0 and px[x - 1, yy])
        right = sum(1 for yy in top if px[x + w - 1, yy] and x + w < width and px[x + w, yy])
        return max(left, right)
    clean = [f for f in run if clipped(f) <= 25]
    if len(clean) < 4:
        # Completa com a caminhada de perfil da primeira linha (sem os quadros de frente e de costas).
        walk = frames_of(mask, bands[0], width)
        clean += [f for f in walk[4:len(walk) - BACK_FRAMES] if clipped(f) <= 25]
    run = clean if len(clean) >= 4 else sorted(run, key=clipped)[:4]
    reference = sorted(f['rect'][3] for f in idle)[len(idle) // 2]
    atlases[key] = {
        'referenceHeight': reference,
        'animations': {
            'idle': {'fps': 4, 'frames': idle},
            'run': {'fps': 12, 'frames': run},
        },
    }
    print(f'{path.name}: {len(idle)} parado, {len(run)} correndo')

target = ROOT / 'assets/jogo/inimigos-animacoes.js'
target.write_text(
    '// Recortes das folhas de inimigos. Gerado por tools/map-enemy-atlases.py.\n'
    'window.EaiEnemyAtlases = ' + json.dumps(atlases, ensure_ascii=False) + ';\n',
    encoding='utf-8')
print('Gerado', target.relative_to(ROOT))
