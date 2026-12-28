// Each visible mark in the yard is a monospaced glyph. Cache the skyline and
// truss at device resolution, then animate the hoist and the landing platform.
const word = {
 B:['#########  ','##      ## ','##       ##','##       ##','##      ## ','#########  ','##      ## ','##       ##','##       ##','##      ## ','#########  '],
 I:['########','   ##   ','   ##   ','   ##   ','   ##   ','   ##   ','   ##   ','   ##   ','   ##   ','   ##   ','########'],
 D:['########   ','##     ##  ','##      ## ','##       ##','##       ##','##       ##','##       ##','##       ##','##      ## ','##     ##  ','########   '],
 R:['#########  ','##      ## ','##       ##','##       ##','##      ## ','#########  ','##   ##    ','##    ##   ','##     ##  ','##      ## ','##       ##'],
 C:['  ######## ',' ##      ##','##         ','##         ','##         ','##         ','##         ','##         ','##         ',' ##      ##','  ######## '],
 K:['##       ##','##     ### ','##    ##   ','##  ###    ','## ##      ','####       ','## ##      ','##  ###    ','##    ##   ','##     ### ','##       ##']
}
const letters=Array.from({length:11},(_,i)=>[...'BIDBRICK'].map(k=>word[k][i]).join('  '))
const blue='#8fc0ff', ice='#c7e2ff', gold='#f6bf58', white='#f4f0df', dim='#6382a8', ink='#141413'
export function workshop(){
 const cv=document.querySelector('#yard'),box=cv.parentNode,sub=document.querySelector('#playstatus'),pause=document.querySelector('#pause')
 const layer=document.createElement('canvas'),ctx=cv.getContext('2d'),bg=layer.getContext('2d')
 let cols,rows,ground,mast,top,base,center,goal,x,left,right,dx,dy,w,h,mobile,px,sky=[]
 let t=0,last=0,key=0,score=0,offset=0,target=0,drop=null,hit=null,hidden=false,pointer=null,raf=0
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 let c=bg
 function text(x,y,s,color=white){
  c.fillStyle=color
  c.fillText(s,Math.round(x*dx),Math.round((y+.84)*dy))
 }
 function repeat(x,y,n,ch,color){text(x,y,ch.repeat(Math.max(0,Math.floor(n))),color)}
 function art(x,y,lines,color){lines.forEach((l,i)=>text(x,y+i,l,color))}
 function slope(a,b,x,y,color){
  for(let i=a;i<=x;i++){
   let v=b+(y-b)*(i-a)/(x-a)
   text(i,Math.round(v),Math.abs(v-Math.round(v))<.36?'=':y>b?'\\':'/',color)
  }
 }
 function resize(){
  w=box.clientWidth;h=box.clientHeight
  if(!w||!h)return
  mobile=w<830
  cols=mobile?Math.max(105,Math.round(w/5.5)):Math.max(204,Math.round(w/8.1))
  let d=Math.min(3,Math.max(1.5,devicePixelRatio,8/(w/cols)))
  cv.width=layer.width=Math.round(w*d);cv.height=layer.height=Math.round(h*d)
  dx=cv.width/cols;dy=dx*1.44;px=dx/.6
  rows=Math.floor(cv.height/dy)
  ground=rows-4;base=ground-11
  mast=mobile?Math.floor(cols*.79):Math.floor(cols*.877)
  top=mobile?base-30:Math.max(12,Math.round((base-28)*.68))
  center=mast-(mobile?32:37);left=center-15;right=center+15
  x=center+offset;goal=center+target
  for(const a of [bg,ctx]){
   a.font='bold '+px+'px "JetBrains Mono",monospace'
   const family=getComputedStyle(box).getPropertyValue('--font-code').trim()
   if(family)a.font='700 '+px+'px '+family+',monospace'
   a.textBaseline='alphabetic'
  }
  city()
  draw()
 }
 function city(){
  c=bg;sky=[]
  c.fillStyle=ink;c.fillRect(0,0,cv.width,cv.height)
  let seed=23
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let j=0;j<cols*rows/32;j++){
   const a=Math.floor(rand()*cols),b=Math.floor(rand()*ground)
   if((mobile&&b<top-9)||(!mobile&&a<cols*.49&&b<base-1))continue
   if(rand()>.95){sky.push([a,b]);continue}
   text(a,b,rand()>.8?'+':'.',rand()>.5?'#595c60':'#353638')
  }
  // Several depths of type, with a low skyline behind the controls.
  for(let band=0;band<2;band++){
   for(let a=-1;a<cols;){
    const wide=4+Math.floor(rand()*10)
    const ceiling=!mobile&&a<cols*.45?9:24
    const roof=ground-3-Math.floor(rand()*(ceiling-band*4))
    let col=band?'#343435':'#252629'
    if(rand()>.62){
     text(a+2,roof-3,'+',col);art(a+2,roof-2,['|','|'],col)
    }
    for(let b=roof;b<ground;b++){
     c.fillStyle=ink;c.fillRect(a*dx,b*dy,wide*dx,dy+1)
     repeat(a,b,wide,b===roof?'_':band?'+':':',col)
     for(let j=1;j<wide-1;j+=2)if(b>roof+1&&rand()>.65)text(a+j,b,'#',rand()>.87?'#64513a':band?'#484848':'#333539')
    }
    a+=wide+Math.floor(rand()*3)
   }
  }
  const start=left-10,end=mast+16
  for(let b=top+3;b<ground;b++){
   text(mast-2,b,['|\\  /|','| \\/ |','| /\\ |','|/  \\|','|====|'][(b-top)%5],b>=base-1?'#495164':dim)
   text(mast+4,b,b%2?'|':'=',dim)
  }
  slope(start+2,top-1,mast,top-8,'#8b95a1');slope(center-6,top-1,mast,top-8,'#737c88');slope(mast,top-8,end,top-1,'#989994')
  art(mast-2,top-8,['  +',' /|\\',' /|\\',' /|\\','/ | \\','/ | \\','| | |','|=+=|'],ice)
  repeat(start,top,end-start+1,'=',ice)
  repeat(start,top+1,Math.ceil((end-start)/2),'/\\',blue)
  repeat(start,top+2,end-start+1,'=',blue)
  for(let j=0;j<3;j++)repeat(end-7,top+3+j,8,'#',j?'#73777b':'#bab9b0')
  art(mast-9,top+3,['+-------+','| // | /|','|/   |  |','|____|__|','[=======]'],ice)
  text(mast-8,top+5,'o_o',gold)
  // Letterpress sign
  const origin=mobile?Math.floor((cols-letters[0].length)/2):cols-letters[0].length-Math.round(cols*.048)
  c.fillStyle=ink;c.fillRect((origin-.5)*dx,base*dy,(letters[0].length+1)*dx,dy*11)
  for(let i=0;i<11;i++){
   const row=letters[i]
   for(let j=0;j<row.length;j++)if(row[j]==='#'){
    const glyph=['@','#','%','@','&','#'][Math.floor(rand()*6)]
    text(origin+j,base+i,glyph,i===0?white:i===10?'#c4c6bf':rand()>.34?'#efece2':'#d3d1c7')
   }
  }
  // A worker built from punctuation, independent of the header logo.
  const ax=mobile?origin+4:origin-15, ay=mobile?base-10:ground-10
  c.fillStyle=ink;c.fillRect(ax*dx,ay*dy,11*dx,10*dy)
  art(ax,ay,['   _=_','  /###\\',' /#####\\','========='],gold)
  art(ax,ay+4,['  |o o|','  |___|',' /|: :|\\',' ~~===~~','  || ||',' _|| ||_'],white)
  text(ax+3,ay+6,'|: :|',blue);text(ax+3,ay+7,'===',blue)
  if(!mobile){
    for(let i=0;i<3;i++)art(origin-26-i*8,ground-4,['+-----+','|\\   /|','| / \\ |','+-----+'],i===1?'#76664b':'#938268')
  }
  repeat(0,ground,cols,'=',blue)
  for(let i=1;i<5;i++){
   for(let a=0;a<cols;a++)text(a,ground+i,'+.*#:%-+'[Math.floor(rand()*8)],['','#66645e','#484744','#343430','#242422'][i])
  }
  c=ctx
 }
 function draw(){
  ctx.drawImage(layer,0,0)
  for(const [j,k] of sky)if(k<top+1||j<left-10)text(j,k,Math.sin(t*1.4+j)>.7?'+':'.',Math.sin(t*1.4+j)>.7?'#b6bcc1':'#484746')
  text(mast,top-8,'+',Math.sin(t*3)>0?'#f28a71':white)
  const start=top+5+Math.max(2,(base-top-18)*.36)+Math.sin(t*1.9)*.4
  const y=start+(drop===null?0:Math.min(1,((t-drop)/.57)**2)*(base-13-start))
  const hook=Math.floor(start)
  text(x-3,top+2,'[#####]',gold)
  for(let i=top+3;i<(drop!==null||hit?top+4:hook);i++)text(x-1,i,'| |',white)
  if(drop===null&&!hit)text(x-2,hook,'[===]',gold)
  if(drop===null&&!hit)text(x-2,hook+1,'/   \\',white)
  if(!hit){
    const coin=['    .=======.    ','  .##:::::::##.  ',' /#   |  |    #\\ ','|#  #######   ##|','|#   ##   ##  ##|','|#   ######   ##|','|#   ##   ##  ##|','|#  #######   ##|',' \\#   |  |    #/ ','  \'##.......##\'  ','    \'=======\'    ']
    for(let i=0;i<coin.length;i++){
      const row=coin[i]
      for(let j=0;j<row.length;j++)if(row[j]!==' ')text(x-8+j,y+1+i,row[j],i+j<6+Math.round(7*(1+Math.sin(t*1.2)))&&j<5?'#fff0bb':j>13?'#bf803e':gold)
    }
  }
  const on=hit?.ok?'#76d8aa':blue
  text(goal-8,base-2,'[===============]',on)
  text(goal-7,base-1,'^ ^ ^ ^ ^ ^ ^ ^',on)
  if(hit)text(goal-4,base-4,hit.ok?'+1 BRICK':'  MISS',hit.ok?'#8ce1b1':'#eda483')
 }
 function move(v){
  if(hit||drop!==null)return
  x=Math.min(right,Math.max(left,x+v));offset=x-center;draw()
 }
 function fire(){
  if(hit||drop!==null)return
  drop=t;request()
 }
 function request(){if(!raf&&!hidden&&!document.hidden)raf=requestAnimationFrame(frame)}
 function frame(now){
  raf=0
  if(hidden||document.hidden)return
  let dt=Math.min(.055,(now-last)/1000)
  if(dt>=.032){
   t+=dt;last=now
   if(key)move(key*dt*19)
   if(drop!==null&&t-drop>=.57){
     hit={ok:Math.abs(x-goal)<=5,start:t};drop=null
     if(hit.ok){score++;sub.textContent='On target! · Score '+score}
     else sub.textContent='Missed! Aim for the blue pad.'
   }
   if(hit&&t-hit.start>1.05){
    if(hit.ok){target=[-10,9,-6,12,0][(score-1)%5];goal=center+target}
    hit=null
   }
   draw()
  }
  if(!paused||key||drop!==null||hit)request()
 }
 function toggle(){pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-pressed',String(paused));request()}
 pause.onclick=()=>{paused=!paused;toggle()};toggle()
 document.querySelectorAll('[data-crane]').forEach(b=>b.onclick=()=>b.dataset.crane==='drop'?fire():move(Math.sign(+b.dataset.crane)*3))
 cv.onpointerdown=e=>{pointer=e.pointerId;cv.setPointerCapture(pointer);cv.focus({preventScroll:true})}
 cv.onpointermove=e=>{if(e.pointerId===pointer)move((e.clientX-cv.getBoundingClientRect().left)*cols/w-x)}
 cv.onpointerup=e=>{if(pointer===e.pointerId)fire();pointer=null}
 cv.onpointercancel=()=>{pointer=null}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!['BODY','CANVAS'].includes(e.target.tagName)||box.getBoundingClientRect().bottom<90)return
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();if(!key)move(e.key==='ArrowLeft'?-1:1);key=e.key==='ArrowLeft'?-1:1;request()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)fire()}
 })
 window.addEventListener('keyup',()=>key=0)
 window.addEventListener('blur',()=>key=0)
 document.addEventListener('visibilitychange',request)
 new IntersectionObserver(([entry])=>{hidden=!entry.isIntersecting;request()}).observe(box)
 new ResizeObserver(resize).observe(box)
 resize();document.fonts.ready.then(resize)
}
