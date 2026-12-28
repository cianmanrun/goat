// A local pixel workshop. The crane illustrates a grant, it never changes a market record.
export function workshop(){
 const cv=document.querySelector('#yard')
 if(!cv)return
 const c=cv.getContext('2d'),box=cv.parentNode
 const ink='#111313',blue='#82b6eb',lt='#cbe5fa',steel='#426583',dark='#26394d',slate='#252729',gold='#efb548',warm='#fff0b4',shade='#a1612c',paper='#efe9d5'
 const sprite=['     ooooo    ','    oyywyyo   ','   oyyywyyyo  ','  owwyyyyyyyo ','  ossssssssso ','    occcccco  ','   oocbcbcco  ','   ooccccoco  ','  oyooooooyo  ','  owybbbyywo  ','  ocyblbyyco  ','  ooobbbbboo  ','   obboobbo   ','  oooo oooo   ']
 function r(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
 }
 function line(x,y,X,Y,col,n=1){
  let k=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
  for(let i=0;i<=k;i++)r(x+i*(X-x)/k,y+i*(Y-y)/k,n,n,col)
 }
 function label(txt,x,y,col,n=7){
  c.font='bold '+n+'px monospace';c.fillStyle=col;c.fillText(txt,x,y)
 }
 function worker(x,y,s=1){
  const colors={o:ink,w:warm,y:gold,s:shade,c:paper,b:steel,l:blue}
  sprite.forEach((row,j)=>[...row].forEach((v,i)=>{if(colors[v])r(x+i*s,y+j*s,s,s,colors[v])}))
 }
 function block(x,y,w,h,color=steel,top=lt){
  r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,color);r(x,y,w,1,top);r(x,y,1,h,top)
  r(x+w-2,y+1,2,h-1,'#0004');r(x,y+h-2,w,2,'#0005')
 }
 function stripes(x,y,w){
  r(x,y,w,4,ink)
  for(let i=0;i<w-6;i+=7)line(x+i,y+2,x+i+2,y,gold,2)
 }
 function coin(x,y,t){
  let a=.88+.12*Math.cos(t*1.8)
  const disc=(dx,dy,rad,col)=>{
   for(let l=-rad;l<=rad;l++){
    const span=Math.round(Math.sqrt(rad*rad-l*l)*a)
    r(x-span+dx,y+l+dy,2*span+1,1,col)
   }
  }
  disc(2,2,23,ink);disc(3,1,22,shade)
  for(let j=-14;j<=16;j+=4)r(x+Math.sqrt(484-j*j)*a,y+j,3,1,gold)
  disc(0,0,22,shade);disc(0,-1,21,warm);disc(0,0,20,gold);disc(0,0,17,shade);disc(0,1,16,'#ffcd65')
  line(x-13,y+6,x+4,y-11,'#ffe59c',2);line(x-10,y+8,x+8,y-10,'#ffe59c')
  const glyph=['   ##   ',' ###### ','##    ##','##      ',' #####  ','  ##### ','      ##','##    ##',' ###### ','   ##   ']
  glyph.forEach((v,j)=>[...v].forEach((s,i)=>{if(s==='#')r(x-8+i*2,y-10+j*2+1,2,2,'#985122')}))
  if(Math.sin(t*2)>.6){r(x-16,y-19,1,9,warm);r(x-20,y-15,9,1,warm)}
 }
 let width,height,x=0,left,right,center,floor,small
 let drop=0,win=0,clock=0,plays=0,prev=0,key=0,pointer=false
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 let seed=17
 function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function resize(){
   small=box.clientWidth<800
   let scale=small?Math.max(1.32,box.clientWidth/310):Math.max(1.65,Math.min(box.clientWidth/604,box.clientHeight/267))
   width=cv.width=Math.ceil(box.clientWidth/scale);height=cv.height=Math.ceil(box.clientHeight/scale)
   c.imageSmoothingEnabled=false
   floor=height-19;center=Math.round(small?width*.41:width*.64)
   left=center-49;right=center+51;x=center
   paint()
 }
 function paint(){
  seed=223
  let t=clock,ground=floor,top=ground-201,mast=center+89
  c.clearRect(0,0,width,height)
  for(let i=0;i<width*.68;i++){
    let a=rnd()*width,b=rnd()*(height-40),p=rnd()
    r(a,b,1,1,'rgba(220,233,251,'+(.11+p*.44+.1*Math.sin(t*2+i))+')')
    if(p>.982){r(a-1,b,3,1,'#839799');r(a,b-1,1,3,'#839799')}
  }
  for(let j=0;j<2;j++){
   let pos=-5
   while(pos<width){
    const w=9+Math.floor(rnd()*22),h=12+Math.floor(rnd()*(j?29:49)),y=ground-h
    const color=j?'#22262a':'#1b1e21'
    r(pos,y,w,h,color);r(pos+5,y-3,w/2,3,color)
    if(rnd()>.55){r(pos+7,y-11,1,9,color);r(pos+7,y-12,1,1,'#955443')}
    for(let u=pos+3;u<pos+w-2;u+=4)for(let v=y+3;v<ground-3;v+=5)if(rnd()>.65)r(u,v,2,2,rnd()>.93?'#987146':j?'#38424b':'#2b3238')
    pos+=w+1
   }
  }
  // Lattice tower and counterweight
  for(const off of [0,17]){
   r(mast+off,top,4,200,steel);r(mast+off,top,1,200,blue)
  }
  for(let j=top;j<ground-17;j+=16){
   line(mast+3,j,mast+16,j+15,steel,2);line(mast+3,j+14,mast+16,j,'#6990b3',2)
   r(mast,j,20,2,blue);r(mast+3,j,1,1,lt)
  }
  const start=left-26, end=mast+49
  line(start+5,top,mast+8,top-28,steel);line(start+61,top,mast+8,top-28,steel)
  line(mast+8,top-28,end-4,top,steel);line(mast,top,mast+8,top-28,blue,2);line(mast+18,top,mast+8,top-28,blue,2)
  block(mast+5,top-29,8,4,steel,blue)
  r(mast+8,top-33,2,3,Math.sin(t*3)>0?'#ff8263':'#853e2b')
  r(start,top,end-start,13,dark)
  for(let i=start;i<end-8;i+=10){line(i,top+2,i+5,top+9,blue,2);line(i+5,top+9,i+10,top+2,steel,2)}
  r(start,top,end-start,2,lt);r(start,top+11,end-start,2,blue)
  for(let i=0;i<3;i++)block(end-21+i*7,top+13,6,19,'#737875',paper)
  block(mast-17,top+12,25,21,blue,lt)
  r(mast-15,top+14,18,12,ink);r(mast-14,top+15,10,10,dark);r(mast-3,top+15,5,10,dark)
  line(mast-14,top+21,mast-9,top+16,blue);r(mast-15,top+29,16,2,steel)
  r(mast-20,top+34,32,3,steel)
  // Free-hanging coin, aligned with the hopper.
  let fall=drop?Math.min(1,(t-drop)/.64):0
  let cy=Math.round(top+75+2*Math.sin(t*2.4)),coinY=cy+fall*fall*(ground-24-cy)
  let hook=cy-26-(drop?Math.round(fall*10):0)
  block(x-11,top+9,23,8,shade,gold);stripes(x-9,top+11,20)
  for(let j of [-4,4])r(x+j,top+17,1,hook-top-16,paper)
  block(x-6,hook-2,13,5,gold,warm)
  if(!drop){line(x-2,hook,x-9,cy-20,paper);line(x+2,hook,x+9,cy-20,paper)}
  if(!win||t-win>1.1)coin(x,coinY,t)
  // Receiver, pipes and inspection screen.
  for(let j=0;j<3;j++){
    block(center+37+j*9,ground-47-j*5,6,41+j*5,'#485461','#9faaa7')
    block(center+36+j*9,ground-48-j*5,9,4,'#778087',paper)
  }
  block(center-29,ground-46,64,45,steel,blue)
  for(let i=0;i<6;i++)r(center+21,ground-33+i*4,8,2,dark)
  for(let i=0;i<13;i++)r(center-32-i,ground-59-i,69+i*2,2,i%3===0?steel:blue)
  block(center-42,ground-70,89,7,'#414444',lt);stripes(center-40,ground-69,86)
  block(center-25,ground-59,54,15,dark,blue)
  for(let j=0;j<5;j++)r(center-18+j*8,ground-55,5,6,win||j===Math.floor(t*4)%5?'#7cddaf':'#456579')
  block(center-24,ground-39,40,31,dark,blue);r(center-21,ground-36,34,24,ink)
  if(win){line(center-13,ground-25,center-7,ground-19,'#82d6a7',3);line(center-7,ground-19,center+4,ground-31,'#82d6a7',3)}
  else{for(let j of [-15,1]){
    line(center+j+5,ground-30,center+j,ground-25,blue,2);line(center+j,ground-25,center+j+5,ground-20,blue,2)}
    line(center-2,ground-32,center-7,ground-18,paper,2)
    r(center-1,ground-31,12,14,ink);line(center,ground-30,center+5,ground-25,blue,2);line(center+5,ground-25,center,ground-20,blue,2)
  }
  block(center+34,ground-30,109,27,dark,steel)
  for(let i=0;i<17;i++)r(center+38+i*6,ground-26,3,18,steel)
  block(center+30,ground-9,133,8,'#474b52','#a3a7a6')
  for(let j=0;j<21;j++)r(center+34+j*6,ground-6,2,2,ink)
  for(let j=0;j<3;j++){
    let q=center+34+(Math.floor(t*8)+j*37)%111
    block(q,ground-24,15,14,'#a66540','#f0c183');r(q+6,ground-24,3,12,'#efba72');r(q+1,ground-18,5,3,paper)
  }
  for(let j=0;j<width;j+=19){
    r(j,ground,19,19,'#212328');r(j,ground,18,2,'#979787');r(j,ground+3,18,4,'#464747')
    line(j+2,ground+8,j+11,ground+17,'#444547',2);line(j+11,ground+17,j+18,ground+8,'#444547',2)
    r(j+2,ground+4,2,1,ink)
  }
  for(let j=0;j<4;j++){
   let q=center-98-j*21
   if(j!==1){block(q,ground-16,18,16,'#504b42','#c2a16f');line(q+2,ground-14,q+14,ground-3,'#917450',2);line(q+14,ground-14,q+2,ground-3,'#917450',2)}
  }
  worker(center-70,ground-28+(Math.sin(t*3)>0?-1:0),2)
  if(win)for(let j=0;j<12;j++){
    const a=j*2.4,k=(t-win)*55
    r(center+Math.cos(a)*k,ground-70-Math.sin(a)*k+(t-win)*18,2,2,j%2?gold:lt)
  }
 }
 function move(d){if(!drop&&!win)x=Math.max(left,Math.min(right,x+d));paint()}
 function fire(){
  if(drop||win)return
  drop=clock||.001
 }
 const sub=document.querySelector('#playstatus')
 function frame(now){
  let dt=Math.min(.05,(now-prev)/1000)
  if(dt>=.03){
   prev=now
   if(!document.hidden&&box.getBoundingClientRect().bottom>0&&(!paused||drop||win||key)){
    clock+=dt
    if(key)move(key*dt*50)
    if(drop&&clock-drop>.56){
      drop=0
      if(Math.abs(x-center)<25){
        win=clock;plays++
        sub.textContent=['Brief posted','Offers received','Partner chosen','Product delivered'][(plays-1)%4]+' · game only'
      }else sub.textContent='Missed! Aim at the striped bin.'
    }
    if(win&&clock-win>1.1){x=plays%2?left:right;win=0}
    paint()
   }
  }
  requestAnimationFrame(frame)
 }
 document.querySelectorAll('[data-crane]').forEach(b=>b.onclick=()=>b.dataset.crane==='drop'?fire():move(Number(b.dataset.crane)))
 document.querySelector('#pause').onclick=e=>{paused=!paused;e.currentTarget.textContent=paused?'Play':'Pause'}
 cv.onpointerdown=ev=>{pointer=true;cv.setPointerCapture(ev.pointerId);cv.focus({preventScroll:true})}
 cv.onpointermove=ev=>{if(pointer)move((ev.clientX-cv.getBoundingClientRect().left)*width/cv.clientWidth-x)}
 cv.onpointerup=()=>{if(pointer)fire();pointer=false}
 cv.onpointercancel=()=>{pointer=false}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!['BODY','CANVAS'].includes(e.target.tagName)||box.getBoundingClientRect().bottom<90)return
  if(e.key.startsWith('Arrow')&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();key=e.key==='ArrowLeft'?-1:1}
  if(e.code==='Space'&&!e.repeat){e.preventDefault();fire()}
 })
 window.addEventListener('keyup',()=>key=0)
 window.addEventListener('blur',()=>key=0)
 new ResizeObserver(resize).observe(box)
 resize();requestAnimationFrame(frame)
}