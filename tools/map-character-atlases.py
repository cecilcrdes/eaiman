"""Mapeia recortes das folhas originais sem modificar suas imagens."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    'teca': 'Sprite teca fase1.png',
}
# Cada retângulo isola um quadro; as folhas não usam uma grade regular.
REGIONS = {
    'teca': {
        'idle': [(45,43,150,293)],  # as outras linhas da folha têm escala diferente
        'run': [(45,43,150,293),(45,348,150,293),(1065,633,157,293),(45,633,150,293)],
        'shoot': [(195,43,152,293),(350,43,156,293),(505,43,164,293),(790,43,165,293),(1090,43,180,293)],
        'sling': [(195,43,152,293),(350,43,156,293),(505,43,164,293),(790,43,165,293),(1090,43,180,293)],
        'slide': [(195,348,171,293),(365,348,170,293),(195,633,167,293)],
    },
}

# Contornos evitam que braços e pés dos quadros vizinhos apareçam no arremesso.
SHOOT_EDGES = {
    'luketa': [(5,0,135,104),(0,24,114,85),(0,22,124,91)],
}

def frame(image, region, clip=None):
    x,y,w,h=region
    alpha=image.getchannel('A').crop((x,y,x+w,y+h))
    mask=alpha.point(lambda a: 255 if a>150 else 0)
    if clip:
        contour=Image.new('L',(w,h)); ImageDraw.Draw(contour).polygon(clip,fill=255)
        mask=ImageChops.multiply(mask,contour)
    bounds=mask.getbbox()
    if bounds is None:
        raise ValueError(f'Quadro vazio: {region}')
    left,top,right,bottom=bounds
    # O centro da cabeça ancora corpo e braços sem deslocar o personagem ao atirar.
    head=mask.crop((0,top,w,min(bottom,top+55))).getbbox()
    center=(head[0]+head[2])/2 if head else (left+right)/2
    result={'rect':list(region),'anchor':[round(center,1),bottom]}
    if clip: result['clip']=clip
    return result

layouts={}
for character, filename in SOURCES.items():
    source=ROOT/'assets/personagens'/filename
    if not source.exists() and character=='lea':
        source=ROOT/'assets/personagens/Sprite Sheet da Garota Pixel Art.png'
    image=Image.open(source)
    animations={}
    for pose, regions in REGIONS[character].items():
        frames=[]
        for index,r in enumerate(regions):
            clip=None
            if pose=='shoot' and character!='teca':
                x,y,w,h=r
                left,extra,right,footright=SHOOT_EDGES[character][index]
                # A perna traseira invade a coluna anterior na folha original.
                r=(x-extra,y,w+extra,h)
                shoulder=90 if character=='lea' else 84
                clip=[(left+extra,0),(min(right,100)+extra,0),(min(right,100)+extra,65),
                      (right+extra,65),(right+extra,shoulder),(footright+extra,112),
                      (footright+extra,h),(0,h),(0,125),(max(0,left)+extra,shoulder),
                      (max(0,left)+extra,80),(left+extra,65)]
            elif pose=='slide' and character!='teca':
                x,y,w,h=r
                clip=[(0,0),(w-18,0),(w-18,100),(w,100),(w,h),(0,h)]
            elif character=='lea' and pose=='sling' and index==1:
                x,y,w,h=r
                clip=[(0,0),(w-22,0),(w-22,65),(w,65),(w,h),(0,h)]
            if character=='teca':
                # A nova folha tem poses independentes e itens de ataque entre os recortes.
                x,y,w,h=r
                alpha=image.getchannel('A').crop((x,y,x+w,y+h))
                mask=alpha.point(lambda a: 255 if a>150 else 0)
                bounds=mask.getbbox()
                if bounds is None: raise ValueError(f'Quadro vazio: {r}')
                left,top,right,bottom=bounds
                head=mask.crop((0,top,w,min(bottom,top+80))).getbbox()
                center=(head[0]+head[2])/2 if head else (left+right)/2
                frames.append({'rect':list(r),'anchor':[round(center,1),bottom]})
            else:
                frames.append(frame(image,r,clip))
        animations[pose]={'fps':3 if pose=='idle' else 12,'loop':pose in ['idle','run'],'frames':frames}
    # A folha não possui salto livre isolado; usamos a pose de corrida com pernas recolhidas.
    animations['jump']={'fps':1,'loop':False,'frames':[animations['run']['frames'][0]]}
    layouts[character]={'referenceHeight':300 if character=='teca' else 160,'animations':animations}

# Folhas novas (dez/2026): quadros soltos, encontrados automaticamente pela transparência.
# Os números são a ordem dos quadros na folha, linha por linha, da esquerda para a direita.
# 'extra' é uma segunda folha do mesmo personagem (carregada como character:<id>:<nome>).
NEW_SHEETS = {
    'luketa': {'file':'luketa1.png','poses':{
        'idle':[0,1,2],'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],'guard':[3,4,5],
        'punch':[18,19,22],'slide':[20,20],'jump':[13]},
        'extra':{
            'badogue':('luketabadogue.png',{'shoot':[5,7,12,13],'sling':[4,8,12,13],'aim':[8,9,10,11],'runshoot':[18,19,20,21]}),
            'cimabaixo':('luketa2.png',{'up':[0,1,2,3,4,5],'uprun':[6,7,8,9,10,11],'down':[12,13,14,15,16,17],'downrun':[18,19,20,21,22,23]}),
            'danca':('luketa-dança.png',{'dance':[2,3,4,5,8,9,10,11,15,16,17,18],'win':[19,21,23,7],'lose':[1,0]})}},
    'tuca': {'file':'tuca1.png','poses':{
        'idle':[2,3,4],'guard':[0,1],'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],
        'jump':[19],'slide':[21,21],'punch':[22,23]},
        'extra':{'cimabaixo':('tuca2.png',{'up':[0,1,2,3,4,5],'uprun':[6,7,8,9,10,11],'down':[12,13,14,15,16,17],'downrun':[18,19,20,21,22,23]}),'peao':('tucapeao.png',{'shoot':[5,6,7,8,9],'sling':[16,17],'spin':[13,14,15],'wind':[0,1,2]})}},
    'jana': {'file':'jana.png','poses':{
        'idle':[0,1,2],'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],
        'slide':[21,21],'jump':[20],'punch':[18,22,23]},
        'extra':{'cimabaixo':('jana2.png',{'up':[0,1,2,3,4,5],'uprun':[6,7,8,9,10,11],'down':[12,13,14,15,16,17],'downrun':[18,19,20,21,22,23]}),'ataque':('janaataque.png',{'throw':[7,8,9,10],'pickup':[1,2,3,4]}),
                 'mola':('jana-molamaluca.png',{'shoot':[12,13,22],'sling':[14,15],'hang':[7],'spring':[2,3]})}},
    'lea': {'file':'lea1.png','poses':{
        'idle':[0,1,2],'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],
        'jump':[19],'slide':[21,21],'punch':[22,23]},
        'extra':{'cimabaixo':('lea2.png',{'up':[0,1,2,3,4,5],'uprun':[6,7,8,9,10,11],'down':[12,13,14,15,16,17],'downrun':[18,19,20,21,22,23]}),'ioio':('lea-ioio.png',{'shoot':[1,6,15],'sling':[3,9],'trick':[12,(13,1.12)],'spin':[4,5]}),
                 'balanco':('lea-ioio-balanço.png',{'hang':[(13,1.08),(14,1.15),(15,1.15),(16,1.15),(15,1.15),(14,1.15)],'swing':[0,1,2]})}},
    'michelly': {'file':'michelly.png','poses':{
        'idle':[0,1,2,3],'walk':[4,5,6,7,8,9],'run':[10,11,12,13,14,15],'cheer':[17,18],'punch':[19,20,21]},
        'extra':{'danca':('michelly -dança.png',{
            'dance':[1,2,3,8,9,10,11,12,13,14,15,24,25],'left':[16,17],'right':[9,10],'up':[20,21,22],'down':[12,13,14],
            'win':[26,27,28,31],'lose':[29,30]})}},
    # Professores da cutscene de abertura (não jogáveis).
    'katia': {'adult':True,'file':'diretora katia1.png','poses':{
        'idle':[0,1],'walk':[6,7,8,9,10,11],'cheer':[19,20]},
        'extra':{'mic':('diretora katia.png',{'talk':[0,1,2,6,7],'announce':[20,21]}),
                 'papel':('diretora katiafalando.png',{'read':[21,22,23]})}},
    'paty': {'adult':True,'file':'profpaty.png','poses':{
        'idle':[0,1,2],'talk':[2,23,0,5],'cheer':[19,20],'point':[22]}},
    'carlos': {'adult':True,'file':'profcarlos.png','poses':{
        'idle':[0,1,2,3],'talk':[6,7,10,11],'whistle':[12,13,14,15]}},
    'bento': {'adult':True,'file':'bentofalando.png','poses':{
        'idle':[0,1,2],'talk':[2,3,4,5,6,7,8,9,10,11],'shout':[18,19,20,21,22,23]}},
    # Seu Maneco (chefe do Mercado, pátio da garagem): de frente para o jogador, andando de lado e arremessando caixas.
    'maneco': {'adult':True,'file':'maneco4.png','poses':{
        'idle':[12,13,14,15],'down':[12,13,14,15,16,17],'downrun':[18,19,20,21,22,23],'up':[0,1,2,3,4,5],'uprun':[6,7,8,9,10,11]},
        'extra':{'lado':('maneco.png',{'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],'angry':[19,20],'punch':[21,22]}),
                 'caixa':('maneco3.png',{'throw':[12,13,14],'tired':[17],'carry':[1,2]}),
                 'frente':('maneco5.png',{'lift':[18,19,20],'drop':[21]})}},
    'juju': {'file':'juju.png','poses':{
        'idle':[0,1,2],'mic':[3,4,5],'walk':[6,7,8,9,10,11],'run':[12,13,14,15,16,17],'jump':[19],'cheer':[20,21,22]},
        'extra':{'ataques':('juju-ataques.png',{
            'dance':[0,1,2,3,4,5,6,7,8,9,10,11],'shout':[12,13,15,16,17],'point':[14],
            'win':[19,20,7,8],'lose':[21,22,23]})}},
}

def frames_by_order(image):
    import numpy as np
    from scipy import ndimage
    alpha=np.array(image.getchannel('A'))>150
    labels,_=ndimage.label(ndimage.binary_dilation(alpha,iterations=3))
    boxes=[]
    for i,s in enumerate(ndimage.find_objects(labels)):
        if (labels[s]==i+1).sum()>2500:
            boxes.append((s[1].start,s[0].start,s[1].stop-s[1].start,s[0].stop-s[0].start))
    boxes.sort(key=lambda b:(round((b[1]+b[3])/190),b[0]))
    pad=2
    return [(max(0,x-pad),max(0,y-pad),w+2*pad,h+2*pad) for x,y,w,h in boxes]

ADULT_SCALE=1.06

def new_layout(spec):
    animations={}
    sheets=[(None,spec['file'],spec['poses'])]+[(k,f,p) for k,(f,p) in spec.get('extra',{}).items()]
    for sheet,filename,poses in sheets:
        image=Image.open(ROOT/'assets/personagens'/filename)
        boxes=frames_by_order(image)
        for pose,indexes in poses.items():
            # Um quadro pode vir como (número, escala) quando a folha o desenhou menor que os outros.
            frames=[]
            for item in indexes:
                i,s=item if isinstance(item,tuple) else (item,1)
                f=frame(image,boxes[i])
                if s!=1:f['scale']=s
                frames.append(f)
            fps={'hang':6,'idle':3,'talk':6,'read':4,'announce':4,'whistle':6,'shout':7,'mic':4,'shout':8,'dance':6,'win':5,'lose':3,'cheer':5,'guard':5}.get(pose,12 if pose in ['run','shoot','sling','punch'] else 8)
            anim={'fps':fps,'loop':pose not in ['shoot','sling','slide','jump','punch','pickup','throw','lift','drop'],'frames':frames}
            if sheet: anim['sheet']=sheet
            animations[pose]=anim
    # Todos com a mesma altura na tela: a altura do quadro parado vira a referência
    # (176 px na folha = altura do Luketa). Adultos ficam só um pouco mais altos.
    heights=sorted(f['rect'][3] for f in animations['idle']['frames'])
    reference=heights[len(heights)//2]*160/176/(ADULT_SCALE if spec.get('adult') else 1)
    return {'referenceHeight':round(reference,1),'animations':animations}

for character,spec in NEW_SHEETS.items():
    layouts[character]=new_layout(spec)

target=ROOT/'assets/jogo/animacoes.js'
target.write_text('// Recortes em pixels das folhas originais. Gerado por tools/map-character-atlases.py.\nwindow.EaiCharacterAtlases = '+json.dumps(layouts,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print('Mapeadas folhas de',', '.join(layouts),'; originais preservados.')
