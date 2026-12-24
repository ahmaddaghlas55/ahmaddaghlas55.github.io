/*
  Canvas adaptation of Ahmad Daghlas's wireframe geometry from
  github.com/ahmaddaghlas55/Asteroids — triangle model, 45 vertices with
  radial noise, rotation, translation, cyan asteroids, white ship.
*/
(() => {
const canvas=document.querySelector('#space');if(!canvas)return;
const ctx=canvas.getContext('2d');if(!ctx)return;
const hero=document.querySelector('.home'),pauseBtn=document.querySelector('#toggle-motion'),flyBtn=document.querySelector('#toggle-fly');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let width=1,height=1,paused=reduce.matches,last=0,rocks=[],player={x:0,y:0,dx:8,dy:3,angle:.8},initialized=false;
const TAU=Math.PI*2;
const shipModel=[[0,-5],[-2.5,2.5],[2.5,2.5]];
let seed=47104;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const asteroidModel=Array.from({length:45},(_,i)=>{const noise=rand()*.4+.8,a=i/45*TAU;return[noise*Math.sin(a),noise*Math.cos(a)]});
const presets=[
 [0.05,0.11,18,3.1,1.0], [0.83,0.08,23,-3.4,2.1],
 [0.95,0.38,15,-2.9,-1.1],[0.05,0.63,13,2.1,2.8],
 [0.88,0.84,23,-2.2,-1.9],[0.38,0.93,15,3.3,-1.2],
 [0.12,0.87,10,2.8,-2.2]
];
const wrap=(p,span)=>((p%span)+span)%span;
function resize(){
  const rect=hero.getBoundingClientRect();
  const desktop=rect.width>700;
  // 2 CSS-pixel raster geometry echoes the pixel renderer of the C++ program.
  const oldW=width,oldH=height;
  width=Math.max(1,Math.ceil(rect.width/2));height=Math.max(1,Math.ceil(rect.height/2));
  canvas.width=width;canvas.height=height;
  if(!initialized){rocks=presets.map(([x,y,r,dx,dy],i)=>({x:x*width,y:y*height,r:desktop?r:r*.7,dx,dy,angle:i*.95}));player.x=width*.69;player.y=height*.13;initialized=true;}
  else{rocks.forEach(r=>{r.x*=width/oldW;r.y*=height/oldH;});player.x*=width/oldW;player.y*=height/oldH;}
  if(hero.classList.contains("flying"))fit();else draw();
}
function wireframe(ctx,model,x,y,angle,scale,color,alpha=1){
  const c=Math.cos(angle),s=Math.sin(angle);
  ctx.strokeStyle=color;ctx.lineWidth=1;ctx.globalAlpha=alpha;ctx.beginPath();
  model.forEach(([px,py],i)=>{const nx=Math.round((px*c-py*s)*scale+x)+.5,ny=Math.round((px*s+py*c)*scale+y)+.5;i?ctx.lineTo(nx,ny):ctx.moveTo(nx,ny);});ctx.closePath();ctx.stroke();ctx.globalAlpha=1;
}
function edgeAlpha(x,y){

 const nx=x/width,ny=y/height;
 // Keep the actual colors in open space; quiet the geometry under the text / portrait.
 if(nx<.09||nx>.91||ny<.10||ny>.89)return 1;
 return .16;
}
function draw(){
 ctx.clearRect(0,0,width,height);
 rocks.forEach(a=>wireframe(ctx,asteroidModel,a.x,a.y,a.angle,a.r,'#00ffff',edgeAlpha(a.x,a.y)));
 wireframe(ctx,shipModel,player.x,player.y,player.angle,1.8,'#ffffff',Math.max(.8,edgeAlpha(player.x,player.y)));
}
function update(t){
 if(!last)last=t;const dt=Math.min((t-last)/1000,.045);last=t;
 if(!paused&&!document.hidden&&game.hidden){
  for(const a of rocks){a.x=wrap(a.x+a.dx*dt,width);a.y=wrap(a.y+a.dy*dt,height);a.angle+=.5*dt;}
  player.angle+=.26*dt;player.dx=9+Math.sin(t*.0008)*4;player.dy=3+Math.cos(t*.0007)*2;
  player.x=wrap(player.x+player.dx*dt,width);player.y=wrap(player.y+player.dy*dt,height);
  draw();
 }
 requestAnimationFrame(update);
}
function setPause(n){paused=n;pauseBtn.textContent=paused?'Resume animation':'Pause animation';pauseBtn.setAttribute('aria-pressed',String(paused));draw();}
pauseBtn.addEventListener('click',()=>setPause(!paused));
new ResizeObserver(resize).observe(hero);
resize();
setPause(paused);
requestAnimationFrame(update);
// Keep ambient positions and pause preference separate from the playable simulation.
const game=document.querySelector('#arcade');
const field=canvas, pen=ctx;
const pauseGame=game.querySelector('#game-pause');
const inputs=new Map();
const storageKey='portfolio.asteroids.best';
let best=0;
try { best=Number(localStorage.getItem(storageKey))||0; } catch {}
let ship,targets=[],shots=[],score,lives,level,mode,shield,cooldown;
let w=1,h=1,previous=0;
function fit(){
  if(game.hidden)return;
  const box=field.getBoundingClientRect();
  const scale=2;
  const x=Math.max(1,Math.round(box.width/scale)),y=Math.max(1,Math.round(box.height/scale));
  if(ship)for(const obj of [ship,...targets,...shots]){
    obj.x*=x/w; obj.y*=y/h;
  }
  field.width=w=x; field.height=h=y;
  if(ship)paint();
}
new ResizeObserver(fit).observe(field);
function hud(){
  for(const [id,n] of Object.entries({score,lives,level,best})){
    game.querySelector('#'+id).textContent=id.toUpperCase()+' '+n;
  }
}
function award(n){
  score+=n;
  if(score>best){
    best=score;
    try { localStorage.setItem(storageKey,String(best)); } catch {}
  }
  hud();
}
function state(next){
  mode=next;
  inputs.clear();
  pauseGame.disabled=mode==='lost'||mode==='won';
  pauseGame.textContent=mode==='paused'?'Resume':'Pause';
  game.querySelector('#game-message').textContent=({paused:'PAUSED',lost:'GAME OVER',won:'YOU WIN!'})[mode]||'';
}
function spawn(){
  ship={x:w/2,y:h/2,dx:0,dy:0,angle:0};
  shield=1.6;
  cooldown=0;
  shots=[];
}
function wave(){
  spawn();
  shield=0;
  // Keep the second rock in firing range on wide screens.
  if(level===1){
    targets=[
      {x:w*20/165,y:h*20/140,dx:8,dy:-6,r:16,angle:0},
      {x:w/2+Math.min(18,w*17.5/165),y:h*20/140,dx:-5,dy:3,r:16,angle:0}
    ];
    hud();
    return;
  }
  const a=(level-1)*Math.PI/5;
  targets=[-1,1].map(side=>({
    x:w*(.5+side*.31*Math.cos(a)),y:h*(.5+side*.31*Math.sin(a)),
    dx:-side*(8+level)*Math.cos(a)+4*Math.sin(a),
    dy:-side*(8+level)*Math.sin(a)-4*Math.cos(a),r:16,angle:0
  }));
  hud();
}
function restart(){
  score=0;lives=3;level=1;
  state('playing');wave();paint();
}
function move(obj,dt){
  obj.x=wrap(obj.x+obj.dx*dt,w);
  obj.y=wrap(obj.y+obj.dy*dt,h);
}
// Test the same rotated vertices as the renderer, in the nearest wrapped copy.
function vertices(model,x,y,angle,size){
  const c=Math.cos(angle),s=Math.sin(angle);
  return model.map(([u,v])=>[x+(u*c-v*s)*size,y+(u*s+v*c)*size]);
}
function inside([x,y],polygon){
  let result=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)result=!result;
  }
  return result;
}
function distanceToEdge([x,y],[ax,ay],[bx,by]){
  const dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
function hit(obj,rock){
  const x=wrap(rock.x-obj.x+w/2,w)-w/2;
  const y=wrap(rock.y-obj.y+h/2,h)-h/2;
  const isShip=obj===ship;
  if(Math.hypot(x,y)>rock.r*1.2+(isShip?10:1))return false;
  const polygon=vertices(asteroidModel,x,y,rock.angle||0,rock.r);
  if(inside([0,0],polygon))return true;
  const hull=isShip?vertices(shipModel,0,0,ship.angle,1.8):[[0,0]];
  // Check rock vertices as well as ship vertices
  // against the hull for grazing contact along a wing.
  if(isShip&&hull.some(p=>inside(p,polygon)))return true;
  return polygon.some((a,i)=>{
    const b=polygon[(i+1)%polygon.length];
    if(!isShip)return distanceToEdge([0,0],a,b)<=.8;
    return inside(a,hull)||hull.some((p,j)=>{
      const q=hull[(j+1)%hull.length];
      const side=([u,v],[m,n],[r,s])=>(m-u)*(s-v)-(n-v)*(r-u);
      return distanceToEdge(p,a,b)<=.8||distanceToEdge(a,p,q)<=.8||
        (side(a,b,p)*side(a,b,q)<0&&side(p,q,a)*side(p,q,b)<0);
    });
  });
}
function fire(){
  if(cooldown>0||mode!=='playing')return;
  const x=Math.sin(ship.angle),y=-Math.cos(ship.angle);
  shots.push({x:ship.x+9*x,y:ship.y+9*y,dx:180*x,dy:180*y});
  cooldown=.19;
}
function destroy(index){
  const [rock]=targets.splice(index,1);
  award(100);
  if(rock.r>4){
    const angle=Math.random()*TAU;
    for(const side of [-1,1]){
      targets.push({...rock,r:rock.r/2,dx:side*10*Math.sin(angle),dy:side*10*Math.cos(angle)});
    }
  }
}
function step(dt){
  const held=new Set(inputs.values());
  ship.angle+=(held.has('right')-held.has('left'))*5*dt;
  const thrust=(held.has('up')-held.has('down'))*30*dt;
  ship.dx+=Math.sin(ship.angle)*thrust;
  ship.dy-=Math.cos(ship.angle)*thrust;
  const speed=Math.max(1,Math.hypot(ship.dx,ship.dy)/150);
  ship.dx/=speed;ship.dy/=speed;
  move(ship,dt);
  shield=Math.max(0,shield-dt);
  cooldown-=dt;
  if(held.has('fire'))fire();
  for(const rock of targets){move(rock,dt);rock.angle+=.5*dt;}
  for(let i=shots.length-1;i>=0;i--){
    const b=shots[i];
    b.x+=b.dx*dt;
    b.y+=b.dy*dt;
    if(b.x<0||b.x>=w||b.y<0||b.y>=h){
      shots.splice(i,1);
      continue;
    }
    const index=targets.findIndex(r=>hit(b,r));
    if(index>=0)destroy(index);
    if(index>=0)shots.splice(i,1);
  }
  if(!targets.length){
    award(1000);
    if(level===5)state('won');
    else {level++;wave();}
  }else if(!shield&&targets.some(r=>hit(ship,r))){
    lives--;hud();
    if(lives===0)state('lost');
    else spawn();
  }
}
function outline(obj,model,size,color){
  const xs=[0],ys=[0],margin=size*1.25;
  if(obj.x<margin)xs.push(w);
  if(obj.x>w-margin)xs.push(-w);
  if(obj.y<margin)ys.push(h);
  if(obj.y>h-margin)ys.push(-h);
  for(const x of xs)for(const y of ys)wireframe(pen,model,obj.x+x,obj.y+y,obj.angle,size,color);
}
function paint(){
  pen.clearRect(0,0,w,h);
  for(const r of targets)outline(r,asteroidModel,r.r,'#00ffff');
  pen.fillStyle='white';
  for(const b of shots)pen.fillRect(Math.floor(b.x),Math.floor(b.y),1,1);
  if(!shield||Math.floor(shield*8)%2===0||mode!=='playing')outline(ship,shipModel,1.8,'white');
}
function tick(now){
  if(game.hidden)return;
  let remaining=Math.min(.06,(now-previous)/1000);
  previous=now;
  while(remaining>0&&mode==='playing'){
    const dt=Math.min(remaining,1/90);
    step(dt);remaining-=dt;
  }
  paint();
  frame=requestAnimationFrame(tick);
}
let frame;
flyBtn.addEventListener('click',()=>{
  game.hidden=false;
  hero.classList.add('flying');
  hero.querySelector('.home-shell').inert=true;
  const bounds=game.getBoundingClientRect();
  if(bounds.bottom>innerHeight||bounds.top<0)game.scrollIntoView({block:'end',behavior:'instant'});
  fit();restart();
  pauseGame.focus({preventScroll:true});
  previous=performance.now();
  frame=requestAnimationFrame(tick);
});
function exit(){
  inputs.clear();cancelAnimationFrame(frame);game.hidden=true;
  hero.classList.remove('flying');
  hero.querySelector('.home-shell').inert=false;
  resize();
  flyBtn.focus({preventScroll:true});
}

game.querySelector('#game-exit').onclick=exit;
game.querySelector('#game-reset').onclick=restart;
pauseGame.onclick=()=>state(mode==='paused'?'playing':'paused');
function suspend(){
  if(!game.hidden&&mode==='playing')state('paused');
}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
const controls={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'fire'};
function press(id,action){
  if(mode!=='playing')return;
  inputs.set(id,action);
  if(action==='fire')fire();
}
window.addEventListener('keydown',e=>{
  if(game.hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  const key=e.code;
  if(!controls[key]&&!['KeyP','KeyR','Escape'].includes(key))return;
  e.preventDefault();
  if(e.repeat)return;
  if(key==='Escape')exit();
  else if(key==='KeyR')restart();
  else if(key==='KeyP')pauseGame.click();
  else press(key,controls[key]);
});
window.addEventListener('keyup',e=>inputs.delete(e.code));
for(const button of game.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId);
    press(e.pointerId,button.dataset.key);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>inputs.delete(e.pointerId);
}
})();
