/*
  Canvas adaptation of Ahmad Daghlas's wireframe geometry from
  github.com/ahmaddaghlas55/Asteroids — triangle model, 45 vertices with
  radial noise, rotation, translation, cyan asteroids, white ship.
  Ambient animation / free flight; no score, enemy HUD or reproduction
  of another game's levels or assets.
*/
(() => {
const canvas=document.querySelector('#space');if(!canvas)return;
const ctx=canvas.getContext('2d');if(!ctx)return;
const hero=document.querySelector('.home'),pauseBtn=document.querySelector('#toggle-motion'),flyBtn=document.querySelector('#toggle-fly'),hint=document.querySelector('#flight-hint'),touch=document.querySelector('#touch-controls');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let width=1,height=1,paused=reduce.matches,flying=false,last=0,keys=new Set(),rocks=[],player={x:0,y:0,dx:8,dy:3,angle:.8},initialized=false;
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
  draw();
}
function wireframe(model,x,y,angle,scale,color,alpha=1){
  const c=Math.cos(angle),s=Math.sin(angle);
  ctx.strokeStyle=color;ctx.lineWidth=1;ctx.globalAlpha=alpha;ctx.beginPath();
  model.forEach(([px,py],i)=>{const nx=Math.round((px*c-py*s)*scale+x)+.5,ny=Math.round((px*s+py*c)*scale+y)+.5;i?ctx.lineTo(nx,ny):ctx.moveTo(nx,ny);});ctx.closePath();ctx.stroke();ctx.globalAlpha=1;
}
function edgeAlpha(x,y){
 if(flying)return 1;
 const nx=x/width,ny=y/height;
 // Keep the actual colors in open space; quiet the geometry under the text / portrait.
 if(nx<.09||nx>.91||ny<.10||ny>.89)return 1;
 return .16;
}
function draw(){
 ctx.clearRect(0,0,width,height);
 rocks.forEach(a=>wireframe(asteroidModel,a.x,a.y,a.angle,a.r,'#00ffff',edgeAlpha(a.x,a.y)));
 wireframe(shipModel,player.x,player.y,player.angle,1.8,'#ffffff',flying?1:Math.max(.8,edgeAlpha(player.x,player.y)));
}
function update(t){
 if(!last)last=t;const dt=Math.min((t-last)/1000,.045);last=t;
 if(!paused&&!document.hidden){
  for(const a of rocks){a.x=wrap(a.x+a.dx*dt,width);a.y=wrap(a.y+a.dy*dt,height);a.angle+=.5*dt;}
  if(flying){
   if(keys.has('left'))player.angle-=5*dt;if(keys.has('right'))player.angle+=5*dt;
   if(keys.has('up')){player.dx+=Math.sin(player.angle)*30*dt;player.dy-=Math.cos(player.angle)*30*dt;}
   if(keys.has('down')){player.dx-=Math.sin(player.angle)*30*dt;player.dy+=Math.cos(player.angle)*30*dt;}
   const speed=Math.hypot(player.dx,player.dy);if(speed>150){player.dx*=150/speed;player.dy*=150/speed;}
  } else{player.angle+=.26*dt;player.dx=9+Math.sin(t*.0008)*4;player.dy=3+Math.cos(t*.0007)*2;}
  player.x=wrap(player.x+player.dx*dt,width);player.y=wrap(player.y+player.dy*dt,height);
  draw();
 }
 requestAnimationFrame(update);
}
function setPause(n){paused=n;pauseBtn.textContent=paused?'Resume animation':'Pause animation';pauseBtn.setAttribute('aria-pressed',String(paused));draw();}
function toggleFly(){
 flying=!flying;hero.classList.toggle('flying',flying);flyBtn.textContent=flying?'Exit flight':'Fly ship';flyBtn.setAttribute('aria-pressed',String(flying));hint.hidden=!flying;touch.hidden=!flying;keys.clear();
 if(flying){player.x=width*.5;player.y=height*.5;player.dx=0;player.dy=0;setPause(false);}
 draw();
}
pauseBtn.addEventListener('click',()=>setPause(!paused));flyBtn.addEventListener('click',toggleFly);
const map={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
window.addEventListener('keydown',e=>{if(!flying)return;if(e.key==='Escape'){toggleFly();return;}if(map[e.key]){keys.add(map[e.key]);e.preventDefault();}});
window.addEventListener('keyup',e=>{if(map[e.key])keys.delete(map[e.key]);});
window.addEventListener('blur',()=>keys.clear());
touch.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>keys.delete(b.dataset.key)));});
new ResizeObserver(resize).observe(hero);resize();setPause(paused);requestAnimationFrame(update);
})();
