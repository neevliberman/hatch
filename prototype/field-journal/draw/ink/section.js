function SEC(SLOTS){const {sin,cos,PI,min,max,abs,hypot}=Math,INK='#1d1a1e',X0=-6.2,X1=5.2,Y0=-2.95,Y1=2.62;
globalThis.BX={x:X0,y:Y0,w:X1-X0,h:Y1-Y0};globalThis.PX=3990;globalThis.NB=.8*1.22;const p=new LF.Hand(true,77);p.k=.62;   // .62: one unit here is smaller on the screen than on a card, so the pen is broader
const g=x=>.05*sin(x*1.1+.4)+.02*sin(x*3.1+1),line=(a,b,n,f)=>Array.from({length:n+1},(_,k)=>{const x=a+(b-a)*k/n;return[x,f(x)]});
const TR=[[-1.08,1.0],[-3.75,1.1]],LG=[[-.34,1.18,.98],[-3.04,-1.72,.54]],BR=[[[-.75,1.42],[-.2,1.62],[.45,1.74],[1.0,1.70],[1.55,1.80]],[[-3.4,1.50],[-2.95,1.72],[-2.4,1.80],[-1.85,1.92]],[[-4.1,1.45],[-4.6,1.72],[-5.2,1.80],[-5.75,1.95]]],TW=[[-.05,0],[.52,0],[1.12,0],[-2.85,1],[-2.25,1],[-4.72,2],[-5.35,2]],ST=[[1.46,.32],[1.72,.86],[1.98,.32],[2.24,.86],[2.50,.32],[2.76,.86],[3.0,.32]];
const at=(b,x)=>{const q=[...BR[b]].sort((a,c)=>a[0]-c[0]);for(let k=0;k<q.length-1;k++)if(x<=q[k+1][0])return q[k][1]+(q[k+1][1]-q[k][1])*(x-q[k][0])/(q[k+1][0]-q[k][0]);return q[q.length-1][1]};
const free=(x,y,r)=>!SLOTS.some(([k,a,b])=>hypot(x-a,(y-b)*1.15)<r),wash=(pts,c,a)=>{const o=LF.area(pts);p.tint(o,c,a);return o};
const flat=(o,c,a)=>{p.g.fillStyle=rgba(c,a);p.g.fill(o)};
const bank=[[3.02,g(3.02)],[3.12,-.35],[3.2,-.9],[3.28,-1.6],[3.42,-2.12]];
// ground: bands of wash, pale enough that ink names read on it
const top=line(X0-.2,3.02,70,g),soil=LF.poly([...top,...bank.slice(1),[4.2,-2.24],[X1+.2,-2.17],[X1+.2,Y0-.2],[X0-.2,Y0-.2]]);flat(soil,'#dcc19a',1);
const deep=x=>(x<-.75?1.60:x<.9?1.60-(x+.75)/1.65*.55:1.05-min(1,(x-.9)/.5)*.53)+.05*sin(x*5);
const band=(f0,f1,c,a,x0=X0-.2,x1=3.3)=>{const o=LF.poly([...line(x0,x1,80,f0),...line(x0,x1,80,f1).reverse()]);p.clip(soil,()=>flat(o,c,a));return o};
band(x=>-2.0+.06*sin(x*1.7),x=>Y0-.2,'#b88f66',.42,X0-.2,X1+.2);band(x=>-2.55+.05*sin(x*2.3+1),x=>Y0-.2,'#9a7350',.4,X0-.2,X1+.2);
p.clip(soil,()=>{for(let k=0;k<26;k++){const x=p.u(X0,3),y=p.u(Y0,-.4),r=p.u(.4,.9);p.mist(x,y,r,r*.6,k%2?'#fff3da':'#a97f58',.22)}
 for(let k=0;k<900;k++){const x=p.u(X0,X1),y=p.u(Y0,-.1),r=p.u(.008,.022);if(-y<deep(x)&&x<3)continue;if(!free(x,y,.2))continue;if(k%4===0)p.pen(G.ringPts(x,y,r*1.3,r,p.j(1),7,.2,p),.6,INK,.45,{closed:true});else if(k%4===1)p.pen([[x-r,y],[x,y+r*.7],[x+r,y+r*.1]],.6,INK,.45);else p.dab(LF.oval(x,y,r*.6,r*.42,p.j(1)),k%4===2?'#7a583c':'#f6e6c6',.7)}
 for(let k=0;k<60;k++){const x=p.u(X0,X1),y=p.u(Y0,-.6);if(-y<deep(x)+.1||!free(x,y,.27)||(x>3&&y>-2.45))continue;const r=p.u(.03,.065);p.ball(x,y,r*1.3,r,['#e2d9ca','#cfc4b4','#d9cbb6'][k%3],{rot:p.j(.5),w:1,m:.02})}
 for(const f of [x=>-2.0+.06*sin(x*1.7),x=>-2.55+.05*sin(x*2.3+1)])for(let x=X0;x<X1;x+=.34)if(p.r()<.6&&free(x+.1,f(x),.24))p.pen(line(x,x+p.u(.12,.26),3,f),.7,'#6a4a30',.6)});
p.k=1.25;// roots, over the soil and between the rooms
for(const [x] of TR)for(const q of [[[x-.1,0],[x-.22,-.5],[x-.05,-1.0],[x-.2,-1.45],[x-.1,-2.3]],[[x+.25,0],[x+.5,-.5],[x+.42,-1.0],[x+.7,-1.42],[x+1.0,-1.9]],[[x-.3,0],[x-.75,-.5],[x-.8,-1.42],[x-1.2,-1.9]]])LF.stem(p,q,.1,.02,'#c39c70');
p.k=.62;// leaves: whole ones, laid in rows and paler with depth
const litterO=band(g,x=>-deep(x),'#f0e0c0',.9);{const L=[];for(let x=X0-.1;x<3.04;x+=.225)for(let z=.05;z<1.75;z+=.175){const q=[x+p.j(.07)+(Math.round(z/.175)%2)*.11,-z+p.j(.04)];if(z<deep(x)-.07&&!SLOTS.some(([k,a,b])=>/leaf/.test(k)&&hypot((q[0]-a)/.235,(q[1]-b+.045)/.185)<1))L.push(q)}L.sort((a,b)=>a[1]-b[1]);const lid=LF.poly([...line(X0-.2,3.06,80,x=>g(x)+.005),[3.2,-1],[3.3,-2],[X0-.2,-2]]);
 p.clip(lid,()=>{for(const [x,y] of L){p.g.globalAlpha=1;const d=min(1,-y/1.5),c=mix(G.OAK[Math.floor(p.r()*5)],'#f8ecd4',.6+.12*d);G.oakleaf(p,x,y,p.u(.32,.42),p.r()*6.28,c,p.r()<.5)}p.g.globalAlpha=1;})}
p.pen(top,1.5,INK,.9,{lift:0});
// pond
const water=LF.poly([[3.02,.0],...bank.slice(1),[4.2,-2.26],[X1+.2,-2.2],[X1+.2,.0]]);p.clear(water);flat(water,'#c3dcd3',.95);p.clip(water,()=>{for(const [y,c,a] of [[-.55,'#8fbab2',.4],[-1.15,'#6fa39d',.36],[-1.7,'#578b88',.34]])flat(LF.poly([...line(2.9,X1+.2,20,x=>y+.05*sin(x*2.4+y*3)),[X1+.2,-3],[2.9,-3]]),c,a);
 for(let k=0;k<26;k++){const x=p.u(3.2,X1),y=p.u(-1.9,-.15);if(free(x,y,.17))p.pen([[x,y],[x+.07,y+.012],[x+.15,y]],.6,'#4d7a80',.5)}
 const mud=LF.poly([...line(2.9,X1+.2,20,x=>-2.1+.05*sin(x*4)),[X1+.2,-3],[2.9,-3]]);p.clear(mud);flat(mud,'#c0a283',1);for(let k=0;k<90;k++)p.dab(LF.oval(p.u(3.3,X1),p.u(-2.38,-2.14),p.u(.006,.016),.006,p.j(.5)),k%3?'#7a5c42':'#f0dfc0',.6);p.pen(line(3.35,X1+.1,20,x=>-2.1+.05*sin(x*4)),1,INK,.7,{lift:0});
 for(const x of [3.40,3.86,4.33,4.80,5.13]){const h=p.u(.7,1.35),s=p.j(.06),P=t=>[x+s*sin(t*4),-2.1+h*t];p.pen([P(0),P(.33),P(.66),P(1)],1.3,'#4f6f38',.85);for(let k=1;k<30;k++)for(const d of [-1,1])p.hair(...P(k/30),PI/2-d*1.05,.07*(1.1-k/42),k%2?'#5f8240':'#86a656',1.1,d*.5)}});
p.pen([...bank,[4.2,-2.24],[X1+.1,-2.17]],1.3,INK,.85,{lift:0});p.pen(line(3.02,X1+.1,14,x=>.0),1,'#3f6a70',.8,{lift:0});
// dry grass and the stems some of them hang on
const blade=(x,h,t,c)=>{const y=g(x)-.01,q=[[x,y],[x+t*.3,y+h*.55],[x+t,y+h]];p.pen(q,2,c,.95,{lift:.9});p.pen(q.map(([a,b])=>[a+.004,b]),.7,'#6a4a28',.7,{lift:.9})};
for(let k=0;k<70;k++)blade(p.u(1.28,3.04),p.u(.1,.36),p.j(.13),['#d4b06c','#c49a55','#e0c48a'][k%3]);for(let k=0;k<80;k++)blade(p.u(X0,-.2),p.u(.05,.17),p.j(.07),['#d4b06c','#c49a55','#e0c48a'][k%3]);
p.k=1.3;for(const [x,y] of ST)LF.stem(p,[[x,-.02],[x+.004,y*.5],[x,y-.1]],.022,.017,'#cda768');
// branches, trunks, logs
p.k=.9;for(const [i,br] of BR.entries())LF.twig(p,br,.13,.03,'#a58a74');
p.k=1.25;for(const [x,b] of TW){const q=BR[b],s=q[q.length-1][0]>q[0][0]?1:-1,y=at(b,x-.2*s);LF.twig(p,[[x-.2*s,y],[x,y+.16],[x+.13*s,y+.36]],.03,.01,'#a58a74')}
p.k=.62;for(const [x,w] of TR){const h=w/2,q=[[x-h-.2,-.04],[x-h-.03,.18],[x-h+.02,.7],[x-h+.05,1.5],[x-h+.03,Y1+.2],[x+h-.04,Y1+.2],[x+h-.05,1.4],[x+h-.01,.6],[x+h+.04,.16],[x+h+.24,-.04],[x,-.06]],o=LF.area(q);p.clear(o);flat(o,'#bba991',1);
 p.clip(o,()=>{for(let a=x-h-.1;a<x+h+.12;a+=.125){let b=Y1+.1+p.j(.1);while(b>-.1){const l=p.u(.26,.56),W=p.u(.04,.052),z=a+p.j(.012),sl=[[z,b],[z+W,b-l*.22],[z+W*.85,b-l*.55],[z+W*.7,b-l*.82],[z,b-l],[z-W,b-l*.75],[z-W*.85,b-l*.4],[z-W*.7,b-l*.15]],s=(z-x)/h;flat(LF.area(sl),mix('#dfd3be',s>0?'#b3a089':'#f2e6d0',abs(s)*.3+p.r()*.12),1);p.pen(sl,.9,INK,.5,{closed:true});for(const d of [-.35,.3])p.pen([[z+d*W,b-l*p.u(.2,.35)],[z+d*W+p.j(.008),b-l*.5],[z+d*W,b-l*p.u(.6,.8)]],.55,INK,.42);b-=l+.018}}
  p.g.save();const f=p.g.createLinearGradient(x+h*.2,0,x+h+.1,0);f.addColorStop(0,'rgba(90,66,60,0)');f.addColorStop(1,'rgba(90,66,60,.22)');p.g.fillStyle=f;p.g.fillRect(x,-.2,1,3);p.g.restore()});{const c=new Path2D();c.rect(x-3,-.035,6,9);p.clip(c,()=>p.pen(q,1.7,INK,.92,{closed:true,lift:0}))}}
for(const [a,e,t] of LG){const q=[[a-.02,.0],[a-.14,t*.3],[a-.13,t*.7],[a,t],[(a+e)/2,t+.015],[e,t],[e+.13,t*.7],[e+.13,t*.3],[e+.02,.0],[(a+e)/2,-.03]],o=LF.area(q);p.clear(o);flat(o,'#bba991',1);p.clip(o,()=>{for(let y=t+.02;y>-.06;y-=.085){let x=a-.2+p.j(.08);while(x<e+.2){const l=p.u(.22,.46),W=.034,sl=[[x,y],[x+l*.2,y+W],[x+l*.6,y+W*.9],[x+l,y],[x+l*.8,y-W],[x+l*.3,y-W*.9]];flat(LF.area(sl),mix('#dfd3be','#b3a089',p.r()*.35+(y<t*.3?.25:0)),1);p.pen(sl,.85,INK,.5,{closed:true});x+=l+.014}}});p.pen(q,1.6,INK,.92,{closed:true,lift:0});
 const w=[[a+.03,t*.5],[a+.02,t*.84],[a+.2,t-.075],[(a+e)/2,t-.09],[e-.2,t-.075],[e-.02,t*.84],[e-.02,t*.5],[e-.03,t*.18],[e-.22,.08],[(a+e)/2,.095],[a+.2,.08],[a+.03,t*.18]],W=LF.area(w);p.clear(W);flat(W,'#ecd4a8',1);p.clip(W,()=>{p.mist(a+.3,t*.7,.6,.4,'#fff4da',.5);p.mist(e-.3,t*.25,.7,.4,'#c89a62',.3);for(let y=.05;y<t;y+=.052)p.pen([[a-.1,y+p.j(.01)],[a+(e-a)*.33,y+p.j(.022)],[a+(e-a)*.66,y+p.j(.022)],[e+.1,y+p.j(.01)]],.8,'#a87c4c',.62,{lift:.2})});p.pen(w,1.4,INK,.9,{closed:true,lift:0})}
const scene=p.canvas.toDataURL();
// snow and ice, on a layer of their own
const G2=p.g;G2.save();G2.setTransform(1,0,0,1,0,0);G2.clearRect(0,0,9999,9999);G2.restore();
const drift=(xs,topf,lowf)=>{const all=[...xs.map(x=>[x,topf(x)]),...[...xs].reverse().map(x=>[x,lowf(x)])],o=LF.poly(all);p.g.fillStyle='#fcfdfe';p.g.fill(o);p.clip(o,()=>{const s=LF.poly([...xs.map(x=>[x,lowf(x)+(topf(x)-lowf(x))*.34+.006*sin(x*9)]),...[...xs].reverse().map(x=>[x,lowf(x)-.05])]);flat(s,'#c3d5e9',.75);for(let k=0;k<xs.length*.35;k++){const x=xs[0]+(xs[xs.length-1]-xs[0])*p.r(),y=lowf(x)+(topf(x)-lowf(x))*p.u(.45,.75);p.pen([[x-.05,y],[x,y+.006],[x+.06,y-.003]],.6,'#8aa0ba',.6)}});p.pen(xs.map(x=>[x,topf(x)]),1.25,'#4f6078',.9,{lift:.1});p.pen(xs.map(x=>[x,lowf(x)]),.8,'#4f6078',.6,{lift:.1})};
const span=(a,b,n)=>Array.from({length:n+1},(_,k)=>a+(b-a)*k/n),hill=(x,a,b,r)=>Math.min(1,max(0,min(x-a,b-x)/r))**.5;
for(const [a,b] of [[X0-.15,TR[1][0]-.62],[TR[1][0]+.66,LG[1][0]-.12],[LG[1][1]+.13,TR[0][0]-.6],[LG[0][1]+.14,3.08]])drift(span(a,b,max(8,Math.round((b-a)*14))),x=>g(x)+.01+(.075+.018*sin(x*6))*hill(x,a,b,.25),x=>g(x)-.01-.02*abs(sin(x*7))*hill(x,a,b,.2));
for(const [a,e,t] of LG)drift(span(a-.1,e+.1,24),x=>t-.03+(.12+.012*sin(x*8))*hill(x,a-.12,e+.12,.35),x=>t-.045+.02*hill(x,a-.12,e+.12,.2)-.016*abs(sin(x*9)));
for(const [i,br] of BR.entries()){const a=br[0][0],b=br[br.length-1][0],s=b>a?1:-1,xs=span(a+s*.12,b,22).sort((u,v)=>u-v);const th=x=>.065-.05*abs((x-a)/(b-a));drift(xs,x=>at(i,x)+th(x)*.6+.05*hill(x,min(a,b),max(a,b),.4),x=>at(i,x)+th(x)*.45)}
{const xs=span(3.02,X1+.1,20);drift(xs,x=>.035+.006*sin(x*5),x=>-.05-.012*sin(x*3));const o=LF.poly([...xs.map(x=>[x,.035]),...[...xs].reverse().map(x=>[x,-.05])]);flat(o,'#bfdbe8',.5);for(const x of [3.3,3.9,4.4,4.95])p.pen([[x,.03],[x+.05,-.005],[x+.03,-.045]],.8,'#4d7288',.8);const a=3.5,b=4.5;drift(span(a,b,14),x=>.03+.06*hill(x,a,b,.4),x=>.028)}
return{scene,snow:p.canvas.toDataURL()}}
