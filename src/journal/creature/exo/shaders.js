// Shaders for Exo. One idea runs through all of them: there is no "grey". Every tone is pen lines, thicker or thinner.
//
// Units are millimetres on the real animal. Body frame: X out along the right wing, Y up (the animal's back), Z toward the head.

// Small noise kit, plus the pen: `rule()` turns a coordinate into parallel strokes at a steady spacing ON SCREEN.
// When you zoom in, a new stroke grows between each pair, the way an engraver would add finer lines up close.
export const KIT = `
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.3*vn(p*2.1+7.)+.2*vn(p*4.3+3.); }
// v: coordinate across the strokes. along: coordinate along them. tone 0..1. Returns ink coverage.
float rule(float v,float along,float g,float tone,float px,float seed){
  float want=g*px, lv=log2(max(want,1e-7)), oct=ceil(lv), fr=oct-lv;   // fr: 0 = just this many lines, 1 = twice as many
  float P=exp2(oct)*.5, x=v/P, n=floor(x+.5), odd=mod(n,2.);
  float grow=mix(1.,smoothstep(.12,.95,fr),odd);
  float r=h1(n+seed*17.);
  float press=.82+.36*vn(vec2(along*.35+r*50.,n*.7+seed));             // the hand presses harder and softer
  float eff=mix(2.,1.,smoothstep(.12,.95,fr));                          // paper each stroke has to cover
  float hw=.5*tone*press*grow*eff*P/g;                                  // half width, px
  float d=abs(x-n)*P/g;
  return clamp(hw-d+.5,0.,1.)*smoothstep(.0,.5,hw);
}
`;

// Overlapping scales on a unit grid (x: columns, y: rows, tips toward +y). Rows nearer the head lie on top, like roof tiles.
// Returns true with: id of the scale, f = position in it (x -.5 to .5, y = distance back from the tip, in rows), e = distance to its edge
// in columns, sh = shadow cast by the scale above. asp = row length / column width; point = 0 round tip, 1 drawn out like a hair.
const SCALES = `
bool shingle(vec2 q,float asp,float point,out vec2 id,out vec2 f,out float e,out float sh){
  float r0=floor(q.y); sh=0.;
  for(int i=2;i>=0;i--){
    float r=r0-float(i),x=q.x+h1(r)*7.+(vn(vec2(q.x*.2,r))-.5)*.3,c=floor(x); id=vec2(c,r); float a=h2(id+.5),b=h2(id+9.7);
    f=vec2(x-c-.5+(b-.5)*.12,r+2.05+.45*a-q.y);
    float tip=mix(.9*f.x*f.x+5.*f.x*f.x*f.x*f.x,2.6*abs(f.x)*(1.+abs(f.x)),point);
    e=min((f.y-tip)*asp*.8,(.485-abs(f.x)-.03*a)); if(e>0.) return true;
    sh=max(sh,smoothstep(-.35,0.,e));
  }
  return false;
}
// The look of one scale: domed, ridged along its length, dark where it slides under its neighbour, inked at the edge.
vec3 scaleInk(vec3 c,vec2 f,vec2 id,float e,float sh,float colpx,float sheen,vec3 ink){
  float a=h2(id+.5), rd=smoothstep(26.,80.,colpx), rb=smoothstep(12.,30.,colpx)*(1.-rd);
  float rid=abs(fract((f.x+.012*sin(f.y*5.+a*9.))*mix(7.,20.,step(.5,rd))+.5)-.5)*2.;
  c*=1.-(rb*.25+rd*.36)*smoothstep(.45,.95,rid);
  c*=mix(1.,.62,smoothstep(.7,1.9,f.y))*mix(.74,1.1,clamp(1.-3.4*f.x*f.x,0.,1.)); c+=(.05+.24*sheen)*smoothstep(.6,.08,f.y)*vec3(1.,.93,.86)*(.4+.6*a);
  float ow=.9/colpx, ln=1.-smoothstep(ow*.4,ow*(1.2+a),e);
  return mix(c,ink,ln*(.5+.5*vn(vec2(f.x*4.+a*20.,f.y*5.))))*(1.-.45*sh);
}
`;

const WING = `
uniform vec4 uWing[2];   // flap angle, bend along the span, trail of the hind edge, sweep
uniform vec4 uHinge[2];  // hinge x,z and the direction of the leading edge
uniform vec3 uSeg;   // where the abdomen starts (mm behind the middle), length of a segment, where the neck is
uniform float uBend, uSway, uBody, uSeat, uFan, uRide, uFore, uJoin;   // uBody: size of the body beside the monarch's; uSeat: height of the wing roots above its middle, mm
vec3 wing(vec3 p,int k){
  vec4 w=uWing[k],h=uHinge[k]; vec2 q=p.xz-h.xy; if(k==1&&uFan>0.){ float a0=atan(h.w,h.z),l=length(q),a=atan(q.y,q.x)-a0; a=a>2.?a-6.2832:a; a=a0+a*(1.-uFan); q=l*vec2(cos(a),sin(a)); } float c=cos(w.w),s=sin(w.w); q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  if(k==1&&uJoin>.5){ q+=h.xy-uHinge[0].xy; h=uHinge[0]; }      // a moth's hindwing is hooked to its forewing: both lie on one bent sheet, the forewing always the upper
  float back=(q.x*h.w-q.y*h.z)/30., out_=max(q.x,0.)/50.;
  float under=k==1&&uJoin<.5?1.:0.,a=w.x+w.y*out_*out_+(w.z*back+under*.8*min(w.z,0.))*smoothstep(0.,.35,out_);      // a butterfly's hindwing lies under its forewing, and is pressed down with it
  float cam=1.7*sin(min(out_*1.5,1.)*3.1416)*(1.-.5*back)+.16*sin(q.y*.9)*smoothstep(.1,.4,out_);
  cam-=under*uBody*(.35+.2*smoothstep(.02,.16,out_)-1.5*smoothstep(4.,9.,-q.y/uBody)*(1.-smoothstep(.05,.13,out_)));      // and over the abdomen
  if(q.x<0.) a*=1.-.95*smoothstep(.6,.9,uFan)*smoothstep(0.,-1.5,q.x);      // wrapped round like a tube: flat along the back, steep down the sides
  if(uFan>0.&&a<0.) q.x+=.95*smoothstep(0.,.4,uFan)*max(-h.x/cos(a)-q.x,0.);      // a roof ends at its ridge: what would cross over the back is gathered there
  return vec3(h.x+q.x*cos(a)-cam*sin(a),uSeat+p.y+uRide*smoothstep(0.,11.*uBody,-q.y)+q.x*sin(a)+cam*cos(a),h.y+q.y+uFore);
}
vec3 body(vec3 p){           // the abdomen hinges behind the thorax and curves
  float t=max(-3.6-p.z,0.); float a=uBend*min(t/9.,1.6),b=uSway*min(t/9.,1.6);
  vec3 q=p-vec3(0,0,-3.6); if(t<=0.) return p;
  return vec3(q.x+q.z*sin(b),q.y*cos(a)+q.z*sin(a),q.z*cos(a)*cos(b)-q.y*sin(a))+vec3(0,0,-3.6);
}
`;
export const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
export const CAMERA = `
uniform mat4 uVP; uniform mat4 uM; uniform float uSide;
vec4 world(vec3 p){ return uM*vec4(p.x*uSide,p.y,p.z,1.); }
`;
// Things lying on the page: used by the cast shadow.
export const PAGE = `
uniform float uPage, uShadow;  // depth of the page below the animal; 1 = draw flattened onto it
vec4 drop(vec4 w){ float up=w.z-uPage; return vec4(w.x+up*.20,w.y-up*.30,uPage,1.); }
`;

export const CAST = `
vec3 shadow(float a){   // a faint wash, and slanting strokes that thin out toward its edge
  vec2 p=gl_FragCoord.xy/uPx; float v=p.x*.62+p.y*.78, al=p.x*.78-p.y*.62; v+=(vn(vec2(al*.02,v*.05))-.5)*5.;
  float n=floor(v/4.6), d=abs(fract(v/4.6)-.5)*4.6, w=a*(.75+.8*vn(vec2(al*.03,n*3.1)))*1.05;
  float l=clamp((w-d)*uPx+.5,0.,1.)*smoothstep(.02,.35,a);
  return mix(vec3(1.),vec3(.925,.895,.84),a)*mix(vec3(1.),vec3(.86,.82,.74),l*.75);
}
`;
export const wingVS = HEAD+CAMERA+WING+PAGE+`
layout(location=0) in vec2 aP; layout(location=1) in vec2 aF; layout(location=2) in vec2 aUV;
uniform int uK; uniform float uLift;
out vec2 vF,vUV; out vec3 vN,vW,vT;
void main(){
  vec3 p=vec3(aP.x,uLift,aP.y),a=wing(p,uK),b=wing(p+vec3(.6,0,0),uK),c=wing(p+vec3(0,0,.6),uK);
  mat3 R=mat3(uM); vec3 s=vec3(uSide,1,1);
  vN=R*(normalize(cross(c-a,b-a))*s); vT=R*(normalize(b-a)*s);
  vec4 w=world(a); if(uShadow>.5) w=drop(w); vW=w.xyz; vF=aF; vUV=aUV; gl_Position=uVP*w;
}`;

export const wingFS = HEAD+KIT+`
in vec2 vF,vUV; in vec3 vN,vW,vT; out vec4 o;
uniform sampler2D uPat,uTint; uniform int uK; uniform vec3 uEye,uSun; uniform float uPx,uInk,uDraw,uGlow,uTime,uWild,uToned,uHue,uRoot;   // uRoot: how dark the wing's root is hatched
      // uHue 1: lift the photo's colours without letting blue fade to grey. uWild 1: colours come straight from the traced photo; 0: the monarch's own hand-mixed inks
uniform vec3 cPaper,cInk,cLead; uniform float uThin; uniform vec4 uShine; uniform float uSmoke;      // uShine: colour made by the shape of the scales, flashing where the light bounces to you; uSmoke: how much dark ground flashes too. wings with bare, see-through membrane: 1 draws their solid parts, 2 the clear ones
uniform vec2 uTile; uniform float uPits; // uTile: how far apart the wing scales' rows are, and how wide a scale is, mm
#define ROW uTile.x
#define WID uTile.y
 
// Photo colours, lifted a little for paper: warm ones and blue ones each keep their own hue. White (w) keeps the photo's own faint folds and veins, and is never blank.
vec3 lift(vec3 t,float k){ if(uToned>.5){ float m=max(max(t.r,max(t.g,t.b)),.01); k*=mix(1.22,1.,smoothstep(.12,.5,m)); float n=min(t.r,min(t.g,t.b)),w=smoothstep(.91,.98,n); t=mix(pow(t,vec3(.80,.82,.86)*k),t*pow(m,.82*k-1.),uHue)*1.10; return min(t,1.)*(1.-w*(.03+1.9*(1.-n))); } return mix(pow(t,vec3(.74,.78,1.02)*k),pow(t,vec3(1.15,.86,.60)*k),smoothstep(0.,.07,t.b-t.r)); }
vec2 tile(vec2 uv,float under){ return vec2((uv.x+under)*.5,(uv.y+float(uK))*.5); }
// Between far and near the photo would blur: so its colour is laid in flecks, each one flat, the size of 2, 4, 8... scales, whichever is about 3 px wide.
vec3 fleck(float k,mat2 J,float under){ vec2 q=vF/(WID*exp2(k)*vec2(1.,1.7)); q+=(vec2(vn(q*.6),vn(q*.6+9.))-.5)*.9; float r=floor(q.y); q.x+=.5*mod(r,2.)+h1(r)*.4; vec2 i=floor(q),f=q-i-.5; float a=h2(i+k); vec2 at=-(f+(vec2(a,h2(i+4.))-.5)*.3)*WID*exp2(k)*vec2(1.,1.7);
  return texture(uTint,tile(clamp(vUV+J*at,.002,.998),under)).rgb*(.96+.08*a)*(1.-.07*smoothstep(.2,.5,length(f*vec2(1.,.8)))); }
vec3 pat(vec2 uv,float under){ return texture(uPat,tile(clamp(uv,.002,.998),under)).rgb; }
void main(){
  vec3 V=normalize(uEye-vW), N=normalize(vN); float under=dot(N,V)<0.?1.:0.; if(under>.5) N=-N;
  vec3 P=pat(vUV,under); if(P.b<.5) discard;
  vec2 dx=dFdx(vF),dy=dFdy(vF),ux=dFdx(vUV),uy=dFdy(vUV);
  float gx=length(vec2(dx.x,dy.x)), gy=length(vec2(dx.y,dy.y));
  // pattern: rough the edge a little, as real scale edges are
  float rg=(vn(vF*5.)-.5)*.10+(vn(vF*13.)-.5)*.07;
  float aa=clamp(max(fwidth(P.r),fwidth(P.g))*.9,.015,.3);
  float K=smoothstep(.5-aa,.5+aa,P.r+rg), W=smoothstep(.5-aa,.5+aa,P.g+rg*.6)*(1.-K);
  K=max(K,smoothstep(.60,.54,P.b)*(1.-W)*(1.-uWild)); float base=(1.-smoothstep(0.,9.,vF.y))*uRoot;   // the monarch's margin is always black
  // light
  float lit=dot(N,uSun), day=clamp(lit*.75+.35,0.,1.), back=clamp(-lit,0.,1.);
  vec3 H=normalize(uSun+V); vec3 T=normalize(vT); float th=dot(T,H); float sheen=pow(max(1.-th*th,0.),18.)*pow(max(dot(N,H),0.),3.);
  // the wash
  vec3 tint=texture(uTint,tile(clamp(vUV,.01,.99),under)).rgb; vec3 up_=pow(tint,vec3(.80,.92,1.25)); up_=mix(up_,up_*up_*vec3(1.12,1.0,.8)+vec3(.12,.03,0.),.42); tint=under>.5?mix(up_,pow(tint,vec3(.42,.52,.62)),float(uK)*.85+.12):up_;
  if(uWild>.5){ vec3 t=texture(uTint,tile(clamp(vUV,.002,.998),under)).rgb; float on=smoothstep(.35,.75,WID/max(gx,gy)/uPx)*.6; if(on>0.){ float k=max(0.,log2(2.2*uPx*max(gx,gy)/WID)),k0=floor(k); mat2 J=mat2(ux,uy)*inverse(mat2(dx,dy)); t=mix(t,mix(fleck(k0,J,under),fleck(k0+1.,J,under),smoothstep(.3,.7,k-k0)),on); } tint=lift(t,1.); } float pool=smoothstep(.5,.40,abs(P.r-.42)*2.2)*.0+smoothstep(.12,.46,P.r)*(1.-K);   // pigment gathers against the veins
  float gr=fbm(vF*.55+float(uK)*9.)-.5, fine=vn(vF*7.)-.5;
  float dens=clamp(.90+gr*.55+fine*.10+pool*.30+(1.-day)*.35,0.,1.5);
  vec3 wash=pow(max(tint,vec3(.02)),vec3(dens)); wash=mix(wash,mix(vec3(1.,.62,.16),wash*vec3(1.12,1.,.78),uWild),back*uGlow*.45*(1.-K));
  float flash=0.; if(uShine.a>0.&&under<.5){ float nh=max(dot(N,H),0.),cool=smoothstep(.02,.22,(tint.b-tint.r)/(max(tint.b,.02))),dim=1.-smoothstep(.16,.42,max(tint.r,max(tint.g,tint.b))); flash=uShine.a*max(cool,uSmoke*dim)*pow(smoothstep(.62,1.,nh),2.);
    wash=mix(wash,wash*vec3(.96,.86,1.),cool*uShine.a*smoothstep(.92,.6,nh)); wash=mix(wash,1.-(1.-wash)*(1.-uShine.rgb*.75),flash); }      // seen aslant, layered scales turn towards violet and dim
  // ink arrives from the body outward, along the veins. The last push takes it to the tips of a wing longer than 50 mm
  float front=uInk*1.55+.5*smoothstep(.8,1.,uInk)-.22-(vF.y/52.+(fbm(vF*.35)-.5)*.34);
  float ink=smoothstep(0.,.05,front), wet=smoothstep(-.02,.05,front)*(1.-smoothstep(.05,.22,front))*step(uInk,.999);
  // tone, then strokes
  float shade=1.-day;
  float kt=mix(mix(.60,.95,uWild),.93-.42*sheen-.10*day,ink);
  float close=smoothstep(.17,.03,max(gx,gy)*uPx); kt=mix(kt,1.02-.34*sheen,close*.8*ink);
  float ot=.05+.26*shade+.30*base+.16*pool+.05*(1.-ink);
  vec3 pl=vec3(0.); for(int i=0;i<4;i++) pl+=.25*texture(uTint,tile(clamp(vUV+.02*vec2(i%2*2-1,i/2*2-1),.01,.99),under)).rgb; ot*=1.-.35*uWild; ot+=uToned*(1.-ink)*.8*pow(clamp(1.-1.25*dot(tint,vec3(.42,.43,.15)),0.,1.),1.3); ot*=1.-.55*uToned*smoothstep(.35,.85,dot(tint,vec3(.33))); ot+=uWild*P.g*3.*ink+.085*uToned*ink*smoothstep(.80,.92,min(pl.r,min(pl.g,pl.b)))*smoothstep(.2,.6,vn(vF*vec2(1.3,.12)+7.)); float tone=mix(mix(ot,0.,W),kt*(1.-.14*uWild*ink)*(1.-.55*uWild*ink*max(smoothstep(.24,.55,max(tint.r,max(tint.g,tint.b))),smoothstep(.05,.16,tint.b-tint.r))),K);   // pale wings want a lighter hand
  float drawn=smoothstep(0.,.06,uDraw*1.5+.5*smoothstep(.8,1.,uDraw)-(vF.y/52.)*.8-h1(floor(vF.x*1.2)+3.)*.55);
  float wob=(vn(vF*vec2(.5,.16))-.5)*.9+(vn(vec2(vF.y*.9,vF.x*.2)+uTime)-.5)*.10;
  float space=uPx*mix(2.9,2.5,K)*(1.+.55*close);
  float L=rule(vF.x+wob,vF.y,gx,tone,space,float(uK)+under*3.);
  float cross_=smoothstep(.50,.95,shade+.35*base*(1.-K))*.42*(1.-.8*uWild*under)+K*mix(.42*uWild,.34*(1.-sheen),ink);
  float C=rule(vF.y+wob*.7+vF.x*.55,vF.x,length(vec2(dx.y+dx.x*.55,dy.y+dy.x*.55)),cross_*(1.-W),space*1.15,5.);
  L=max(L,C*.9*smoothstep(.2,.7,uRoot))*drawn;   // a pale wing would show it as rings round the root
  float solid=1.; if(uThin>.5) solid=max(texture(uTint,tile(clamp(vUV,.002,.998),under)).a,max(K,smoothstep(.62,.54,P.b))); L*=mix(.12,1.,smoothstep(.3,.7,solid));
  vec3 paper=cPaper*mix(.992,mix(.94,1.02,day),ink);
  vec3 col=mix(paper,mix(wash,vec3(.985,.955,.89)*mix(.9,1.02,day),W),ink*.96);
  col=mix(col,mix(mix(paper,vec3(.30,.25,.27),.80-.35*sheen),mix(min(wash,vec3(.62))*1.02,vec3(.13,.11,.125),.25)+.16*sheen,uWild),K*ink*mix(.92,.97,uWild));   // beneath the strokes: the monarch's grey wash, or the photo's own dark colour
  col*=1.-wet*.10;
  float tooth=vn(gl_FragCoord.xy/uPx*1.3);
  vec3 line=mix(cLead,cInk,ink); float la=mix(.52+.4*tooth+.14*K*uWild,.97,ink);
  col=mix(col,line,L*la);
  // up close the strokes give way to what the pattern is really made of: scales, laid like roof tiles
  float s=smoothstep(2.6,6.5,WID/max(gx,1e-7)/uPx);
  if(s>0.){
    mat2 M=mat2(dx,dy), U=mat2(ux,uy); mat2 toUV=U*inverse(M);
    vec3 sc=vec3(.20,.13,.10); float sh=0.; float pxmm=1./max(max(gx,gy),1e-7)/uPx;
    vec2 q=vF+vec2((vn(vF*1.1)-.5)*.10,(vn(vF*.8+9.)-.5)*.16);
    float r0=floor(q.y/ROW);
    for(int i=2;i>=0;i--){
      float r=r0-float(i),x=q.x/WID+h1(r)*7.+(vn(vec2(q.x*3.,r))-.5)*.35,c=floor(x),f=x-c-.5; vec2 id=vec2(c,r); float a=h2(id+.5),b=h2(id+9.7); f+=(b-.5)*.22*((r+1.6)-q.y/ROW)*.5;
      float tip=(r+2.05+.42*a)*ROW, y=tip-q.y, ff=f+(b-.5)*.10;
      float round_=ROW*(.95*ff*ff+1.6*ff*ff*ff*ff*4.), teeth=ROW*.13*abs(fract(ff*(3.+floor(b*2.99))+.5)-.5)*2.*smoothstep(.5,.3,abs(ff));
      float e=y-round_-teeth, side=(.485-abs(f)-.02*a)*WID, d=min(e,side);
      if(d>0.){
        vec2 at=vec2((c+.5-h1(r)*7.)*WID,tip-ROW*.8)-vF+(vF-q)*0.; at=clamp(at,-.3,.3); vec3 Q=pat(vUV+toUV*at,under);
        float k=max(step(.5,max(Q.r,step(Q.b,.57)*(1.-uWild))+(b-.5)*.10),uWild*step(h2(id+4.4)+.001,Q.g*3.2)),w=step(.5,Q.g+(a-.5)*.1)*(1.-k);
        vec3 tc=texture(uTint,tile(clamp(vUV+toUV*at,.01,.99),under)).rgb; tc=under>.5&&uK==1?pow(tc,vec3(.42,.52,.62)):mix(pow(tc,vec3(.62,.86,1.25)),pow(tc,vec3(1.6,1.84,1.6))*vec3(1.12,1.,.8)+vec3(.13,.02,0.),.42);
        if(uWild>.5) tc=lift(texture(uTint,tile(clamp(vUV+toUV*(at+(vec2(a,b)-.5)*.09),.002,.998),under)).rgb,mix(1.1,.72,uToned));   // neighbours swap colours a little, so spots end in a scatter of scales
        vec3 kc=mix(vec3(.13,.105,.115),vec3(.30,.29,.36),sheen*.55+.20*a);
        vec3 bc=mix(mix(tc*mix(mix(vec3(.80,.72,.62),vec3(.80,.79,.79),max(uHue,smoothstep(.30,.10,tc.r-tc.g))),vec3(1.10,1.13,1.2),a*a*.8+.2*b),vec3(.95,.93,.87)*(.93+.09*a),w),kc,k);
        bc=1.-(1.-bc)*(1.-uShine.rgb*flash*(.45+.6*b));
        bc=mix(mix(cPaper,cLead,.10+.55*k+.1*a),bc,ink);
        float rd=smoothstep(3.,9.,WID/26.*pxmm), rb=smoothstep(1.6,4.,WID/9.*pxmm)*(1.-rd);
        float rid=abs(fract((f+.012*sin(y*90.+a*9.))*mix(9.,26.,step(.5,rd))+.5)-.5)*2.;
        bc*=1.-(rb*.22+rd*.34)*smoothstep(.45,.95,rid);
        if(rd>0.) bc*=1.-.20*rd*smoothstep(.7,.95,abs(fract(q.y/.0052)-.5)*2.)*(1.-smoothstep(.45,.95,rid));
        bc*=mix(1.,.80,smoothstep(ROW*.9,ROW*1.9,y));                 // darker where it slides under its neighbour
        float dome=1.-3.2*ff*ff; bc*=mix(.80,1.09,clamp(dome,0.,1.)); bc+=(.10+.16*sheen)*(1.-k*.4)*smoothstep(ROW*.55,0.,e)*smoothstep(0.,ROW*.12,e)*vec3(1.,.9,.7); bc*=.93+.14*vn(q*140.+a*30.);
        float ow=.9/pxmm; float ln=1.-smoothstep(ow*.4,ow*(1.1+.9*a),d);
        float hand=.45+.55*vn(vec2(f*4.+a*20.,y*60.)); sc=mix(bc,mix(cLead,mix(cInk,bc*.25,.35),ink),ln*hand); sc*=1.-.40*sh; break;
      } else sh=max(sh,smoothstep(-ROW*.38,0.,d)*step(-ROW*.5,e));
    }
    col=mix(col,sc*mix(.88,1.05,day),s*smoothstep(.25,.6,solid));
  }
  if(uThin>.5){
    float a=mix(1.,solid,ink); if((a>.93)==(uThin>1.5)) discard;
    float fold=vn(vec2(vF.x*1.6,vF.y*.35)), glint=pow(max(dot(N,H),0.),24.)*(.35+.9*fold);       // the membrane itself: a faint cool film that catches the light in long streaks along the veins
    vec2 pit=fract(vF/(vec2(1.4,1.)*uPits)+vec2(.5*mod(floor(vF.y/uPits),2.),0.))-.5; float dots=smoothstep(.16,.10,length(pit*vec2(1.2,1.)))*smoothstep(3.,9.,uPits/max(max(gx,gy),1e-7)/uPx);      // up close, the empty sockets its scales fell from
    float film=clamp(.10+.10*shade+.55*glint+.35*sheen,0.,.8); vec3 fc=mix(vec3(.66,.72,.80),vec3(.95,.97,1.),clamp(glint*1.6+sheen,0.,1.)); fc=mix(fc,vec3(.42,.36,.33),dots*.7); film=max(film,dots*.55);
    o=vec4(mix(fc,col,smoothstep(0.,.35,a)),max(a,film*ink)); return;
  }
  o=vec4(col,1.);
}`;

export const shadeFS = HEAD+KIT+`uniform float uPx;`+CAST+`
in vec2 vF,vUV; in vec3 vN,vW,vT; out vec4 o; uniform sampler2D uPat,uTint; uniform int uK; uniform float uSoft,uDark,uThin; uniform vec3 cPaper;
void main(){
  float d=texture(uPat,vec2(clamp(vUV.x,.002,.998)*.5,(clamp(vUV.y,.002,.998)+float(uK))*.5)).b;
  float a=smoothstep(.5-uSoft*.55,.5+uSoft*.45,d)*uDark; if(uThin>.5) a*=mix(.22,1.,texture(uTint,vec2(clamp(vUV.x,.002,.998)*.5,(clamp(vUV.y,.002,.998)+float(uK))*.5)).a);
  o=vec4(shadow(a),1.);
}`;

// Pen strokes that are real geometry: outlines, veins, hairs, legs, antennae.
export const penVS = HEAD+CAMERA+WING+`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aS; // side*, width mm, along 0..1, seed
layout(location=3) in vec2 aK; // part, shade
uniform vec2 uRes; uniform float uPx,uZoom,uMinW,uTime,uLay,uLine,uCap;
out vec4 vS,vR; out float vHalf,vShade,vLen; out vec3 vW; flat out float vMm; flat out vec4 vOwn;   // vOwn: a stroke's own colour, when aK.y is below 0
vec3 bendy(vec3 p){ int k=int(aK.x+.5); return k==1?wing(p,0):k==2?wing(p,1):k==0?body(p*uBody):p*uBody; }
void main(){
  vec3 p=aP; p.y+=k_lift(int(aK.x+.5));
  vec3 a=bendy(p),b=bendy(p+aT*.25); vec4 A=world(a),B=world(b); vW=A.xyz;
  vec4 ca=uVP*A,cb=uVP*B; vec2 sa=ca.xy/ca.w*uRes*.5,sb=cb.xy/cb.w*uRes*.5; vec2 t=sb-sa; float l=length(t); t=l>1e-5?t/l:vec2(1,0);
  float mm=uVP[1][1]*uRes.y*.5/ca.w;                      // px per mm here
  float w=aS.y*mm, thin=uMinW*uPx*aS.y*7.;
  w*=aK.x<.5||aK.x>2.5?uBody:uLine;
  // Hairs and outlines stop thickening as you zoom in, down to the true width of a hair scale. Limbs (shade >= 2) are real tubes and keep growing.
  if(uCap>0.) w*=.72-.38*dot(vec2(-t.y,t.x),vec2(-.55,.83)); if(aK.y<1.5) w=min(w,max(aS.y*uPx*(uCap>0.?uCap:26.),w*.3)); w=max(w,min(thin,uPx*1.0));
  vec3 Ax=vec3(-t.y,t.x,0.),D=cross(normalize(B.xyz-A.xyz),normalize(uM[0].xyz)); vR=vec4(t,dot(D,Ax),D.z); vMm=mm;
  vHalf=w*.5; float pad=vHalf+1.; ca.xy+=vec2(-t.y,t.x)*aS.x*pad/(uRes*.5)*ca.w;
  ca.z-=uLay*ca.w*.00022; vS=vec4(aS.x*pad,aS.y,aS.z,aS.w); vShade=aK.y; vOwn=vec4(0.); if(aK.y<0.){ float q=-1.-aK.y; vOwn=vec4(floor(q/1024.),mod(floor(q/32.),32.),mod(q,32.),31.)/31.; vShade=1.; } vLen=aS.z; gl_Position=ca;
}`.replace('void main(){','uniform float uRise; float k_lift(int k){ return k==1?uRise:0.; }\nvoid main(){');
export const penFS = HEAD+KIT+SCALES+`
in vec4 vS,vR; in float vHalf,vShade,vLen; in vec3 vW; flat in float vMm; flat in vec4 vOwn; out vec4 o; uniform float uInk,uDraw,uPx,uAlpha,uSkin,uBody; uniform vec3 cInk,cLead,cPaper,uSun,uPale,uTone[7],uTip,uPlume; uniform float uToned,uRings; uniform vec4 uAnt;   // uAnt: joints in the antenna; 1 grooved beneath, 2 with the milkweed butterflies' paired hollows too; 1 scaled above; where the tip's own colour begins, of 42
 uniform vec4 uBand; uniform vec2 uLook;   // uRings: pale rings on the antenna shaft, when counted on the specimen (the feet are ringed too). tones: eye, antenna, its rings, its club, palp above, palp below, leg. uLook.x: how much of them a limb shows from afar
// Limbs up close. x: across, -1..1. s: mm along. ang: angle around the limb, 0 = its upper side. All sizes in mm.
vec3 limb(int kind,float x,float s,float len,float ang,float r,vec3 N,float mm,out float bite){
  float lit=dot(N,uSun),day=clamp(lit*.8+.3,0.,1.),sp=pow(max(dot(N,normalize(uSun+vec3(0,0,1))),0.),14.),u=ang*r; bite=0.;
  vec3 ink=cInk*.8,c; vec2 id,f; float e,sh;
  if(kind==2||kind==8){                                   // antenna: scape, pedicel and 40 bare segments, the last ten swelling into the club
    float at=s/len,q=at*42.,k=uRings<.5?at*uAnt.x:at<.8?at/.8*uRings:uRings+(at-.8)*60.,n=floor(k),g=k-n,sl=uRings<.5?len/uAnt.x:at<.8?len*.8/uRings:len/60.,club=uRings<.5?smoothstep(30.,34.,q):smoothstep(32.6,34.2,q);
    bite=.11*pow(abs(2.*g-1.),7.); float joint=min(g,1.-g)*sl;
    c=mix(vec3(.115,.095,.10),vec3(.27,.225,.215),day)+.34*sp*vec3(.9,.95,1.);
    if(uToned>.5){ vec3 b=mix(mix(uTone[1],uTone[2],smoothstep(.42,.30,g)*(1.-club)),uTone[3],club); b=mix(b,uTip,smoothstep(uAnt.w-.3,uAnt.w+.3,q)); c=b*(.50+.62*day)+.12*sp; }
    float under=abs(abs(ang)-2.67)/.47, groove=smoothstep(1.1,.8,under)*step(.02,g)*step(.5,uAnt.y);      // three ridges frame two pale grooves beneath
    c=mix(c,vec3(.50,.40,.33)*(.6+.5*day),groove*.8);
    vec2 so=vec2((abs(ang)-2.67)*r,(g-.55)*sl)/vec2(.30*r,mix(.30*sl,.26*r,club)); float sd=uAnt.y>1.5?length(so):9.;
    c=mix(c,vec3(.72,.62,.50)*(.55+.5*day),smoothstep(1.,.85,sd)); c=mix(c,ink,smoothstep(.16,.04,abs(sd-1.))*.8);
    float top=uAnt.z*smoothstep(1.75,1.45,abs(ang)); if(top>0.&&mm*.03>1.6*uPx){ vec3 b=c*.5; if(shingle(vec2(u/.032,s/.055),1.7,.35,id,f,e,sh)) b=scaleInk(c*(.72+.55*h2(id)),f,id,e,sh,mm*.032/uPx,sp,ink); c=mix(c,b,top*smoothstep(1.6,4.,mm*.03/uPx)); }
    float hs=.013; if(mm*hs>1.6*uPx&&top<.5){            // the nap: thousands of tiny leaf-like hairs, all leaning toward the tip
      float v=smoothstep(1.6,4.,mm*hs/uPx); vec3 b=c; if(shingle(vec2(u/hs,s/.026),2.,.75,id,f,e,sh)) b=scaleInk(c*(.75+.6*h2(id)),f,id,e,sh,mm*hs/uPx,sp,ink); else b=c*.35;
      vec2 pc=vec2(u,s)/.042,pi_=floor(pc); pc=(fract(pc)-.5-(vec2(h2(pi_),h2(pi_+3.))-.5)*.5)*.042; float pd=length(pc),pr=.0046;   // scent pits
      if(h2(pi_+7.)<mix(.35,.8,club)){ b=mix(b,vec3(.10,.08,.09),smoothstep(pr+.7/mm,pr,pd)); b=mix(b,vec3(.75,.66,.55),smoothstep(.0016,.0006,abs(pd-pr-.0012))*.8); b=mix(b,vec3(.8,.7,.6),smoothstep(.0014,.0008,pd)); }
      c=mix(c,b,v*(1.-.5*smoothstep(1.,.8,sd)));
    }
    c*=mix(.55,1.,smoothstep(0.,.05,joint)); c=mix(c,ink,smoothstep(1.3*uPx,.3*uPx,joint*mm)*.9);
  } else if(kind==3){                            // proboscis: two half-tubes zipped together, each ringed like a hose
    float half_=step(0.,ang), tipz=smoothstep(.86,.95,s/len), rg=.034, k=s/rg+half_*.5+.10*sin(ang*3.)+.35*vn(vec2(s*3.,half_*9.)), g=fract(k);
    float bulge=1.-pow(abs(2.*g-1.),3.); bite=.045*(1.-bulge);
    c=mix(vec3(.125,.085,.075),vec3(.37,.245,.165),day*(.45+.55*bulge))+.38*sp*bulge*vec3(1.,.9,.78);
    c*=.86+.28*vn(vec2(ang*9.,k*3.));
    c=mix(c,ink,smoothstep(.17,.02,min(g,1.-g))*.85*smoothstep(2.,5.,mm*rg/uPx));
    float zip=abs(ang)*r, z2=abs(ang)*r+(vn(vec2(s*90.,1.))-.5)*.003;                    // the seam, and the fine teeth that lock it
    float teeth=smoothstep(.30,.10,abs(fract(s/.0105+half_*.5)-.5))*smoothstep(.022,.014,zip)*smoothstep(1.5,4.,mm*.0105/uPx);
    c=mix(c,vec3(.80,.64,.44)*(.5+.6*day),smoothstep(.024,.018,zip)*.55); c=mix(c,ink,teeth*.85); c=mix(c,ink*.7,smoothstep(.0035+.5/mm,.002,z2));
    vec2 pc=vec2(u,s)/vec2(.075,.06),pi_=floor(pc); pc=(fract(pc)-.5-(vec2(h2(pi_),h2(pi_+3.))-.5)*.5)*vec2(.075,.06); float pd=length(pc); // taste bumps, crowded at the tip
    if(h2(pi_+5.)<mix(.10,.85,tipz)&&zip>.03){ c=mix(c,ink,smoothstep(.0085,.0070,pd)*.8); c=mix(c,vec3(.86,.70,.50),smoothstep(.0062,.0045,pd)); }
  } else {                                       // legs: scaled like the body; the foot is five short segments
    float w=.052,l=.085; float seg=1.,joint=9.; if(kind==5){ float k=s/len; float a=0.,b=0.; float J[6]=float[6](0.,.40,.58,.72,.84,1.); for(int i=0;i<5;i++) if(k>=J[i]){ a=J[i]; b=J[i+1]; } joint=min(k-a,b-k)*len; bite=.24*smoothstep(.07,0.,joint); w=.034; l=.055; }
    float n=max(5.,floor(6.2832*r/w)); float cp=mm*6.2832*r/n/uPx;
    c=mix(vec3(.15,.125,.14),vec3(.36,.33,.37),day)+.25*sp;
    if(kind==7) c=mix(c,vec3(.93,.84,.58)*(.62+.42*day),.8);
    if(uToned>.5) c=(kind==10?mix(uPlume,uTone[6],step(4.5,uBand.w)*smoothstep(.70,.76,s/len)):kind==4&&uBand.w>4.5?mix(uTone[6],uBand.rgb,smoothstep(.10,.07,abs(s/len-.42))):kind==9?uTone[2]:kind==7?mix(uTone[4],uTone[5],smoothstep(1.,2.2,abs(ang))):kind==5&&uRings>.5?mix(uTone[1],uTone[2],smoothstep(.09,.05,joint)):kind<6&&uBand.w>0.?mix(uTone[6],uBand.rgb,smoothstep(.0,.08,abs(fract(s/len*uBand.w+.1)-.5)-.24)):uTone[6])*(.52+.60*day)+.10*sp;
    vec3 b=c*.5; if(shingle(vec2(ang/6.2832*n,s/l),l/w,.15,id,f,e,sh)){ float pale=step(kind==6?.62+.35*abs(ang)/3.14:kind==7?.18:.93,h2(id+4.)); b=scaleInk(mix(c*(.7+.6*h2(id+2.)),(kind==7?vec3(.93,.86,.64):vec3(.88,.85,.78))*(.6+.5*day),pale*(1.-uToned)),f,id,e,sh,cp,sp,ink); }
    c=mix(c,b,smoothstep(2.5,6.,cp)); c=mix(c,ink,smoothstep(.05,.0,joint)*.7);
  }
  // engraver's rings around the shaded side
  float L=rule(s+.25*r*sqrt(max(1.-x*x,0.)),ang,1./mm,clamp(.95-lit*1.5,0.,.9),uPx*2.6,4.); c=mix(c,ink,L*.8);
  return mix(c,ink,smoothstep(.90,1.,abs(x))*.7);
}
void main(){
  float r=h1(vS.w), rough=(vn(vec2(vLen*60.+r*90.,vS.x*.6))-.5)*.5*min(vHalf,1.5);
  float ink=smoothstep(r*.5,r*.5+.3,uInk), tooth=vn(gl_FragCoord.xy/uPx*1.3), half_=vHalf, big=0.;
  vec3 c=mix(cLead,cInk,ink), deep=c;
  if(vShade>1.5){                                // a limb: a pen line from afar, a round, jointed thing up close
    big=smoothstep(1.8,4.5,vHalf/uPx); int kn=int(vShade);
    if(uLook.x>0.&&kn==3) c=mix(c,vec3(.40,.25,.17),ink*.9); else if(uLook.x>0.){ float nj=uRings<.5?uAnt.x:uRings*1.25; vec3 t=kn==10?uPlume:kn==2||kn==8?mix(mix(uTone[1],uTone[2],mix(.35,smoothstep(.42,.30,fract(vLen*nj)),smoothstep(2.5,4.5,fract(vShade)*100.*uBody*vMm/nj/uPx))),mix(uTone[3],uTip,smoothstep(uAnt.w/42.-.01,uAnt.w/42.+.02,vLen)),smoothstep(.71,.81,vLen)):kn==7?uTone[4]:uTone[6]; if(uBand.w>4.5){ if(kn==4) t=mix(t,uBand.rgb,smoothstep(.12,.07,abs(vLen-.42))); else if(kn==5) t=mix(t,uBand.rgb,smoothstep(-.08,.08,abs(fract(vLen*uBand.w+.1)-.5)-.24)); else if(kn==10) t=mix(t,uTone[6],step(.73,vLen)); } c=mix(c,t*.86,uLook.x*ink); }
    if(big>0.){
      int kind=int(vShade); float len=(vShade-float(kind))*100., x=clamp(vS.x/vHalf,-1.,1.), rr=vHalf/vMm, bite;
      vec3 N=normalize(vec3(-vR.y,vR.x,0.)*x+vec3(0,0,sqrt(max(1.-x*x,0.)))); float ang=asin(x)-atan(vR.z,vR.w); ang=atan(sin(ang),cos(ang));
      len*=uBody; deep=limb(kind,x,vLen*len,len,ang,rr,N,vMm,bite); half_*=1.-bite*big; float g=dot(deep,vec3(.33)); deep=mix(mix(cPaper,cLead,clamp(1.25-g*1.6,0.,1.)*.62),deep,ink);
    }
  } else {
    vec3 dye=mix(uPale,vOwn.rgb,vOwn.a);
    c=mix(c,mix(mix(cPaper,cLead,.45),mix(mix(cPaper,dye,.55),dye*(.72+.5*r),uToned),ink),vShade);
    float x=vS.x/max(vHalf,.5); big=smoothstep(2.,5.,vHalf/uPx)*uSkin;    // a hair is a scale too: rolled, ridged, catching light down one side
    deep=mix(vec3(.17,.14,.15),dye*mix(1.07,.80+.45*r,uToned),vShade)*(.75+.5*smoothstep(1.,-.3,abs(x+.25)*1.6))+.20*smoothstep(.35,.0,abs(x+.3)); deep*=1.-.4*smoothstep(.55,.95,abs(fract(x*3.5+.2)-.5)*2.)*smoothstep(4.,8.,vHalf/uPx); deep=mix(deep,cInk,smoothstep(.72,.95,abs(x))); deep=mix(c,deep,ink);
  }
  float a=clamp(half_+rough*(1.-big*.8)-abs(vS.x)+.5,0.,1.)*min(1.,vHalf*2.2);
  a*=step(vLen,clamp(uDraw*1.7-r*.7,0.,1.)+.0001);
  if(vS.w>50.){ float n=vn(vec2(vS.x/max(vHalf,.5)*4.+r*9.,vLen*1.6)); a*=smoothstep(-.02,.05,vLen-.34-.50*n); }      // a furry thigh: the body's fur lies over its root in strands
  a*=mix(mix(.42+.5*tooth,.96,ink),1.,big)*uAlpha; if(a<(vShade>1.5&&big>.5?.35:.01)) discard; o=vec4(mix(c,deep,big),a);
}`;

export const bodyVS = HEAD+CAMERA+WING+PAGE+`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; // around, along, radius (or -1 on an eye)
out vec3 vN,vW,vC,vO,vE;
void main(){ vec3 a=body(aP*uBody),b=body((aP+aN*.2)*uBody); vec4 w=world(a); vN=mat3(uM)*(normalize(b-a)*vec3(uSide,1,1)); if(uShadow>.5) w=drop(w);
  vW=w.xyz; vC=aC; vO=aP; vE=aN*(aC.z<-.5?1.:0.); gl_Position=uVP*w; }`;
export const bodyFS = HEAD+KIT+SCALES+`uniform float uPx;`+CAST+`
in vec3 vN,vW,vC,vO,vE; out vec4 o; uniform vec3 uEye,uSun,cPaper,cInk,cLead; uniform float uInk,uDraw,uShadow,uDark; uniform vec4 uSpot[24];
uniform float uWild; uniform sampler2D uSkinTex; uniform vec3 uTone[7],uSeg; uniform float uToned,uCrisp,uFur,uLock; uniform vec2 uLook;   // uLook.y: dark bands across the eye. uToned 1: body parts take their colours from the specimen. uCrisp 1: its white parts are left nearly bare of ink; above 1, its mid tones too
float white(vec3 p){          // the white dots on head and thorax, and the pale line down each side of the belly
  float W=0.; for(int i=0;i<24;i++){ vec3 d=p-uSpot[i].xyz; d.x=abs(p.x)-uSpot[i].x; float r=uSpot[i].w,q=length(d*vec3(1.,.8,.75))+(vn(p.xz*6.)-.5)*.16; W=max(W,1.-smoothstep(r-.05,r+.05,q)); }
  if(p.z<-4.6){ float seg=smoothstep(.86,1.,fract((p.z+4.6)/2.35)); W=max(W,smoothstep(.16,.04,abs(abs(atan(p.x,-p.y-.1))-.62))*.75*(1.-seg)*step(-21.,p.z)*step(p.y,.2)); }
  return W;
}
// Body colour at a point (a: angle from the top). rgb, and how pale it is. The monarch's is written out above; others are read off the photos.
vec4 coat(vec3 p,float a){
  if(uWild<.5) return vec4(.97,.95,.9,white(p));
  float x=sin(a)*.47+.5,y=(7.35-p.z)/30.85; vec3 c=mix(texture(uSkinTex,vec2(clamp(x,.03,.97)*.5+.5,y)).rgb,texture(uSkinTex,vec2(clamp(x,.03,.97)*.5,y)).rgb,smoothstep(-.35,.35,cos(a)));
  float l=max(c.r,max(c.g,c.b)); if(uToned>.5) return vec4(min(pow(c,vec3(.78,.83,.92))*1.05,1.),smoothstep(.17,.27,l+(vn(vec2(a*9.,p.z*3.))-.5)*.06));
  return vec4(min(pow(c/max(l,.05),vec3(1.,1.02,1.3))*.97,1.),smoothstep(.40,.56,l+(vn(vec2(a*9.,p.z*3.))-.5)*.12));
}
uniform float uLens,uPupils; uniform vec4 uGloss;   // uLens: width of one lens, as a share of the eye. uPupils: dark spots that follow whoever looks, on pale eyes. uGloss: a colour the dark, bluish parts of the body flash
vec3 iris(vec3 n){ return uLook.y<.5?uTone[0]:uTone[0]*mix(.50,1.,smoothstep(-.35,.35,cos(n.z*3.1416*uLook.y))); }      // plain, or with upright stripes
// Pale eyes show several dark spots, where the lenses look straight back at you: they move with the viewer, not with the animal.
float pupils(vec3 N,vec3 V){ vec3 a=normalize(cross(vec3(0,1,0),V)); vec2 q=vec2(dot(N,a),dot(N,cross(V,a)))/.60, S=vec2(1.,1.7320508), g=mod(q+S*.5,S)-S*.5, h=mod(q,S)-S*.5; g=dot(g,g)<dot(h,h)?g:h; return smoothstep(.26,.08,length(g))*smoothstep(1.5,.6,length(q))*(length(q)<.4?1.:.7); }
// The compound eye: thousands of six-sided lenses. p: position on the eye, flattened without changing areas.
vec3 eye(vec3 n,vec3 N,vec3 V,float sp,float ink,vec3 far){
  vec2 p=sqrt(2./max(1.+n.x*sign(vO.x),.02))*n.zy; vec2 dx=dFdx(p),dy=dFdy(p); float px=1./max(length(vec2(dx.x,dy.x)),1e-6);
  float D=uLens; float fp=D*px/uPx, on=smoothstep(2.6,6.,fp);
  if(uToned>.5&&on<1.){ float a=p.x*.866+p.y*.5,b=p.x*.866-p.y*.5,n=max(rule(a,b,length(vec2(dFdx(a),dFdy(a))),.42,uPx*3.,1.),rule(b,a,length(vec2(dFdx(b),dFdy(b))),.42,uPx*3.,5.)),l=dot(far,vec3(.33)); far=mix(far,l<.3?far+vec3(.17,.15,.14)*(.35+max(dot(N,uSun),0.)):far*.62,n*.8*ink*smoothstep(12.,34.,px/uPx)); }      // from a little way off: the net they make
  if(on<=0.) return far;
  vec2 g=p/D, S=vec2(1.,1.7320508); vec2 a=mod(g,S)-S*.5,b=mod(g-S*.5,S)-S*.5,q=dot(a,a)<dot(b,b)?a:b,id=floor((g-q)*4.+.5);
  vec2 h=abs(q); float e=.5-max(h.x*.5+h.y*.8660254,h.x), rnd=h2(id*.37+3.), rn2=h2(id*.71+11.);
  mat2 J=mat2(dx,dy); vec2 s2=inverse(J)*q*D; vec3 t=vec3(s2,0.); t.z=-dot(N.xy,t.xy)/max(N.z,.15); float tl=length(t); t/=max(tl,1e-6);
  vec3 L=normalize(N+t*length(q)*1.35); vec3 Hh=normalize(uSun+V);                       // every lens is its own little dome
  float hi=pow(max(dot(L,Hh),0.),70.), soft=max(dot(L,uSun),0.), face=max(dot(N,V),0.);
  vec3 c=mix(vec3(.085,.06,.07),vec3(.36,.235,.20),soft*.75)*(.82+.36*rnd);
  if(uToned>.5) c=iris(n)*(1.-.7*uPupils*pupils(N,V))*(.42+.75*soft)*(1.+.4*smoothstep(.2,.5,dot(uTone[0],vec3(.33))))*(.88+.24*rnd);
  float shine=(1.-.75*uToned)*smoothstep(.80,.985,face+(rnd-.5)*.10);                                    // a mirror behind each lens throws light back at whoever looks straight in
  vec3 glo=mix(vec3(.86,.36,.12),vec3(.95,.70,.25),rn2); glo=mix(glo,vec3(.62,.15,.13),step(.72,rnd)); c+=glo*shine*.62*smoothstep(.62,.08,length(q));
  float pupil=smoothstep(.988,.999,face); c*=1.-.72*pupil*(1.-uPupils);
  float rimb=pow(1.-face,3.); c+=vec3(.20,.22,.30)*rimb*soft;
  c+=hi*vec3(1.,.97,.92)*.95+.10*smoothstep(.16,.10,length(q-vec2(-.13,.17)))*soft;
  float dra=smoothstep(.05,.02,abs(atan(n.y,n.z)-1.45)*.0+abs(length(p)-1.26))*smoothstep(.35,.7,n.y); c=mix(c,vec3(.60,.50,.42)*(.4+.7*soft),dra*.7);   // the strip along the top edge that reads polarised sky
  float ow=max(.9/fp,.035); c=mix(c,vec3(.05,.035,.045),1.-smoothstep(ow*.5,ow*1.5,e));
  float hat=rule(q.x*.7+q.y*.7,q.x,1./fp/uPx,clamp(.62-soft*.9,0.,.6),uPx*2.4,rnd*9.)*smoothstep(16.,34.,fp); c=mix(c,vec3(.05,.035,.045),hat*.75);
  float lum=dot(c,vec3(.33)); c=mix(mix(cPaper,cLead,clamp(1.1-lum*2.,0.,1.)*.8+.1),c,ink); return mix(far,c,on);
}
void main(){
  if(uShadow>.5){ o=vec4(shadow(uDark*.9),1.); return; }
  bool isEye=vC.z<-.5;
  vec3 N=normalize(vN),V=normalize(uEye-vW); float lit=dot(N,uSun);
  vec3 H=normalize(uSun+V); float sp=pow(max(dot(N,H),0.),isEye?60.:9.);
  vec4 ct=isEye?vec4(0.):coat(vO,vC.x); float W=ct.w, ink=smoothstep(0.,.2,uInk), belly=(vO.z<-uSeg.x&&!isEye)?1.-uFur:0., sg=fract((vO.z+uSeg.x)/uSeg.y), seg=belly*smoothstep(.86,1.,sg);
  float tone=clamp(.90-.62*sp-.30*max(lit,0.)+seg*.4,0.,.97)*(1.-W*mix(1.,mix(.45,.97,min(uCrisp*smoothstep(.45,.85,max(ct.r,ct.g)),1.)),uToned)); tone*=mix(.62,1.,ink);
  float g=length(vec2(dFdx(vC.y),dFdy(vC.y))),g2=length(vec2(dFdx(vC.x),dFdy(vC.x)));
  float wob=(vn(vec2(vC.x*2.,vC.y*.7))-.5)*.25;
  float lock_=.5; if(uFur>.5&&!isEye){ vec2 id,f; float e,sh; lock_=shingle(vec2(vC.x/6.2832*30.+(vn(vO.xz*2.)-.5)*.8,-vO.z/1.8),3.4,1.,id,f,e,sh)?clamp(smoothstep(.35,1.7,f.y)*.75+sh*.5+(h2(id+3.)-.5)*.35,0.,1.):1.; lock_=mix(.55,lock_,uLock); }      // fur lies in locks, each dark where it goes under the next
  float L=rule(vC.y+wob,vC.x*3.,g,tone,uPx*2.3,2.), C=rule(vC.x+wob*.2,vC.y,g2,clamp(.75-lit*1.1,0.,.8)*(1.-W)*ink,uPx*2.6,8.);
  if(uToned>.5&&belly<.5&&!isEye){ float fur=vC.x+(vn(vec2(vC.x*1.4,vC.y*.6))-.5)*mix(.35,.16,uFur); L=rule(fur,vC.y*2.,g2,tone*.72,uPx*2.2,2.); C*=.5; }   // strokes lie along the coat of the head and thorax, round the segments of the abdomen
  if(uToned>.5&&belly>.5) L*=.8;
  L=max(L,C)*step(h1(floor(vC.y*3.))*.4,uDraw)*mix(1.,.3+.8*lock_,uFur);
  vec3 col=mix(cPaper,mix(uToned>.5?ct.rgb*.92+.05:vec3(.40,.36,.39),ct.rgb,W),ink*(1.-mix(.5,.14,uToned)*sp));
  if(uToned>.5&&!isEye){ float nap=vC.x+(vn(vec2(vC.x*1.4,vC.y*.6))-.5)*mix(.35,.16,uFur), h=belly>.5?rule(vC.y+wob,vC.x*3.,g,.55,uPx*3.1,4.):rule(nap,vC.y*2.,g2,.62,uPx*2.9,4.); h*=.55+.6*vn(vec2(vC.x*22.,vC.y*4.)); h*=mix(1.,.2+.9*lock_,uFur); col*=1.+uFur*ink*(.08-.24*lock_); col=mix(col,ct.rgb*vec3(.60,.54,.48),h*W*ink*.75*step(h1(floor(vC.y*3.))*.4,uDraw)); }   // a pale coat is drawn in its own darker shade, not in ink
  if(isEye&&uToned>.5) { col=mix(col,iris(normalize(vE))*(1.-.7*uPupils*pupils(N,V))*(1.+.4*smoothstep(.2,.5,dot(uTone[0],vec3(.33))))*(.75+.45*max(lit,0.)),.85*ink); L*=1.-.8*smoothstep(.25,.6,dot(uTone[0],vec3(.33))); }
  if(isEye) col=mix(col,vec3(1.),step(.72,sp)*ink);
  float tooth=vn(gl_FragCoord.xy/uPx*1.3);
  col=mix(col,mix(cLead,cInk,ink),L*mix(.45+.4*tooth,.96,ink));
  if(isEye) col=eye(normalize(vE),N,V,sp,ink,col);
  else {   // up close: scales, broad and tiled on the abdomen, narrow and shaggy on thorax and head
    float R=vC.z, hd=step(uSeg.z,vO.z)*(1.-uFur), n=belly>.5?118.:hd>.5?96.:170., row=belly>.5?.125:hd>.5?.12:.19, wid=6.2832*R/n, cp=wid*.7/max(length(vec2(length(dFdx(vO)),length(dFdy(vO)))),1e-6)*1.4142/uPx;
    float on=smoothstep(2.4,6.,cp);
    if(on>0.){
      vec2 id,f; float e,sh; vec2 q=vec2(vC.x/6.2832*n,-vO.z/row); vec3 kink=mix(cInk*.75,ct.rgb*.42,uFur), c=mix(vec3(.07,.055,.065),ct.rgb*.55,uFur);
      if(shingle(q,row/max(wid,.01),belly>.5?.12:.62,id,f,e,sh)){
        float da=-f.x*6.2832/n, dz=-(f.y-.7)*row; vec2 mv=inverse(mat2(dFdx(vC.xy),dFdy(vC.xy)))*vec2(da,dz); vec3 at=vO+dFdx(vO)*mv.x+dFdy(vO)*mv.y; float a=h2(id+2.),b=h2(id+6.);
        vec4 cs=coat(at,vC.x+da); float w=step(.5,cs.w+(a-.5)*.4), day=clamp(lit*.8+.32,0.,1.);
        vec3 k=mix(vec3(.13,.108,.12),vec3(.40,.36,.40),day*(.45+.55*a)); k=mix(k,vec3(.36,.24,.17)*(.6+.7*day),step(.91,b)*.7);   // mostly black, a few brown
        c=scaleInk(mix(k,cs.rgb*vec3(.98,.974,.955)*(.70+.36*day)*(.92+.1*b),w),f,id,e,sh,cp,sp,kink);
      }
      c*=1.-.45*seg;
      if(belly>.5&&vO.z>-20.5){          // breathing holes: one on each side of every segment
        vec2 b=vec2((abs(vC.x>3.1416?vC.x-6.2832:vC.x)-1.88)*R,(sg-.42)*uSeg.y)/vec2(.075,.12); float d=length(b), aw=1.2*uPx*0.+.05;
        c=mix(c,vec3(.62,.50,.40)*(.5+.6*clamp(lit+.3,0.,1.)),smoothstep(1.3+aw,1.3-aw,d)); c=mix(c,vec3(.24,.17,.15),smoothstep(1.+aw,1.-aw,d));
        float comb=smoothstep(.55,.25,abs(fract(b.y*7.)-.5)*2.)*smoothstep(.12,.3,abs(b.x))*step(d,1.); c=mix(c,vec3(.66,.52,.40),comb*.7); c=mix(c,vec3(.03),smoothstep(.16,.08,abs(b.x)+abs(b.y)*.08)*step(d,.95)); c=mix(c,kink,smoothstep(.10,.03,abs(d-1.3)));
      }
      float lum=dot(c,vec3(.33)); c=mix(mix(cPaper,cLead,clamp(1.05-lum*1.3,0.,1.)*.75+.08),c,ink); col=mix(col,c,on);
    }
  }
  if(uGloss.a>0.&&!isEye){ float m=smoothstep(-.01,.06,ct.b-ct.r)*smoothstep(.55,.25,dot(ct.rgb,vec3(.33))); col=mix(col,uGloss.rgb*(.55+.9*sp),m*ink*uGloss.a*pow(max(dot(N,normalize(uSun*.6+V)),0.),3.)); }
  o=vec4(col,1.);
}`;

export const paperVS = HEAD+`out vec2 vP; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vP=p; gl_Position=vec4(p,0.,1.); }`;
export const paperFS = HEAD+KIT+`in vec2 vP; out vec4 o; uniform vec3 cPaper; uniform float uPx;
void main(){ vec2 p=gl_FragCoord.xy/uPx; float f=fbm(p*.012)*.6+fbm(p*.06)*.25, t=vn(p*.9)*.5+vn(p*vec2(.25,1.6))*.3+vn(p*vec2(1.7,.3)+40.)*.2;
  float v=dot(vP,vP); o=vec4(cPaper*(1.004-.018*(f-.4)-.028*(t-.5)-.022*v),1.); }`;
