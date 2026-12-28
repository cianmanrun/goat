// Cached type illustration in character coordinates. The builder uses the original pixel SVG.
const font={
 B:['111111110','111111111','110000011','110000011','111111110','111111110','110000011','110000011','110000011','111111111','111111110'],
 I:['111111','111111','001100','001100','001100','001100','001100','001100','001100','111111','111111'],
 D:['111111100','111111110','110000111','110000011','110000011','110000011','110000011','110000011','110000111','111111110','111111100'],
 R:['111111110','111111111','110000011','110000011','111111111','111111110','110111000','110011100','110001110','110000111','110000011'],
 C:['011111110','111111111','110000011','110000000','110000000','110000000','110000000','110000000','110000011','111111111','011111110'],
 K:['110000011','110000111','110001110','110011100','111111000','111110000','111111000','110011100','110001110','110000111','110000011']
}
const sign=Array.from({length:11},(_,i)=>[...'BIDBRICK'].map(ch=>font[ch][i]).join('00'))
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
 const face=document.querySelector('.appbar .brand img')
 const token=document.createElement('canvas')
 let mono='monospace', origin, coinR, tokenX, tokenY
 function size(p=1,weight=700){c.font=weight+' '+(px*p)+'px '+mono}
 function hide(a,b,u,v,color=ink){c.fillStyle=color;c.fillRect(a*dx,b*dy,u*dx,v*dy)}
 // The cable is set one character at a time along the straight line. Offset
 // from the grid by fractions of a cell so the stays meet their anchor points.
 function stay(a,b,x,y,col){
  const count=Math.ceil(Math.hypot(x-a,(y-b)*1.44)*1.6)
  c.save();size(.64);c.fillStyle=col
  c.translate(a*dx,b*dy);c.rotate(Math.atan2((y-b)*dy,(x-a)*dx))
  const len=Math.hypot((x-a)*dx,(y-b)*dy)
  for(let i=0;i<count;i++)c.fillText('-',i*len/count,.035*dy+px*.21)
  c.restore()
 }
 function resize(){
  w=box.clientWidth;h=box.clientHeight
  if(!w||!h)return
  mobile=w<830
  cols=mobile?Math.max(105,Math.round(w/5.5)):Math.max(204,Math.round(w/8.1))
  const d=Math.min(3,Math.max(1.65,devicePixelRatio,10/(w/cols)),4800/w)
  cv.width=layer.width=Math.round(w*d);cv.height=layer.height=Math.round(h*d)
  dx=cv.width/cols;dy=dx*1.44;px=dx/.6
  rows=Math.floor(cv.height/dy)
  ground=rows-4;base=ground-11
  mast=mobile?Math.floor(cols*.79):Math.floor(cols*.867)
  top=mobile?base-30:Math.max(12,Math.round((base-28)*.68))
  center=mast-(mobile?32:37);left=center-15;right=center+15
  x=center+offset;goal=center+target
  origin=mobile?(cols-96)/2:cols-96-Math.round(cols*.048)
  mono=getComputedStyle(box).getPropertyValue('--font-code').trim()||'monospace'
  coinR=mobile?10.3:10.65
  tokenArt();city();draw()
 }
 function solanaType(r){
  // Three slanted bars on a type grid. Keep the slash ends visible on phones.
  const width=r*1.10, height=width*88/101
  const lines=width*w/cv.width<58?2:3
  const bar=height*21.79/88, step=bar/lines
  const count=lines===2?9:14
  const advance=(width-bar+step)/count
  const gradient=c.createLinearGradient(-width*.415,height*.524,width*.381,-height*.534)
  for(const [offset,color] of [[.08,'#9945ff'],[.30,'#8752f3'],[.50,'#5497d5'],[.60,'#43b4ca'],[.72,'#28e0b9'],[.97,'#19fb9b']]){
   gradient.addColorStop(offset,color)
  }
  c.save()
  c.fillStyle=gradient
  c.textAlign='center'
  c.font='800 '+advance*1.78+'px '+mono
  const metrics=c.measureText('#')
  c.textBaseline='alphabetic'
  const lift=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
  for(let band=0;band<3;band++){
   const reverse=band===1,cap=reverse?'\\':'/'
   for(let i=0;i<lines;i++){
    const shift=((lines-1)/2-i)*step*(reverse?-1:1)
    const y=(band-1)*(height-bar)/2+(i-(lines-1)/2)*step
    for(let j=0;j<count;j++){
     const glyph=j===0||j===count-1?cap:(i===1&&lines===3?'@':'#')
     c.fillText(glyph,(j-(count-1)/2)*advance+shift,y+lift)
    }
   }
  }
  c.restore()
 }
 function tokenArt(){
  // Sub-cell, concentric rings of glyphs form a reeded edge and a raised rim.
  const r=coinR*dx
  token.width=token.height=Math.ceil(r*2.36)
  c=token.getContext('2d')
  tokenX=token.width*.476;tokenY=token.height*.485
  c.translate(tokenX,tokenY)
  c.fillStyle='#101113';c.beginPath();c.arc(0,0,r*.98,0,Math.PI*2);c.fill()
  const hues=['#6f371b','#904b1d','#bb6d28','#dc9234','#f4b549','#ffcf6d','#ffe59c','#fff2c2']
  const ring=(ratio,n,glyphs,level,scale,off=0)=>{
    size(scale);c.textAlign='center';c.textBaseline='middle'
    for(let i=0;i<n;i++){
     const angle=i*2*Math.PI/n,cs=Math.cos(angle),sn=Math.sin(angle)
     let value=Math.round(level-1.5*(cs+sn)+.7*Math.sin(4*angle))
     c.fillStyle=hues[Math.max(0,Math.min(7,value))]
     c.fillText(glyphs[i%glyphs.length],r*(ratio*cs+off),r*(ratio*sn+off*.55))
    }
  }
  ring(1,132,'#%',1,.51,.085)
  ring(1,136,'#@#',3,.53,.045)
  ring(.992,132,'##',4,.51)
  ring(.947,122,'@#',5,.57)
  ring(.883,94,'+:',4,.5)
  ring(.823,116,'##',3,.45)
  ring(.780,104,'*',5,.35)
  solanaType(r)
  c=ctx
 }
 function architecture(){
  const start=left-10,end=mast+16
  // Stair cage, side lattice and its shadow.
  for(let i=0;i<base-top-8;i++){
   const j=top+4+i
   hide(mast-3,j,8.5,1)
   text(mast-3,j,'|',ice);text(mast+3,j,'|',blue)
   text(mast+4,j,i%2?'||':'==',dim)
   const step=i%6
   if(step===0)text(mast-2,j,'=====',blue)
   else {
    text(mast-3+step,j,'\\',dim)
    text(mast+3-step,j,step===3?'X':'/',blue)
   }
  }
  hide(mast-5,base-4,11,4)
  art(mast-5,base-4,['+=========+','|/ / / / /|','[=========]','##       ##'],dim)
  // Triangulated support and marker beacon.
  const peak=top-8
  for(const i of [start+1,start+18,center+10,end-1])stay(mast+.4,peak+.55,i,top+.35,i===start+18?dim:'#95acbf')
  for(let j=0;j<8;j++){
   const edge=.45+j*.39
   text(mast-edge,peak+j,'/',ice);text(mast+edge,peak+j,'\\',blue)
   if(j>1)text(mast,peak+j,j%2?'X':'+',dim)
  }
  text(mast-1,peak,'[ ]',blue)
  // Cantilever, upper safety rail, cross-braces and counterweights.
  const length=end-start
  hide(start,top,length,4)
  repeat(start,top,length,'=',ice)
  repeat(start,top+3,length,'=',blue)
  for(let j=start;j<end-3;j+=4){
   text(j,top+1,'\\  /',blue);text(j,top+2,' \\/ ',blue)
   text(j+1,top+.87,'--',dim)
   if((j-start)%8===0)text(j,top,'+',white)
  }
  for(let j=0;j<2;j++)text(end-1,top+1+j,'|',blue)
  size(.7)
  repeat(start,top-.64,length/.7,'_',dim)
  for(let j=start;j<end;j+=4)text(j,top-.4,'|',dim)
  size()
  for(let j=0;j<3;j++){
   text(end-9,top+4+j,'|##|##|##|',j?'#84817c':'#ccc5b3')
  }
  text(end-9,top+7,'+==+==+==+',dim)
  hide(mast-12,top+4,11,7)
  art(mast-12,top+4,['  +-------+',' /   |    |','/    |    |','|    |    |','|====+====|','| ///     |','[=========]'],ice)
  text(mast-10,top+6,'//',blue)
  text(mast-6,top+6,'//',dim)
  text(mast-5,top+9,'==',gold)
  text(mast-11,top+7,'---',dim)
  for(const i of [start+1,mast-12,end-3])text(i,top+3,'*',gold)
 }
 function city(){
  c=bg;size();sky=[]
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
    const ceiling=!mobile&&a<cols*.45?8:21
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
  architecture()
  marquee()
  builder()
  repeat(0,ground,cols,'=',blue)
  for(let i=1;i<5;i++){
   for(let a=0;a<cols;a++)text(a,ground+i,'+.*#:%-+'[Math.floor(rand()*8)],['','#66645e','#484744','#343430','#242422'][i])
  }
  c=ctx;size()
 }
 function marquee(){
  hide(origin-.5,base,97,11)
  const gridW=sign[0].length, pitch=96/gridW
  // Stroke, bevel and offset shadow on a tighter type grid than the skyline.
  const on=(i,j)=>sign[i]?.[j]==='1'
  const n=dx*box.clientWidth/cv.width<4.2?1:2
  size(1.12/n)
  for(let i=0;i<11*n;i++)for(let j=0;j<gridW*n;j++){
   const u=Math.floor(j/n),v=Math.floor(i/n)
   if(!on(v,u)&&on(Math.floor((i-1)/n),Math.floor((j-1)/n)))
    text(origin+(j+.16)*pitch/n,base+(i+.92)/n-.84,'#','#55657c')
  }
  for(let i=0;i<11*n;i++)for(let j=0;j<gridW*n;j++){
   const u=Math.floor(j/n),v=Math.floor(i/n)
   if(!on(v,u))continue
   const shine=(i%n===0&&!on(v-1,u))||(j%n===0&&!on(v,u-1))
   const bevel=n>1&&((i%n===n-1&&!on(v+1,u))||(j%n===n-1&&!on(v,u+1)))
   let glyph=shine?'@':bevel?'#':['#','%','#','@'][(i+j)%4]
   const col=shine?'#fffdf4':bevel?'#a9adb0':(i+j)%2?'#eee9de':'#d2d0c9'
   text(origin+(j+.03)*pitch/n,base+(i+.9)/n-.84,glyph,col)
  }
  size()
 }
 // A 16-column worker. The original 16x16 brand image sits above these rows.
 const overalls=[
  '    GGbbbbGG    ',
  '   wYGbbBBGYw   ',
  '  wYYGgbBBgGYY  ',
  '  YYbWgBBBgwGY  ',
  '  YbbYwbbbYwBb  ',
  '  bBbYwBBBgYBb  ',
  ' wwWbGGbbBGGwWw ',
  ' WwWbkkkwwkkwWw ',
  '  wbttgBGGbBbw  ',
  '    ttBBBBBB    ',
  '    bbBBkbBB    ',
  '    bbBB bbB    ',
  '    bbbb bbb    ',
  '   kkkkt kkkt   ',
  '   tttttt ttttt ',
  '   kkkkkk kkkkk '
 ]
 const cloth={G:'#cb7629',g:'#f1b449',Y:'#ffb838',b:'#50769b',B:'#8fc0ff',w:'#fff2bf',W:'#f2ecdc',k:'#282431',t:'#925522'}
 const worker=document.createElement('canvas')
 let workerX=0,workerY=0
 function buildSprite(unit){
  worker.width=16*unit;worker.height=(16+overalls.length)*unit
  const painter=worker.getContext('2d')
  painter.imageSmoothingEnabled=false
  if(face.naturalWidth)painter.drawImage(face,0,0,worker.width,worker.width)
  overalls.forEach((row,j)=>[...row].forEach((key,i)=>{
   if(key===' ')return
   painter.fillStyle=cloth[key]
   painter.fillRect(i*unit,(j+16)*unit,unit,unit)
  }))
 }
 function builder(){
  const unit=Math.max(1,Math.round((mobile?9.7:w<1000?7.7:9.2)*dx/16))
  buildSprite(unit)
  const leftX=mobile?origin+4:origin-3-worker.width/dx
  const bottom=mobile?base:ground
  workerX=Math.round(leftX*dx)
  workerY=Math.round((bottom+.18)*dy)-worker.height
  if(!mobile){
   const count=w<1150?0:w<1320?1:2
   for(let i=0;i<count;i++){
    const a=leftX-9-i*8
    hide(a,ground-5,8,5)
    art(a,ground-5,['+=====+','|\\   /|','| >X< |','|/   \\|','+=====+'],i===1?'#75644c':'#a1875b')
   }
  }
 }
 function draw(){
  ctx.drawImage(layer,0,0)
  const hop=hit?.ok&&!paused?Math.max(0,Math.sin(Math.min(1,(t-hit.start)/.42)*Math.PI)):0
  ctx.drawImage(worker,workerX,workerY-Math.round(hop*dy*1.35))
  for(const [j,k] of sky)if(k<top-8||j<left-10)text(j,k,Math.sin(t*1.4+j)>.7?'+':'.',Math.sin(t*1.4+j)>.7?'#b6bcc1':'#484746')
  text(mast,top-8,'*',Math.sin(t*3)>0?'#ff8866':white)
  const diameter=coinR*2*dx/dy
  const bottom=base-2.6-diameter
  const start=top+7+(bottom-top-7)*.35+Math.sin(t*1.65)*.34
  const y=start+(drop===null?0:Math.min(1,((t-drop)/.57)**2)*(bottom-start))
  const hook=start-1
  const attached=drop===null&&!hit
  text(x-4,top+3,'[o=====o]',gold)
  text(x-3,top+4,'[#####]',dim)
  if(attached){
    for(let j of [-1.65,1.65])stay(x+j,top+4.8,x+j,hook+.33,'#dedbcf')
    text(x-2.5,hook-.5,'[=O=]',gold)
    stay(x-1.1,hook+.34,x-4,hook+1.6,white)
    stay(x+1.1,hook+.34,x+4,hook+1.6,white)
  }
  if(!hit){
    const a=x*dx,b=y*dy+coinR*dx
    ctx.drawImage(token,Math.round(a-tokenX),Math.round(b-tokenY))
    const flash=Math.sin(t*2.1)
    if(flash>.65&&attached)text(x-coinR*.87,y+diameter*.14,'*',flash>.85?'#fffbe8':gold)
  }
  const on=hit?.ok?'#76d8aa':blue
  hide(goal-9,base-2.08,18,2.08)
  text(goal-9,base-2,'[================]',on)
  text(goal-9,base-1,'|  / / / / / / / |',dim)
  text(goal-1.5,base-2,' v ',hit?.ok?white:blue)
  if(hit)text(goal-4,base-4,hit.ok?'+1 BRICK':'  MISS',hit.ok?'#8ce1b1':'#eda483')
 }
 function move(v,redraw=true){
  if(hit||drop!==null)return
  x=Math.min(right,Math.max(left,x+v));offset=x-center;if(redraw)draw()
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
   if(key)move(key*dt*19,false)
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
 resize()
 Promise.allSettled([document.fonts.ready,face.decode()]).then(resize)
}
