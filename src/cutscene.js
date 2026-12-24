// Cutscenes: caixa de diálogo com retrato, texto letra a letra e avanço por toque/tecla.
// Pensado para celular: qualquer toque na tela avança; o botão PULAR fica no HTML (game.js).
(function(root){
  'use strict';
  const CHARS_PER_SECOND=42,AUTO_ADVANCE=5; // sem toque, a fala segue sozinha 5 s depois de completa
  const NAMES={diretora:'Diretora Kátia',professora:'Prof.ª Paty',professor:'Prof. Carlos',bento:'Prof. Bento',luketa:'Luketa',tuca:'Tuca',narrador:''};
  const TAG={diretora:'#5a78c0',professora:'#5c9a6e',professor:'#b0905a',bento:'#e8803a',luketa:'#e8bb40',tuca:'#aa4d33',narrador:'#3b5149'};
  const TEAMS={rua:['TURMA DA RUA DE BAIXO','#c8504a'],valeskas:['AS VALESKAS','#df7297'],craques:['OS CRAQUES','#5d9cba'],topo:['EQUIPE DO TOPO','#a38abe'],canarios:['OS CANÁRIOS','#e8bb40']};

  // Roteiro da abertura no teatro da escola.
  const SCRIPTS={
    abertura:[
      {who:'narrador',text:'Escola Pública da Pocinha. Todo mundo no teatro para a abertura da gincana.'},
      {who:'diretora',text:'Bom dia, alunos! Silêncio, por favor… Está aberta a Batalha das Estrelas!',cheer:true},
      {who:'professora',text:'As bandeiras da gincana estão escondidas pela comunidade: no Mercado, aqui na Escola, no Campinho e no Topo do Morro.'},
      {who:'professor',text:'São dez bandeiras em cada lugar. Quem juntar as bandeiras e chegar ao Topo do Morro leva a Estrela!',trophy:true},
      {who:'diretora',text:'E o prêmio deste ano… é segredo! Só vamos revelar na grande final.',trophy:true,cheer:true},
      {who:'diretora',text:'Agora, as equipes!',trophy:true},
      {who:'professora',text:'A Turma da Rua de Baixo, lá do Sacolão!',team:'rua',trophy:true},
      {who:'professora',text:'As Valeskas, aqui da escola!',team:'valeskas',trophy:true},
      {who:'professor',text:'Os Craques, do campinho da Pocinha!',team:'craques',trophy:true},
      {who:'professor',text:'A Equipe do Topo, lá de cima do morro!',team:'topo',trophy:true},
      {who:'diretora',text:'E os estreantes deste ano: os Canários!',team:'canarios',trophy:true,cheer:true},
      {who:'luketa',text:'É nóis, Tuca! A gente tá dentro!',team:'canarios',trophy:true},
      {who:'tuca',text:'Canários na área, man!',team:'canarios',trophy:true},
      {who:'bento',text:'Tomem cuidado e que comece a Batalha das Estrelas!',trophy:true,cheer:true,finale:true}
    ]
  };
  const CAST=[['diretora',150],['professora',205],['professor',255],['bento',305]];
  // Sprites dos professores (folhas em assets/personagens); sem elas, a arte desenhada em código.
  const SPRITE={diretora:'katia',professora:'paty',professor:'carlos',bento:'bento'};
  const hasSprite=who=>!!root.EaiAssets?.images['character:'+(SPRITE[who]||who)]&&!!root.EaiCharacterAtlases?.[SPRITE[who]||who];
  function castPose(who,line,talking){
    if(!talking)return 'idle';
    if(who==='bento')return line.finale?'shout':'talk';
    if(who==='diretora')return line.cheer?'announce':line.team?'read':'talk';
    if(who==='professor')return line.team?'whistle':'talk';
    return line.team?'point':'talk';
  }

  function R(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
  function T(g,s,x,y,size,color,align='left'){g.fillStyle=color;g.font=`bold ${size}px monospace`;g.textAlign=align;g.fillText(s,Math.round(x),Math.round(y));}
  function wrap(text,max){const words=text.split(' '),lines=[];let line='';for(const w of words){if((line+' '+w).trim().length>max){lines.push(line);line=w;}else line=(line+' '+w).trim();}if(line)lines.push(line);return lines;}
  function image(id){return root.EaiAssets?.images['cutscene:'+id];}

  // Retrato: personagens da cutscene usam o recorte da cabeça do PNG; Luketa e Tuca usam o sprite do jogo.
  function portrait(g,who,x,y,size,t){
    R(g,x-2,y-2,size+4,size+4,'#1c1820');R(g,x,y,size,size,'#3d3446');
    g.save();g.beginPath();g.rect(x,y,size,size);g.clip();
    const img=image(who);
    if(SPRITE[who]&&hasSprite(who))root.EaiArt?.sprite(g,x+size/2-7*2.4,y+size*.2,{id:SPRITE[who]},0,1,'idle',2.4);
    else if(img){g.imageSmoothingEnabled=false;g.drawImage(img,0,0,img.width,img.height*.42,x+2,y+2,size-4,size-4);}
    else if(who==='luketa'||who==='tuca'){const idx=who==='luketa'?0:1;root.EaiArt?.sprite(g,x+size/2-7*2.4,y+size*.18,idx,t,1,'idle',2.4);}
    g.restore();
  }
  function drawDialogue(g,line,shown,t,opts={}){
    const who=line.who,name=NAMES[who]??who,text=line.text.slice(0,Math.floor(shown)),done=shown>=line.text.length;
    const narr=who==='narrador',x=narr?20:64,boxY=opts.top?52:206;
    R(g,6,boxY-2,468,62,'#1c1820');R(g,8,boxY,464,58,'#262033f2');R(g,8,boxY,464,1,'#5c5070');
    if(!narr){portrait(g,who,14,boxY+6,44,t);R(g,64,boxY-11,name.length*6+12,12,TAG[who]||'#3b5149');T(g,name.toUpperCase(),70,boxY-2,8,'#fff4d8');}
    wrap(text,narr?72:64).slice(0,3).forEach((l,i)=>T(g,l,x,boxY+16+i*13,9,'#f6ecd0'));
    if(done&&Math.floor(t*3)%2)T(g,'▼',462,boxY+54,8,'#f3d27a','right');
  }

  class Cutscene{
    constructor(id){this.id=id;this.lines=SCRIPTS[id];this.index=0;this.shown=0;this.wait=0;this.time=0;this.done=false;this.fade=0;}
    get line(){return this.lines[Math.min(this.index,this.lines.length-1)];}
    step(dt,input={}){
      if(this.done)return;this.time+=dt;
      if(this.index>=this.lines.length){this.fade+=dt;if(this.fade>.8)this.done=true;return;}
      const line=this.line,full=line.text.length;
      if(this.shown<full)this.shown=Math.min(full,this.shown+dt*CHARS_PER_SECOND);else this.wait+=dt;
      if(input.advance){if(this.shown<full)this.shown=full;else this.next();}
      else if(this.wait>AUTO_ADVANCE)this.next();
    }
    next(){this.index++;this.shown=0;this.wait=0;}
    skip(){this.index=this.lines.length;this.fade=.8;this.done=true;}
    render(g,t){
      const line=this.line;g.imageSmoothingEnabled=false;
      const hall=root.EaiAssets?.images['scenery:schoolTheaterOpening']||root.EaiAssets?.images['scenery:schoolTheater'],bg=image('teatro');
      if(hall){const w=hall.naturalWidth*270/hall.naturalHeight;g.drawImage(hall,240-w/2,0,w,270);}else if(bg)g.drawImage(bg,0,0,480,270);else R(g,0,0,480,270,'#241f36');
      // faixa do time apresentado
      if(line.team){const [label,color]=TEAMS[line.team],drop=Math.min(1,this.wait+this.shown/20);R(g,150,68+(drop-1)*30,180,22,'#1c1820');R(g,152,70+(drop-1)*30,176,18,color);T(g,label,240,83+(drop-1)*30,9,'#fff4d8','center');}
      if(line.trophy){const tr=image('trofeu');const y=152+Math.sin(t*3)*1.5;if(tr)g.drawImage(tr,360,y,20,24);else{R(g,364,y,12,12,'#eec448');R(g,362,y+18,16,6,'#785032');}}
      // elenco no palco: quem fala dá um pulinho e ganha um foco de luz
      for(const [who,x] of CAST){
        const talking=line.who===who&&this.index<this.lines.length,bob=talking?Math.round(Math.abs(Math.sin(t*8))*1.5):0;
        if(talking){g.fillStyle='#fff4c822';g.beginPath();g.ellipse(x+12,178,20,5,0,0,Math.PI*2);g.fill();}
        if(hasSprite(who)){root.EaiArt?.sprite(g,x+5,135,{id:SPRITE[who]},talking?t:t*.5,who==='bento'||who==='professor'?-1:1,castPose(who,line,talking),1.6);continue;}
        const img=image(who);if(img)g.drawImage(img,x,132-bob,24,48);else{R(g,x+6,132-bob,12,48,TAG[who]);}
        if(who==='diretora')R(g,x+21,146-bob,2,10,'#2a2a30');
      }
      // Luketa e Tuca na frente do palco, à esquerda (aparecem quando os Canários são chamados)
      if(this.index>=this.lines.findIndex(l=>l.team==='canarios')){root.EaiArt?.sprite(g,82,180,0,line.who==='luketa'?t:0,1,'idle',1);root.EaiArt?.sprite(g,104,180,1,line.who==='tuca'?t:0,-1,'idle',1);}
      if(line.cheer){for(let i=0;i<8;i++){const x=40+i*56+Math.sin(t*5+i)*4,y=236-((t*30+i*13)%24);T(g,i%2?'♪':'!',x,y,8,'#f3d27a','center');}}
      if(line.finale){const k=Math.min(1,this.shown/line.text.length);g.fillStyle=`rgba(255,236,170,${.12*k})`;g.fillRect(0,0,480,270);}
      if(this.index<this.lines.length)drawDialogue(g,line,this.shown,t);
      if(this.fade>0){g.fillStyle=`rgba(0,0,0,${Math.min(1,this.fade/.8)})`;g.fillRect(0,0,480,270);}
    }
  }
  const api={create:id=>new Cutscene(id),drawDialogue,portrait,SCRIPTS,NAMES,CHARS_PER_SECOND,AUTO_ADVANCE};
  if(typeof module!=='undefined')module.exports=api;root.EaiCutscene=api;
})(typeof window!=='undefined'?window:globalThis);
