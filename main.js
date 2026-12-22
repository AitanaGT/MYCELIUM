/* MYCELIUM — p5.js. Cada palabra → contorno vectorial de MYCELIUM Regular → silueta deformada → campo de altura
   → micelio depositado fibra a fibra + luz y sombra en vivo. Ver «MOTOR DE COLONIA» más abajo. */
const PALS=[
 {n:'Psychedelic',h:['#2a0a5e','#c8157a','#ff6a13','#1fd1c3','#f6f0a0']},
 {n:'Organic',h:['#262a14','#4f5d27','#8c8a3a','#b0702f','#e8dcb8']},
 {n:'Warm',h:['#4a0620','#b3123f','#e2455f','#f08a52','#f9dccb']},
 {n:'Cool',h:['#0c1a45','#2f47b0','#6b4fcf','#24a6b8','#d4edf3']},
 {n:'Acid',h:['#1a3300','#4fa800','#b8ec00','#ffe600','#f5ffb4']},
 {n:'Monochrome',h:['#161616','#444444','#777777','#aaaaaa','#e8e8e8']}];
const $=id=>document.getElementById(id);
let custom=[],livePal=null,ready=false,dirty=true,font,cols=[],words=[],free=[],trail,tt=0,prog=0,running=false,finished=false,pal=0,rec=null,chunks=[],tm,hint='';
const hashS=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

function preload(){font=loadFont(FONT_DATA,()=>{},()=>status('No se pudo cargar la tipografía'))}
function boxSize(){const b=$('canvas-container').getBoundingClientRect();return[Math.max(300,b.width),Math.max(200,b.height)]}
function setup(){
  const[w,h]=boxSize();pixelDensity(Math.min(2,window.devicePixelRatio||1));
  createCanvas(w,h).parent('canvas-container');trail=createGraphics(w,h);
  textFont(font);ready=true;applyPalette();preview();setTimeout(fit,60);
  if($('splash'))splashOn();
}
function fit(){if(!ready)return;const[w,h]=boxSize();if(Math.abs(w-width)>2||Math.abs(h-height)>2){free=[];resizeCanvas(w,h);trail.resizeCanvas(w,h);const was=running;preview();if(was)start()}}
function windowResized(){fit()}
/* tipografía propia: arrastra un .otf/.ttf/.woff sobre la página y todo el sistema pasa a crecer desde sus contornos */
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{
  e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;
  if(!/\.(otf|ttf|woff)$/i.test(f.name)){status('Arrastra un archivo .otf, .ttf o .woff');return}
  const rd=new FileReader();
  rd.onload=()=>loadFont(rd.result,nf=>{font=nf;free=[];trail&&trail.clear();preview();status('Tipografía cargada: '+f.name)},()=>status('No se pudo leer esa tipografía'));
  rd.readAsDataURL(f);
});
const onBoard=e=>{const c=document.querySelector('#canvas-container canvas');return ready&&c&&(!e||e.target===c)&&!$('view-tool').hidden&&mouseX>=0&&mouseY>=0&&mouseX<=width&&mouseY<=height};
let lastFree=null;
function mousePressed(e){if(!onBoard(e))return;lastFree=[mouseX,mouseY];createFree(mouseX,mouseY)}
function mouseDragged(e){if(!onBoard(e)||!lastFree||Math.hypot(mouseX-lastFree[0],mouseY-lastFree[1])<110)return;lastFree=[mouseX,mouseY];createFree(mouseX,mouseY)}
function layout(str){
  words=[];trail.clear();
  const ws=str.trim().split(/\s+/).filter(Boolean).slice(0,30);if(!ws.length)return;
  textSize(100);const w100=ws.map(s=>textWidth(s)),maxW=width*.86;
  const fit=(size,free)=>{const k=size/100,sp=size*.26,L=[[]];let cur=0;
    for(let i=0;i<ws.length;i++){const ww=w100[i]*k;if(ww>maxW&&!free)return null;
      if(cur>0&&cur+sp+ww>maxW){L.push([]);cur=0}L[L.length-1].push(i);cur+=(cur?sp:0)+ww}
    return free||L.length*size*1.04<=height*.74?L:null};
  let lo=10,hi=Math.min(height*.5,width*.42),best=fit(lo)||fit(lo,true);
  for(let i=0;i<16;i++){const m=(lo+hi)/2,r=fit(m);if(r){lo=m;best=r}else hi=m}
  const size=lo,lh=size*1.04,y0=(height-best.length*lh)/2,sp=size*.26;
  best.forEach((line,li)=>{
    const ww=line.map(i=>w100[i]*size/100),lw=ww.reduce((a,b)=>a+b,0)+sp*(line.length-1);let x=(width-lw)/2;const base=y0+li*lh+size*.82;
    line.forEach((i,j)=>{{const o=wordObj(ws[i],x,base,size,words.length,str);o.w=ww[j];o.h=size*.76;o.nsx=o.seed*1.7;o.nsy=o.seed*.9;words.push(o)}x+=ww[j]+sp})
  });
}
// Contorno vectorial de la palabra: puntos, contornos y normales exteriores
function wordObj(t,x,base,size,i,str){
  let sf=.3,raw=font.textToPoints(t,x,base,size,{sampleFactor:sf,simplifyThreshold:0});
  if(raw.length>800)raw=font.textToPoints(t,x,base,size,{sampleFactor:sf*800/raw.length,simplifyThreshold:0});
  const cuts=[0];for(let k=1;k<raw.length;k++)if(dist(raw[k].x,raw[k].y,raw[k-1].x,raw[k-1].y)>size*.12)cuts.push(k);cuts.push(raw.length);
  const cont=[],pts=[];
  for(let c=0;c<cuts.length-1;c++){
    const a=cuts[c],b=cuts[c+1],n=b-a;if(n<3)continue;let area=0,cx=0,cy=0;
    for(let k=0;k<n;k++){const p=raw[a+k],q=raw[a+(k+1)%n];area+=p.x*q.y-q.x*p.y;cx+=p.x;cy+=p.y}
    cx/=n;cy/=n;const seg=[];let s=0;
    for(let k=0;k<n;k++){const p=raw[a+k],pr=raw[a+(k+n-1)%n],nx=raw[a+(k+1)%n];let tx=nx.x-pr.x,ty=nx.y-pr.y;const l=Math.hypot(tx,ty)||1;
      const o={x:p.x,y:p.y,nx:ty/l,ny:-tx/l};s+=o.nx*(p.x-cx)+o.ny*(p.y-cy);seg.push(o)}
    cont.push({seg,area,s});
  }
  const big=cont.reduce((m,c)=>Math.abs(c.area)>Math.abs(m.area)?c:m,cont[0]||{area:1});
  cont.forEach(c=>{const f=(c.s>=0?1:-1)*(Math.sign(c.area)===Math.sign(big.area)?1:-1);c.seg.forEach(o=>{o.nx*=f;o.ny*=f;pts.push(o)})});
  randomSeed(hashS(str)+i*977);
  return{t,x,base,size,cont,pts,seed:random(1000),delay:random(.0,.2),dur:random(.55,.8),sz:random(.8,1.3)};
}
/* ==========================================================================
   MOTOR DE COLONIA — silueta vectorial → campo de altura → micelio por fibras
   1. La silueta sale del contorno de MYCELIUM Regular: se desplaza con ruido sobre la normal,
      se dilata (funde letras y contraformas) y suma lóbulos de acumulación.
   2. Esa silueta se rasteriza en una rejilla ligera: de ella salen la distancia al borde,
      un campo de altura (cúpula + lóbulos + pliegues) y las normales para la luz.
   3. El micelio se deposita fibra a fibra, de dentro hacia fuera, siguiendo un campo de flujo
      coherente (dos familias cruzadas) y radial en el borde. Color por campo de ruido, no por fibra.
   4. Una capa de sombra/luz calculada en vivo da volumen. Todo se genera por código.
   ========================================================================== */
const TAU=Math.PI*2,CG=8,NQ=24,LW=[.4,.62,.95],AL=[.2,.3,.46];
const clamp01=v=>v<0?0:v>1?1:v,sstep=(a,b,x)=>{x=clamp01((x-a)/(b-a));return x*x*(3-2*x)},ease=t=>t*t*(3-2*t);
const hsh=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),
  a=hsh(ix,iy),b=hsh(ix+1,iy),c=hsh(ix,iy+1),d=hsh(ix+1,iy+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y)=>.55*vn(x,y)+.28*vn(x*2.1+7.3,y*2.1+3.1)+.17*vn(x*4.3+1.7,y*4.3+9.2);
const rgb=c=>[red(c),green(c),blue(c)],mixb=(c,t)=>c.map(v=>v*(1-t));
let ramp=[],bk=[],bkUsed=[];
const EXP=()=>+$('exp').value/100,DENS=()=>+$('dens').value/100,SPD=()=>+$('speed').value/10;
const pw=w=>w.free?clamp01(w.age/w.dur):clamp01((tt-w.delay)/w.dur),ALL=()=>words.concat(free),liveFree=w=>w.free&&w.age<w.dur+.2;
function buildRamp(){const C=cols.map(rgb);ramp=[];for(let i=0;i<NQ;i++){const t=i/(NQ-1)*4,k=Math.min(3,t|0),f=t-k;ramp.push(C[k].map((v,j)=>v+(C[k+1][j]-v)*f))}}

/* ---------- estado por palabra ---------- */
function initWord(w){
  const M=w.size*1.05,bx=Math.max(0,Math.floor(w.x-M)),by=Math.max(0,Math.floor(w.base-w.h-M)),
    ex=Math.min(width,Math.ceil(w.x+w.w+M)),ey=Math.min(height,Math.ceil(w.base+w.size*.3+M)),
    cell=Math.max(3,Math.ceil(Math.sqrt((ex-bx)*(ey-by)/42000))),gw=Math.ceil((ex-bx)/cell),gh=Math.ceil((ey-by)/cell);
  const mc=document.createElement('canvas'),sc=document.createElement('canvas');mc.width=sc.width=gw;mc.height=sc.height=gh;
  const f={bx,by,cell,gw,gh,mx:mc.getContext('2d',{willReadFrequently:true}),sc,sx:sc.getContext('2d'),
    m:new Float32Array(gw*gh),d:new Float32Array(gw*gh),tmp:new Float32Array(gw*gh),h:new Float32Array(gw*gh),H:new Float32Array(gw*gh),B:new Float32Array(gw*gh),
    inside:new Uint32Array(gw*gh),nin:0,edge:new Uint32Array(gw*gh),ne:0};
  f.img=f.sx.createImageData(gw,gh);f.U=new Float32Array(gw*gh);f.O=new Uint8Array(gw*gh);
  w.nsx=w.seed*1.7;w.nsy=w.seed*.9;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const X=(bx+x*cell)*.017+7.3,Y=(by+y*cell)*.017+3.1,
    lump=fbm(X*.8,Y*.8),fold=fbm(X*2.4+5,Y*2.4+2);f.B[y*gw+x]=.72*Math.pow(lump,1.25)+.28*fold}
  w.f=f;w.nf=0;w.need=Math.max(5000,(w.w+.7*w.size)*(w.h+.7*w.size)*.85*.42);
  w.ns=0;w.cgw=Math.ceil(width/CG)+1;w.cg=new Uint16Array(w.cgw*(Math.ceil(height/CG)+1));
  w.lobes=[];const npt=w.pts.length,nl=npt?Math.max(7,Math.min(26,Math.round(w.w/w.size*3.4+6))):0;
  for(let i=0;i<nl;i++){const p=w.pts[(Math.random()*npt)|0],off=w.size*(.02+Math.random()*.2);
    w.lobes.push({x:p.x+p.nx*off,y:p.y+p.ny*off,r:w.size*(.12+Math.pow(Math.random(),1.6)*.3),b:.15+Math.random()*.6,g:0,auto:true})}
  w.cont.forEach(c=>c.seg.forEach(p=>p.sw=0));w.feed=0;w.q=null;
}
function alloc(w,sc,dm){
  w.capScale=sc;w.maxF=Math.ceil(w.need*sc*1.8*dm);
  w.fx=new Float32Array(w.maxF);w.fy=new Float32Array(w.maxF);w.fa=new Float32Array(w.maxF);w.fl=new Float32Array(w.maxF);w.fc=new Float32Array(w.maxF);w.fk=new Uint16Array(w.maxF);
}
function allocFibres(words){
  const tot=words.reduce((a,w)=>a+w.need,0),dm=Math.max(1,DENS()),sc=Math.min(1,360000/tot,520000/(tot*dm*1.8));
  words.forEach(w=>alloc(w,sc,dm));
}
/* colonia libre: nace donde haces clic, con un contorno vectorial propio y el mismo motor que las palabras */
function createFree(x,y){
  if(free.length>=40){status('Máximo de focos alcanzado');return}
  const size=110+Math.random()*130,r0=size*.075,seed=Math.random()*1000,n=26,seg=[];
  for(let i=0;i<n;i++){const a=i/n*TAU,r=r0*(.8+.5*vn(Math.cos(a)*1.3+seed,Math.sin(a)*1.3+seed));seg.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,nx:Math.cos(a),ny:Math.sin(a)})}
  const w={free:true,t:'',seed,size,x:x-size*.3,base:y+size*.3,w:size*.6,h:size*.6,cont:[{seg}],pts:seg,age:0,dur:.38+Math.random()*.16,delay:0,sz:1,nsx:seed*1.7,nsy:seed*.9};
  initWord(w);
  const used=ALL().reduce((a,q)=>a+(q.maxF||0),0),sc=Math.min(1,(600000-used)/(w.need*1.8));
  if(sc<.25){status('Límite de fibras alcanzado');return}
  alloc(w,sc,Math.max(1,DENS()));free.push(w);dirty=true;
  if(!running)status(free.length+(free.length>1?' focos sembrados':' foco sembrado'));
}
/* ---------- silueta: contorno vectorial deformado ---------- */
const dil=w=>w.size*.25*EXP()*Math.pow(pw(w),1.25);
const wob=w=>w.size*.26*EXP()*Math.pow(pw(w),1.15);
function lobeR(w,l){if(l.auto)return l.r*ease(clamp01((pw(w)-l.b)/.25))*(.45+.55*EXP());return l.r*ease(l.g)}
function shape(w){
  const a=wob(w);
  w.q=w.cont.map(c=>c.seg.map(p=>{const n=.5*vn(p.x*.014+w.nsx,p.y*.014+w.nsy)+.3*vn(p.x*.04+w.nsy,p.y*.04+w.nsx)+.2*vn(p.x*.11+w.nsx,p.y*.11+w.nsy),d=a*(n*2.2-.6)+(p.sw||0);return[p.x+p.nx*d,p.y+p.ny*d]}));
}
function trace(X,w){X.beginPath();w.q.forEach(q=>{const n=q.length;X.moveTo((q[n-1][0]+q[0][0])/2,(q[n-1][1]+q[0][1])/2);
  for(let i=0;i<n;i++){const p=q[i],m=q[(i+1)%n];X.quadraticCurveTo(p[0],p[1],(p[0]+m[0])/2,(p[1]+m[1])/2)}X.closePath()})}
function paintShape(X,w,withLobes){
  trace(X,w);X.fill();const D=dil(w);if(D>.5){X.lineJoin='round';X.lineWidth=D*2;X.stroke()}
  if(withLobes&&w.lobes)w.lobes.forEach(l=>{const r=lobeR(w,l);if(r>.5){X.beginPath();X.arc(l.x,l.y,r,0,TAU);X.fill()}});
}
/* ---------- rejilla: máscara → distancia → altura → luz ---------- */
function boxBlur(a,tmp,gw,gh,r){
  const k=1/(2*r+1);
  for(let y=0;y<gh;y++){const o=y*gw;let s=0;for(let x=-r;x<=r;x++)s+=a[o+Math.min(gw-1,Math.max(0,x))];
    for(let x=0;x<gw;x++){tmp[o+x]=s*k;s+=a[o+Math.min(gw-1,x+r+1)]-a[o+Math.max(0,x-r)]}}
  for(let x=0;x<gw;x++){let s=0;for(let y=-r;y<=r;y++)s+=tmp[Math.min(gh-1,Math.max(0,y))*gw+x];
    for(let y=0;y<gh;y++){a[y*gw+x]=s*k;s+=tmp[Math.min(gh-1,y+r+1)*gw+x]-tmp[Math.max(0,y-r)*gw+x]}}
}
function field(w){
  const f=w.f,X=f.mx,{gw,gh}=f;
  X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,gw,gh);X.setTransform(1/f.cell,0,0,1/f.cell,-f.bx/f.cell,-f.by/f.cell);
  X.fillStyle=X.strokeStyle='#fff';paintShape(X,w,true);
  const dat=X.getImageData(0,0,gw,gh).data;let nin=0,ne=0;
  for(let i=0,n=gw*gh;i<n;i++)f.m[i]=dat[i*4+3]/255;
  for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const i=y*gw+x;if(f.m[i]>.5){f.inside[nin++]=i;if(f.m[i-1]<.5||f.m[i+1]<.5||f.m[i-gw]<.5||f.m[i+gw]<.5)f.edge[ne++]=i}}
  f.nin=nin;f.ne=ne;f.d.set(f.m);
  const r=Math.max(1,Math.round(w.size*.075/f.cell));for(let k=0;k<3;k++)boxBlur(f.d,f.tmp,gw,gh,r);
  f.h.set(f.d);const r2=Math.max(2,Math.round(w.size*.16/f.cell));for(let k=0;k<3;k++)boxBlur(f.h,f.tmp,gw,gh,r2);
}
function shade(w){
  const f=w.f,{gw,gh,d,h,H,B,img,U,O}=f,dat=img.data;
  /* fusión: relieve y borde se calculan sobre el campo combinado de las colonias vecinas; en el solape pinta solo la dominante */
  const oth=ALL().filter(o=>o!==w&&o.f&&o.f.bx<f.bx+gw*f.cell&&o.f.bx+o.f.gw*o.f.cell>f.bx&&o.f.by<f.by+gh*f.cell&&o.f.by+o.f.gh*o.f.cell>f.by);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
    const i=y*gw+x,X=f.bx+x*f.cell,Y=f.by+y*f.cell;let hh=h[i],dd=d[i],own=1;
    for(let k=0;k<oth.length;k++){const q=oth[k].f,qx=((X-q.bx)/q.cell)|0,qy=((Y-q.by)/q.cell)|0;
      if(qx<0||qy<0||qx>=q.gw||qy>=q.gh)continue;const qi=qy*q.gw+qx;
      if(q.d[qi]>dd)dd=q.d[qi];if(q.h[qi]>hh+1e-4){hh=q.h[qi];own=0}}
    U[i]=dd;O[i]=own;H[i]=sstep(.04,.62,hh)*(.58+.95*B[i]);
  }
  const Lx=-.5,Ly=-.58,Lz=.64,il=1/Math.hypot(Lx,Ly,Lz),lx=Lx*il,ly=Ly*il,lz=Lz*il,K=5.2;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
    const i=y*gw+x,o=i*4;
    if(x<1||y<1||x>=gw-1||y>=gh-1||U[i]<.3||!O[i]){dat[o+3]=0;continue}
    const gx=(H[i+1]-H[i-1])*K,gy=(H[i+gw]-H[i-gw])*K,iz=1/Math.hypot(gx,gy,1),sh=(-gx*lx-gy*ly+lz)*iz-lz;
    let v=sh*2.1+(B[i]-.46)*.5-(1-sstep(.3,.78,U[i]))*.3;v=v<-1?-1:v>1?1:v;
    const g=128+v*88,mm=sstep(.48,.66,U[i]);
    dat[o]=dat[o+1]=dat[o+2]=g;dat[o+3]=mm*255;
  }
  f.sx.putImageData(img,0,0);
}
/* ---------- micelio: fibras entrelazadas ---------- */
function addF(x,y,a,l,c,k){
  let P=bk[k];if(!P){P=bk[k]=new Path2D();bkUsed.push(k)}
  const h=l*.5,cx=x+Math.cos(a)*h,cy=y+Math.sin(a)*h,a2=a+c;P.moveTo(x,y);P.quadraticCurveTo(cx,cy,cx+Math.cos(a2)*h,cy+Math.sin(a2)*h);
}
function flush(){
  const X=trail.drawingContext;X.lineCap='round';
  for(const k of bkUsed){const tq=k%NQ,r=(k/NQ)|0,c=ramp[tq];
    X.strokeStyle=`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${AL[r%3]})`;X.lineWidth=LW[(r/3)|0];X.stroke(bk[k]);bk[k]=null}
  bkUsed.length=0;
}
function put(w,x,y,a,l,c,tq,wi,ai){const i=w.nf++,k=tq+NQ*(wi*3+ai);w.fx[i]=x;w.fy[i]=y;w.fa[i]=a;w.fl[i]=l;w.fc[i]=c;w.fk[i]=k;addF(x,y,a,l,c,k)}
function grow(w,n,cap,p){
  const f=w.f,{gw,d}=f;if(!f.nin)return;const sc=Math.max(.6,Math.min(1.4,w.size/140));
  for(let k=0;k<n&&w.nf<w.maxF;k++){
    const j=f.inside[(Math.random()*f.nin)|0],ix=j%gw,iy=(j/gw)|0,x=f.bx+(ix+Math.random())*f.cell,y=f.by+(iy+Math.random())*f.cell,
      tuft=sstep(.28,.72,fbm(x*.04+w.nsy,y*.04+w.nsx));
    if(Math.random()>.22+.78*tuft)continue;
    const ci=((y/CG)|0)*w.cgw+((x/CG)|0);
    if(w.cg[ci]>=cap)continue;w.cg[ci]++;
    const dd=d[j],e=sstep(.15,.8,dd),gx=d[j+1]-d[j-1],gy=d[j+gw]-d[j-gw],has=gx*gx+gy*gy>1e-7;
    const a0=(fbm(x*.0085+w.nsx,y*.0085+w.nsy)*2.3+vn(x*.03+w.nsy,y*.03)*.9)*TAU;
    let ang=a0;
    if(has){const ao=Math.atan2(-gy,-gx),wg=(1-e)*(1-e);ang=Math.atan2((1-wg)*Math.sin(a0)+wg*Math.sin(ao),(1-wg)*Math.cos(a0)+wg*Math.cos(ao))}
    ang+=(Math.random()-.5)*1.3;if(Math.random()<.4)ang+=(Math.random()<.5?-1:1)*(.5+Math.random()*.8);
    const strand=Math.random()<.05,l=(strand?13+Math.random()*16:3.5+Math.pow(Math.random(),2)*11)*sc*(.8+.45*e),
      nn=.6*fbm(x*.0065+w.nsx*.5,y*.0065+w.nsy*.5)+.4*vn(x*.022+w.nsy,y*.022+w.nsx);
    let t=.04+.84*Math.pow(nn,1.15)+.2*(tuft-.45)+(Math.random()-.5)*.06;t=(.52+.3*Math.random())*(1-e)+t*e;
    const r=Math.random();if(r<.16+.2*tuft)t+=.09;else if(r>.86)t-=.12;
    const q=Math.random(),ai=Math.random()<.55?0:Math.random()<.6?1:2;
    put(w,x,y,ang,l,(Math.random()-.5)*(strand?1.1:2.2),Math.max(0,Math.min(NQ-1,Math.round(t*(NQ-1)))),q<.55?0:q<.88?1:2,ai);
  }
  // red de hebras: largas, finas y claras, que cruzan los huecos entre mechones
  const nsn=Math.round(n*.11);
  for(let k=0;k<nsn&&w.ns<w.maxF*.14&&w.nf<w.maxF;k++){
    const j=f.inside[(Math.random()*f.nin)|0],x=f.bx+((j%gw)+Math.random())*f.cell,y=f.by+(((j/gw)|0)+Math.random())*f.cell,
      tuft=sstep(.28,.72,fbm(x*.04+w.nsy,y*.04+w.nsx));
    if(tuft>.62||Math.random()>.9-tuft)continue;
    const a0=(fbm(x*.0085+w.nsx,y*.0085+w.nsy)*2.3+vn(x*.03+w.nsy,y*.03)*.9)*TAU+(Math.random()-.5)*1.7;
    put(w,x,y,a0,(15+Math.random()*26)*sc,(Math.random()-.5)*1.6,16+((Math.random()*7)|0),0,Math.random()<.6?0:1);w.ns++;
  }
  // flecos del borde: cortos, rizados y numerosos
  const ne=Math.round(n*.12);
  for(let k=0;k<ne&&f.ne&&w.nf<w.maxF;k++){
    const j=f.edge[(Math.random()*f.ne)|0],ix=j%gw,iy=(j/gw)|0,x=f.bx+(ix+Math.random())*f.cell,y=f.by+(iy+Math.random())*f.cell,
      ci=((y/CG)|0)*w.cgw+((x/CG)|0);
    if(w.cg[ci]>=cap*2)continue;w.cg[ci]++;
    const gx=d[j+1]-d[j-1],gy=d[j+gw]-d[j-gw];if(gx*gx+gy*gy<1e-8)continue;
    const guard=Math.random()<.035,l=(guard?14+Math.random()*14:3+Math.pow(Math.random(),1.7)*11)*sc*(.6+.6*p);
    put(w,x,y,Math.atan2(-gy,-gx)+(Math.random()-.5)*1.6,l,(Math.random()-.5)*1.8,guard?8+((Math.random()*6)|0):11+((Math.random()*8)|0),0,Math.random()<.35?0:1);
  }
}
function replay(){
  trail.clear();bkUsed.length=0;bk=[];
  ALL().forEach(w=>{if(!w.f)return;for(let i=0;i<w.nf;i++)addF(w.fx[i],w.fy[i],w.fa[i],w.fl[i],w.fc[i],w.fk[i])});flush();
}
/* ---------- bucle ---------- */
function onMass(w){
  const f=w.f;if(!f)return false;const ix=Math.floor((mouseX-f.bx)/f.cell),iy=Math.floor((mouseY-f.by)/f.cell);
  return ix>0&&iy>0&&ix<f.gw-1&&iy<f.gh-1&&f.d[iy*f.gw+ix]>.25;
}
/* organismo vivo: tras crecer, el borde sigue avanzando solo, por zonas irregulares que van y vienen (pseudópodos),
   y tantea hacia el cursor cuando éste se acerca (quimiotropismo). Siempre avanza: las fibras ya depositadas quedan dentro de la masa. */
function live(w,t){
  if(w.nf>w.maxF*.8)return false;
  const mx=w.size*.3;let dmin=1e9;const near=mouseX>0&&mouseY>0&&mouseX<width&&mouseY<height,pad=14;
  if(near)w.cont.forEach(c=>c.seg.forEach(p=>{p.dd=Math.hypot(p.x-mouseX,p.y-mouseY);if(p.dd<dmin)dmin=p.dd}));
  const seek=near&&dmin<w.size*1.6&&dmin>w.size*.04;let ch=false;
  w.cont.forEach(c=>c.seg.forEach(p=>{
    const v=p.sw||0;if(v>=mx)return;
    const sx=p.x+p.nx*(v+8),sy=p.y+p.ny*(v+8);if(sx<pad||sy<pad||sx>width-pad||sy>height-pad)return;
    const pul=Math.max(0,vn(p.x*.009+w.nsx+t*.11,p.y*.009+w.nsy-t*.09)-.42)*1.7;
    let g=w.size*.0005*pul;
    if(seek){const e=(p.dd-dmin)/(w.size*.55);g+=w.size*.0016*Math.exp(-e*e*2)*Math.min(1,(w.size*1.6-dmin)/(w.size*.8))}
    if(g>0){p.sw=v+g;ch=true}
  }));
  return ch;
}
function pointer(){
  if(frameCount%2)return;const t=millis()/1000;
  ALL().forEach(w=>{
    if(!w.f)return;
    const alive=w.free?w.age>=w.dur:(finished&&!running);
    if(alive&&live(w,t)){w.feed=30;w.q=null}
  });
}
function update(dt){
  const sp=SPD(),dens=DENS(),nw=words.length;
  if(running)tt+=sp*dt/20;
  let ps=0,spent=0;const k=Math.max(.5,Math.min(3,dt*60));
  ALL().forEach(w=>{
    if(w.free&&liveFree(w))w.age+=sp*dt/20;
    const p=pw(w);if(!w.free)ps+=p;if(!w.f)return;
    const act=w.free?(liveFree(w)||w.feed>0):(running||w.feed>0);if(!act)return;
    w.lobes.forEach(l=>{if(l.ptr&&l.g<1)l.g=Math.min(1,l.g+.12)});
    if(w.feed>0)w.feed--;
    if(p<=0&&!w.feed)return;
    shape(w);field(w);
    const kb=clamp01(p*4);if(kb>.01||w.feed)shade(w);
    if(p>.05||w.feed>0){
      const cap=Math.max(2,Math.round(dens*w.capScale*(4+19*ease(clamp01((Math.max(p,w.feed>0?1:0)-.05)/.85))))),
        n=Math.min(Math.round(dens*sp*(300+1300*p)*k),Math.max(0,18000-spent));
      grow(w,n,cap,p);spent+=n;
    }
  });
  flush();
  prog=ps/Math.max(1,nw);
  if(running){status(prog<.22?'Fase 2 / mutación':prog<.68?'Fase 3 / colonización':'Fase 4 / masa');if(tt>=1.15)finish()}
}
function drawBody(w){
  if(!w.q)shape(w);
  const X=drawingContext,kb=clamp01(pw(w)*4),b=ramp.length?mixb(ramp[4],.4):[60,20,50],
    c=[17+(b[0]-17)*kb,17+(b[1]-17)*kb,17+(b[2]-17)*kb].map(v=>v|0);
  X.fillStyle=X.strokeStyle=`rgb(${c[0]},${c[1]},${c[2]})`;paintShape(X,w,pw(w)>0&&!!w.lobes);
}
function render(){
  background(255);if(!ALL().length)return;
  ALL().forEach(drawBody);
  image(trail,0,0,width,height);
  const X=drawingContext;X.imageSmoothingEnabled=true;X.globalCompositeOperation='overlay';
  ALL().forEach(w=>{if(!w.f)return;const kb=clamp01(pw(w)*4);if(kb<.02)return;X.globalAlpha=kb;X.drawImage(w.f.sc,w.f.bx,w.f.by,w.f.gw*w.f.cell,w.f.gh*w.f.cell);X.globalAlpha=1});X.globalCompositeOperation='source-over';
}
/* lente de aumento: círculo que sigue al cursor y amplía lo que hay debajo (más en el centro, suave hacia el borde) */
let lensK=0,lensOn=true,lensSnap=null,lmx=-1,lmy=-1;
function drawLens(){
  const c=drawingContext.canvas,pd=c.width/width,R=Math.max(110,Math.min(170,width*.11))*(.6+.4*lensK),N=36,Smax=1+1.9*lensK,X=drawingContext;
  const x0=Math.max(0,Math.floor((mouseX-R)*pd)),y0=Math.max(0,Math.floor((mouseY-R)*pd)),x1=Math.min(c.width,Math.ceil((mouseX+R)*pd)),y1=Math.min(c.height,Math.ceil((mouseY+R)*pd));
  if(x1<=x0||y1<=y0)return;
  if(!lensSnap)lensSnap=document.createElement('canvas');
  lensSnap.width=x1-x0;lensSnap.height=y1-y0;const S=lensSnap.getContext('2d');S.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,x1-x0,y1-y0);
  X.save();X.setTransform(1,0,0,1,0,0);X.imageSmoothingEnabled=true;X.imageSmoothingQuality='high';
  const cx=mouseX*pd,cy=mouseY*pd;
  for(let i=0;i<N;i++){
    const r=R*pd*(N-i)/N,sc=1+(Smax-1)*Math.pow((i+1)/N,.8),sw=2*r/sc;
    X.save();X.beginPath();X.arc(cx,cy,r,0,TAU);X.clip();
    X.drawImage(lensSnap,cx-sw/2-x0,cy-sw/2-y0,sw,sw,cx-r,cy-r,2*r,2*r);X.restore();
  }
  X.beginPath();X.arc(cx,cy,R*pd,0,TAU);X.lineWidth=1.2*pd;X.strokeStyle='rgba(0,0,0,'+(.55*lensK)+')';X.stroke();
  X.restore();
}
function lensStep(){
  const inside=ready&&!$('view-tool').hidden&&mouseX>0&&mouseY>0&&mouseX<width&&mouseY<height&&lensOn,
    target=inside&&ALL().some(w=>w.f&&onMass(w))?1:0,prev=lensK;
  lensK+=(target-lensK)*.2;if(Math.abs(target-lensK)<.01)lensK=target;
  if(lensK!==prev||(lensK>0&&(mouseX!==lmx||mouseY!==lmy)))dirty=true;
  lmx=mouseX;lmy=mouseY;
}
function draw(){
  const dt=Math.min(deltaTime,50)/1000;
  pointer();lensStep();
  if(running||ALL().some(w=>w.feed>0||liveFree(w))){update(dt);dirty=true}
  if(!dirty)return;dirty=false;render();if(lensOn&&lensK>0)drawLens();
  if(frameCount%6===0)$('leg').textContent='Deformación '+Math.round(clamp01(prog*1.05)*100)+'%';
}
function applyPalette(){if(!ready)return;cols=curH().map(c=>color(c));buildRamp();if(ALL().some(w=>w.nf))replay();dirty=true}
function status(s){$('status').textContent=s}
function finish(){running=false;finished=true;prog=1;status('Colonia completa / '+words.length+(words.length>1?' colonias':' colonia'));
  $('start').textContent='Volver a sembrar';$('start').disabled=false;if(rec)setTimeout(()=>rec&&rec.stop(),1500);if(splash)$('sp-enter').classList.add('on')}
function start(){
  if(!words.length){$('word').focus();return}
  if(running)return;
  trail.clear();bkUsed.length=0;bk=[];tt=0;prog=0;words.forEach(initWord);allocFibres(words);replay();running=true;finished=false;$('start').textContent='Creciendo…';$('start').disabled=true;status('Sistema biológico / en crecimiento');
}
/* pantalla de inicio: MYCELIUM crece a pantalla completa y, al entrar, aparece la web */
let splash=false,spT=0,spSaved=null,spAt=0;
function splashOn(){
  splash=true;spAt=Date.now();spSaved={pal,exp:$('exp').value,dens:$('dens').value};
  pal=4;livePal=null;$('exp').value=100;$('dens').value=130;applyPalette();$('word').value='MYCELIUM';
  clearTimeout(tm);setTimeout(()=>{fit();preview()},80);
  spT=setTimeout(()=>{if(splash&&!running)start()},1500);
  setTimeout(()=>{if(splash)$('sp-enter').classList.add('on')},9000);
  $('sp-enter').onclick=e=>{e.stopPropagation();splashOff()};
  $('splash').addEventListener('click',()=>{if(Date.now()-spAt>2500)splashOff()});
  window.addEventListener('keydown',spKey);
}
function spKey(e){if(splash&&(e.key==='Enter'||e.key===' ')&&Date.now()-spAt>1200){e.preventDefault();splashOff()}}
function splashOff(){
  if(!splash)return;splash=false;clearTimeout(spT);window.removeEventListener('keydown',spKey);
  pal=spSaved.pal;$('exp').value=spSaved.exp;$('dens').value=spSaved.dens;applyPalette();
  free=[];trail&&trail.clear();$('word').value='';running=false;
  $('view-tool').insertBefore($('canvas-container'),$('view-tool').firstChild);
  $('splash').classList.add('out');setTimeout(()=>{$('splash').style.display='none'},950);
  preview();setTimeout(fit,0);$('leg').textContent='Deformación 0%';
}
// Caracteres que la tipografía no tiene: se ignoran y se avisa
let skipped='';
function clean(v){
  let g=null;try{g=font&&font.font}catch(e){}
  if(!g||!g.charToGlyphIndex){skipped='';return v}
  const bad=new Set();let o='';
  for(const c of v){if(/\s/.test(c)||g.charToGlyphIndex(c)>0)o+=c;else bad.add(c)}
  skipped=[...bad].join(' ');return o;
}
function preview(){
  running=false;finished=false;tt=0;prog=0;layout(clean($('word').value));dirty=true;bkUsed.length=0;bk=[];if(free.length)replay();$('start').textContent='Sembrar';$('start').disabled=false;
  status((words.length?'Texto listo / '+words.length+(words.length>1?' palabras':' palabra'):'Sistema biológico / 001')+(skipped?' / sin glifo: '+skipped:''));
}
const same=()=>clean($('word').value).trim().split(/\s+/).join(' ')===words.map(w=>w.t).join(' ');
function buildUI(){
  try{custom=JSON.parse(localStorage.getItem('myc_pals')||'[]')}catch(e){custom=[]}
  buildPalettes();initEditor();
  $('word').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(preview,200)});
  $('word').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(tm);if(!same()||finished)preview();start()}});
  $('start').onclick=()=>{clearTimeout(tm);if(!same()||finished)preview();start()};
  $('reset').onclick=()=>{if(rec)rec.stop();free=[];$('word').value='';preview();$('word').focus();$('leg').textContent='Deformación 0%'};
  $('png').onclick=()=>{if(words.length){const k=lensK;lensK=0;render();saveCanvas('mycelium','png');lensK=k;dirty=true}};
  $('rec').onclick=()=>{
    if(rec){rec.stop();return}
    if(!words.length){$('word').focus();return}
    if(typeof MediaRecorder==='undefined'){alert('Este navegador no permite grabar vídeo.');return}
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
    chunks=[];rec=new MediaRecorder(document.querySelector('#canvas-container canvas').captureStream(30),{mimeType:mime,videoBitsPerSecond:10e6});
    rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    rec.onstop=()=>{const a=document.createElement('a');a.download='mycelium-crecimiento.'+(mime.includes('mp4')?'mp4':'webm');a.href=URL.createObjectURL(new Blob(chunks,{type:mime}));a.click();rec=null;$('rec').textContent='Grabar'};
    rec.start();$('rec').textContent='Detener';running=false;if(finished||words.length)start();
  };
  const show=t=>{const v=t===true?'tool':t===false?'info':t;$('view-tool').hidden=v!=='tool';$('view-info').hidden=v!=='info';$('view-spec').hidden=v!=='spec';$('nav-tool').setAttribute('aria-current',v==='tool');$('nav-info').setAttribute('aria-current',v==='info');$('nav-spec').setAttribute('aria-current',v==='spec');if(v==='tool')setTimeout(fit,0)};
  $('nav-tool').onclick=()=>show(true);$('nav-info').onclick=()=>show(false);$('nav-spec').onclick=()=>show('spec');
}
const allPals=()=>PALS.concat(custom),curH=()=>livePal||allPals()[pal].h;
function buildPalettes(){
  const pc=$('palettes');pc.innerHTML='';
  allPals().forEach((p,i)=>{const b=document.createElement('button');b.className='sw';b.setAttribute('role','radio');b.setAttribute('aria-checked',!livePal&&i===pal);b.title=p.n;
    b.innerHTML=`<span class="bar">${p.h.map(c=>`<i style="background:${c}"></i>`).join('')}</span><span>${p.n}</span>`+(i>=PALS.length?'<span class="x" title="Borrar">×</span>':'');
    b.onclick=e=>{if(e.target.className==='x'){custom.splice(i-PALS.length,1);save();if(pal>=i)pal=0;buildPalettes();applyPalette();return}livePal=null;pal=i;$('editor').hidden=true;buildPalettes();applyPalette()};pc.appendChild(b)});
  const a=document.createElement('button');a.className='sw add';a.innerHTML='<span class="bar">+</span><span>Crear paleta</span>';a.onclick=()=>{$('editor').hidden=false;setEd(curH());livePal=curH().slice();buildPalettes()};pc.appendChild(a);
}
const save=()=>{try{localStorage.setItem('myc_pals',JSON.stringify(custom))}catch(e){}};
const eds=()=>[...document.querySelectorAll('#editor input[type=color]')];
function setEd(h){eds().forEach((e,i)=>e.value=h[i])}
function initEditor(){
  let t;eds().forEach(e=>e.addEventListener('input',()=>{livePal=eds().map(x=>x.value);clearTimeout(t);t=setTimeout(applyPalette,250)}));
  $('savepal').onclick=()=>{custom.push({n:'Propia '+(custom.length+1),h:eds().map(x=>x.value)});save();livePal=null;pal=allPals().length-1;$('editor').hidden=true;buildPalettes();applyPalette()};
  $('closepal').onclick=()=>{livePal=null;$('editor').hidden=true;buildPalettes();applyPalette()};
}
window.MYC={get tt(){return tt},set tt(v){tt=v},step(n,dt){for(let i=0;i<n;i++)update(dt||1/30);dirty=true;render()},render(){render()}};
buildUI();
