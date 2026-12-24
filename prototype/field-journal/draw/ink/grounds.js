// The places the young and the winter sleepers lie in, drawn with the pen of the meadow's plants. Coordinates: -.55 to .55, y up.
const G=(()=>{const {sin,cos,PI,min,max,abs,hypot}=Math,INK='#1d1a1e';
const OAK=['#c98f55','#b97a45','#d9b27a','#c7a06c','#a9693d'],PALE='#efe0bf';
const ringPts=(x,y,rx,ry,t=0,n=16,wob=0,p)=>Array.from({length:n},(_,k)=>{const a=k/n*2*PI,q=1+(wob?p.j(wob):0),u=cos(a)*rx*q,v=sin(a)*ry*q;return[x+u*cos(t)-v*sin(t),y+u*sin(t)+v*cos(t)]});
/** A room somebody dug: bare paper-pale floor, a firm lip, and short strokes of shade under its roof. */
function cell(p,r){const pts=ringPts(r.x,r.y,r.a,r.b,r.t||0,18,.035,p);
  if(r.tunnel){const T=r.tunnel,R=LF.ribbon(T,()=>.036),o=LF.every(R.all(),4),A=LF.area(o);p.clear(A);p.tint(A,PALE,.9);p.pen(R.side(1),1.2,INK,.85,{lift:0});p.pen(R.side(-1),1.2,INK,.85,{lift:0});}
  const o=LF.area(pts);p.clear(o);p.tint(o,r.c||PALE,.92);p.pen(pts,1.35,INK,.92,{closed:true});if(r.tunnel){const R=LF.ribbon(r.tunnel,()=>.03),A=R.band(0,.5);p.clear(A);p.tint(A,PALE,.92)}
  p.clip(o,()=>{const c=p.ink?'#8a6a4a':INK;for(let k=0;k<Math.round(r.a*95);k++){const u=-1+2*(k+.5)/Math.round(r.a*95),e=Math.sqrt(max(0,1-u*u)),x=r.x+u*r.a,y=r.y+e*r.b,l=.022+.03*(1-abs(u))+p.r()*.012;p.pen([[x,y],[x+.006,y-l*.6],[x+.016,y-l]],.75,c,.7,{lift:.9})}
    for(let k=0;k<9;k++)p.dab(LF.oval(r.x+p.j(r.a*.8),r.y-r.b*.75+p.j(r.b*.12),p.u(.004,.009),.004),'#a88a62',.7)});}
/** Soil cut open: a wash, crumbs, stones and rootlets, all in line. */
function crumbs(p,x0,x1,y0,y1,n){for(let k=0;k<n;k++){const x=p.u(x0,x1),y=p.u(y0,y1),r=p.u(.004,.013);if(k%4===0)p.pen(ringPts(x,y,r*1.3,r,p.j(1),7,.2,p),.6,INK,.5,{closed:true});else if(k%4===1)p.pen([[x-r,y],[x,y+r*.7],[x+r,y+r*.1]],.6,INK,.5);else p.dab(LF.oval(x,y,r*.6,r*.42,p.j(1)),k%4===2?'#6d4f38':'#e4cda4',.7)}}
function earth(p,y,cold,root,c='#c4a077'){
  if(!cold)LF.grass(p,-.46,.46,y-.01,26,.14);else for(let k=0;k<12;k++){const x=p.j(.45),l=p.u(.05,.12),t=p.j(.04);p.pen([[x,y],[x+t*.4,y+l*.6],[x+t,y+l]],1,'#a8834a',.9,{lift:.8})}
  const top=[[-.51,y],[-.3,y+.012],[-.1,y-.006],[.1,y+.01],[.3,y-.004],[.51,y+.006]],pts=[...top,[.51,y-.3],[.45,-.36],[.28,-.47],[.02,-.5],[-.24,-.48],[-.44,-.36],[-.51,y-.28]],o=LF.area(pts);p.clear(o);p.tint(o,c,.74);
  p.clip(o,()=>{p.tint(LF.area([...top,[.55,y-.09],[.2,y-.12],[-.15,y-.08],[-.55,y-.12]]),'#8a6546',.55);crumbs(p,-.5,.5,-.5,y-.02,150);
    for(const [x,v,r] of [[-.42,-.02,.03],[.43,-.15,.034],[-.38,-.33,.034],[.36,-.38,.026],[.44,.1,.02]])p.ball(x,v,r*1.3,r,'#d8cdbc',{rot:p.j(.5),w:.9,m:.01});
    for(const x of [-.44,-.25,.0,.22,.4]){const s=p.j(.05);p.pen([[x,y],[x+s,y-.08],[x+s*1.6,y-.18]],1.1,'#6a4c34',.8,{lift:.9});p.pen([[x+s,y-.08],[x+s+.04,y-.13]],.7,'#6a4c34',.7)}});
  p.pen(top,1.2,INK,.9);p.pen(pts.slice(5).concat([top[0]]),.8,INK,.5);
  if(root)for(const [q,w] of [[[[.13,.40-.02],[.11,.17],[.22,-.11],[.18,-.46]],.05],[[[.12,.16],[-.09,.11],[-.33,.155]],.024]])LF.stem(p,q,w,w*.4,'#d2ab78');
  return top;}
/** Snow along a line: bare paper with a blue shade and a few short strokes. */
function snow(p,pts,h=.06){const n=pts.length-1,top=pts.map(([x,y],k)=>[x,y+h*sin(PI*(k+.4)/(n+.8))**.5*p.u(.85,1.1)]),all=[...top,...pts.slice().reverse().map(([x,y],k)=>[x,y-(k%2?.014:.002)])],o=LF.area(all);p.clear(o);p.dab(o,'#fbfcfd',1);p.clip(o,()=>{p.tint(LF.area([...pts.map(([x,y])=>[x,y+h*.22]),...pts.slice().reverse().map(([x,y])=>[x,y-.05])]),'#bdd0e6',.55);for(let k=1;k<n;k++)p.pen([[pts[k][0]-.03,pts[k][1]+h*.45],[pts[k][0]+.015,pts[k][1]+h*.52],[pts[k][0]+.05,pts[k][1]+h*.44]],.6,p.ink?'#7d93ad':INK,.6)});p.pen(all,1,p.ink?'#4f6078':INK,.85,{closed:true});}
function plates(p,o,x0,x1,y0,y1,c,side){                          // bark: long lozenges, cracks between
  p.clip(o,()=>{const st=.088;let n=0;const go=(a0,a1,b0,b1)=>{for(let a=a0;a<a1;a+=st){let b=b1+p.j(.06);n++;while(b>b0-.1){const l=p.u(.17,.36),w=p.u(.026,.036),a2=a+p.j(.007),q=[[a2,b],[a2+w,b-l*.22],[a2+w*.85+p.j(.004),b-l*.55],[a2+w*.7,b-l*.82],[a2,b-l],[a2-w,b-l*.75],[a2-w*.85,b-l*.4],[a2-w*.7,b-l*.15]].map(([u,v])=>side?[v,u]:[u,v]);p.tint(LF.area(q),n%2?mix(c,'#fff6e2',.35):mix(c,'#fff6e2',.12),.8);p.pen(q,.95,INK,.82,{closed:true});
      for(let k=0;k<3;k++){const d=(k-1)*w*.5,v0=b-l*p.u(.2,.35),v1=b-l*p.u(.55,.8),z=[[a2+d,v0],[a2+d+p.j(.006),(v0+v1)/2],[a2+d,v1]].map(([u,v])=>side?[v,u]:[u,v]);p.pen(z,.55,INK,.5)}b-=l+.012}}};side?go(y0,y1,x0,x1):go(x0,x1,y0,y1)});}
function bark(p,cold,r){const pts=[[-.41,.46],[-.1,.475],[.15,.465],[.41,.47],[.43,.2],[.4,-.1],[.42,-.46],[.1,-.49],[-.16,-.475],[-.42,-.49],[-.43,-.15],[-.4,.15]],o=LF.area(pts);p.clear(o);p.tint(o,'#94806c',.85);plates(p,o,-.42,.46,-.5,.5,'#b5a08a');p.round(o,'#94806c',.05,.7);p.pen(pts,1.2,INK,.9,{closed:true});
  if(r){const q=ringPts(r.x,r.y,r.a+.03,r.b+.03,0,13,.11,p),h=LF.area(q);p.clear(h);p.tint(h,'#e6cda2',.95);p.clip(h,()=>{for(let k=0;k<12;k++){const x=r.x-r.a+k*r.a/5.5;p.pen([[x,r.y+r.b*1.2],[x+p.j(.012),r.y],[x+p.j(.008),r.y-r.b*1.2]],.6,'#a5825a',.65)}p.pen(q.map(([x,y])=>[x+.01,y-.014]),5,'#8a6a4a',.35,{closed:true})});p.pen(q,1.5,INK,.92,{closed:true})}
  if(cold)snow(p,[[-.44,.45],[-.25,.465],[-.05,.47],[.15,.46],[.32,.465],[.44,.455]],.075);}
function wood(p,cold,rooms){const pts=[[-.52,.33],[-.2,.345],[.2,.335],[.52,.345],[.54,.05],[.51,-.38],[.2,-.4],[-.2,-.385],[-.53,-.395],[-.54,0]],o=LF.area(pts);p.clear(o);p.tint(o,'#8d7863',.9);plates(p,o,-.55,.55,-.42,.4,'#ad9880',true);p.pen(pts,1.2,INK,.9,{closed:true});
  const q=[[-.5,.255],[-.2,.27],[.2,.25],[.5,.265],[.505,0],[.49,-.31],[.2,-.3],[-.15,-.315],[-.5,-.3],[-.51,-.05]],w=LF.area(q);p.clear(w);p.tint(w,'#e3c594',.92);p.clip(w,()=>{for(let k=0;k<17;k++){const y=-.32+k*.036;p.pen([[-.56,y+p.j(.008)],[-.2,y+p.j(.016)],[.2,y+p.j(.016)],[.56,y+p.j(.008)]],.75,'#94683c',.75,{lift:.2})}});p.pen(q,1.2,INK,.9,{closed:true});
  for(const r of rooms)cell(p,{...r,c:'#f1e2c0'});if(cold)snow(p,[[-.54,.32],[-.36,.335],[-.16,.34],[.06,.335],[.26,.328],[.42,.335],[.54,.335]],.07);}
function oakleaf(p,x,y,l,rot,c,flip){const L=WN.LEAF,o=[...L.oak.map(([a,b])=>[a,b*1.2]),...L.oak.slice(1,-1).reverse().map(([a,b])=>[a+.015,-b*1.15])];p.at(x,y,l,rot,()=>{const s=.5,P=o.map(([a,b])=>[a-.5,b]);p.pen([[-.66,-.04],[-.5,0]],2.4,'#8a6a4a');const A=LF.area(P);p.clear(A);p.tint(A,c,.92);p.clip(A,()=>{p.tint(LF.area([[-.5,0],[0,.015],[.5,0],[.5,-.4],[-.5,-.4]]),mix(c,'#6a3d22',.5),.35);p.pen([[-.5,0],[0,.012],[.5,0]],1.7,'#5a3823',.9,{lift:.6});for(let k=1;k<7;k++)for(const s of[-1,1])p.pen([[-.5+k*.13,.005],[-.43+k*.13,.1*s],[-.35+k*.13,.22*s]],.8,'#5a3823',.75)});p.pen(P,1,p.ink?'#4a3222':INK,.8,{closed:true})},flip);}
function litter(p,cold,few){const n=few||25;if(cold){const b=ringPts(0,-.03,.52,.44,0,18,.05,p),o=LF.area(b);p.tint(o,'#eef3f8',.9);p.clip(o,()=>p.tint(LF.area(ringPts(.05,-.1,.5,.4,0)),'#bccde1',.35));p.pen(b,.9,p.ink?'#5a6b82':INK,.75,{closed:true})}
  for(let j=0;j<n;j++){const a=j*2.4+p.r(),q=.36*Math.sqrt((n-j)/n)+.01;oakleaf(p,q*cos(a)*1.02,q*sin(a)*.82-.03,p.u(.36,.5),p.r()*6.28,mix(OAK[(j*3+Math.floor(p.r()*2))%5],'#fbf3e0',.42),p.r()<.5)}}
function pond(p,cold){LF.pond(p,.36,-.3);if(cold){const q=[[-.51,.395],[-.2,.4],[.2,.39],[.51,.4],[.515,.34],[.25,.325],[-.12,.335],[-.51,.33]],o=LF.area(q);p.clear(o);p.tint(o,'#dbe9f0',.9);p.pen(q,1,'#3f5a70',.85,{closed:true});p.clip(o,()=>{for(const[x,d]of[[-.3,.05],[.05,-.04],[.34,.04]])p.pen([[x,.41],[x+d*.4,.365],[x+d,.32]],.7,'#4d7288',.8)});snow(p,[[-.5,.393],[-.38,.402],[-.22,.402],[-.08,.397]],.04)}}
const dry=(p,at,cold)=>{LF.stem(p,[[at+.01,-.55],[at-.006,-.1],[at,.25],[at-.02,.53]],.038,.026,'#cda768');for(let k=0;k<3;k++)p.pen([[at-.004+(k-1)*.006,-.5],[at-.008+(k-1)*.006,0],[at+(k-1)*.005,.4]],.5,'#7a5a34',.6);if(cold)snow(p,[[at-.05,.525],[at-.02,.53],[at+.01,.525]],.02)};
/** A leaf to rest on: middle, length, turn. */
function blade(p,b){const c=cos(b.t),s=sin(b.t),P=(u,v)=>[b.x+(u*c-v*s)*b.s,b.y+(u*s+v*c)*b.s];LF.stem(p,[P(-.62,-.03),P(-.52,0),P(-.45,0)],.018,.014,'#9ab070');(b.kind==='milkweed'?LF.milkleaf:LF.cherryleaf)(p,[P(-.5,0),P(0,.02),P(.5,0)],(b.kind==='milkweed'?.24:.21)*b.s);}
function sprig(p){blade(p,{x:-.36,y:.33,s:.44,t:-2.0});LF.twig(p,[[-.53,.41],[-.22,.44],[.11,.425],[.53,.475]],.034,.022)}
function make(q,ink){let seed=(q.seed||0)*131+q.p.length*17+3;globalThis.PX=1040;const p=new LF.Hand(ink,seed),k=q.p.replace(/[*0]/g,'').replace('+root',''),cold=q.cold,R=q.rooms||[];p.nib*=1;
  if(k==='stem'||k==='reed'){if(cold)dry(p,q.at,true);else LF.stem(p,[[q.at+.01,-.55],[q.at-.006,-.1],[q.at,.25],[q.at-.02,.55]],.04,.028,k==='reed'?'#a9bd74':'#9dbb62')}
  if(k==='twig'){LF.twig(p,[[-.53,-.18],[-.22,-.13],[.16,-.12],[.53,-.02]],.044,.026);if(cold)snow(p,[[-.5,-.155],[-.32,-.125],[-.1,-.108],[.1,-.102]],.035)}
  if(k==='hang')sprig(p);
  if(k==='soil'){const y=.36,t=earth(p,y,cold,/root/.test(q.p));for(const r of R)cell(p,r);if(cold)snow(p,t.map(([x,v])=>[x,v]),.075)}
  if(k==='bark')bark(p,cold,R[0]);if(k==='wood')wood(p,cold,R);if(k==='litter')litter(p,cold,q.few);if(k==='pond')pond(p,cold);
  if(k==='snowcap')0;for(const b of q.blades||[])blade(p,b);
  if(k==='lens'){const rim=q.free?ringPts(0,0,.46,.42,0,15,.09,p):null,o=rim?LF.area(rim):LF.oval(0,0,.5);p.clip(o,()=>p.at(0,0,.5,0,()=>{p.tint(LF.oval(0,0,1.2),q.air||'#eef0d4',.6);if(q.bed==='comb'){const c=.21;for(let r=-6;r<=6;r++)for(let i=-6;i<=6;i++){const x=(i+(r&1)/2)*c,y=r*c*.87,h=Array.from({length:6},(_,k)=>[x+cos(k*PI/3+PI/6)*c*.56,y+sin(k*PI/3+PI/6)*c*.56]),a=LF.poly(h);p.tint(a,(r*7+i*3+99)%5?'#dca955':'#f0d79a',.9);p.pen([...h,h[0]],1.2,INK,.85,{lift:0})}}
      else if(q.bed==='leaves'){p.tint(LF.oval(0,0,1.2),'#9a7a58',.9);for(let j=0;j<16;j++){const a=j*2.4,z=.95*Math.sqrt((16-j)/16);oakleaf(p,z*cos(a),z*sin(a),p.u(.8,1.1),p.r()*6.28,OAK[j%5],j%2)}}
      else if(q.bed==='bark'){const a=LF.oval(0,0,1.2);p.tint(a,'#94806c',.85);p.at(0,0,2.1,0,()=>plates(p,LF.oval(0,0,.6),-.6,.6,-.6,.6,'#b5a08a'))}
      else if(q.bed==='soil'||q.bed==='rock'){p.tint(LF.oval(0,0,1.2),q.bed==='soil'?'#c4a077':'#b9b2a6',.85);p.at(0,0,2,0,()=>crumbs(p,-.55,.55,-.55,.55,130))}
      else if(q.bed==='leaf'){LF.leaf(p,[[-1.5,-.5],[0,.05],[1.6,.5]],1.25,q.c||'#8fb06a',{veins:7})}
      else if(q.bed==='bank')LF.ground(p,q.c||'#8db878',q.y??-.5);}));if(rim){p.pen(rim,1.5,INK,.95,{closed:true})}
    const ring=(r)=>Array.from({length:16},(_,k)=>[cos(k/8*PI)*r,sin(k/8*PI)*r]);p.over=()=>{p.pen(ring(.5),1.5,INK,.95,{closed:true});p.pen(ring(.515),.7,INK,.55,{closed:true})}}
  if(k==='room'){for(const r of R)cell(p,r)}
  if(q.pod)for(let a=0;a<7;a++)for(let j=0;j<3;j++)p.ball((j-1)*.07+(a%2)*.02-.01,.07-a*.062,.024,.05,'#e6c283',{rot:-.5,w:1,m:.012});
  if(q.eggs===1){const r=R[0];p.g.save();p.g.translate(r.x,r.y);for(let k=0;k<12;k++){const a=k*2.4,z=.21*Math.sqrt(k/11);p.ball(cos(a)*z*1.15,sin(a)*z*.8-.02,.043,.037,'#fbf3dc',{w:1.1,m:.014})}p.g.restore()}
  if(typeof q.eggs==='string')for(let r=-3;r<=3;r++)for(let i=-4;i<=4;i++){const x=(i+(r&1)/2)*.092,y=r*.08;if(hypot(x*.8,y*1.2)>.32)continue;p.ball(x+p.j(.008),y+p.j(.008),.036,.042,q.eggs,{w:.95,m:.012});p.pen(ringPts(x,y+.008,.016,.014,0,8),.6,INK,.7,{closed:true})}
  if(q.sprig){for(const [x,y,a,l]of[[-.5,-.3,.55,.62],[-.1,-.1,1.4,.5],[-.1,-.1,-.4,.52],[.1,.05,.6,.5],[-.35,-.22,1.7,.4]])LF.dill(p,x,y,a,l);LF.stem(p,[[-.53,-.32],[0,0],[.3,.14]],.026,.014,'#8fb35c')}
  if(k==='nest')LF.mousenest(p);
  if(q.stage){const f=LF.STAGES[q.stage[0]][q.stage[1]];f(p)}
  if(q.hide){const d=WN.drawHide(...q.hide,ink);p.g.save();p.g.setTransform(1,0,0,1,0,0);p.g.drawImage(d.canvas,0,0,p.canvas.width,p.canvas.height);p.g.restore()}
  return p}
return {make,cell,crumbs,snow,plates,oakleaf,blade,ringPts,OAK,PALE,dry}})();
