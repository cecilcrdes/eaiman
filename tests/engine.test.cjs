const test = require('node:test');
const assert = require('node:assert/strict');
const {World, cleanSave, CHARACTERS, LEVELS} = require('../src/engine.js');
const tick=(w,n,input={})=>{for(let i=0;i<n;i++)w.step(1/60,input);};

test('untrusted saves are clamped and malformed counters discarded',()=>{
  const s=cleanSave({completed:90,selected:-3,cans:'1000',power:Infinity,best:[NaN,900]});
  assert.equal(s.completed,4);assert.equal(s.selected,0);assert.equal(s.cans,0);assert.equal(s.power,0);assert.deepEqual(s.best,[0,0,0,0]);
});
test('player lands, jumps, and returns to the ground',()=>{
  const w=new World(0,0);tick(w,20);assert.equal(w.player.y,197);assert.equal(w.player.grounded,true);
  tick(w,1,{jump:true});assert.ok(w.player.vy<0);tick(w,65);assert.equal(w.player.y,197);assert.equal(w.player.grounded,true);
});
// Procura um pulo (ponto de partida, direção, tempo no direcional, força do pulo) da superfície A para a B.
function canJump(level,c,a,b){
  for(const press of [16,5])for(let sx=Math.max(a.x,b.x-160);sx<=Math.min(a.x+a.w-14,b.x+b.w+140);sx+=6)for(const dir of [1,-1])for(let hold=0;hold<=48;hold+=4){
    const w=new World(level,c);w.level.enemies=[];w.level.schoolDoorX=1e9;
    Object.assign(w.player,{x:sx,y:a.y-w.player.h,vx:0,vy:0,grounded:true,inv:99});tick(w,1);tick(w,1,{jump:true});
    for(let i=0;i<150;i++){w.step(1/60,{right:i<hold&&dir>0,left:i<hold&&dir<0,jump:i<press});const p=w.player;if(w.status!=='playing')break;
      if(i>6&&p.grounded){if(Math.abs(p.y+p.h-b.y)<=1&&p.x+p.w>b.x&&p.x<b.x+b.w)return true;break;}}
  }
  return false;
}
test('every flag of the long levels sits on a surface each character can reach',()=>{
  for(const level of [1,2,3])for(let c=0;c<4;c++){
    const w=new World(level,c),P=w.level.platforms,start=P.findIndex(p=>p.x===0),seen=new Set([start]),queue=[start];
    while(queue.length){const a=P[queue.shift()];P.forEach((b,j)=>{if(seen.has(j))return;const gap=Math.max(0,Math.max(a.x,b.x)-Math.min(a.x+a.w,b.x+b.w));if(gap>170||a.y-b.y>90)return;if(canJump(level,c,a,b)){seen.add(j);queue.push(j);}});}
    const flags=w.level.items.filter(t=>t.type==='flag');
    assert.equal(flags.length,level===1?8:10);
    if(level===3){const topRoof=P.findIndex(p=>p.roof===12);assert.ok(seen.has(topRoof),`${CHARACTERS[c].name} cannot climb to the top of the morro`);}
    for(const f of flags){const s=P.findIndex(p=>f.x>=p.x&&f.x<=p.x+p.w&&Math.abs(p.y-(f.y+25))<2);assert.ok(s>=0&&seen.has(s),`${CHARACTERS[c].name} cannot reach flag ${f.x} in level ${level}`);}
  }
});
test('Jana gets one extra mid-air jump, Luketa does not',()=>{
  for(const c of [0,2]){const w=new World(0,c);tick(w,20);tick(w,1,{jump:true});tick(w,12);const before=w.player.vy;tick(w,1,{jump:true});if(c===2)assert.ok(w.player.vy<before);else assert.ok(w.player.vy>before);tick(w,1);const v=w.player.vy;tick(w,1,{jump:true});assert.ok(w.player.vy>v);}
});
test('damage has invulnerability and juice restores exactly a heart',()=>{
  const w=new World(0,0);w.hit();w.hit();assert.equal(w.player.hp,5);w.player.inv=0;w.hit();assert.equal(w.player.hp,4);
  Object.assign(w.player,{x:660,y:197,vy:0});tick(w,1);assert.equal(w.player.hp,6);
});
test('projectile defeats a rival and awards recyclable cans once',()=>{
  const w=new World(0,0,{power:2});Object.assign(w.player,{x:480,y:197,grounded:true});tick(w,25,{shoot:true});assert.equal(w.level.enemies[0].hp<=0,true);assert.ok(w.cans>=2);
});
test('the gate requires both all flags and the defeated boss',()=>{
  const w=new World(0,0);Object.assign(w.player,{x:w.level.finishX+20,y:197});tick(w,1);assert.equal(w.status,'playing');w.flags=w.flagTotal;tick(w,1);assert.equal(w.status,'playing');w.bossDefeated=true;tick(w,1);assert.equal(w.status,'won');assert.equal(w.events.filter(e=>e.type==='win').length,1);tick(w,10);assert.equal(w.events.filter(e=>e.type==='win').length,1);
});
test('falling ends the attempt, checkpoint recovery preserves collected flags',()=>{
  const w=new World(0,0);Object.assign(w.player,{x:w.level.checkpointX+20,y:120});tick(w,1);assert.equal(w.checkpoint,true);w.flags=2;w.player.y=310;tick(w,1);assert.equal(w.status,'dead');assert.equal(w.retryCheckpoint(),true);assert.equal(w.status,'playing');assert.equal(w.flags,2);assert.equal(w.player.hp,6);
});
test('upgrades add health and the four-stage campaign keeps its rescues',()=>{
  assert.equal(new World(0,0,{armor:1}).player.maxHp,8);assert.equal(LEVELS.length,4);assert.deepEqual(LEVELS.slice(0,3).map(l=>l.rescue),[1,2,3]);assert.ok(new World(3,0).level.enemies.at(-1).hp>new World(0,0).level.enemies.at(-1).hp);
});
test('each Canário has a special item: badogue far, pião close and strong, mola mid, ioiô comes back',()=>{
  const {WEAPONS,playerShot}=require('../src/engine.js');
  assert.deepEqual(CHARACTERS.map(c=>c.weapon),['badogue','peao','mola','ioio']);
  const range=id=>WEAPONS[id].speed*(WEAPONS[id].returns||WEAPONS[id].life);
  assert.ok(range('badogue')>range('mola')&&range('mola')>range('peao'));
  const dmg=c=>playerShot(CHARACTERS[c],{badogue:true},0,0,1,0).shot.damage;
  assert.ok(dmg(1)>dmg(0)&&dmg(1)>dmg(2),'pião hits hardest');
  for(let c=0;c<4;c++){const s=playerShot(CHARACTERS[c],{},0,0,1,0).shot;assert.equal(s.weapon,undefined,'sonho before the item');}
  const w=new World(2,3,{badogue:true});w.shots=[];const p=w.player;Object.assign(p,{x:200,y:197});w.level.enemies=[];
  w.step(1/60,{shoot:true});const yo=w.shots[0];assert.equal(yo.weapon,'ioio');
  let maxX=yo.x;for(let i=0;i<120&&w.shots.includes(yo);i++){w.step(1/60,{});maxX=Math.max(maxX,yo.x);}
  assert.ok(!w.shots.includes(yo)&&maxX>260,'yo-yo goes out and comes back to the hand');
});
test('Jana hangs on hooks with the mola and jumps higher from them; others pass by',()=>{
  for(const c of [2,0]){
    const w=new World(2,c,{});const p=w.player;const hook=w.level.hooks.find(h=>h.y<60);
    Object.assign(p,{x:hook.x-7,y:95-27,vy:0});let hung=false,minY=999;
    for(let f=0;f<200;f++){w.step(1/60,{jump:(f>=5&&f<7)||(f>=60&&f<62)});if(p.hang)hung=true;minY=Math.min(minY,p.y);}
    if(c===2){assert.ok(hung,'Jana grabs the hook');assert.ok(minY<10,'and jumps above it');}else assert.ok(!hung,'only Jana hangs');
  }
});
test('boss and finish gate work with real movement after all flags',()=>{
  for(let c=0;c<4;c++){
    const w=new World(2,c);w.player.hp=w.player.maxHp=1000;w.flags=w.flagTotal;
    Object.assign(w.player,{x:w.level.finishX-340,y:197,vy:0});tick(w,20);
    // Cada item tem um alcance: quem ataca de perto (pião) precisa chegar no chefe.
    const {WEAPONS}=require('../src/engine.js'),wpn=WEAPONS[CHARACTERS[c].weapon],reach=wpn.speed*(wpn.returns||wpn.life)*.8;
    for(let f=0;f<2400&&!w.bossDefeated;f++){const boss=w.level.enemies.find(e=>e.boss);const gap=boss.x-(w.player.x+w.player.w);w.step(1/60,{shoot:true,right:gap>reach,left:gap<-10});}
    assert.equal(w.bossDefeated,true,`${CHARACTERS[c].name} could not beat the boss`);
    tick(w,400,{right:true,shoot:true});assert.equal(w.status,'won');
  }
});
test('magnet pulls nearby cans to the player over a few frames instead of grabbing them instantly',()=>{
  const w=new World(2,0,{magnet:1});w.level.enemies=[];const p=w.player;Object.assign(p,{x:300,y:197,vy:0});
  const can={type:'can',x:350,y:200,w:8,h:12,id:'t',taken:false};w.level.items=[can];
  w.step(1/60,{});assert.ok(!can.taken&&can.pull,'starts flying');const d0=can.x;
  for(let i=0;i<60&&!can.taken;i++)w.step(1/60,{});assert.ok(can.taken,'reaches the player');
  const far={type:'can',x:600,y:200,w:8,h:12,id:'f',taken:false};const w2=new World(2,0,{magnet:1});w2.level.items=[far];Object.assign(w2.player,{x:300,y:197});w2.step(1/60,{});assert.ok(!far.pull,'far cans stay');
});
test('colored cans: value grows with difficulty and the layout changes between runs but stays on the platforms',()=>{
  const {CAN_COLORS,createLevel}=require('../src/engine.js');assert.deepEqual(CAN_COLORS.map(c=>c[1]),[5,10,15,20]);
  for(const level of [1,2,3]){
    const a=createLevel(level,11),b=createLevel(level,99);
    const cansA=a.items.filter(i=>i.type==='can'),cansB=b.items.filter(i=>i.type==='can');
    assert.ok(cansA.every(c=>[5,10,15,20].includes(c.value)));
    assert.ok(cansA.some((c,i)=>c.x!==cansB[i].x),'positions vary with the seed');
    for(const c of cansA.filter(c=>c.bonus))assert.equal(c.value,20,'hook bonus cans are blue');
    const ground=cansA.filter(c=>a.platforms.some(p=>p.h>20&&Math.abs(p.y-(c.y+16))<3));assert.ok(ground.every(c=>c.value===5),'floor cans are red');
  }
  const w=new World(2,0,{});const can=w.level.items.find(i=>i.type==='can'&&i.value===10)||w.level.items.find(i=>i.type==='can');Object.assign(w.player,{x:can.x-4,y:can.y-10});const before=w.cans;w.step(1/60,{});assert.equal(w.cans-before,can.value);
});
