(function(root){
  'use strict';
  const CHARACTERS = [
    {id:'luketa',name:'Luketa',tag:'O CORAÇÃO DA EQUIPE',description:'Badogue: acerta de longe. Desliza mais longe.',weapon:'badogue',speed:136,jump:355,skin:'#8b4e32',hair:'#282326',pants:'#5d9ca9',shoes:'#dbe3d1',unlock:0},
    {id:'tuca',name:'Tuca',tag:'NINGUÉM SEGURA',description:'Pião: ataque de perto, o mais forte. Corre mais.',weapon:'peao',speed:161,jump:355,skin:'#c58750',hair:'#aa4d33',pants:'#606f83',shoes:'#443c32',unlock:1},
    {id:'jana',name:'Jana',tag:'SEMPRE UM PASSO À FRENTE',description:'Mola maluca: distância média e se pendura nos ganchos. Pulo duplo.',weapon:'mola',speed:136,jump:345,skin:'#99563b',hair:'#38282a',pants:'#6b8d9a',shoes:'#ac5138',unlock:2},
    {id:'lea',name:'Lea',tag:'LÁ NO ALTO',description:'Ioiô: vai e volta a meia distância e se balança nos ganchos. Salta mais alto.',weapon:'ioio',speed:140,jump:400,skin:'#865039',hair:'#30282c',pants:'#788caa',shoes:'#e8864c',unlock:3}
  ];
  // Item especial de ataque de cada Canário (GDD, dez/2026).
  // range = distância aproximada em px; damage soma o bônus de 'power' da oficina.
  const WEAPONS = {
    badogue:{name:'Badogue',speed:360,life:1.9,w:5,h:5,damage:1,cooldown:.34,aim:true},
    peao:{name:'Pião',speed:210,life:.24,w:13,h:13,damage:3,cooldown:.44,pierce:true},
    mola:{name:'Mola maluca',speed:320,life:.48,w:10,h:8,damage:1,cooldown:.36,aim:true,retract:true},
    ioio:{name:'Ioiô',speed:290,life:.8,w:8,h:8,damage:1,cooldown:.42,aim:true,returns:.38}
  };
  function playerShot(character,upgrades,x,y,dx,dy){
    const id=character.weapon||'badogue',wpn=WEAPONS[id],power=upgrades.power||0;
    // Antes de achar o item especial (laje do Mercado), todo mundo arremessa sonhos.
    // upgrades.badogue = itens especiais liberados (fica true ao terminar o Mercado).
    if(!upgrades.badogue)return {shot:{x:x+dx*10,y:y+dy*10,w:7,h:6,vx:dx*270,vy:0,life:1.15,enemy:false,damage:1+power,sling:false},cooldown:.36-power*.055};
    return {shot:{x:x+dx*10-wpn.w/2,y:y+dy*10-wpn.h/2,w:wpn.w,h:wpn.h,vx:dx*wpn.speed,vy:dy*wpn.speed,life:wpn.life,maxLife:wpn.life,enemy:false,damage:wpn.damage+power*(id==='peao'?2:1),weapon:id,sling:id==='badogue',pierce:!!wpn.pierce,returns:wpn.returns,hitIds:[]},cooldown:wpn.cooldown-power*.04};
  }
  // Ímã de latinhas: latinhas por perto voam até o personagem, cada vez mais rápido.
  const MAGNET_RADIUS=72;
  function magnetPull(item,p,dt){
    const cx=p.x+p.w/2,cy=p.y+p.h/2,dx=cx-(item.x+item.w/2),dy=cy-(item.y+item.h/2),d=Math.hypot(dx,dy);
    if(!item.pull&&d>MAGNET_RADIUS)return;
    item.pull=true;item.pullSpeed=(item.pullSpeed||70)+520*dt;const step=Math.min(d,item.pullSpeed*dt);
    if(d>0){item.x+=dx/d*step;item.y+=dy/d*step;}
  }
  const LEVELS = [
    {name:'O Mercado',area:'FEIRINHA DA COMUNIDADE',boss:'Seu Maneco',team:'Turma da Rua de Baixo',color:'#d66a48',sky:'#a8cbc0',light:'#f3d989',theme:'market',rescue:1,story:'Atravesse a longa rua da comunidade. Pegue o badoque na laje, explore o esgoto secreto, passe pelo Sacolão e vença Teca, Neymar e Seu Maneco para resgatar Tuca.'},
    {name:'Escola Pública',area:'TERRITÓRIO DAS VALESKAS',boss:'Juju',team:'As Valeskas',color:'#df7297',sky:'#e0bb9a',light:'#f5d78f',theme:'school',rescue:2,story:'Jana está na Escola Pública, território das Valeskas. Atravesse o corredor, o refeitório e a quadra recolhendo bandeiras, enfrente Michelly numa batalha de dança na sala de aula e Juju no teatro para libertá-la.'},
    {name:'O Campinho',area:'BOLA NO PÉ, OLHO NAS PISTAS',boss:'Talinho',team:'Os Craques',color:'#5d9cba',sky:'#9cc8cd',light:'#f6e4a8',theme:'field',rescue:3,story:'Lea está no campinho da Pocinha. Enfrente os Craques e Talinho para reunir os quatro Canários.'},
    {name:'Topo do Morro',area:'A ÚLTIMA ESTRELA',boss:'Vadinho',team:'Equipe do Topo',color:'#a38abe',sky:'#8c9cae',light:'#ecc58f',theme:'rooftop',rescue:null,story:'A Batalha das Estrelas termina lá em cima. Suba o morro pulando de laje em laje, cuidado com os vãos entre as casas, junte as últimas 10 bandeiras e vença Vadinho no topo para conquistar a Estrela.'}
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function cleanSave(raw){
    const n=(v,max)=>Number.isFinite(v)?clamp(Math.floor(v),0,max):0;
    const completed=n(raw?.completed,LEVELS.length),oldBest=raw?.best||[],bestOrder=raw?.campaignVersion===2?[0,1,2,3]:[0,3,2,4];
    return {campaignVersion:2,completed,selected:n(raw?.selected,3),cans:n(raw?.cans,99999),power:n(raw?.power,2),armor:n(raw?.armor,1),magnet:n(raw?.magnet,1),jump:n(raw?.jump,2),badogue:raw?.badogue===true||completed>0,seenOpening:raw?.seenOpening===true,best:Array.from({length:LEVELS.length},(_,i)=>n(oldBest[bestOrder[i]],999999)),achievements:Array.isArray(raw?.achievements)?[...new Set(raw.achievements.filter(a=>['sewer','flags','mariana','neymar','maneco','michelly','juju'].includes(a)))]:[],marketCheckpoint:root.EaiMarket?.cleanCheckpoint(raw?.marketCheckpoint)||null,schoolCheckpoint:['yard','classroom','theater'].includes(raw?.schoolCheckpoint)?raw.schoolCheckpoint:null};
  }
  // Fases 2-4: dois blocos de 2.400 px (o segundo espelhado), 10 bandeiras, checkpoint no meio e chefe no fim.
  const HALF=2400,LEVEL_WIDTH=HALF*2,FLAG_TOTAL=10;
  const BASE_GROUND=[[0,760],[824,1464],[1536,2400]];
  // Lajes do bloco original; as duas últimas são as lajes altas das bandeiras extras.
  const HOOKS=[[792,92],[1500,92],[1140,48],[2150,84]],HOOK_CANS=[[1120,14],[1136,8],[1152,14],[2130,34],[2146,28],[2162,34]];
  const BASE_LEDGES=[[185,185,75],[340,174,130],[560,169,90],[720,177,120],[920,178,100],[1040,135,100],[1200,178,100],[1410,174,170],[1665,178,100],[1795,139,90],[1940,179,80],[600,125,60],[1110,95,60]];
  const BASE_FLAGS=[395,620,1120,1450,1830];
  const BASE_CANS=[120,210,245,355,390,580,620,700,850,945,980,1070,1105,1225,1260,1370,1440,1500,1600,1690,1730,1810,1850,1970,2040];
  const mirror=(x,w=0)=>LEVEL_WIDTH-(x+w);
  const SCHOOL_ZONES=[{id:'corredor',x:0,w:1600},{id:'refeitorio',x:1600,w:1600},{id:'quadra',x:3200,w:1600}];
  // Topo do Morro: subida pelas lajes das casas. Cada laje é [x, largura, altura do piso]; entre elas, vãos.
  // A subida vai do chão (224) até a laje do topo (122), onde está o Vadinho e a chegada.
  const MORRO_ROOFS=[[0,420,224],[468,300,210],[820,260,196],[1124,320,184],[1500,240,198],[1788,300,180],[2144,260,166],
    [2452,400,174],[2904,300,160],[3260,260,148],[3568,280,158],[3892,300,138],[4244,556,122]];
  function createMorro(){
    const platforms=MORRO_ROOFS.map(([x,w,y],i)=>({x,y,w,h:270-y+10,roof:i}));
    const items=[],enemies=[],hooks=[];
    MORRO_ROOFS.forEach(([x,w,y],i)=>{
      if(i>0&&i<12){const lx=Math.round(x+w*.35);platforms.push({x:lx,y:y-52,w:70,h:12});
        if(i<=10)items.push({type:'flag',x:lx+29,y:y-52-25,w:12,h:25,taken:false});}
      for(let k=1;k<=3;k++)items.push({type:'can',x:Math.round(x+w*k/4),y:y-16,w:8,h:12,id:'m'+i+'-'+k,taken:false});
      if([3,7,10].includes(i))items.push({type:'juice',x:x+w-40,y:y-17,w:9,h:16,taken:false});
      if(i>=1&&i<=10)enemies.push({x:x+w/2,y:y-26,w:16,h:26,origin:x+w/2,dir:i%2?1:-1,hp:3,hit:0,shoot:2+(i%5)*.4,boss:false});
    });
    // Ganchos sobre os primeiros vãos (Jana se pendura, Lea se balança) com latinhas bônus acima.
    for(const i of [0,1,3]){const [x,w,y]=MORRO_ROOFS[i],next=MORRO_ROOFS[i+1],hx=Math.round((x+w+next[0])/2),hy=Math.min(y,next[2])-118;
      hooks.push({x:hx,y:hy});for(const dx of [-16,0,16])items.push({type:'can',x:hx+dx-4,y:hy-40,w:8,h:12,id:'hook-m'+hx+dx,taken:false,bonus:true});}
    items.push({type:'special',x:250,y:204,w:16,h:16,taken:false});
    const top=MORRO_ROOFS[MORRO_ROOFS.length-1];
    enemies.push({x:LEVEL_WIDTH-220,y:top[2]-44,w:27,h:44,origin:LEVEL_WIDTH-220,dir:-1,hp:14,maxHp:14,hit:0,shoot:1.4,boss:true});
    return {index:3,width:LEVEL_WIDTH,platforms,items,enemies,hooks,flagTotal:FLAG_TOTAL,checkpointX:2470,finishX:LEVEL_WIDTH-110,finishY:top[2],schoolDoorX:LEVEL_WIDTH-100,morro:true};
  }
  // Latinhas coloridas: quanto mais difícil de pegar, mais vale. A cada vez que a fase começa,
  // as latinhas mudam um pouco de lugar (sem sair da laje/plataforma onde estão) e podem trocar de cor.
  const CAN_COLORS=[['vermelha',5],['rosa',10],['verde',15],['azul',20]];
  function rng(seed){let s=(seed*2654435761)>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)%100000)/100000;};}
  function canTier(height,bonus){if(bonus)return 3;return height<=6?0:height<=60?1:height<=110?2:3;}
  function setCan(item,tier){const [color,value]=CAN_COLORS[tier];item.color=color;item.value=value;item.tier=tier;return item;}
  function arrangeCans(level,seed){
    const random=rng(seed),grounds=level.platforms.filter(p=>p.h>20);
    const groundAt=x=>grounds.filter(p=>x>=p.x&&x<=p.x+p.w).sort((a,b)=>b.y-a.y)[0];
    for(const it of level.items){if(it.type!=='can')continue;
      const support=level.platforms.filter(p=>Math.abs(p.y-(it.y+16))<3&&it.x+4>=p.x&&it.x+4<=p.x+p.w)[0];
      if(support&&!it.bonus){const room=Math.min(34,support.w/2-10);if(room>2)it.x=Math.max(support.x+3,Math.min(support.x+support.w-11,Math.round(it.x+(random()*2-1)*room)));}
      const ground=groundAt(it.x+4),height=(ground?ground.y:224)-(it.y+16);
      let tier=canTier(height,it.bonus);if(tier>0&&!it.bonus&&random()<.2)tier--; // às vezes uma mais barata no lugar difícil
      setCan(it,tier);}
    return level;
  }
  function createLevel(index,seed=Math.floor(Math.random()*1e9)){return arrangeCans(buildLevel(index),seed);}
  function buildLevel(index){
    if(index===3)return createMorro();
    const platforms=[];
    // A Escola é coberta: chão contínuo dividido em corredor, refeitório e quadra (estes dois têm piso próprio na arte).
    if(index===1)SCHOOL_ZONES.forEach(z=>platforms.push({x:z.x,y:224,w:z.w,h:70,zone:z.id}));
    else for(const [a,b] of BASE_GROUND){platforms.push({x:a,y:224,w:b-a,h:70});platforms.push({x:mirror(b),y:224,w:b-a,h:70});}
    for(const [x,y,w] of BASE_LEDGES){platforms.push({x,y,w,h:12});platforms.push({x:mirror(x,w),y,w,h:12});}
    const surface=x=>platforms.filter(p=>x>=p.x&&x<=p.x+p.w).sort((a,b)=>a.y-b.y)[0];
    const items=[];
    [...BASE_CANS,...BASE_CANS.map(x=>mirror(x,8))].forEach((x,i)=>items.push({type:'can',x,y:(surface(x)?.y||224)-16,w:8,h:12,id:i,taken:false}));
    // A Escola guarda 2 das 10 bandeiras para as batalhas de dança (Michelly e Juju).
    const flagXs=[...BASE_FLAGS,...BASE_FLAGS.map(x=>mirror(x,12))].slice(0,index===1?FLAG_TOTAL-2:FLAG_TOTAL);
    flagXs.forEach(x=>items.push({type:'flag',x,y:(surface(x)?.y||224)-25,w:12,h:25,taken:false}));
    [660,1320,2000].flatMap(x=>[x,mirror(x,9)]).forEach(x=>items.push({type:'juice',x,y:207,w:9,h:16,taken:false}));
    // Ganchos onde a Jana se pendura com a mola (e a Lea se balança com o ioiô): dois sobre os buracos e dois altos, com latinhas bônus por cima.
    const hooks=[];
    for(const [x,y] of HOOKS){hooks.push({x,y});hooks.push({x:mirror(x),y});}
    for(const [x,y] of HOOK_CANS){items.push({type:'can',x,y,w:8,h:12,id:'hook-'+x,taken:false,bonus:true});items.push({type:'can',x:mirror(x,8),y,w:8,h:12,id:'hook-m'+x,taken:false,bonus:true});}
    const enemies=[530,930,1290,1610,1890,2900,3190,3510,3870,4270].map((x,i)=>({x,y:198,w:16,h:26,origin:x,dir:i%2?1:-1,hp:index>2?3:2,hit:0,shoot:2+(i%5)*.4,boss:false}));
    if(index!==1)enemies.push({x:LEVEL_WIDTH-220,y:180,w:27,h:44,origin:LEVEL_WIDTH-220,dir:-1,hp:8+index*2,maxHp:8+index*2,hit:0,shoot:1.5,boss:true});
    return {index,width:LEVEL_WIDTH,platforms,items,enemies,hooks,flagTotal:FLAG_TOTAL,checkpointX:HALF-20,finishX:LEVEL_WIDTH-110,schoolDoorX:LEVEL_WIDTH-100};
  }
  class World{
    constructor(index,character,upgrades={}){
      this.level=createLevel(index);this.character=CHARACTERS[character]||CHARACTERS[0];this.upgrades=upgrades;
      this.player={x:55,y:185,w:14,h:27,vx:0,vy:0,dir:1,grounded:false,hp:6+(upgrades.armor?2:0),maxHp:6+(upgrades.armor?2:0),inv:0,jumps:0,slide:0,slideCooldown:0,shoot:0};
      this.camera=0;this.time=0;this.flags=0;this.flagTotal=this.level.flagTotal;this.cans=0;this.checkpoint=index===1;this.particles=[];this.shots=[];this.events=[];this.status='playing';this.prev={};this.bossDefeated=false;
      this.schoolStage=index===1?(upgrades.schoolCheckpoint==='classroom'?'michelly':upgrades.schoolCheckpoint==='theater'?'juju':'yard'):null;this.schoolCheckpoint=index===1?(upgrades.schoolCheckpoint||'yard'):null;
      if(this.schoolStage==='michelly'||this.schoolStage==='juju')this.beginDance(this.schoolStage);
    }
    event(type,data={}){this.events.push({type,...data});}
    hit(amount=1){const p=this.player;if(p.inv>0||this.status!=='playing')return;p.hp-=amount;p.inv=1.4;p.vy=-155;p.vx=-p.dir*80;this.event('hurt');if(p.hp<=0){p.hp=0;this.status='dead';this.event('dead');}}
    burst(x,y,color,count=8){for(let i=0;i<count;i++)this.particles.push({x,y,vx:(Math.random()-.5)*100,vy:-Math.random()*100,life:.5+Math.random()*.3,color});}
    popup(x,y,text,color){(this.popups||(this.popups=[])).push({x,y,text,color,t:0});}
    strike(e,damage){if(e.hit>0||e.hp<=0)return;e.hp-=damage;e.hit=.22;this.burst(e.x+e.w/2,e.y+10,e.boss?'#f8ce54':'#e5a36e');this.event('enemyHit');if(e.hp<=0){this.cans+=e.boss?50:5;this.event('enemyDown');if(e.boss){this.bossDefeated=true;this.event('bossDown');}}}
    step(dt,input={}){
      if(this.popups)this.popups=this.popups.filter(p=>(p.t+=dt)<.9);
      if(this.status!=='playing')return;dt=Math.min(dt,1/30);this.time+=dt;
      if(this.level.index===1&&this.schoolStage!=='yard'){this.stepSchool(dt,input);this.prev={...input};return;}
      const p=this.player,c=this.character;const press=k=>input[k]&&!this.prev[k];this.aim=input.aim||null;
      p.inv=Math.max(0,p.inv-dt);p.shoot-=dt;p.slide-=dt;p.slideCooldown-=dt;
      const axis=(input.right?1:0)-(input.left?1:0);
      if(axis)p.dir=axis;
      let hanging=false;
      if(p.hang){
        // Jana pendurada no gancho com a mola: fica parada até pular (impulso extra) ou abaixar (solta).
        const hook=p.hang;p.x=hook.x-p.w/2;p.y=hook.y+6;p.vx=0;p.vy=0;p.grounded=false;
        if(press('jump')){p.hang=null;p.hangCooldown=.3;p.vy=-(c.jump+(this.upgrades.jump||0)*48)*1.05;p.jumps=1;this.event('jump');}
        else if(press('slide')){p.hang=null;p.hangCooldown=.4;}
        else hanging=true;
      }else{
        if(press('jump')&&(p.grounded||(c.id==='jana'&&p.jumps<2))){p.vy=-(c.jump+(this.upgrades.jump||0)*48);p.grounded=false;p.jumps++;this.event('jump');}
        if(press('slide')&&p.grounded&&p.slideCooldown<=0){p.slide=c.id==='luketa'?.36:.25;p.slideCooldown=.8;this.event('slide');}
      }
      p.vx=hanging?0:p.slide>0?p.dir*265:axis*c.speed;
      if(input.shoot&&p.shoot<=0){
        const wpn=WEAPONS[c.weapon||'badogue'],aim=wpn.aim&&this.upgrades.badogue&&input.aim?input.aim:null,x=p.x+p.w/2,y=p.y+12;
        let dx=p.dir,dy=0;if(aim){dx=aim.x-x;dy=aim.y-y;const length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;if(Math.abs(dx)>.05)p.dir=dx>0?1:-1;}
        const made=playerShot(c,this.upgrades,x,y,dx,dy);p.shoot=made.cooldown;this.shots.push(made.shot);this.event('shoot',{weapon:made.shot.weapon||'pao'});
      }
      const oldBottom=p.y+p.h;
      if(!hanging){
        p.x=clamp(p.x+p.vx*dt,0,this.level.width-p.w);
        p.vy+=980*dt;p.y+=p.vy*dt;p.grounded=false;
        for(const s of this.level.platforms){if(p.vy>=0&&oldBottom<=s.y+1&&p.y+p.h>=s.y&&p.x+p.w>s.x&&p.x<s.x+s.w){p.y=s.y-p.h;p.vy=0;p.grounded=true;p.jumps=0;}}
      }
      p.hangCooldown=Math.max(0,(p.hangCooldown||0)-dt);
      if((c.id==='jana'||c.id==='lea')&&!hanging&&!p.grounded&&p.hangCooldown<=0)for(const hook of this.level.hooks||[]){if(Math.abs(p.x+p.w/2-hook.x)<14&&p.y>hook.y-6&&p.y<hook.y+20){p.hang=hook;p.jumps=0;this.event('hang');break;}}
      if(p.y>290){p.hp=0;this.status='dead';this.event('dead');}
      if(p.x>this.level.checkpointX&&!this.checkpoint){this.checkpoint=true;this.event('checkpoint');}
      if(this.level.index===1&&p.x>this.level.schoolDoorX){this.schoolStage='michelly';this.schoolCheckpoint='classroom';this.event('schoolCheckpoint',{checkpoint:'classroom'});this.beginDance('michelly');this.prev={...input};return;}
      for(const item of this.level.items){if(item.taken)continue;let range=5;if(item.type==='can'&&this.upgrades.magnet)magnetPull(item,p,dt);
        if(overlap({x:p.x-range,y:p.y-range,w:p.w+range*2,h:p.h+range*2},item)){
          item.taken=true;if(item.type==='can'){const v=item.value||5;this.cans+=v;this.event('can',{value:v,color:item.color});this.popup(item.x+4,item.y,'+'+v,item.color);}if(item.type==='flag'){this.flags++;this.event('flag');}if(item.type==='juice'){p.hp=Math.min(p.maxHp,p.hp+2);this.event('juice');}this.burst(item.x,item.y,item.type==='flag'?'#ed754e':'#e7d683');
        }
      }
      for(const e of this.level.enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);
        if(Math.abs(e.x-p.x)<340){const speed=e.boss?29:24+this.level.index*4;e.x+=e.dir*speed*dt;if(e.x<e.origin-(e.boss?70:45))e.dir=1;if(e.x>e.origin+(e.boss?60:45))e.dir=-1;
          e.shoot-=dt;if(e.shoot<=0&&Math.abs(e.x-p.x)<(e.boss?245:170)){e.shoot=(e.boss?1.3:2.5)-this.level.index*.1;const dir=p.x<e.x?-1:1;this.shots.push({x:e.x+e.w/2,y:e.y+12,w:7,h:7,vx:dir*(e.boss?145:105),vy:e.boss?-55:0,life:2.4,enemy:true,damage:1});}
        }
        if(overlap(p,e)){
          if(p.vy>0&&oldBottom<e.y+12){this.strike(e,1);p.vy=-270;}
          else if(p.slide>0&&!e.boss){this.strike(e,2);}
          else this.hit();
        }
      }
      for(const shot of this.shots){shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;if(shot.enemy&&shot.vy!==0)shot.vy+=70*dt;shot.life-=dt;
        if(shot.enemy){if(overlap(shot,p)&&!(p.slide>0&&shot.y<p.y+17)){this.hit();shot.life=0;}}
        else{
          // Ioiô volta para a mão; mola recolhe; pião atravessa e acerta cada inimigo uma vez.
          if(shot.returns&&shot.maxLife-shot.life>shot.returns&&!shot.back){shot.back=true;shot.vx=-shot.vx;shot.vy=-shot.vy;}
          if(shot.back&&overlap(shot,p))shot.life=0;
          for(const e of this.level.enemies){if(e.hp>0&&overlap(shot,e)&&!shot.hitIds?.includes(e)){this.strike(e,shot.damage);if(shot.pierce||shot.returns)shot.hitIds.push(e);else{shot.life=0;break;}}}
        }
      }
      this.shots=this.shots.filter(s=>s.life>0);
      for(const f of this.particles){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=220*dt;f.life-=dt;}this.particles=this.particles.filter(f=>f.life>0);
      this.camera=clamp(p.x-175,0,this.level.width-480);
      if(p.x>this.level.finishX&&this.status==='playing'&&this.level.index!==1){
        if(this.flags>=this.flagTotal&&this.bossDefeated){this.status='won';this.event('win');}
        else if(!this.gateNotice||this.time-this.gateNotice>3){this.gateNotice=this.time;this.event('gate',{text:this.flags<this.flagTotal?`Ainda faltam ${this.flagTotal-this.flags} bandeiras! Explore as plataformas.`:'Vença o chefe para abrir a passagem!'});}
      }
      this.prev={...input};
    }
    beginDance(boss){this.schoolStage=boss;const keys=boss==='michelly'?['left','up','right','down','up','left','down','right','up','left']:['up','right','down','left','up','up','right','down','left','right','up','down'];this.dance={boss,keys,index:0,hits:0,misses:0,timer:2.2,noteTime:2.2,complete:false};this.player.x=72;this.player.y=190;this.player.vx=0;this.player.vy=0;this.player.grounded=true;this.sonicWaves=[];this.waveTimer=2.5;this.shots=[];this.event('schoolStage',{stage:boss});}
    stepSchool(dt,input){
      const p=this.player,d=this.dance,press=k=>input[k]&&!this.prev[k];
      if(this.schoolStage==='transition'){this.transitionTimer-=dt;if(this.transitionTimer<=0)this.beginDance('juju');return;}
      if(!d)return;
      d.timer-=dt;
      const arrows=['left','up','down','right'];
      let hit=false;for(const k of arrows)if(press('dance'+k[0].toUpperCase()+k.slice(1))){if(k===d.keys[d.index]){d.hits++;hit=true;this.event('danceHit');}else d.misses++;d.index++;d.timer=d.noteTime;break;}
      if(d.timer<=0&&!hit){d.misses++;d.index++;d.timer=d.noteTime;}
      if(d.index>=d.keys.length){const accuracy=d.hits/d.keys.length;if(accuracy>=.5){if(d.boss==='michelly'){this.flags=Math.min(this.flagTotal,this.flags+1);this.event('flag');this.schoolCheckpoint='theater';this.schoolStage='transition';this.transitionTimer=2.4;this.event('schoolCheckpoint',{checkpoint:'theater'});this.event('schoolStage',{stage:'transition'});}else{this.bossDefeated=true;this.flags=Math.min(this.flagTotal,this.flags+1);this.event('flag');this.cans+=20;this.event('achievement',{id:'juju',title:'Rainha do palco'});this.event('bossDown');this.status='won';this.event('win');}this.event('achievement',{id:d.boss,title:d.boss==='michelly'?'Passo marcado':'Show encerrado'});}
        else{d.index=0;d.hits=0;d.misses=0;d.timer=1.5;this.event('hint',{text:'Menos de 50%! A música recomeça — acompanha as setas.'});}}
      if(d.boss==='juju'){
        this.waveTimer-=dt;if(this.waveTimer<=0){this.sonicWaves.push({x:455,y:154+Math.random()*48,w:22,h:24,vx:-155,life:3});this.waveTimer=2.1;this.event('soundwave');}
        const axis=(input.right?1:0)-(input.left?1:0);p.x=clamp(p.x+axis*105*dt,30,260);if(axis)p.dir=axis;
        if(press('jump')&&(p.grounded||p.jumps<1)){p.vy=-290;p.grounded=false;p.jumps++;}
        p.vy+=800*dt;p.y+=p.vy*dt;if(p.y>=190){p.y=190;p.vy=0;p.grounded=true;p.jumps=0;}
        if(press('slide'))p.slide=.36;else p.slide=Math.max(0,p.slide-dt);
        if(input.shoot&&p.shoot<=0&&this.upgrades.badogue){p.shoot=.45;this.waveTimer+=1.2;this.event('shoot');this.event('jujuStun');}
        for(const w of this.sonicWaves){w.x+=w.vx*dt;w.life-=dt;if(overlap(w,p)&&p.slide<=0&&p.inv<=0){this.hit();w.life=0;}}
        this.sonicWaves=this.sonicWaves.filter(w=>w.life>0);
      }
      p.inv=Math.max(0,p.inv-dt);p.shoot-=dt;
    }
    retryCheckpoint(){if(!this.checkpoint)return false;const p=this.player;if(this.level.index===1){this.status='playing';p.hp=p.maxHp;p.inv=2;if(this.schoolCheckpoint==='yard'){this.schoolStage='yard';this.dance=null;Object.assign(p,{x:55,y:185,vx:0,vy:0,grounded:false,jumps:0});this.shots=[];}else this.beginDance(this.schoolCheckpoint==='theater'?'juju':'michelly');this.prev={};return true;}const below=this.level.platforms.filter(s=>s.h>20&&this.level.checkpointX+10>=s.x&&this.level.checkpointX+10<=s.x+s.w).sort((a,b)=>a.y-b.y)[0];Object.assign(p,{x:this.level.checkpointX+10,y:(below?below.y:224)-p.h-20,vx:0,vy:0,hp:p.maxHp,inv:2,jumps:0,slide:0});this.shots=[];this.prev={};this.status='playing';return true;}
  }
  const api={CHARACTERS,WEAPONS,CAN_COLORS,canTier,setCan,rng,playerShot,magnetPull,MAGNET_RADIUS,LEVELS,World,createLevel,cleanSave,clamp,overlap,FLAG_TOTAL,LEVEL_WIDTH,SCHOOL_ZONES};
  if(typeof module!=='undefined')module.exports=api;root.EaiEngine=api;
})(typeof window!=='undefined'?window:globalThis);
