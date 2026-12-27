{
const intro=document.getElementById('intro');
const T=document.getElementById('ticket'),R=document.getElementById('reader');
const screen=R.querySelector('.screen'),hint=intro.querySelector('.hint'),stage=intro.querySelector('.stage');
document.body.classList.add('intro-on');

const HINT='Swipe <b>boarding pass</b> to enter';
let home={x:0,y:0},slotY=0,rd={},tk={},pos={x:0,y:0},rot=-5;
let state='ready',drag=null,ins=null,locked=false;

function layout(){
  const W=innerWidth,H=innerHeight;
  tk={w:T.offsetWidth,h:T.offsetHeight};
  rd={w:R.offsetWidth,h:R.offsetHeight};
  const gap=Math.max(40,H*.08);
  const total=tk.h+gap+rd.h+70;
  const top=Math.max(70,(H-total)/2);
  rd.x=(W-rd.w)/2;rd.y=top+tk.h+gap;
  R.style.transform=`translate(${rd.x}px,${rd.y}px)`;
  hint.style.top=(rd.y+rd.h+34)+'px';
  home={x:(W-tk.w)/2,y:top};
  slotY=rd.y+rd.h*.15-tk.h*.62;   // ticket top when sitting in the slot
  if(state==='ready'&&!drag){pos={...home};rot=-5;paint()}
}
function paint(){T.style.transform=`translate(${pos.x}px,${pos.y}px) rotate(${rot}deg)`}
function setState(s,text){state=s;R.dataset.s=s;screen.textContent=text}
function say(h){hint.innerHTML=h}

function goHome(){
  T.classList.remove('inserted');T.classList.add('anim');
  pos={...home};rot=-5;paint();
  setTimeout(()=>T.classList.remove('anim'),560);
}
function fail(msg){
  locked=true;ins=null;drag=null;T.classList.remove('drag');
  setState('error','ERROR');say(msg);
  R.classList.remove('shake');void R.offsetWidth;R.classList.add('shake');
  pos.y=slotY-tk.h*.35;T.classList.add('anim');paint();
  setTimeout(()=>{goHome();setState('ready','READY');locked=false},1100);
  setTimeout(()=>{if(state==='ready')say(HINT)},2600);
}
function succeed(){
  locked=true;ins=null;drag=null;T.classList.remove('drag');
  setState('success','SUCCESS');say('Welcome aboard, <b>Gabrielle</b>');
  T.classList.add('anim');pos.x=rd.x+rd.w*.95;paint();
  setTimeout(takeoff,900);
}
function takeoff(){
  intro.classList.add('takeoff');
  setTimeout(()=>{scrollTo(0,0)},700);
  setTimeout(finish,1500);
}
function finish(){
  intro.classList.add('done');document.body.classList.remove('intro-on');
  removeEventListener('resize',layout);
  document.querySelector('.item')?.focus({preventScroll:true});
}

T.addEventListener('pointerdown',e=>{
  if(locked)return;
  T.setPointerCapture(e.pointerId);T.classList.add('drag');T.classList.remove('anim');
  drag={dx:e.clientX-pos.x,dy:e.clientY-pos.y};
});
T.addEventListener('pointermove',e=>{
  if(!drag||locked)return;
  if(!ins){
    pos={x:e.clientX-drag.dx,y:e.clientY-drag.dy};
    rot=-5*Math.max(0,Math.min(1,(slotY-pos.y)/(slotY-home.y||1)));
    const overlap=Math.min(pos.x+tk.w,rd.x+rd.w)-Math.max(pos.x,rd.x);
    if(pos.y>=slotY-6&&overlap>rd.w*.35){
      ins={px:e.clientX,py:e.clientY,x0:pos.x,t0:0,max:0};
      pos.y=slotY;rot=0;T.classList.add('inserted');
      setState('reading','READING');say('Now pull it <b>all the way</b> through');
    }
    paint();return;
  }
  // inside the slot: horizontal only
  const offY=e.clientY-ins.py;
  if(offY<-tk.h*.45||offY>tk.h*.6)return fail('Keep the pass <b>in the slot</b>, try again');
  const moved=e.clientX-ins.px;
  if(!ins.t0&&Math.abs(moved)>8)ins.t0=performance.now();
  pos.x=ins.x0+moved;pos.y=slotY+Math.max(-4,Math.min(4,offY*.05));
  ins.max=Math.max(ins.max,Math.abs(moved));
  paint();
  if(Math.abs(moved)>=rd.w*.8){
    const dt=performance.now()-ins.t0;
    if(dt<230)return fail('Too fast, <b>one smooth swipe</b>');
    if(dt>2600)return fail('Too slow, <b>one steady swipe</b>');
    succeed();
  }
});
function release(){
  if(!drag||locked){drag=null;return}
  T.classList.remove('drag');drag=null;
  if(ins)return fail('Pull it <b>all the way</b> through');
  // dropped somewhere else: float back
  goHome();
}
T.addEventListener('pointerup',release);
T.addEventListener('pointercancel',release);

// keyboard: Enter or Space plays a perfect swipe
T.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&!locked){
    e.preventDefault();locked=true;
    T.classList.add('anim');pos={x:rd.x-tk.w*.15,y:slotY};rot=0;paint();
    setTimeout(()=>{T.classList.add('inserted');setState('reading','READING')},560);
    setTimeout(()=>{locked=false;succeed()},1300);
  }
});
intro.querySelector('.skip').addEventListener('click',finish);

addEventListener('resize',layout);
setState('ready','READY');say(HINT);
layout();
document.fonts?.ready.then(layout);
}
