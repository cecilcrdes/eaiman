(function(root){
  'use strict';
  const E=typeof module!=='undefined'?require('./engine.js'):root.EaiEngine;
  const {World,CHARACTERS,clamp,overlap}=E;
  const ACHIEVEMENTS={sewer:'Por baixo da quebrada',flags:'Bandeiras da Rua de Baixo',mariana:'Aprendiz Teca',neymar:'Estoque em queda',maneco:'Fim do expediente'};
  // Diálogo do reencontro de Luketa e Tuca (cena 'rescue'). Tuca fica amarrado até a fala marcada com untie.
  const RESCUE_LINES=[
    {who:'luketa',text:'Tuca! Eu sabia que você tava aqui!'},
    {who:'tuca',text:'Luketa! Man, ainda bem! O Seu Maneco me trancou na garagem.'},
    {who:'luketa',text:'Segura aí que eu te solto… Pronto!',untie:true},
    {who:'tuca',text:'Valeu, parceiro! Achou meu bilhete?'},
    {who:'luketa',text:'Achei! Código de emergência, né? Fui direto pro Sacolão.'},
    {who:'tuca',text:'Eles tão roubando as bandeiras da gincana pra ficar com o prêmio.'},
    {who:'luketa',text:'E a Lea e a Jana?'},
    {who:'tuca',text:'Levaram a Jana pra escola, território das Valeskas. E a Lea tá lá no campinho.'},
    {who:'luketa',text:'Então bora! Ninguém fica pra trás.'},
    {who:'tuca',text:'Canários unidos! Bora buscar as meninas!'}
  ],RESCUE_CPS=40,RESCUE_AUTO=6;
  const SCENES={street:'Rua da Feirinha',sewer:'Esgoto secreto',cart:'Corredores do Sacolão',mariana:'Banca de Teca',warehouse:'Almoxarifado • Neymar',unloading:'Pátio de descarga',garage:'Garagem • Seu Maneco',rescue:'Ninguém fica pra trás','hideout-1':'Quartinho secreto','hideout-2':'Beco dos fundos'};
  // 10 bandeiras na Feirinha: rua, telhados, esgoto e esconderijos.
  const flagIds=['street-flag-1','street-flag-2','street-flag-far','street-flag-4','street-flag-5','street-flag-6','street-flag-7','sewer-flag','street-secret-quarto-flag','street-secret-beco-flag'];
  const FLAG_TOTAL=flagIds.length;
  function cleanCheckpoint(raw){
    if(!raw||raw.version!==2||!['warehouse','unloading','garage','rescue'].includes(raw.scene)||raw.slingshot!==true)return null;
    return {version:2,scene:raw.scene,slingshot:true,cans:Number.isFinite(raw.cans)?clamp(Math.floor(raw.cans),0,1000):0,
      collected:Array.isArray(raw.collected)?[...new Set(raw.collected.filter(v=>typeof v==='string'&&/^(street|sewer|cart)-[a-z0-9-]+$/.test(v)))].slice(0,100):[],
      redFlag:raw.scene==='rescue',time:Number.isFinite(raw.time)?clamp(raw.time,0,99999):0};
  }
  function item(id,type,x,y){return {id,type,x,y,w:type==='flag'?14:12,h:type==='flag'?25:15,taken:false};}
  const STREET_GROUND=199;
  // Superfícies medidas na arte original (cenario_fase1_casas.png, 4600 px). y = topo da laje/telhado.
  const BASE_LEDGES=[
    // 0-600: casa de madeira, sobrado rosa, cerca, laje amarela, prédio cinza
    [40,155,92],[140,145,143],[142,100,143],[140,38,122],[58,27,80],[285,150,92],[378,103,102],[562,103,126],[562,55,126],
    // 600-1250: varandas, telhado rosa, torre amarela 1 (badogue)
    [705,100,282],[748,36,74],[757,54,130],[887,57,101],[997,148,102],[997,95,102],[997,48,102],[997,3,102],[1148,149,102],
    // 1200-1800: casa rosa, prédio branco, torre amarela 2, prédio vermelho
    [1225,107,87],[1290,72,118],[1405,154,127],[1405,106,127],[1405,57,127],
    [1533,149,102],[1533,96,102],[1533,49,102],[1533,3,102],[1640,143,128],[1640,90,128],[1640,25,128],
    // 1768-2390: sobrado rosa, prédio laranja, casa cinza, casa amarela
    [1768,146,145],[1768,102,145],[1765,38,125],[1928,142,127],[1928,93,127],[1928,20,127],[2062,141,125],[2062,80,125],[2243,128,144],[2243,81,144],
    // 2400-3420: toldos da feira, galpões de madeira (telhados inclinados em degraus), prédio branco
    [2400,139,445],[2865,160,30],[2895,150,35],[2935,140,45],[2980,125,45],[3025,110,47],
    [3072,127,141],[3072,80,141],[3072,32,141],[3213,103,33],[3246,111,34],[3283,124,33],[3316,135,34],[3355,145,33],[3388,156,34],
    // 3423-3765: sobrado rosa, prédio cinza com telhado inclinado e escada
    [3423,144,142],[3423,99,142],[3423,52,142],[3565,77,60],[3625,82,30],[3655,89,30],[3685,95,30],
    [3630,190,15],[3645,179,15],[3660,168,15],[3675,157,15],[3690,146,15],[3705,135,15],[3720,124,15],[3735,113,15],[3750,102,15],
    // 3765-4140: prédio verde, torre amarela 3, muro
    [3765,132,155],[3765,68,155],[3922,148,103],[3922,96,103],[3922,48,103],[4025,129,115],
    // 4140-4600: Sacolão
    [4140,40,60],[4200,6,258],[4200,83,252],
    // subida pela lateral: barril, caixote, barril vermelho, muro, cano, toldo da janela, torre vermelha
    [4450,174,19],[4473,178,32],[4505,158,21],[4512,128,88],[4506,96,11],[4466,131,27],[4466,74,27],[4451,39,59]
  ];
  // A rua longa reaproveita trechos da arte original (o mesmo layout é usado por tools/build-street-panorama.py).
  // src = faixa x na arte original; dst = onde começa na rua longa; flip = espelhado.
  const STREET_SEGMENTS=[
    {src:[0,4140],dst:0},{src:[1405,2395],dst:4140,flip:true},{src:[3423,3765],dst:5130},
    {src:[2395,3423],dst:5472},
    // trecho mais novo (fase ~2x): mais casas espelhadas antes do Sacolão
    {src:[378,1405],dst:6500,flip:true},{src:[0,378],dst:7527,flip:true},{src:[3423,3765],dst:7905,flip:true},{src:[3765,4140],dst:8247},
    {src:[4140,4600],dst:8622}
  ];
  const STREET_WIDTH=9082,SACOLAO_SHIFT=8622-4140;
  const STREET_LEDGES=STREET_SEGMENTS.flatMap(({src:[a,b],dst,flip})=>BASE_LEDGES.filter(([x,,w])=>x>=a&&x+w<=b)
    .map(([x,y,w])=>[flip?dst+(b-(x+w)):dst+(x-a),y,w]));
  function streetItemY(x,height=15,surface){if(surface!==undefined)return surface-height;const ledge=STREET_LEDGES.filter(([px,y,w])=>x>=px&&x<=px+w).sort((a,b)=>b[1]-a[1])[0];return (ledge?.[1]??STREET_GROUND)-height;}
  // Topos das torres e telhados altos que ficam fora da rota principal.
  const SECRET_ROOFS=[{id:'torre-2',x:1533,y:3,w:102,cans:4},{id:'laranja',x:1928,y:20,w:127,cans:4},{id:'branco',x:3072,y:32,w:141,cans:5},{id:'torre-ext',x:4900,y:3,w:102,cans:4},{id:'sacolao',x:4200+SACOLAO_SHIFT,y:6,w:258,cans:6}];
  // Portas secretas: E na frente da porta leva a um esconderijo.
  const SECRET_DOORS=[{scene:'hideout-1',x:238},{scene:'hideout-2',x:4532}];
  function rival(x,i=0){return {kind:'rival',x,y:STREET_GROUND-26,w:16,h:26,origin:x,dir:-1,hp:2,maxHp:2,hit:0,shoot:1.8,boss:false,variant:i%2?2:1};}
  function trash(x,y=STREET_GROUND-20){return {x,y,w:20,h:20,exploded:false};}
  class MarketWorld extends World{
    constructor(character=0,upgrades={},checkpoint=null,random=Math.random){
      super(0,character,upgrades);this.market=true;this.random=random;this.collected=new Set();this.achievements=new Set(upgrades.achievements||[]);
      this.slingshot=!!upgrades.badogue;this.flagTotal=FLAG_TOTAL;this.redFlag=false;this.sceneCache={};this.scene='street';this.cameraY=0;this.stageTime=0;this.lastHint=-10;this.aim=null;
      this.checkpointData=null;this.checkpoint=false;this.enter('street');this.setCheckpoint(false);
      const saved=cleanCheckpoint(checkpoint);if(saved){this.restore(saved);this.checkpointData=this.snapshot();this.checkpoint=true;}
    }
    get sceneName(){return SCENES[this.scene];}
    get boss(){return this.level.enemies.find(e=>e.boss&&e.hp>0);}
    get goal(){
      if(this.scene==='street')return this.slingshot?'ATRAVESSE A FAVELA ATÉ O SACOLÃO →':`PEGUE ${this.itemLabel()} NA LAJE`;
      if(this.scene==='sewer')return 'EXPLORE • E NA ESCADA PARA VOLTAR';
      if(this.scene.startsWith('hideout'))return 'PEGUE O QUE PUDER • E NA PORTA PARA VOLTAR';
      if(this.scene==='cart')return this.cartMode==='riding'?'↑ / ↓: DESVIE NOS CORREDORES':'ENTRANDO / SAINDO DO CARRINHO';
      if(this.scene==='mariana')return 'MIRE QUANDO TECA APARECER';
      if(this.scene==='warehouse')return this.supports.every(s=>s.hp<=0)?'NEYMAR PERDEU O EQUILÍBRIO!':'ACERTE OS 3 SUPORTES DA ESTANTE';
      if(this.scene==='unloading')return this.stageTime<22?'DESVIE DAS FAIXAS E DAS CAIXAS':'E: ENTRAR NA GARAGEM →';
      if(this.scene==='garage')return this.boss?.exposed>0?'MANECO EXPOSTO! USE O BADOQUE':'↑↓: DESVIE • EXPLODA O LIXO';
      return 'LUKETA E TUCA • JUNTOS DE NOVO';
    }
    hint(text){if(this.time-this.lastHint>2){this.lastHint=this.time;this.event('hint',{text});}}
    award(id){if(!this.achievements.has(id)){this.achievements.add(id);this.event('achievement',{id,title:ACHIEVEMENTS[id]});}}
    // Nome do item especial do personagem, para as mensagens ("o badogue", "o pião", "a mola maluca", "o ioiô").
    itemLabel(article=true){const id=this.character.weapon||'badogue',name=E.WEAPONS[id].name.toUpperCase();return article?(id==='mola'?'A ':'O ')+name:name;}
    snapshot(){return {version:2,scene:this.scene,slingshot:this.slingshot,cans:this.cans,collected:[...this.collected],redFlag:this.redFlag,time:this.time};}
    setCheckpoint(persist=true){this.checkpointData=this.snapshot();this.checkpoint=true;if(persist)this.event('marketCheckpoint',{checkpoint:this.checkpointData});}
    restore(data){this.slingshot=data.slingshot;this.collected=new Set(data.collected);this.flags=flagIds.filter(id=>this.collected.has(id)).length;this.cans=data.cans;this.redFlag=data.redFlag;this.time=data.time;this.sceneCache={};this.status='playing';this.enter(data.scene);this.player.hp=this.player.maxHp;this.player.inv=1.5;}
    retryCheckpoint(){if(!this.checkpointData)return false;this.restore(this.checkpointData);return true;}
    enter(scene,returning=false){this.enterScene(scene,returning);this.arrangeCans();}
    // Latinhas coloridas do Mercado: o valor segue a dificuldade (altura, esconderijo, esgoto) e o lugar
    // varia um pouco a cada vez que a fase começa (this.canSeed é sorteado ao criar o mundo).
    arrangeCans(){
      if(this.canSeed===undefined)this.canSeed=Math.floor(Math.random()*1e9);
      for(const it of this.level.items){if(it.type!=='can'||it.value)continue;
        const id=String(it.id),r=E.rng(this.canSeed+[...id].reduce((a,ch)=>a*31+ch.charCodeAt(0)|0,7));let tier;
        if(id.startsWith('street-secret-quarto')||id.startsWith('street-secret-beco'))tier=2;
        else if(id.startsWith('street-secret-'))tier=3;
        else if(id.startsWith('sewer-'))tier=it.y<400?2:1;
        else if(id.startsWith('cart-'))tier=r()<.3?1:0;
        else{const h=STREET_GROUND-(it.y+15);tier=E.canTier(h,false);if(h<=6)it.x=Math.max(20,Math.min(STREET_WIDTH-20,Math.round(it.x+(r()*2-1)*40)));}
        if(tier>0&&r()<.2)tier--;
        E.setCan(it,tier);}
    }
    enterScene(scene,returning=false){
      const previous=this.scene;
      if(this.level&&['street','sewer'].includes(previous))this.sceneCache[previous]={level:this.level,bags:this.bags};
      this.scene=scene;this.stageTime=0;this.camera=0;this.cameraY=0;this.shots=[];this.particles=[];this.hazards=[];this.explosions=[];this.supports=[];this.prev={};this.transitionTimer=0;this.nextHazard=1.4;this.lastHint=-10;this.bossDefeated=false;
      this.level={index:0,width:480,height:270,platforms:[{x:0,y:224,w:480,h:70}],items:[],enemies:[]};this.bags=[];
      Object.assign(this.player,{x:45,y:scene==='street'?STREET_GROUND-27:197,vx:0,vy:0,grounded:false,slide:0,jumps:0,shoot:0,inv:1});
      if(scene==='street'){
        this.level.width=STREET_WIDTH;this.level.platforms=[{x:0,y:STREET_GROUND,w:STREET_WIDTH,h:80},...STREET_LEDGES.map(([x,y,w])=>({x,y,w,h:8}))];
        this.level.items=[...(!this.slingshot?[item('street-sling','slingshot',1040,streetItemY(1040,15,48))]:[]),item('street-flag-1','flag',205,75),item('street-flag-2','flag',2485,streetItemY(2485,25)),item('street-flag-far','flag',3900,streetItemY(3900,25)),
          // bandeiras do trecho estendido: telhado do sobrado rosa, toldos da feira, topos das torres
          item('street-flag-4','flag',5200,streetItemY(5200,25,52)),item('street-flag-5','flag',5700,streetItemY(5700,25,139)),item('street-flag-6','flag',6850,streetItemY(6850,25,48)),item('street-flag-7','flag',8450,streetItemY(8450,25,48)),item('street-juice-ext2','juice',7600,STREET_GROUND-16),
          item('street-juice','juice',1010,STREET_GROUND-16),item('street-juice-middle','juice',2360,STREET_GROUND-16),item('street-juice-last','juice',3670,STREET_GROUND-16),item('street-juice-ext','juice',5480,STREET_GROUND-16)];
        const cans=[100,185,230,320,465,590,670,940,1080,1230,1390,1620,1810,2030,2220,2470,2670,2880,3060,3330,3540,3780,3970,
          4230,4380,4520,4690,4850,5060,5210,5380,5560,5730,5900,6080,6260,6420,6580,6740,6900,7060,7230,7400,7560,7720,7880,8040,8200,8360,8520,4150+SACOLAO_SHIFT];
        for(const [i,x]of cans.entries())this.level.items.push(item('street-can-'+i,'can',x,streetItemY(x)));
        // Telhados secretos: fora do caminho principal, com latinhas extras.
        for(const spot of SECRET_ROOFS)for(let k=0;k<spot.cans;k++)this.level.items.push(item(`street-secret-${spot.id}-${k}`,'can',spot.x+12+k*18,spot.y-15));
        this.level.enemies=[770,1120,1530,1910,2290,2670,3030,3530,4000,4400,4800,5250,5700,6100,6420,6800,7200,7700,8100,8450].map((x,i)=>rival(x,i));
        this.bags=[trash(735),trash(1090),trash(1495),trash(1850),trash(2385),trash(2970),trash(3540),trash(4110),trash(4650),trash(5350),trash(6000),trash(6700),trash(7400),trash(8200)];
        if(returning&&this.sceneCache.street){this.level=this.sceneCache.street.level;this.bags=this.sceneCache.street.bags;}
        if(returning){this.player.x=this.returnX??520;this.player.y=STREET_GROUND-27;}
      }else if(scene==='sewer'){
        this.level.height=620;this.level.platforms=[{x:0,y:570,w:480,h:70}];
        for(let i=0;i<10;i++)this.level.platforms.push({x:i%2?250:80,y:525-i*45,w:130,h:10});
        this.player.x=115;this.player.y=138;
        this.level.items=[item('sewer-flag','flag',310,452),item('sewer-juice','juice',230,552)];
        for(let i=0;i<12;i++)this.level.items.push(item('sewer-can-'+i,'can',150+i%6*30,Math.floor(i/6)?552:324));
        if(this.sceneCache.sewer){this.level=this.sceneCache.sewer.level;this.bags=this.sceneCache.sewer.bags;}
        this.award('sewer');
      }else if(scene==='hideout-1'){
        // Quartinho secreto: prateleiras com latinhas, suco no alto.
        this.level.platforms.push({x:110,y:178,w:90,h:8},{x:235,y:140,w:80,h:8},{x:345,y:104,w:95,h:8},{x:262,y:66,w:72,h:8});
        this.player.x=40;this.player.y=197;
        const spots=[[130,178],[160,178],[255,140],[285,140],[360,104],[390,104],[420,104],[278,66],[308,66]];
        this.level.items=spots.map(([x,y],i)=>item('street-secret-quarto-'+i,'can',x,y-15));
        this.level.items.push(item('street-secret-quarto-juice','juice',410,104-16),item('street-secret-quarto-flag','flag',320,66-25));
      }else if(scene==='hideout-2'){
        // Beco dos fundos: pilhas de caixas e uma laje no alto.
        this.level.platforms.push({x:120,y:196,w:60,h:28},{x:190,y:168,w:56,h:56},{x:262,y:134,w:52,h:8},{x:330,y:100,w:120,h:8},{x:60,y:120,w:70,h:8});
        this.player.x=40;this.player.y=197;
        const spots=[[135,196],[205,168],[225,168],[275,134],[345,100],[370,100],[395,100],[420,100],[75,120],[100,120]];
        this.level.items=spots.map(([x,y],i)=>item('street-secret-beco-'+i,'can',x,y-15));
        this.level.items.push(item('street-secret-beco-juice','juice',430,100-16),item('street-secret-beco-flag','flag',105,120-25));
      }else if(scene==='cart'){
        this.level.width=1950;this.cartMode='boarding';this.cartLane=1;this.cartX=35;this.player.x=35;this.player.y=150;
        this.cartObstacles=[];
        for(let i=0;i<12;i++)this.cartObstacles.push({x:360+i*118,lane:(i*2+1)%3,w:28,h:25,hit:false});
        for(let i=0;i<15;i++)this.level.items.push(item('cart-can-'+i,'can',250+i*100,[100,150,200][i%3]));
      }else if(scene==='mariana'){
        this.level.enemies=[{kind:'teca',name:'Teca • Jovem Aprendiz',x:116,y:105,w:29,h:78,hp:9,maxHp:9,hit:0,boss:true,visible:false,cycle:0,shoot:.7,dir:-1}];
        this.player.x=65;
      }else if(scene==='warehouse'){
        this.level.enemies=[{kind:'neymar',name:'Neymar',x:250,y:32,w:18,h:30,hp:9,maxHp:9,hit:0,boss:true,dir:1,shoot:1.1,fall:0}];
        this.supports=[110,240,370].map(x=>({x,y:137,w:14,h:52,hp:3,maxHp:3,hit:0}));
      }else if(scene==='unloading'){
        this.player.x=225;this.player.y=225;this.nextHazard=1;
      }else if(scene==='garage'){
        this.player.x=95;this.player.y=214;this.player.grounded=true;
        this.level.enemies=[{kind:'maneco',name:'Seu Maneco',x:225,y:86,w:30,h:44,hp:24,maxHp:24,hit:0,boss:true,dir:-1,shoot:1.5,truck:4.5,exposed:0}];
        this.bags=[trash(170,110),trash(280,110)];this.bagTimer=0;
      }else if(scene==='rescue'){
        this.redFlag=true;this.player.x=70;this.player.y=197;this.rescue={phase:'opening',line:0,shown:0,wait:0,exit:0,pressed:true};
      }
      for(const it of this.level.items)it.taken=this.collected.has(it.id);
      this.flags=flagIds.filter(id=>this.collected.has(id)).length;
      this.event('scene',{name:SCENES[scene],scene});
    }
    fire(input){
      const p=this.player,c=this.character;if(p.shoot>0)return;
      let target=input.aim;
      const weapon=E.WEAPONS[c.weapon||'badogue'],canAim=this.slingshot&&weapon.aim;
      if(canAim&&!target){
        const candidates=this.scene==='warehouse'?this.supports.filter(s=>s.hp>0):this.scene==='garage'&&this.boss?.exposed<=0?this.bags.filter(b=>!b.exploded):this.level.enemies.filter(e=>e.hp>0&&e.visible!==false);
        const nearest=candidates.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
        if(nearest&&Math.abs(nearest.x-p.x)<440)target={x:nearest.x+nearest.w/2,y:nearest.y+nearest.h/2};
      }
      let dx=p.dir,dy=0;const x=p.x+p.w/2,y=p.y+12;
      if(canAim&&target){dx=target.x-x;dy=target.y-y;const length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;if(Math.abs(dx)>.05)p.dir=dx>0?1:-1;}
      // Cada personagem ataca só com o próprio item (badogue, pião, mola ou ioiô) depois de achá-lo na laje; antes, sonhos.
      if(this.slingshot){const made=E.playerShot(c,{...this.upgrades,badogue:true},x,y,dx,dy);made.shot.special=true;p.shoot=made.cooldown;this.shots.push(made.shot);}
      else{p.shoot=.34-(this.upgrades.power||0)*.04;this.shots.push({x:x+dx*10,y:y+dy*10,w:5,h:5,vx:dx*255,vy:0,life:1,enemy:false,damage:1+(this.upgrades.power||0),sling:false});}
      this.event('shoot');
    }
    enemyShot(e,kind='expired',speed=110){
      const p=this.player,dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy)||1;
      this.shots.push({x:e.x+e.w/2,y:e.y+12,w:kind==='box'?18:9,h:kind==='box'?18:9,vx:dx/len*speed,vy:dy/len*speed,gravity:kind==='box'?55:0,life:5,enemy:true,kind});
    }
    strike(e,damage,source='sling'){
      if(e.hp<=0||e.hit>0)return;
      if(e.kind==='teca'&&!e.visible)return;
      if(e.kind==='neymar'){this.hint('As caixas protegem Neymar. Acerte os suportes amarelos!');return;}
      if(e.kind==='maneco'&&source!=='explosion'&&e.exposed<=0){this.hint('Maneco está protegido! Exploda o saco de lixo perto dele.');return;}
      if(e.kind==='maneco'&&source==='explosion')e.exposed=6;
      e.hp=Math.max(0,e.hp-damage);e.hit=.18;this.burst(e.x+e.w/2,e.y+12,'#efc16c');this.event('enemyHit');
      if(e.hp>0)return;
      if(!e.boss){this.cans+=10;this.event('enemyDown');return;}
      this.transitionTimer=1.4;
      if(e.kind==='teca')this.award('mariana');
      if(e.kind==='maneco'){this.award('maneco');this.cans+=100;this.redFlag=true;this.bossDefeated=true;this.event('hint',{text:'Grande bandeira vermelha conquistada! +100 latinhas. A garagem está abrindo…'});}
    }
    explode(bag){
      if(bag.exploded)return;bag.exploded=true;const x=bag.x+10,y=bag.y+10;
      this.explosions.push({x,y,life:.45,radius:82});this.burst(x,y,'#ffba63',24);this.event('explosion');
      for(const e of this.level.enemies)if(e.hp>0&&Math.hypot(e.x+e.w/2-x,e.y+e.h/2-y)<88)this.strike(e,4,'explosion');
      if(Math.hypot(this.player.x+7-x,this.player.y+15-y)<53)this.hit();
      for(const other of this.bags)if(!other.exploded&&Math.hypot(other.x-bag.x,other.y-bag.y)<70)this.explode(other);
    }
    updateShots(dt){
      for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=(s.gravity||0)*dt;s.life-=dt;if(s.life<=0)continue;
        if(s.enemy){if(overlap(s,this.player)){this.hit();s.life=0;}continue;}
        let spent=false;
        for(const b of this.bags)if(!b.exploded&&overlap(s,b)){this.explode(b);s.life=0;spent=true;break;}
        if(spent)continue;
        if(s.returns&&s.maxLife-s.life>s.returns&&!s.back){s.back=true;s.vx=-s.vx;s.vy=-s.vy;}
        if(s.back&&overlap(s,this.player)){s.life=0;continue;}
        if(this.scene==='warehouse'&&s.special){for(const support of this.supports){if(support.hp>0&&overlap(s,support)){if(support.hit<=0){support.hp=Math.max(0,support.hp-s.damage);support.hit=.18;this.burst(support.x,support.y+20,'#d9ac62');}s.life=0;spent=true;break;}}}
        if(spent)continue;
        for(const e of this.level.enemies)if(e.hp>0&&e.visible!==false&&overlap(s,e)&&!s.hitIds?.includes(e)){if(!e.boss||s.special)this.strike(e,s.damage);if(s.pierce||s.returns)s.hitIds.push(e);else{s.life=0;break;}}
      }
      this.shots=this.shots.filter(s=>s.life>0);
    }
    collect(dt=1/60){
      const p=this.player;
      for(const it of this.level.items){if(it.taken)continue;const range=4;if(it.type==='can'&&this.upgrades.magnet)E.magnetPull(it,p,dt);
        if(!overlap({x:p.x-range,y:p.y-range,w:p.w+range*2,h:p.h+range*2},it))continue;
        it.taken=true;this.collected.add(it.id);
        if(it.type==='slingshot'){this.slingshot=true;const name=E.WEAPONS[this.character.weapon||'badogue'].name;this.event('hint',{text:`${name} encontrad${this.character.weapon==='mola'?'a':'o'}! ${E.WEAPONS[this.character.weapon||'badogue'].aim?'Mire com o mouse e clique para atacar.':'Chegue perto e ataque.'} Leve até o Sacolão.`});}
        if(it.type==='flag'){this.flags=flagIds.filter(id=>this.collected.has(id)).length;this.event('flag');if(this.flags===FLAG_TOTAL)this.award('flags');}
        if(it.type==='can'){const v=it.value||5;this.cans+=v;this.event('can',{value:v,color:it.color});this.popup(it.x+4,it.y,'+'+v,it.color);}
        if(it.type==='juice'){p.hp=Math.min(p.maxHp,p.hp+2);this.event('juice');}
        this.burst(it.x,it.y,'#e9ce76');
      }
    }
    movement(dt,input){
      const p=this.player,c=this.character,axis=(input.right?1:0)-(input.left?1:0),press=k=>input[k]&&!this.prev[k];
      if(this.scene==='garage'){
        const vertical=(input.down?1:0)-(input.up||input.jump?1:0),length=Math.hypot(axis,vertical)||1;
        p.vx=axis*c.speed/length;p.vy=0;p.grounded=true;p.slide=0;p.yardMoving=!!(axis||vertical);p.vertical=Math.abs(vertical)>Math.abs(axis)?vertical:0;
        if(axis)p.dir=axis;
        p.x=clamp(p.x+p.vx*dt,12,454);p.y=clamp(p.y+vertical*c.speed/length*dt,123,232);
        return;
      }
      if(axis)p.dir=axis;
      if(press('jump')&&(p.grounded||(c.id==='jana'&&p.jumps<2))){p.vy=-c.jump;p.grounded=false;p.jumps++;this.event('jump');}
      if(press('slide')&&p.grounded&&p.slideCooldown<=0){p.slide=c.id==='luketa'?.36:.25;p.slideCooldown=.8;}
      p.vx=p.slide>0?p.dir*265:axis*c.speed;p.x=clamp(p.x+p.vx*dt,0,this.level.width-p.w);
      const oldBottom=p.y+p.h;p.vy+=980*dt;p.y+=p.vy*dt;p.grounded=false;
      for(const s of this.level.platforms)if(p.vy>=0&&oldBottom<=s.y+1&&p.y+p.h>=s.y&&p.x+p.w>s.x&&p.x<s.x+s.w){p.y=s.y-p.h;p.vy=0;p.grounded=true;p.jumps=0;}
      if(p.y>this.level.height+40){this.player.hp=0;this.status='dead';this.event('dead');}
      if(this.scene==='sewer'&&p.y>535&&(p.x<55||p.x>405)){this.hit();}
      for(const e of this.level.enemies){if(e.hp<=0||e.visible===false)continue;
        if(overlap(p,e)){if(!e.boss&&p.vy>0&&oldBottom<e.y+12){this.strike(e,2,'stomp');p.vy=-270;}else if(!e.boss&&p.slide>0)this.strike(e,2,'slide');else this.hit();}
      }
    }
    // variant alterna as cores dos caminhões (vermelho/roxo).
    // Perspectiva: caminhões crescem ao se aproximar (pátio) ou ficam menores na faixa de trás (garagem).
    // A colisão acompanha o tamanho desenhado.
    truckScale(bottom){return clamp(.45+.55*(bottom-40)/230,.45,1.08);}
    perspectiveTruck(h){const bottom=h.y+h.h,s=this.truckScale(bottom);h.w=72*s;h.h=120*s;h.x=h.cx-h.w/2;h.y=bottom-h.h;h.scale=s;}
    spawnTruck(x,warning=1.35){this.trucks=(this.trucks||0)+1;const h={kind:'truck',x,cx:x+24,y:-95,w:48,h:58,warning,vy:210,life:5,variant:this.trucks%2};this.perspectiveTruck(h);h.y=-95;this.hazards.push(h);}
    spawnYardTruck(){
      const right=this.random()<.5,y=this.player.y+this.player.h/2<190?145:200;
      // Caminhão de lado em tamanho real; a colisão fica só na faixa das rodas (34 px) para não atingir a outra pista.
      this.trucks=(this.trucks||0)+1;const s=y<190?.84:1,bottom=y+38;this.hazards.push({kind:'truck',sideways:true,x:right?-170:490,y:bottom-34*s,w:150*s,h:34*s,drawH:72*s,warning:1.5,vx:(right?205:-205)*s,vy:0,life:4,variant:this.trucks%2,scale:s});
    }
    updateHazards(dt){
      for(const h of this.hazards){if(h.warning>0){h.warning-=dt;continue;}h.life-=dt;h.y+=h.vy*dt;h.x+=(h.vx||0)*dt;if(h.cx!==undefined)this.perspectiveTruck(h);
        if(overlap(this.player,h))this.hit(h.kind==='truck'?2:1);
      }
      this.hazards=this.hazards.filter(h=>h.life>0&&h.y<360&&h.x>-200&&h.x<600);
    }
    updateEnemies(dt){
      const p=this.player;
      for(const e of this.level.enemies){e.hit=Math.max(0,e.hit-dt);if(e.hp<=0)continue;
        if(e.kind==='rival'){e.x+=e.dir*27*dt;if(e.x<e.origin-38)e.dir=1;if(e.x>e.origin+38)e.dir=-1;e.shoot-=dt;if(e.shoot<=0&&Math.abs(p.x-e.x)<190){e.shoot=2.5;this.enemyShot(e);}}
        if(e.kind==='teca'){
          e.cycle-=dt;
          if(e.cycle<=0){e.visible=!e.visible;e.cycle=e.visible?2.2:1.05;if(e.visible){const slots=[105,230,355];let slot=Math.floor(this.random()*3);if(slots[slot]===e.x)slot=(slot+1)%3;e.x=slots[slot];e.shoot=.7;}}
          if(e.visible){e.shoot-=dt;if(e.shoot<=0){e.shoot=.85;this.enemyShot(e,'fruit',120);}}
        }
        if(e.kind==='neymar'){
          for(const s of this.supports)s.hit=Math.max(0,s.hit-dt);
          e.hp=this.supports.reduce((sum,s)=>sum+s.hp,0);
          if(e.hp<=0){e.fall=1;this.award('neymar');this.transitionTimer=1.6;continue;}
          e.x+=e.dir*70*dt;if(e.x>405)e.dir=-1;if(e.x<65)e.dir=1;e.shoot-=dt;
          if(e.shoot<=0){e.shoot=.85+this.random()*.45;const size=[14,22,32][Math.floor(this.random()*3)];this.shots.push({x:e.x,y:65,w:size,h:size,vx:(p.x-e.x)*.32,vy:25,gravity:180,life:5,enemy:true,kind:'box'});}
        }
        if(e.kind==='maneco'){
          e.exposed=Math.max(0,e.exposed-dt);e.x+=e.dir*24*dt;if(e.x<205)e.dir=1;if(e.x>255)e.dir=-1;
          e.shoot-=dt;e.truck-=dt;
          if(e.shoot<=0){e.shoot=1.2;e.throwT=.45;this.enemyShot(e,this.random()>.5?'box':'expired',125);}e.throwT=Math.max(0,(e.throwT||0)-dt);
          if(e.truck<=0){e.truck=4.2;this.spawnYardTruck();this.event('hint',{text:'Buzina! Use ↑ / ↓ para sair da faixa. Os caminhões cruzam pelas laterais!'});}
          if(this.bags.every(b=>b.exploded)){this.bagTimer+=dt;if(this.bagTimer>5.5){this.bags=[trash(170,110),trash(280,110)];this.bagTimer=0;this.event('hint',{text:'Novos sacos de lixo caíram das pilhas.'});}}
        }
      }
    }
    updateCart(dt,input){
      const p=this.player;
      if(this.cartMode==='boarding'){
        p.x=35+Math.min(1,this.stageTime/1.2)*65;p.y=155-Math.sin(Math.min(1,this.stageTime/1.2)*Math.PI)*30;
        if(this.stageTime>=1.2){this.cartMode='riding';this.cartX=100;this.setCheckpoint(false);this.event('hint',{text:'Dentro do carrinho! ↑ / ↓ ou W / S para mudar de corredor.'});}
      }else if(this.cartMode==='riding'){
        if((input.up||input.jump)&&!(this.prev.up||this.prev.jump))this.cartLane=Math.max(0,this.cartLane-1);
        if(input.down&&!this.prev.down)this.cartLane=Math.min(2,this.cartLane+1);
        this.cartX+=dt*(input.left?76:input.right?125:100);p.x=this.cartX;p.y+=( [105,155,205][this.cartLane]-p.y)*Math.min(1,dt*12);
        for(const o of this.cartObstacles){const box={x:o.x,y:[112,162,212][o.lane],w:o.w,h:o.h};if(!o.hit&&overlap({x:p.x-6,y:p.y,w:32,h:28},box)){o.hit=true;this.hit();p.vy=0;this.burst(o.x,box.y,'#bb8c50');}}
        this.collect(dt);
        if(this.cartX>1840){this.cartMode='leaving';this.exitTime=0;this.event('hint',{text:'Fim do corredor. Luketa sai do carrinho para enfrentar Teca.'});}
      }else{this.exitTime+=dt;p.x+=dt*35;p.y=197-Math.sin(Math.min(this.exitTime,1)*Math.PI)*36;if(this.exitTime>1.2){this.enter('mariana');this.setCheckpoint(false);}}
      this.camera=clamp(p.x-145,0,this.level.width-480);
    }
    checkSecretRoofs(){
      const p=this.player;if(!p.grounded)return;this.secretRoofs??=new Set();
      const spot=SECRET_ROOFS.find(r=>Math.abs(p.y+p.h-r.y)<2&&p.x+p.w>r.x&&p.x<r.x+r.w);
      if(spot&&!this.secretRoofs.has(spot.id)){this.secretRoofs.add(spot.id);this.event('hint',{text:`Telhado secreto! (${this.secretRoofs.size}/${SECRET_ROOFS.length})`});}
    }
    interact(input){
      const p=this.player;if(!input.interact||this.prev.interact)return;
      if(this.scene==='street'){
        if(Math.abs(p.x-880)<50&&p.y>STREET_GROUND-29){this.returnX=520;this.enter('sewer');return;}
        const door=SECRET_DOORS.find(d=>Math.abs(p.x+p.w/2-d.x)<16&&p.y>STREET_GROUND-29);
        if(door){this.returnX=door.x-p.w/2;this.enter(door.scene);return;}
        if(p.x>4340+SACOLAO_SHIFT){if(!this.slingshot){this.hint(`O Sacolão está fechado! Volte à laje e pegue ${this.itemLabel().toLowerCase()}.`);return;}this.enter('cart');this.setCheckpoint(false);return;}
      }
      if(this.scene==='sewer'&&p.x>60&&p.x<220&&p.y<175){this.enter('street',true);return;}
      if(this.scene.startsWith('hideout')&&p.x<70&&p.grounded){this.enter('street',true);return;}
      if(this.scene==='unloading'&&this.stageTime>=22&&p.x>390){this.enter('garage');this.setCheckpoint(true);}
    }
    step(dt,input={}){
      if(this.popups)this.popups=this.popups.filter(p=>(p.t+=dt)<.9);
      if(this.status!=='playing')return;dt=Math.min(dt,1/30);this.time+=dt;this.stageTime+=dt;
      const p=this.player;p.inv=Math.max(0,p.inv-dt);p.shoot=Math.max(0,p.shoot-dt);p.slide-=dt;p.slideCooldown-=dt;this.aim=input.aim||null;
      if(this.scene==='rescue'){
        // Garagem abre (2 s), Luketa corre até Tuca (2 s), conversa (toque/E/Espaço avança), os dois saem correndo (3 s).
        const r=this.rescue||(this.rescue={phase:'opening',line:0,shown:0,wait:0,exit:0,pressed:true}),t=this.stageTime;
        const press=!!(input.advance||input.interact||input.jump||input.shoot),tap=press&&!r.pressed;r.pressed=press;
        if(r.phase==='opening'||r.phase==='approach'){r.phase=t<2?'opening':t<4?'approach':'talk';p.x=t<2?70:Math.min(300,70+(t-2)*115);}
        else if(r.phase==='talk'){
          const line=RESCUE_LINES[r.line];
          if(r.shown<line.text.length)r.shown=Math.min(line.text.length,r.shown+dt*RESCUE_CPS);else r.wait+=dt;
          if(tap&&r.shown<line.text.length)r.shown=line.text.length;
          else if(tap||r.wait>RESCUE_AUTO){r.line++;r.shown=0;r.wait=0;if(r.line>=RESCUE_LINES.length){r.phase='exit';r.line=RESCUE_LINES.length-1;}}
        }else{r.exit+=dt;p.x=300+r.exit*105;if(r.exit>=3){this.status='won';this.event('win');}}
        return;
      }
      if(this.scene==='cart')this.updateCart(dt,input);
      else if(this.scene==='unloading'){
        p.vx=((input.right?1:0)-(input.left?1:0))*145;if(p.vx)p.dir=p.vx>0?1:-1;
        {const v=(input.down?1:0)-(input.up||input.jump?1:0);p.vertical=v&&!p.vx?v:0;p.x=clamp(p.x+p.vx*dt,12,450);p.y=clamp(p.y+v*115*dt,95,230);}p.vy=0;
        this.nextHazard-=dt;
        if(this.stageTime<11&&this.nextHazard<=0){this.nextHazard=1.8;this.spawnTruck([52,152,252,352][Math.floor(this.stageTime/1.8)%4]);}
        else if(this.stageTime>=11&&this.stageTime<20&&this.nextHazard<=0){this.nextHazard=1.4;const left=Math.floor(this.stageTime)%2===0;this.hazards.push({kind:'pile',x:left?-45:475,y:115+this.random()*90,w:55,h:37,vx:left?115:-115,vy:15,warning:1.1,life:5});}
        if(this.stageTime>=22)this.hazards=[];this.updateHazards(dt);this.interact(input);
      }else{
        this.movement(dt,input);
        if(this.status!=='playing')return;
        if(input.shoot)this.fire(input);
        this.collect(dt);if(this.scene==='street')this.checkSecretRoofs();this.updateEnemies(dt);this.updateShots(dt);this.updateHazards(dt);
        if(this.status!=='playing')return;
        if(this.transitionTimer>0){this.transitionTimer-=dt;if(this.transitionTimer<=0){
          if(this.scene==='mariana'){this.enter('warehouse');this.player.hp=this.player.maxHp;this.setCheckpoint(true);}
          else if(this.scene==='warehouse'){this.enter('unloading');this.player.hp=this.player.maxHp;this.setCheckpoint(true);}
          else if(this.scene==='garage'){if((this.upgrades.completed||0)>=1){this.status='won';this.event('win');}else{this.enter('rescue');this.setCheckpoint(true);}}
        }}
        if(this.status==='playing')this.interact(input);
        this.camera=clamp(p.x-175,0,Math.max(0,this.level.width-480));this.cameraY=clamp(p.y-(this.scene==='street'?40:125),this.scene==='street'?-56:0,Math.max(0,this.level.height-270));
      }
      for(const f of this.particles){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=220*dt;f.life-=dt;}this.particles=this.particles.filter(f=>f.life>0);
      for(const x of this.explosions)x.life-=dt;this.explosions=this.explosions.filter(x=>x.life>0);
      this.prev={...input};
    }
  }
  const api={MarketWorld,ACHIEVEMENTS,SCENES,cleanCheckpoint,FLAG_TOTAL,RESCUE_LINES,STREET_LEDGES,STREET_SEGMENTS,STREET_WIDTH,SECRET_ROOFS,SECRET_DOORS,BASE_LEDGES};if(typeof module!=='undefined')module.exports=api;root.EaiMarket=api;
})(typeof window!=='undefined'?window:globalThis);
