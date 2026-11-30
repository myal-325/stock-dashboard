/* 玻璃画板 · 水面 / 雨 / 雾 / 折射
   移植自 Sui-IB/InternalBeyond 的欢迎页画板（去掉白笔，其余保留）。
   纯 Canvas2D + 一个 SVG feDisplacementMap，不需要 WebGL。 */
(function(){
'use strict';

var slot=document.getElementById('gw-slot');
var pane=document.getElementById('gw-pane');
if(!slot||!pane)return;
var lcv=document.getElementById('gw-ripple');
var dcv=document.getElementById('gw-drops');
var fogCv=document.getElementById('gw-fogwipe');
var inpCv=document.getElementById('gw-input');
var stack=document.getElementById('gw-refr');
var mcv=document.getElementById('gw-dmap');
var pic2=document.getElementById('gw-img2');
var fFlt=document.getElementById('gw-refr-f'),fOff=document.getElementById('gw-refr-off');
var fDsp=document.getElementById('gw-refr-dsp'),fFl=document.getElementById('gw-refr-fl'),fMg=document.getElementById('gw-refr-mg');
if(!lcv||!dcv||!fogCv||!inpCv)return;

var lctx=lcv.getContext('2d'),dctx=dcv.getContext('2d'),fog=fogCv.getContext('2d');
var mctx=mcv?mcv.getContext('2d'):null;

var dpr=Math.max(1,Math.min(2,window.devicePixelRatio||1));
var REDUCED=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var CHROMIUM=/Chrom(e|ium)\//.test(navigator.userAgent||'');

/* ---------- 可调参数（与原作一致） ---------- */
var CELL=4.5,MAXW=520;              /* 网格一格约 4.5px，最宽 520 格 */
var STEP=1/60,C2=0.30,DAMP=0.992;   /* 每秒 60 步；波速；每步衰减 */
var GAP=64,DSP=56;                  /* 位移图垫在画下面多远；滤镜位移量程 px */
var KR=62,SOFT=1.6;                 /* 坡度→挪多少 px；陡处压一压 */
var LX=0.36,LY=0.93;                /* 光从上偏左 */
var GS=980,GC=200,CAPL=180,CAPD=140;/* 明暗力度与封顶 */
var QG=9e-6,QL=9e-6;                /* 小于这个数算平格：不画光影、不挪画 */
var NEUT=0xFF808080|0,LW=0xFFF0E4,LD=0x2E160A;

var W=0,H=0,SW=0,SH=0,h1=null,h2=null,dmp=null,pk=null;
var lImg=null,mImg=null,l32=null,m32=null,lsm=document.createElement('canvas'),lsmCtx=null;
var dirty=true,calm=true,simT=0,stepAcc=0,last=0;
var refr=false,refrK=0,tgtOk=false;

var drops=[],splashes=[],later=[],dropsShown=true;

/* ---------- 尺寸与缓冲 ---------- */
function gridFit(){
  SW=Math.max(140,Math.min(MAXW,Math.round(W/CELL)));
  SH=Math.max(60,Math.round(SW*H/W));
  h1=new Float32Array(SW*SH);h2=new Float32Array(SW*SH);
  dmp=new Float32Array(SW*SH);pk=new Uint8Array(SW*SH);
  var B=Math.max(8,Math.round(SW*0.035)),x,y,e,t;
  for(y=0;y<SH;y++)for(x=0;x<SW;x++){
    e=Math.min(x,y,SW-1-x,SH-1-y);
    t=e>=B?0:(1-e/B);
    dmp[y*SW+x]=DAMP*(1-0.30*t*t);
  }
  lsm.width=SW;lsm.height=SH;lsmCtx=lsm.getContext('2d');
  lImg=lsmCtx.createImageData(SW,SH);l32=new Uint32Array(lImg.data.buffer);
  stepAcc=0;later.length=0;drops.length=0;splashes.length=0;
  calm=false;dirty=true;
}
/* 位移图垫在画的正下方（画窗外，看不见）；滤镜把它挪上来，照它把画挪开 */
function refrFit(){
  if(!mctx||!fOff||!fDsp||!fFlt)return;
  var hc=Math.ceil(H)+GAP,hs=String(Math.ceil(H));
  mcv.width=SW;mcv.height=SH;mcv.style.top=hc+'px';
  mImg=mctx.createImageData(SW,SH);m32=new Uint32Array(mImg.data.buffer);
  m32.fill(NEUT);mctx.putImageData(mImg,0,0);
  fOff.setAttribute('dy',String(-hc));
  [fOff,fFl,fMg,fDsp].forEach(function(e){
    if(!e)return;
    e.setAttribute('width',String(Math.ceil(W)));
    e.setAttribute('height',hs);
  });
  fDsp.setAttribute('scale',String(DSP));
  fFlt.setAttribute('height',((hc+Math.ceil(H)+2)/H).toFixed(4));
}
function retarget(){
  var r=pane.getBoundingClientRect();
  if(r.width<2||r.height<2)return false;
  W=r.width;H=r.height;
  gridFit();
  lcv.width=SW;lcv.height=SH;
  dcv.width=Math.round(W*dpr);dcv.height=Math.round(H*dpr);
  dctx.setTransform(dpr,0,0,dpr,0,0);
  fogCv.width=Math.round(W*dpr);fogCv.height=Math.round(H*dpr);
  fog.setTransform(dpr,0,0,dpr,0,0);
  inpCv.width=Math.round(W*dpr);inpCv.height=Math.round(H*dpr);
  refrFit();
  redrawFog();
  return true;
}

/* ---------- 往水面加扰动 ---------- */
function hat(cx,cy,amp,rad){
  if(!h1)return;
  var r2=rad*rad,x0=Math.max(1,Math.floor(cx-rad)),x1=Math.min(SW-2,Math.ceil(cx+rad));
  var y0=Math.max(1,Math.floor(cy-rad)),y1=Math.min(SH-2,Math.ceil(cy+rad));
  for(var y=y0;y<=y1;y++){var dy=y-cy;
    for(var x=x0;x<=x1;x++){var dx=x-cx,q=(dx*dx+dy*dy)/r2;
      if(q>=1)continue;
      var u=1-q,v=amp*u*u*(1-4*q),i=y*SW+x;
      h1[i]+=v;h2[i]+=v;
    }
  }
  calm=false;dirty=true;
}
/* 顺着运动方向前面鼓、后面凹（手指在水里划过去推出来的那道水） */
function dip(cx,cy,ux,uy,amp,rad){
  if(!h1)return;
  var r2=rad*rad,x0=Math.max(1,Math.floor(cx-rad)),x1=Math.min(SW-2,Math.ceil(cx+rad));
  var y0=Math.max(1,Math.floor(cy-rad)),y1=Math.min(SH-2,Math.ceil(cy+rad));
  for(var y=y0;y<=y1;y++){var dy=y-cy;
    for(var x=x0;x<=x1;x++){var dx=x-cx,q=(dx*dx+dy*dy)/r2;
      if(q>=1)continue;
      var u=1-q,v=amp*u*u*(dx*ux+dy*uy)/rad*2.6,i=y*SW+x;
      h1[i]+=v;h2[i]+=v;
    }
  }
  calm=false;dirty=true;
}
function emit(dl,x,y,amp,rad){later.push({t:simT+dl,x:x,y:y,a:amp/4,r:rad,k:4})}

function stepWater(){/* v2 */
  var a=h1,b=h2,d=dmp,w=SW,c2=C2,y,i,c,n,q,e=0;
  for(y=1;y<SH-1;y++){
    i=y*w+1;
    for(var x=1;x<w-1;x++,i++){
      c=a[i];
      n=c+((c-b[i])+((a[i-1]+a[i+1]+a[i-w]+a[i+w])*0.6666667+(a[i-w-1]+a[i-w+1]+a[i+w-1]+a[i+w+1])*0.1666667-c*3.3333333)*c2)*d[i];
      q=n*n;
      if(q<1e-18)n=0;else e+=q;
      b[i]=n;
    }
  }
  h1=b;h2=a;
  if(e<SW*SH*2e-9&&!later.length)calm=true;
  dirty=true;
}

/* ---------- 画：位移图（折射用）+ 光影 ---------- */
function render(){
  var w=SW,hh=SH,a=h1,L=l32,M=(refr&&m32)?m32:null,P=pk,x,y,i,l,r,u,d,gx,gy,g2,lp,s,m,al;
  var kd=KR*refrK*255/DSP;
  for(y=1;y<hh-1;y++){
    i=y*w+1;
    for(x=1;x<w-1;x++,i++){
      l=a[i-1];r=a[i+1];u=a[i-w];d=a[i+w];
      gx=r-l;gy=d-u;g2=gx*gx+gy*gy;lp=l+r+u+d-4*a[i];
      if(g2<QG&&lp*lp<QL){if(P[i]){P[i]=0;L[i]=0;if(M)M[i]=NEUT}continue}
      P[i]=1;
      m=1/(1+SOFT*Math.sqrt(g2));gx*=m;gy*=m;
      if(M)M[i]=0xFF800000|(((128.5+gy*kd)|0)<<8)|((128.5+gx*kd)|0);
      s=(gx*LX+gy*LY)*GS-lp*GC;
      if(s>=0){al=s>CAPL?CAPL:(s|0);L[i]=(al<<24)|LW}
      else{s=-s;al=s>CAPD?CAPD:(s|0);L[i]=(al<<24)|LD}
    }
  }
  if(M)mctx.putImageData(mImg,0,0);
  lctx.putImageData(lImg,0,0);
}

/* ---------- 雨滴与水花 ---------- */
var rainT=R(0.6,1.6),ambT=R(1.5,3);
function R(a,b){return a+Math.random()*(b-a)}
function rhythm(dt){
  rainT-=dt;
  if(rainT<=0){
    rainT=R(0.9,2.4);
    spawnDrop(R(0.8,1.5));
    if(Math.random()<0.18)spawnDrop(R(0.5,0.9));
  }
  ambT-=dt;
  if(ambT<=0){
    ambT=R(1.8,4.2);
    hat(R(8,SW-8),R(8,SH-8),-R(0.16,0.30),5.4);
  }
}
function spawnDrop(str,px,py){
  var sx=(px==null)?R(SW*0.04,SW*0.96):px/W*SW,sy=(py==null)?R(SH*0.10,SH*0.92):py/H*SH;
  var tx=sx/SW*W,ty=sy/SH*H;
  var fall=H*R(0.32,0.48),dur=R(0.62,0.80),vx=R(-10,16);
  drops.push({x0:tx-vx*dur,y0:ty-fall,tx:tx,ty:ty,sx:sx,sy:sy,str:str,t:0,dur:dur,w:1.7+str*0.75});
}
function land(d){
  var s=d.str,k=SW/W,n=2+Math.round(s*2+Math.random()),parts=[],i,an,v,lf;
  emit(0,d.sx,d.sy,-1.05*s,5.0+1.2*s);   /* 砸出一个坑，四周一圈水鼓起来 */
  emit(0.19,d.sx,d.sy,0.68*s,4.6+1.0*s); /* 水柱回弹 */
  emit(0.40,d.sx,d.sy,-0.34*s,4.4+0.8*s);/* 回弹落回去 */
  for(i=0;i<n;i++){
    an=R(0,6.2832);v=R(46,118)*(0.7+0.3*s);lf=R(0.24,0.40);
    parts.push({ca:Math.cos(an),sa:Math.sin(an),v:v,lf:lf,done:false});
  }
  splashes.push({x:d.tx,y:d.ty,t:0,s:s,k:k,parts:parts});
}
function drawDrops(ctx,dt){
  var i,j,d,u,e,x,y,vy,vx,len,tx,ty,g,a,w,p,q,r,o,any=false;
  ctx.lineCap='round';
  for(i=drops.length-1;i>=0;i--){
    d=drops[i];d.t+=dt;u=d.t/d.dur;
    if(u>=1){land(d);drops.splice(i,1);continue}
    any=true;
    e=u*(0.3+0.7*u);
    x=d.x0+(d.tx-d.x0)*u;y=d.y0+(d.ty-d.y0)*e;
    vy=(d.ty-d.y0)*(0.3+1.4*u)/d.dur;vx=(d.tx-d.x0)/d.dur;
    len=Math.max(14,Math.min(62,vy*0.05));
    tx=x-vx/vy*len;ty=y-len;
    a=Math.min(1,u*5);w=d.w;
    g=ctx.createLinearGradient(tx,ty,x,y);
    g.addColorStop(0,'rgba(14,30,66,0)');g.addColorStop(0.5,'rgba(14,30,66,'+(0.20*a).toFixed(3)+')');g.addColorStop(1,'rgba(14,30,66,'+(0.50*a).toFixed(3)+')');
    ctx.strokeStyle=g;ctx.lineWidth=w+2.3;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
    g=ctx.createLinearGradient(tx,ty,x,y);
    g.addColorStop(0,'rgba(214,230,250,0)');g.addColorStop(0.5,'rgba(218,232,251,'+(0.50*a).toFixed(3)+')');g.addColorStop(1,'rgba(246,251,255,'+(0.97*a).toFixed(3)+')');
    ctx.strokeStyle=g;ctx.lineWidth=w*0.82;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle='rgba(14,30,66,'+(0.42*a).toFixed(3)+')';
    ctx.beginPath();ctx.ellipse(x+0.4,y+0.5,w*0.92+0.9,w*1.25+0.9,0,0,6.2832);ctx.fill();
    ctx.fillStyle='rgba(252,254,255,'+(0.98*a).toFixed(3)+')';
    ctx.beginPath();ctx.ellipse(x,y-w*0.12,w*0.92,w*1.25,0,0,6.2832);ctx.fill();
  }
  for(j=splashes.length-1;j>=0;j--){
    p=splashes[j];p.t+=dt;
    if(p.t>=0.62){splashes.splice(j,1);continue}
    any=true;
    if(p.t<0.24){
      a=p.t/0.24;r=2+(8+5*p.s)*(1-(1-a)*(1-a));o=(1-a);
      ctx.strokeStyle='rgba(14,30,66,'+(0.26*o).toFixed(3)+')';ctx.lineWidth=2.2;
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.2832);ctx.stroke();
      ctx.strokeStyle='rgba(236,246,255,'+(0.74*o).toFixed(3)+')';ctx.lineWidth=1.05;
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.2832);ctx.stroke();
    }
    if(p.t>0.07&&p.t<0.36){
      a=Math.sin(3.1416*(p.t-0.07)/0.29);r=0.5+(1.3+0.9*p.s)*a;
      ctx.fillStyle='rgba(14,30,66,'+(0.34*a).toFixed(3)+')';ctx.beginPath();ctx.arc(p.x+0.5,p.y+0.7,r+0.8,0,6.2832);ctx.fill();
      ctx.fillStyle='rgba(248,252,255,'+(0.92*a).toFixed(3)+')';ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.2832);ctx.fill();
    }
    for(i=0;i<p.parts.length;i++){
      q=p.parts[i];if(q.done)continue;
      u=p.t/q.lf;
      if(u>=1){q.done=true;x=p.x+q.ca*q.v*q.lf*0.62;y=p.y+q.sa*q.v*q.lf*0.62;hat(x*p.k,y*p.k,-0.07*p.s,3.6);continue}
      e=u*(1.24-0.62*u);x=p.x+q.ca*q.v*q.lf*e;y=p.y+q.sa*q.v*q.lf*e-Math.sin(3.1416*u)*5;
      r=0.55+0.85*Math.sin(3.1416*u);o=u<0.2?u*5:1;
      ctx.fillStyle='rgba(14,30,66,'+(0.30*o).toFixed(3)+')';ctx.beginPath();ctx.arc(x+0.4,y+0.6,r+0.7,0,6.2832);ctx.fill();
      ctx.fillStyle='rgba(246,251,255,'+(0.9*o).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill();
    }
  }
  return any;
}

/* ---------- 凝雾（可擦） ---------- */
var FOGD=0.6;                                  /* 凝雾厚度系数，由温度滑条控制 */
var wipeStrokes=[],curWipe=null;
function fa(a){return Math.min(1,a*FOGD)}
function blotch(x,y,r,a){
  var g=fog.createRadialGradient(W*x,H*y,0,W*x,H*y,Math.max(W,H)*r);
  g.addColorStop(0,'rgba(222,234,250,'+a+')');g.addColorStop(1,'rgba(222,234,250,0)');
  fog.fillStyle=g;fog.fillRect(0,0,W,H);
}
function paintHaze(){
  fog.globalCompositeOperation='source-over';fog.shadowBlur=0;
  fog.fillStyle='rgba(208,224,244,'+fa(0.26)+')';fog.fillRect(0,0,W,H);
  var g=fog.createRadialGradient(W*0.5,H*0.46,Math.min(W,H)*0.22,W*0.5,H*0.5,Math.max(W,H)*0.72);
  g.addColorStop(0,'rgba(214,228,246,0)');g.addColorStop(1,'rgba(214,228,246,'+fa(0.30)+')');
  fog.fillStyle=g;fog.fillRect(0,0,W,H);
  blotch(0.18,0.20,0.50,fa(0.16));
  blotch(0.82,0.74,0.55,fa(0.13));
  blotch(0.60,0.12,0.40,fa(0.10));
}
function renderWipeStroke(p,alpha){
  var w=p.w||BRUSH;var A=(alpha==null?0.92:alpha);
  if(A<=0.001)return;
  fog.globalCompositeOperation='destination-out';
  fog.lineCap='round';fog.lineJoin='round';
  fog.strokeStyle='rgba(0,0,0,'+A+')';fog.lineWidth=w;
  if(p.length===1){fog.fillStyle='rgba(0,0,0,'+A+')';fog.beginPath();fog.arc(p[0].x*W,p[0].y*H,w/2,0,Math.PI*2);fog.fill()}
  for(var i=1;i<p.length;i++){fog.beginPath();fog.moveTo(p[i-1].x*W,p[i-1].y*H);fog.lineTo(p[i].x*W,p[i].y*H);fog.stroke()}
  fog.globalCompositeOperation='source-over';
}
function redrawFog(p){
  var prog=(p==null?refogP:p);
  fog.globalCompositeOperation='source-over';
  fog.clearRect(0,0,W,H);
  paintHaze();
  var A=0.92*(1-prog);
  for(var i=0;i<wipeStrokes.length;i++)renderWipeStroke(wipeStrokes[i],A);
  fog.globalCompositeOperation='source-over';
}
function wipeSegLive(a,b,w){
  fog.globalCompositeOperation='destination-out';
  fog.lineCap='round';fog.lineJoin='round';
  fog.strokeStyle='rgba(0,0,0,0.92)';fog.lineWidth=w;
  fog.beginPath();fog.moveTo(a.x*W,a.y*H);fog.lineTo(b.x*W,b.y*H);fog.stroke();
  fog.globalCompositeOperation='source-over';
}

/* ---------- 指针：划水 + 擦雾 ---------- */
var BRUSH=19,stirPts={},hoverPts={};
var refogP=0,lastWipeAt=0,REFOG_MS=52000,lastRefogTick=0;
function pt(e){var r=inpCv.getBoundingClientRect();return{x:(e.clientX-r.left)/W,y:(e.clientY-r.top)/H}}
function toSim(p){return{x:p.x*SW,y:p.y*SH}}
function stirAt(p,amp,rad){
  var s=toSim(p);
  hat(s.x,s.y,amp,rad);
}
inpCv.addEventListener('pointerdown',function(e){
  if(e.button>0||W<2)return;
  try{inpCv.setPointerCapture(e.pointerId)}catch(_){}
  var p=pt(e);
  curWipe=[p];curWipe.w=BRUSH;wipeStrokes.push(curWipe);
  lastWipeAt=performance.now();refogP=0;
  renderWipeStroke(curWipe,0.92);
  stirAt(p,-0.45,6.5);                        /* 按下去：先荡一圈 */
  stirPts[e.pointerId]={x:p.x,y:p.y};
  e.preventDefault();
});
inpCv.addEventListener('pointermove',function(e){
  var p=pt(e);
  var st=stirPts[e.pointerId]||hoverPts[e.pointerId];
  if(st){
    var dx=(p.x-st.x),dy=(p.y-st.y),dd=Math.hypot(dx*W,dy*H);
    var down=!!stirPts[e.pointerId];
    if(dd>(down?0.6:0.9)){
      var s=toSim(p);
      if(down) dip(s.x,s.y,dx,dy,3.4*Math.min(2,dd/Math.max(1,BRUSH)),5.6);
      else     dip(s.x,s.y,dx,dy,4.6*Math.min(1.9,dd/20),5.8);   /* 空手移动：水面被轻轻带起 */
      st.x=p.x;st.y=p.y;
    }
  }else{ hoverPts[e.pointerId]={x:p.x,y:p.y}; }
  if(!curWipe)return;
  var lastP=curWipe[curWipe.length-1];
  if(Math.hypot((p.x-lastP.x)*W,(p.y-lastP.y)*H)<1.2)return;
  curWipe.push(p);
  wipeSegLive(curWipe[curWipe.length-2],p,BRUSH);
});
function up(e){
  delete stirPts[e.pointerId];
  if(!curWipe)return;
  lastWipeAt=performance.now();refogP=0;
  redrawFog(0);curWipe=null;
}
inpCv.addEventListener('pointerup',up);
inpCv.addEventListener('pointercancel',up);

/* 回雾：擦开的地方过一会儿重新凝回来（52 秒走完） */
function refogTick(now){
  if(!wipeStrokes.length)return;
  if(now-lastWipeAt<1400)return;
  var np=Math.min(1,(now-lastWipeAt-1400)/REFOG_MS);
  if(np-refogP>0.02){
    refogP=np;
    redrawFog(refogP);
    if(np>=1){wipeStrokes.length=0;refogP=0;lastWipeAt=0}
  }
}

/* 滚轮：调凝雾温度（同一处手感，不额外加控件） */
window.addEventListener('wheel',function(e){
  if(Math.abs(e.deltaY)<2)return;
  var el=document.getElementById('gw-therm-fog');
  if(el&&el.contains(e.target))return;
}, {passive:true});

/* ---------- 控件：温度 / 笔宽 / 清除 ---------- */
var FOG_MIN=0.15,FOG_MAX=1.45,BR_MIN=8,BR_MAX=44;
var fogV=0.35,brushV=0.28;      /* 0..1 */
function applyFog(){FOGD=FOG_MIN+(FOG_MAX-FOG_MIN)*fogV;redrawFog();syncTherms()}
function applyBrush(){BRUSH=Math.round(BR_MIN+(BR_MAX-BR_MIN)*brushV);syncTherms()}
function makeKnob(el,getV,setV,fmt){
  if(!el)return null;
  var fill=el.querySelector('.gw-therm-fill'),bulb=el.querySelector('.gw-therm-bulb'),val=el.querySelector('.gw-therm-val');
  function paint(){
    var v=getV();
    if(fill)fill.style.width=(v*100).toFixed(1)+'%';
    if(bulb)bulb.style.opacity=(0.55+v*0.45).toFixed(3);
    if(val&&fmt)val.textContent=fmt(v);
  }
  function fromX(x){
    var r=el.querySelector('.gw-therm-body').getBoundingClientRect();
    var t=(x-r.left)/Math.max(1,r.width);
    setV(Math.max(0,Math.min(1,t)));paint();
  }
  var drag=false;
  el.addEventListener('pointerdown',function(e){drag=true;try{el.setPointerCapture(e.pointerId)}catch(_){}fromX(e.clientX);e.preventDefault()});
  el.addEventListener('pointermove',function(e){if(drag)fromX(e.clientX)});
  el.addEventListener('pointerup',function(){drag=false});
  el.addEventListener('pointercancel',function(){drag=false});
  el.addEventListener('wheel',function(e){setV(Math.max(0,Math.min(1,getV()-e.deltaY*0.0009)));paint();e.preventDefault()},{passive:false});
  paint();
  return {paint:paint};
}
var knobFog=makeKnob(document.getElementById('gw-therm-fog'),
  function(){return fogV},function(v){fogV=v;applyFog()},
  function(v){return Math.round((FOG_MIN+(FOG_MAX-FOG_MIN)*v)*10)+'℃'});
var knobBrush=makeKnob(document.getElementById('gw-therm-brush'),
  function(){return brushV},function(v){brushV=v;applyBrush()},
  function(v){return Math.round(BR_MIN+(BR_MAX-BR_MIN)*v)+''});
function syncTherms(){if(knobFog)knobFog.paint();if(knobBrush)knobBrush.paint()}
applyFog();applyBrush();
var btnClear=document.getElementById('gw-clear');
if(btnClear)btnClear.addEventListener('click',function(){
  wipeStrokes.length=0;curWipe=null;refogP=0;lastWipeAt=0;redrawFog(0);
});

/* ---------- 主循环 ---------- */
function advance(dt){
  var n=0;
  stepAcc+=dt;
  while(stepAcc>=STEP&&n<3){
    simT+=STEP;stepAcc-=STEP;n++;
    for(var i=later.length-1;i>=0;i--){
      var q=later[i];
      if(q.t<=simT){hat(q.x,q.y,q.a,q.r);if(--q.k<=0)later.splice(i,1)}
    }
    if(!calm)stepWater();
  }
  if(stepAcc>STEP*3)stepAcc=0;
  if(refr&&refrK<1){refrK=Math.min(1,refrK+dt/0.6);dirty=true}
}
function frame(dt){
  if(dirty){dirty=false;render()}
  var act=drops.length||splashes.length;
  if(act||dropsShown){
    dctx.clearRect(0,0,W,H);
    dropsShown=drawDrops(dctx,dt);
  }
}
function loop(ts){
  requestAnimationFrame(loop);
  if(document.hidden){last=ts;return}
  var raw=(ts-last)/1000||0.016;last=ts;
  var dt=Math.min(0.05,raw);
  if(!REDUCED)rhythm(dt);
  advance(dt);
  frame(dt);
  if(ts-lastRefogTick>380){lastRefogTick=ts;refogTick(ts);}   /* 回雾：每 0.38s 检一次 */
}

/* ---------- 启动 ---------- */
function boot(){
  tgtOk=retarget();
  if(!tgtOk){setTimeout(boot,80);return}
  refr=!!(CHROMIUM&&stack&&mctx&&fOff&&fDsp&&fFlt);
  refrK=0;
  slot.classList.toggle('gw-refr-on',refr);
  /* 入场：中心荡开一圈 */
  stirAt({x:0.5,y:0.5},-1.2,26);
  setTimeout(function(){refrK=1;dirty=true},420);
  last=performance.now();
  requestAnimationFrame(loop);
}
if(window.ResizeObserver)new ResizeObserver(function(){tgtOk=retarget()}).observe(pane);
window.addEventListener('resize',function(){tgtOk=retarget()});
if(document.readyState==='complete'||document.readyState==='interactive')boot();
else window.addEventListener('DOMContentLoaded',boot);

window._gw={q:function(){return{mode:'pane',refr:refr,sw:SW,sh:SH,w:W,h:H,drops:drops.length,splashes:splashes.length,calm:calm,fogd:FOGD,brush:BRUSH}}};
})();
